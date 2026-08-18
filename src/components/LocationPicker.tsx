import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Crosshair, Loader2, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { GeoPoint } from "@/utils/distance";

interface Props {
  label: string;
  value: GeoPoint;
  onChange: (p: GeoPoint) => void;
  placeholder?: string;
}

export const LocationPicker = ({ label, value, onChange, placeholder }: Props) => {
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<GeoPoint[]>([]);
  const { toast } = useToast();

  const callGeocode = async (body: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke("geocode", { body });
    if (error) {
      toast({ title: "Location lookup failed", description: error.message, variant: "destructive" });
      return null;
    }
    if ((data as { error?: string })?.error) {
      toast({ title: "Location lookup failed", description: (data as { error: string }).error, variant: "destructive" });
      return null;
    }
    return data as Record<string, unknown>;
  };

  const useCurrent = () => {
    if (!navigator.geolocation) {
      toast({ title: "Your device does not support location", variant: "destructive" });
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const data = await callGeocode({ mode: "reverse", lat: latitude, lng: longitude });
        setBusy(false);
        onChange({
          address: (data?.address as string) || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
          lat: latitude,
          lng: longitude,
        });
        setResults([]);
      },
      () => {
        setBusy(false);
        toast({ title: "Could not read your location", description: "Allow location access and try again.", variant: "destructive" });
      },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  };

  const search = async () => {
    if (value.address.trim().length < 3) {
      toast({ title: "Type a place name first", variant: "destructive" });
      return;
    }
    setBusy(true);
    const data = await callGeocode({ mode: "search", query: value.address });
    setBusy(false);
    const list = (data?.results as GeoPoint[]) || [];
    if (!list.length) toast({ title: "No matching place found", description: "Try a more common landmark name." });
    setResults(list);
  };

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex gap-2">
        <Input
          value={value.address}
          placeholder={placeholder || "e.g. UBIDS Main Campus, Wa"}
          onChange={(e) => onChange({ address: e.target.value, lat: null, lng: null })}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); search(); } }}
        />
        <Button type="button" variant="secondary" size="icon" aria-label={`Search ${label}`} onClick={search} disabled={busy}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
        </Button>
        <Button type="button" variant="secondary" size="icon" aria-label={`Use current location for ${label}`} onClick={useCurrent} disabled={busy}>
          <Crosshair className="w-4 h-4" />
        </Button>
      </div>
      {results.length > 0 && (
        <div className="rounded-lg border divide-y max-h-40 overflow-y-auto">
          {results.map((r, i) => (
            <button key={i} type="button" onClick={() => { onChange(r); setResults([]); }}
              className="w-full text-left text-xs px-3 py-2 hover:bg-muted transition-colors">
              {r.address}
            </button>
          ))}
        </div>
      )}
      {value.lat != null && (
        <p className="text-[11px] text-muted-foreground">Pinned · {value.lat.toFixed(4)}, {value.lng?.toFixed(4)}</p>
      )}
    </div>
  );
};

export default LocationPicker;
