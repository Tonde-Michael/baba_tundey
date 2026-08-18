
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS image_urls text[] NOT NULL DEFAULT '{}';
UPDATE public.products SET image_urls = ARRAY[image_url] WHERE image_url IS NOT NULL AND cardinality(image_urls) = 0;

ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS location_address text,
  ADD COLUMN IF NOT EXISTS location_lat double precision,
  ADD COLUMN IF NOT EXISTS location_lng double precision;

ALTER TABLE public.delivery_requests
  ADD COLUMN IF NOT EXISTS pickup_lat double precision,
  ADD COLUMN IF NOT EXISTS pickup_lng double precision,
  ADD COLUMN IF NOT EXISTS dropoff_lat double precision,
  ADD COLUMN IF NOT EXISTS dropoff_lng double precision,
  ADD COLUMN IF NOT EXISTS distance_km numeric,
  ADD COLUMN IF NOT EXISTS store_id uuid REFERENCES public.stores(id),
  ADD COLUMN IF NOT EXISTS raised_by_manager boolean NOT NULL DEFAULT false;

DROP VIEW IF EXISTS public.products_display;
CREATE VIEW public.products_display AS
SELECT p.id, p.store_id, p.category_id, p.name, p.description, p.image_url, p.image_urls,
    p.base_price, p.stock_quantity, p.low_stock_threshold, p.details, p.is_active,
    p.created_at, p.updated_at, p.vendor_user_id,
    s.name AS store_name, s.slug AS store_slug,
    c.slug AS category_slug, c.name AS category_name,
    COALESCE(m.markup_pct, 0::numeric) AS markup_pct,
    COALESCE(CASE WHEN d.is_active THEN d.discount_pct ELSE 0::numeric END, 0::numeric) AS discount_pct,
    round(p.base_price * (1 + COALESCE(m.markup_pct, 0) / 100) * (1 - COALESCE(CASE WHEN d.is_active THEN d.discount_pct ELSE 0 END, 0) / 100), 2) AS display_price
FROM public.products p
  JOIN public.stores s ON s.id = p.store_id
  JOIN public.service_categories c ON c.id = p.category_id
  LEFT JOIN public.category_markups m ON m.category_id = p.category_id
  LEFT JOIN public.category_discounts d ON d.category_id = p.category_id;

GRANT SELECT ON public.products_display TO anon, authenticated;

-- Fix user-code sign-in: always resolve the real auth account email
CREATE OR REPLACE FUNCTION public.resolve_user_code(_code text)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT u.email FROM public.profiles p
  JOIN auth.users u ON u.id = p.user_id
  WHERE upper(p.user_code) = upper(_code)
  LIMIT 1;
$$;

-- Managers may raise delivery requests for orders containing their store's items
DROP POLICY IF EXISTS "manager raises delivery" ON public.delivery_requests;
CREATE POLICY "manager raises delivery" ON public.delivery_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    requester_user_id = auth.uid()
    OR public.has_any_role(auth.uid(), ARRAY['admin'::app_role,'ceo'::app_role,'manager'::app_role])
  );
