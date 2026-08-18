
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES public.orders(id) ON DELETE CASCADE,
  cashier_id uuid REFERENCES auth.users(id),
  payment_method text NOT NULL,
  amount numeric NOT NULL,
  amount_tendered numeric,
  change_given numeric,
  mobile_number text,
  provider text,
  reference text,
  otp_verified boolean DEFAULT false,
  status text NOT NULL DEFAULT 'completed',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.payment_transactions TO authenticated;
GRANT ALL ON public.payment_transactions TO service_role;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins view all payments" ON public.payment_transactions FOR SELECT TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['admin','ceo','manager','supervisor']::app_role[]));
CREATE POLICY "Cashiers view own payments" ON public.payment_transactions FOR SELECT TO authenticated
  USING (cashier_id = auth.uid());
CREATE POLICY "Staff insert payments" ON public.payment_transactions FOR INSERT TO authenticated
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['admin','ceo','manager','supervisor','cashier']::app_role[]));
CREATE POLICY "Admins update payments" ON public.payment_transactions FOR UPDATE TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['admin','ceo','manager']::app_role[]));
CREATE INDEX IF NOT EXISTS idx_payments_order ON public.payment_transactions(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_created ON public.payment_transactions(created_at DESC);

CREATE TABLE IF NOT EXISTS public.inventory_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  movement_type text NOT NULL,
  quantity_change integer NOT NULL,
  quantity_before integer NOT NULL,
  quantity_after integer NOT NULL,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  performed_by uuid REFERENCES auth.users(id),
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.inventory_movements TO authenticated;
GRANT ALL ON public.inventory_movements TO service_role;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff view inventory" ON public.inventory_movements FOR SELECT TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['admin','ceo','manager','supervisor','cashier']::app_role[]));
CREATE POLICY "Staff insert inventory" ON public.inventory_movements FOR INSERT TO authenticated
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['admin','ceo','manager','supervisor','cashier']::app_role[]));
CREATE INDEX IF NOT EXISTS idx_inventory_product ON public.inventory_movements(product_id);
CREATE INDEX IF NOT EXISTS idx_inventory_created ON public.inventory_movements(created_at DESC);

CREATE TABLE IF NOT EXISTS public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_role text,
  action text NOT NULL,
  entity_type text,
  entity_id uuid,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.activity_logs TO authenticated;
GRANT INSERT ON public.activity_logs TO anon;
GRANT ALL ON public.activity_logs TO service_role;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins view all activity" ON public.activity_logs FOR SELECT TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['admin','ceo','manager']::app_role[]));
CREATE POLICY "Users view own activity" ON public.activity_logs FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "Anyone log activity" ON public.activity_logs FOR INSERT TO authenticated, anon
  WITH CHECK (true);
CREATE INDEX IF NOT EXISTS idx_activity_user ON public.activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_created ON public.activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_action ON public.activity_logs(action);

CREATE OR REPLACE FUNCTION public.handle_order_item_stock()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_before integer; v_after integer;
BEGIN
  SELECT stock_quantity INTO v_before FROM products WHERE id = NEW.product_id FOR UPDATE;
  IF v_before IS NULL THEN RETURN NEW; END IF;
  v_after := GREATEST(v_before - NEW.quantity, 0);
  UPDATE products SET stock_quantity = v_after, updated_at = now() WHERE id = NEW.product_id;
  INSERT INTO inventory_movements(product_id, movement_type, quantity_change, quantity_before, quantity_after, order_id, performed_by, reason)
  VALUES (NEW.product_id, 'sale', -NEW.quantity, v_before, v_after, NEW.order_id, auth.uid(), 'Order sale');
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_order_item_stock ON public.order_items;
CREATE TRIGGER trg_order_item_stock AFTER INSERT ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION public.handle_order_item_stock();

CREATE OR REPLACE VIEW public.financial_summary_daily
WITH (security_invoker=on) AS
WITH order_day AS (
  SELECT date_trunc('day', created_at)::date AS day,
    COUNT(*) AS total_orders,
    SUM(total_amount) AS total_revenue,
    SUM(CASE WHEN payment_method='cash' THEN total_amount ELSE 0 END) AS cash_revenue,
    SUM(CASE WHEN payment_method='card' THEN total_amount ELSE 0 END) AS card_revenue,
    SUM(CASE WHEN payment_method='ecash' THEN total_amount ELSE 0 END) AS ecash_revenue,
    SUM(CASE WHEN needs_delivery THEN 1 ELSE 0 END) AS delivery_orders
  FROM public.orders GROUP BY 1
),
delivery_day AS (
  SELECT date_trunc('day', created_at)::date AS day, SUM(delivery_fee) AS delivery_income
  FROM public.deliveries GROUP BY 1
)
SELECT o.day, o.total_orders, COALESCE(o.total_revenue,0) AS total_revenue,
  COALESCE(o.cash_revenue,0) AS cash_revenue,
  COALESCE(o.card_revenue,0) AS card_revenue,
  COALESCE(o.ecash_revenue,0) AS ecash_revenue,
  COALESCE(o.delivery_orders,0) AS delivery_orders,
  COALESCE(d.delivery_income,0) AS delivery_income
FROM order_day o LEFT JOIN delivery_day d ON d.day = o.day
ORDER BY o.day DESC;
GRANT SELECT ON public.financial_summary_daily TO authenticated;

CREATE OR REPLACE FUNCTION public.log_activity(
  _action text, _entity_type text DEFAULT NULL,
  _entity_id uuid DEFAULT NULL, _metadata jsonb DEFAULT '{}'::jsonb
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id uuid; v_role text;
BEGIN
  SELECT role::text INTO v_role FROM user_roles WHERE user_id = auth.uid() LIMIT 1;
  INSERT INTO activity_logs(user_id, actor_role, action, entity_type, entity_id, metadata)
  VALUES (auth.uid(), v_role, _action, _entity_type, _entity_id, COALESCE(_metadata,'{}'::jsonb))
  RETURNING id INTO v_id;
  RETURN v_id;
END; $$;
GRANT EXECUTE ON FUNCTION public.log_activity(text, text, uuid, jsonb) TO authenticated, anon;
