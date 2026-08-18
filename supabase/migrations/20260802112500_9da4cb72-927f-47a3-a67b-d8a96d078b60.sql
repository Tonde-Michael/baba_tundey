-- 1. New role value
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'student_vendor';

-- 2. Profile fields for student / vendor onboarding
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_student boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS student_id text,
  ADD COLUMN IF NOT EXISTS wants_vendor boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS vendor_status text NOT NULL DEFAULT 'none';

-- 3. Vendor-owned products
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS vendor_user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS products_vendor_user_id_idx ON public.products(vendor_user_id);

-- 4. Approved-vendor helper
CREATE OR REPLACE FUNCTION public.is_approved_vendor(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = _user_id AND vendor_status = 'approved'
  );
$$;

-- 5. Vendors manage their own products
DROP POLICY IF EXISTS "vendors manage own products" ON public.products;
CREATE POLICY "vendors manage own products"
ON public.products FOR ALL TO authenticated
USING (vendor_user_id = auth.uid() AND public.is_approved_vendor(auth.uid()))
WITH CHECK (vendor_user_id = auth.uid() AND public.is_approved_vendor(auth.uid()));

-- 6. Code prefixes (text comparison keeps this safe alongside the new enum value)
CREATE OR REPLACE FUNCTION public.next_user_code(_role app_role)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  prefix text;
  n int;
  code text;
BEGIN
  prefix := CASE _role::text
    WHEN 'admin' THEN 'ADM'
    WHEN 'ceo' THEN 'CEO'
    WHEN 'manager' THEN 'MNG'
    WHEN 'supervisor' THEN 'SUP'
    WHEN 'cashier' THEN 'CAS'
    WHEN 'driver' THEN 'DRV'
    WHEN 'student_vendor' THEN 'STV'
    WHEN 'customer' THEN 'CUS'
    ELSE 'USR'
  END;
  SELECT COALESCE(MAX(NULLIF(regexp_replace(user_code, '^[A-Z]+', ''), '')::int), 0) + 1
    INTO n FROM public.profiles WHERE user_code LIKE prefix || '%';
  code := prefix || LPAD(n::text, CASE WHEN _role::text = 'customer' THEN 4 ELSE 3 END, '0');
  RETURN code;
END; $$;

-- 7. Signup captures student / vendor answers
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  meta jsonb := NEW.raw_user_meta_data;
  v_role public.app_role := COALESCE((meta->>'role')::public.app_role, 'customer');
  v_code text := meta->>'user_code';
  v_is_student boolean := COALESCE((meta->>'is_student')::boolean, false);
  v_wants_vendor boolean := COALESCE((meta->>'wants_vendor')::boolean, false);
BEGIN
  IF v_code IS NULL OR v_code = '' THEN
    v_code := public.next_user_code(v_role);
  END IF;
  INSERT INTO public.profiles(user_id, user_code, full_name, phone, email, is_student, student_id, wants_vendor, vendor_status)
  VALUES (
    NEW.id, v_code, COALESCE(meta->>'full_name','User'), meta->>'phone', COALESCE(meta->>'contact_email', NEW.email),
    v_is_student, meta->>'student_id', v_wants_vendor,
    CASE WHEN v_wants_vendor THEN 'pending' ELSE 'none' END
  );
  INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, v_role) ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $$;
