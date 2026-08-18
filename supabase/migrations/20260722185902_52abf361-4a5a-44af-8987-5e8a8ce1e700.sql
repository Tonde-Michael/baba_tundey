
-- ============ ENUMS ============
CREATE TYPE public.app_role AS ENUM ('admin','ceo','manager','supervisor','cashier','driver','customer');
CREATE TYPE public.order_status AS ENUM ('pending','confirmed','preparing','ready','out_for_delivery','completed','cancelled');
CREATE TYPE public.delivery_kind AS ENUM ('delivery','ride');
CREATE TYPE public.delivery_status AS ENUM ('pending','assigned','in_transit','delivered','cancelled');
CREATE TYPE public.vehicle_type AS ENUM ('bike','car','truck');
CREATE TYPE public.driver_status AS ENUM ('available','busy','offline');

-- ============ SERVICE CATEGORIES ============
CREATE TABLE public.service_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  description text,
  theme text DEFAULT 'default',
  icon text,
  sort_order int DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.service_categories TO anon, authenticated;
GRANT ALL ON public.service_categories TO service_role;
ALTER TABLE public.service_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "categories readable by all" ON public.service_categories FOR SELECT USING (true);

-- ============ STORES ============
CREATE TABLE public.stores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  category_id uuid NOT NULL REFERENCES public.service_categories(id) ON DELETE RESTRICT,
  description text,
  contact_phone text,
  logo_url text,
  is_active boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.stores TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.stores TO authenticated;
GRANT ALL ON public.stores TO service_role;
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
CREATE POLICY "stores readable by all" ON public.stores FOR SELECT USING (true);

-- ============ USER ROLES ============
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE(user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE OR REPLACE FUNCTION public.has_any_role(_user_id uuid, _roles public.app_role[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = ANY(_roles));
$$;

CREATE POLICY "admins manage roles" ON public.user_roles FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['admin','ceo']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['admin','ceo']::public.app_role[]));

-- ============ STORE MANAGERS ============
CREATE TABLE public.store_managers (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  assigned_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.store_managers TO authenticated;
GRANT ALL ON public.store_managers TO service_role;
ALTER TABLE public.store_managers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "manager reads own link" ON public.store_managers FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_any_role(auth.uid(), ARRAY['admin','ceo']::public.app_role[]));
CREATE POLICY "admin manages store managers" ON public.store_managers FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['admin','ceo']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['admin','ceo']::public.app_role[]));

CREATE OR REPLACE FUNCTION public.manages_store(_user_id uuid, _store_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.store_managers WHERE user_id = _user_id AND store_id = _store_id);
$$;

-- store admin/edit policies now that manages_store exists
CREATE POLICY "admin manages stores" ON public.stores FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['admin','ceo']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['admin','ceo']::public.app_role[]));
CREATE POLICY "manager updates own store" ON public.stores FOR UPDATE TO authenticated
  USING (public.manages_store(auth.uid(), id))
  WITH CHECK (public.manages_store(auth.uid(), id));

CREATE POLICY "admin manages categories" ON public.service_categories FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['admin','ceo']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['admin','ceo']::public.app_role[]));

-- ============ PROFILES ============
CREATE TABLE public.profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  user_code text UNIQUE NOT NULL,
  full_name text NOT NULL,
  phone text,
  email text,
  is_active boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own profile" ON public.profiles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_any_role(auth.uid(), ARRAY['admin','ceo']::public.app_role[]));
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "admin manages profiles" ON public.profiles FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['admin','ceo']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['admin','ceo']::public.app_role[]));

-- Public function to resolve user code to synthetic email at sign-in (anon needs this)
CREATE OR REPLACE FUNCTION public.resolve_user_code(_code text)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT email FROM public.profiles WHERE upper(user_code) = upper(_code) LIMIT 1;
$$;
GRANT EXECUTE ON FUNCTION public.resolve_user_code(text) TO anon, authenticated;

-- Code generator
CREATE OR REPLACE FUNCTION public.next_user_code(_role public.app_role)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  prefix text;
  n int;
  code text;
BEGIN
  prefix := CASE _role
    WHEN 'admin' THEN 'ADM'
    WHEN 'ceo' THEN 'CEO'
    WHEN 'manager' THEN 'MNG'
    WHEN 'supervisor' THEN 'SUP'
    WHEN 'cashier' THEN 'CAS'
    WHEN 'driver' THEN 'DRV'
    WHEN 'customer' THEN 'CUS'
    ELSE 'USR'
  END;
  SELECT COALESCE(MAX(NULLIF(regexp_replace(user_code, '^[A-Z]+', ''), '')::int), 0) + 1
    INTO n FROM public.profiles WHERE user_code LIKE prefix || '%';
  code := prefix || LPAD(n::text, CASE WHEN _role='customer' THEN 4 ELSE 3 END, '0');
  RETURN code;
END; $$;
GRANT EXECUTE ON FUNCTION public.next_user_code(public.app_role) TO anon, authenticated;

-- Auto-create profile on signup using metadata { full_name, phone, user_code, role }
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  meta jsonb := NEW.raw_user_meta_data;
  v_role public.app_role := COALESCE((meta->>'role')::public.app_role, 'customer');
  v_code text := meta->>'user_code';
BEGIN
  IF v_code IS NULL OR v_code = '' THEN
    v_code := public.next_user_code(v_role);
  END IF;
  INSERT INTO public.profiles(user_id, user_code, full_name, phone, email)
  VALUES (NEW.id, v_code, COALESCE(meta->>'full_name','User'), meta->>'phone', NEW.email);
  INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, v_role) ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ PRODUCTS ============
CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.service_categories(id),
  name text NOT NULL,
  description text,
  image_url text,
  base_price numeric(12,2) NOT NULL CHECK (base_price >= 0),
  stock_quantity int DEFAULT 0,
  low_stock_threshold int DEFAULT 5,
  details jsonb DEFAULT '{}'::jsonb,
  is_active boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "products readable by all" ON public.products FOR SELECT USING (is_active OR public.has_any_role(auth.uid(), ARRAY['admin','ceo','manager']::public.app_role[]));
CREATE POLICY "admin manages products" ON public.products FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['admin','ceo']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['admin','ceo']::public.app_role[]));
CREATE POLICY "manager manages own store products" ON public.products FOR ALL TO authenticated
  USING (public.manages_store(auth.uid(), store_id))
  WITH CHECK (public.manages_store(auth.uid(), store_id));

-- ============ CONTRACTS: MARKUPS / DISCOUNTS ============
CREATE TABLE public.category_markups (
  category_id uuid PRIMARY KEY REFERENCES public.service_categories(id) ON DELETE CASCADE,
  markup_pct numeric(6,2) NOT NULL DEFAULT 0 CHECK (markup_pct >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.category_markups TO anon, authenticated;
GRANT ALL ON public.category_markups TO service_role;
ALTER TABLE public.category_markups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "markups readable" ON public.category_markups FOR SELECT USING (true);
CREATE POLICY "admin manages markups" ON public.category_markups FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['admin','ceo']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['admin','ceo']::public.app_role[]));

CREATE TABLE public.category_discounts (
  category_id uuid PRIMARY KEY REFERENCES public.service_categories(id) ON DELETE CASCADE,
  discount_pct numeric(6,2) NOT NULL DEFAULT 0 CHECK (discount_pct >= 0 AND discount_pct <= 100),
  is_active boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.category_discounts TO anon, authenticated;
GRANT ALL ON public.category_discounts TO service_role;
ALTER TABLE public.category_discounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "discounts readable" ON public.category_discounts FOR SELECT USING (true);
CREATE POLICY "admin manages discounts" ON public.category_discounts FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['admin','ceo']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['admin','ceo']::public.app_role[]));

-- Computed display price view
CREATE OR REPLACE VIEW public.products_display AS
SELECT
  p.*,
  s.name AS store_name,
  s.slug AS store_slug,
  c.slug AS category_slug,
  c.name AS category_name,
  COALESCE(m.markup_pct, 0) AS markup_pct,
  COALESCE(CASE WHEN d.is_active THEN d.discount_pct ELSE 0 END, 0) AS discount_pct,
  ROUND(p.base_price * (1 + COALESCE(m.markup_pct,0)/100) * (1 - COALESCE(CASE WHEN d.is_active THEN d.discount_pct ELSE 0 END,0)/100), 2) AS display_price
FROM public.products p
JOIN public.stores s ON s.id = p.store_id
JOIN public.service_categories c ON c.id = p.category_id
LEFT JOIN public.category_markups m ON m.category_id = p.category_id
LEFT JOIN public.category_discounts d ON d.category_id = p.category_id;
GRANT SELECT ON public.products_display TO anon, authenticated;

-- ============ ORDERS ============
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  customer_phone text,
  total_amount numeric(12,2) NOT NULL DEFAULT 0,
  status public.order_status NOT NULL DEFAULT 'pending',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "customer reads own orders" ON public.orders FOR SELECT TO authenticated
  USING (customer_user_id = auth.uid() OR public.has_any_role(auth.uid(), ARRAY['admin','ceo','manager','cashier']::public.app_role[]));
CREATE POLICY "customer creates own orders" ON public.orders FOR INSERT TO authenticated
  WITH CHECK (customer_user_id = auth.uid());
CREATE POLICY "staff updates orders" ON public.orders FOR UPDATE TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['admin','ceo','manager','cashier']::public.app_role[]))
  WITH CHECK (true);

CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  quantity int NOT NULL CHECK (quantity > 0),
  unit_price numeric(12,2) NOT NULL,
  total_price numeric(12,2) NOT NULL
);
GRANT SELECT, INSERT, UPDATE ON public.order_items TO authenticated;
GRANT ALL ON public.order_items TO service_role;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "order items follow order" ON public.order_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.customer_user_id = auth.uid() OR public.has_any_role(auth.uid(), ARRAY['admin','ceo','manager','cashier']::public.app_role[]))));
CREATE POLICY "customer inserts items on own order" ON public.order_items FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.customer_user_id = auth.uid()));

-- ============ DRIVERS + DELIVERY REQUESTS ============
CREATE TABLE public.drivers (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  vehicle_type public.vehicle_type NOT NULL DEFAULT 'bike',
  status public.driver_status NOT NULL DEFAULT 'offline',
  current_lat double precision,
  current_lng double precision,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.drivers TO authenticated;
GRANT ALL ON public.drivers TO service_role;
ALTER TABLE public.drivers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "drivers self read" ON public.drivers FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_any_role(auth.uid(), ARRAY['admin','ceo','manager']::public.app_role[]));
CREATE POLICY "drivers self update" ON public.drivers FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "admin manages drivers" ON public.drivers FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['admin','ceo']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['admin','ceo']::public.app_role[]));

CREATE TABLE public.delivery_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  kind public.delivery_kind NOT NULL DEFAULT 'delivery',
  pickup_address text NOT NULL,
  dropoff_address text NOT NULL,
  vehicle_type public.vehicle_type NOT NULL DEFAULT 'bike',
  passenger_count int DEFAULT 1,
  notes text,
  status public.delivery_status NOT NULL DEFAULT 'pending',
  driver_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  fare numeric(12,2),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.delivery_requests TO authenticated;
GRANT ALL ON public.delivery_requests TO service_role;
ALTER TABLE public.delivery_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "requester reads own" ON public.delivery_requests FOR SELECT TO authenticated
  USING (requester_user_id = auth.uid() OR driver_user_id = auth.uid() OR public.has_any_role(auth.uid(), ARRAY['admin','ceo','manager']::public.app_role[]));
CREATE POLICY "requester creates" ON public.delivery_requests FOR INSERT TO authenticated
  WITH CHECK (requester_user_id = auth.uid());
CREATE POLICY "driver or admin updates" ON public.delivery_requests FOR UPDATE TO authenticated
  USING (driver_user_id = auth.uid() OR public.has_any_role(auth.uid(), ARRAY['admin','ceo','manager']::public.app_role[]))
  WITH CHECK (true);

-- ============ SEED CATEGORIES + STORES + MARKUPS ============
INSERT INTO public.service_categories(slug,name,description,theme,icon,sort_order) VALUES
  ('food','Food','Prepared meals, snacks, fruits and edibles','food','utensils',1),
  ('laundry','Laundry','Wash, iron, dry-clean pickup & delivery','laundry','shirt',2),
  ('pharmacy','Pharmacy','Common drugs and health essentials','pharmacy','pill',3),
  ('provisions','Provisions','Everyday groceries and provisions','provisions','shopping-basket',4),
  ('home-accessories','Home Accessories','Home essentials & electronics','home','home',5),
  ('hair-salon','Hair Salon (Unisex)','Cuts, styling and grooming','salon','scissors',6),
  ('sports-wear','Sports Wear','Athletic gear and apparel','sports','dumbbell',7),
  ('boutique','Boutique','Fashion and accessories','boutique','shirt',8),
  ('hostel','Hostel Accommodation','Student hostel listings','hostel','bed',9);

INSERT INTO public.stores(slug,name,category_id,description) VALUES
  ('star-brand-ltd','Star Brand Company Ltd', (SELECT id FROM public.service_categories WHERE slug='home-accessories'), 'Home essentials & electronics'),
  ('purple-palace','Purple Palace', (SELECT id FROM public.service_categories WHERE slug='hair-salon'), 'Unisex hair salon'),
  ('wildwest-wears','WildWest Wears', (SELECT id FROM public.service_categories WHERE slug='sports-wear'), 'Sports wear specialist');

-- Default markups per plan
INSERT INTO public.category_markups(category_id, markup_pct)
SELECT id, CASE slug
  WHEN 'home-accessories' THEN 5
  WHEN 'boutique' THEN 8
  WHEN 'sports-wear' THEN 8
  ELSE 0 END
FROM public.service_categories;

INSERT INTO public.category_discounts(category_id, discount_pct, is_active)
SELECT id, 0, false FROM public.service_categories;
