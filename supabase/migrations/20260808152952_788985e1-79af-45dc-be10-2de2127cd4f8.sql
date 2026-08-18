CREATE TABLE public.store_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  unit_price numeric NOT NULL DEFAULT 0,
  total_amount numeric NOT NULL DEFAULT 0,
  sale_date date NOT NULL DEFAULT CURRENT_DATE,
  note text,
  recorded_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_sales TO authenticated;
GRANT ALL ON public.store_sales TO service_role;

ALTER TABLE public.store_sales ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin manages sales" ON public.store_sales FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['admin'::app_role,'ceo'::app_role]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['admin'::app_role,'ceo'::app_role]));

CREATE POLICY "manager manages own store sales" ON public.store_sales FOR ALL TO authenticated
  USING (public.manages_store(auth.uid(), store_id))
  WITH CHECK (public.manages_store(auth.uid(), store_id));

CREATE OR REPLACE FUNCTION public.apply_store_sale_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.product_id IS NOT NULL THEN
      UPDATE public.products
        SET stock_quantity = GREATEST(COALESCE(stock_quantity,0) - NEW.quantity, 0),
            updated_at = now()
      WHERE id = NEW.product_id;
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.product_id IS NOT NULL THEN
      UPDATE public.products
        SET stock_quantity = COALESCE(stock_quantity,0) + OLD.quantity,
            updated_at = now()
      WHERE id = OLD.product_id;
    END IF;
    RETURN OLD;
  END IF;
  RETURN NULL;
END; $$;

CREATE TRIGGER store_sales_stock_ins AFTER INSERT ON public.store_sales
FOR EACH ROW EXECUTE FUNCTION public.apply_store_sale_stock();

CREATE TRIGGER store_sales_stock_del AFTER DELETE ON public.store_sales
FOR EACH ROW EXECUTE FUNCTION public.apply_store_sale_stock();

CREATE INDEX idx_store_sales_store_date ON public.store_sales(store_id, sale_date DESC);