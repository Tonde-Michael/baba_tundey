CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END; $$;

CREATE TABLE public.store_payout_accounts (
  store_id uuid PRIMARY KEY REFERENCES public.stores(id) ON DELETE CASCADE,
  payout_method text NOT NULL DEFAULT 'momo',
  bank_name text,
  bank_branch text,
  account_name text,
  account_number text,
  momo_provider text,
  momo_number text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_payout_accounts TO authenticated;
GRANT ALL ON public.store_payout_accounts TO service_role;

ALTER TABLE public.store_payout_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin manages store payouts" ON public.store_payout_accounts
  FOR ALL TO authenticated
  USING (has_any_role(auth.uid(), ARRAY['admin'::app_role,'ceo'::app_role]))
  WITH CHECK (has_any_role(auth.uid(), ARRAY['admin'::app_role,'ceo'::app_role]));

CREATE POLICY "manager manages own store payout" ON public.store_payout_accounts
  FOR ALL TO authenticated
  USING (manages_store(auth.uid(), store_id))
  WITH CHECK (manages_store(auth.uid(), store_id));

CREATE TRIGGER store_payout_accounts_updated_at
  BEFORE UPDATE ON public.store_payout_accounts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.platform_payout_account (
  id boolean PRIMARY KEY DEFAULT true,
  payout_method text NOT NULL DEFAULT 'bank',
  bank_name text,
  bank_branch text,
  account_name text,
  account_number text,
  swift_code text,
  momo_provider text,
  momo_number text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT platform_payout_singleton CHECK (id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.platform_payout_account TO authenticated;
GRANT ALL ON public.platform_payout_account TO service_role;

ALTER TABLE public.platform_payout_account ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin manages platform payout" ON public.platform_payout_account
  FOR ALL TO authenticated
  USING (has_any_role(auth.uid(), ARRAY['admin'::app_role,'ceo'::app_role]))
  WITH CHECK (has_any_role(auth.uid(), ARRAY['admin'::app_role,'ceo'::app_role]));

CREATE TRIGGER platform_payout_account_updated_at
  BEFORE UPDATE ON public.platform_payout_account
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
