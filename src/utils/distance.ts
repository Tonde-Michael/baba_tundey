export const FARE_PER_KM = 20; // GH₵ per kilometre
export const BASE_FARE = 0;

export interface GeoPoint {
  address: string;
  lat: number | null;
  lng: number | null;
}

export const emptyPoint = (address = ""): GeoPoint => ({ address, lat: null, lng: null });

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/** Road distance is longer than the straight line — apply a routing factor. */
export function tripDistanceKm(a: GeoPoint, b: GeoPoint): number | null {
  if (a.lat == null || a.lng == null || b.lat == null || b.lng == null) return null;
  const straight = haversineKm({ lat: a.lat, lng: a.lng }, { lat: b.lat, lng: b.lng });
  return Math.round(straight * 1.3 * 100) / 100;
}

export function fareFor(km: number | null): number | null {
  if (km == null) return null;
  return Math.round((BASE_FARE + km * FARE_PER_KM) * 100) / 100;
}

export function directionsUrl(a: GeoPoint | null, b: GeoPoint | null): string {
  const part = (p: GeoPoint | null) =>
    p ? (p.lat != null && p.lng != null ? `${p.lat},${p.lng}` : p.address) : "";
  return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(part(a))}&destination=${encodeURIComponent(part(b))}&travelmode=driving`;
}
