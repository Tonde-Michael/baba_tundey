import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const SYNTHETIC_DOMAIN = 'babatunde.local';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const authHeader = req.headers.get('Authorization') ?? '';
    if (!authHeader) return json({ error: 'Missing authorization' }, 401);

    const caller = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
    const { data: userData, error: userErr } = await caller.auth.getUser();
    if (userErr || !userData.user) return json({ error: 'Not authenticated' }, 401);

    const admin = createClient(url, service, { auth: { persistSession: false } });
    const { data: isAdmin } = await admin.rpc('has_any_role', {
      _user_id: userData.user.id,
      _roles: ['admin', 'ceo'],
    });
    if (!isAdmin) return json({ error: 'Admins only' }, 403);

    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? '');
    const targetId = String(body.user_id ?? '');
    if (!targetId) return json({ error: 'user_id is required' }, 400);

    if (action === 'delete_user') {
      if (targetId === userData.user.id) return json({ error: 'You cannot delete your own account' }, 400);
      const { error } = await admin.auth.admin.deleteUser(targetId);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    if (action === 'update_login') {
      const newCode = body.new_code ? String(body.new_code).trim().toUpperCase() : null;
      const newPassword = body.new_password ? String(body.new_password) : null;

      if (newCode && !/^[A-Z]{2,5}\d{2,6}$/.test(newCode)) {
        return json({ error: 'Code must look like ADM001, STV001, MNG013' }, 400);
      }
      if (newPassword && newPassword.length < 6) {
        return json({ error: 'Password must be at least 6 characters' }, 400);
      }
      if (!newCode && !newPassword) return json({ error: 'Nothing to update' }, 400);

      const attrs: Record<string, unknown> = {};
      if (newPassword) attrs.password = newPassword;

      if (newCode) {
        const { data: clash } = await admin
          .from('profiles').select('user_id').ilike('user_code', newCode).neq('user_id', targetId).maybeSingle();
        if (clash) return json({ error: `${newCode} is already taken` }, 400);
        attrs.email = `${newCode.toLowerCase()}@${SYNTHETIC_DOMAIN}`;
        attrs.email_confirm = true;
      }

      const { error: updErr } = await admin.auth.admin.updateUserById(targetId, attrs as never);
      if (updErr) return json({ error: updErr.message }, 400);

      if (newCode) {
        const { error: pErr } = await admin.from('profiles').update({ user_code: newCode }).eq('user_id', targetId);
        if (pErr) return json({ error: pErr.message }, 400);
      }
      return json({ ok: true, user_code: newCode });
    }

    return json({ error: 'Unknown action' }, 400);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Unexpected error' }, 500);
  }
});
