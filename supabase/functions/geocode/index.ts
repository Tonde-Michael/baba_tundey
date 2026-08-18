import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const UA = 'BabaTundeOnlineStore/1.0 (student delivery app)';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  try {
    const body = await req.json().catch(() => ({}));
    const mode = String(body.mode ?? 'search');

    if (mode === 'reverse') {
      const lat = Number(body.lat), lng = Number(body.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return json({ error: 'lat and lng are required' }, 400);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
        { headers: { 'User-Agent': UA } },
      );
      if (!res.ok) return json({ error: `Lookup failed (${res.status})`, details: await res.text() }, res.status);
      const data = await res.json();
      return json({ address: data?.display_name ?? `${lat}, ${lng}`, lat, lng });
    }

    const query = String(body.query ?? '').trim();
    if (query.length < 3) return json({ error: 'Enter at least 3 characters' }, 400);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=gh&q=${encodeURIComponent(query)}`,
      { headers: { 'User-Agent': UA } },
    );
    if (!res.ok) return json({ error: `Search failed (${res.status})`, details: await res.text() }, res.status);
    const raw = await res.json();
    const results = (raw as Array<Record<string, string>>).map((r) => ({
      address: r.display_name,
      lat: Number(r.lat),
      lng: Number(r.lon),
    }));
    return json({ results });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Unexpected error' }, 500);
  }
});
