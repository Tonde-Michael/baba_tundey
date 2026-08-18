import { supabase } from "@/integrations/supabase/client";

export const PRODUCT_BUCKET = "product-images";
const MEMO = new Map<string, string>();

/** Turn stored storage paths into usable URLs (external http URLs pass through). */
export async function resolveImageUrls(paths: string[]): Promise<Record<string, string>> {
  const map: Record<string, string> = {};
  const needed = Array.from(new Set(paths.filter(Boolean))).filter((p) => !p.startsWith("http"));
  const missing: string[] = [];
  for (const p of needed) {
    const hit = MEMO.get(p);
    if (hit) map[p] = hit;
    else missing.push(p);
  }
  if (missing.length) {
    const { data } = await supabase.storage.from(PRODUCT_BUCKET).createSignedUrls(missing, 60 * 60 * 8);
    (data || []).forEach((d) => {
      if (d.path && d.signedUrl) {
        MEMO.set(d.path, d.signedUrl);
        map[d.path] = d.signedUrl;
      }
    });
  }
  return map;
}

/** All raw image references stored on a product row. */
export function rawImagesOf(product: { image_urls?: string[] | null; image_url?: string | null }): string[] {
  const list = (product.image_urls || []).filter(Boolean);
  if (list.length) return list.slice(0, 4);
  return product.image_url ? [product.image_url] : [];
}

/** Displayable URLs for a product given a resolved signed-URL map. */
export function imagesOf(
  product: { image_urls?: string[] | null; image_url?: string | null },
  map: Record<string, string>,
): string[] {
  return rawImagesOf(product)
    .map((u) => (u.startsWith("http") ? u : map[u] || ""))
    .filter(Boolean);
}
