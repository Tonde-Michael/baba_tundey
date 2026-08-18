-- ================================================================
-- MALL SYNC COMMERCE - COMPLETE DATABASE SETUP SCRIPT
-- ================================================================
-- This script creates all tables, enums, functions, triggers, 
-- RLS policies, and storage buckets for the Mall POS System.
-- 
-- Run this in a fresh Supabase project's SQL Editor.
-- ================================================================

-- ================================================================
-- SECTION 1: ENUMS
-- ================================================================

-- Product categories for inventory classification
CREATE TYPE public.product_category AS ENUM (
  'electronics',
  'clothing', 
  'food_beverages',
  'home_garden',
  'health_beauty',
  'sports_outdoors',
  'books_media',
  'toys_games',
  'other'
);

-- Employee roles for access control
CREATE TYPE public.employee_role AS ENUM (
  'admin',
  'ceo',
  'manager',
  'supervisor',
  'cashier',
  'driver'
);

-- Application roles (includes customer)
CREATE TYPE public.app_role AS ENUM (
  'admin',
  'ceo',
  'manager',
  'supervisor',
  'cashier',
  'driver',
  'customer'
);

-- Vehicle types for delivery
CREATE TYPE public.vehicle_type AS ENUM (
  'bike',
  'car',
  'truck'
);

-- Delivery status tracking
CREATE TYPE public.delivery_status AS ENUM (
  'pending',
  'assigned',
  'in_transit',
  'delivered',
  'cancelled'
);

-- Driver availability status
CREATE TYPE public.driver_status AS ENUM (
  'available',
  'busy',
  'offline'
);

-- Legacy user role (for profiles table compatibility)
CREATE TYPE public.user_role AS ENUM (
  'admin',
  'manager',
  'editor',
  'viewer',
  'guest'
);


-- ================================================================
-- SECTION 2: CORE TABLES
-- ================================================================

-- User Roles Table (CRITICAL: Separate from profiles for security)
-- This prevents privilege escalation attacks
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  created_by UUID,
  UNIQUE (user_id, role)
);

-- Employees Table
-- user_id is nullable to allow admin pre-registration before employee signup
CREATE TABLE public.employees (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID UNIQUE,
  employee_id TEXT UNIQUE NOT NULL,
  user_code TEXT,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  role employee_role NOT NULL,
  phone TEXT,
  email TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Customer Profiles Table
CREATE TABLE public.customer_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Products Table
CREATE TABLE public.products (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  category product_category NOT NULL,
  price NUMERIC(10,2) NOT NULL,
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  low_stock_threshold INTEGER DEFAULT 10,
  high_stock_threshold INTEGER DEFAULT 100,
  barcode TEXT,
  image_url TEXT,
  shop_name TEXT,
  expiry_date DATE,
  created_by UUID REFERENCES public.employees(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Orders Table
CREATE TABLE public.orders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_name TEXT,
  customer_phone TEXT,
  customer_email TEXT,
  customer_comments TEXT,
  total_amount NUMERIC(10,2) NOT NULL,
  payment_method TEXT,
  status TEXT DEFAULT 'pending',
  needs_delivery BOOLEAN DEFAULT false,
  cashier_id UUID REFERENCES public.employees(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Order Items Table
CREATE TABLE public.order_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id),
  quantity INTEGER NOT NULL,
  unit_price NUMERIC(10,2) NOT NULL,
  total_price NUMERIC(10,2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Drivers Table
CREATE TABLE public.drivers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID REFERENCES public.employees(id) ON DELETE CASCADE,
  license_number TEXT UNIQUE NOT NULL,
  vehicle_type vehicle_type NOT NULL,
  vehicle_plate TEXT NOT NULL,
  status driver_status DEFAULT 'offline',
  current_latitude NUMERIC(10, 8),
  current_longitude NUMERIC(11, 8),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Deliveries Table
CREATE TABLE public.deliveries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  driver_id UUID REFERENCES public.drivers(id),
  destination_address TEXT NOT NULL,
  destination_latitude NUMERIC(10, 8) NOT NULL,
  destination_longitude NUMERIC(11, 8) NOT NULL,
  vehicle_type vehicle_type NOT NULL,
  delivery_fee NUMERIC(10,2) NOT NULL,
  estimated_distance NUMERIC(5,2),
  status delivery_status DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Gallery Images Table
CREATE TABLE public.gallery_images (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Announcements Table
CREATE TABLE public.announcements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  image_url TEXT,
  target_group TEXT NOT NULL DEFAULT 'all',
  is_active BOOLEAN NOT NULL DEFAULT true,
  start_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  end_date TIMESTAMP WITH TIME ZONE,
  created_by UUID REFERENCES public.employees(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Profiles Table (legacy, for general user info)
CREATE TABLE public.profiles (
  id UUID NOT NULL PRIMARY KEY,
  full_name TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  department TEXT,
  role user_role DEFAULT 'viewer',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc', now())
);

-- Roles Table (lookup table)
CREATE TABLE public.roles (
  id SERIAL PRIMARY KEY,
  role_name TEXT NOT NULL UNIQUE
);

-- Permissions Table
CREATE TABLE public.permissions (
  id SERIAL PRIMARY KEY,
  role user_role NOT NULL,
  resource TEXT NOT NULL,
  can_read BOOLEAN DEFAULT false,
  can_create BOOLEAN DEFAULT false,
  can_update BOOLEAN DEFAULT false,
  can_delete BOOLEAN DEFAULT false,
  UNIQUE(role, resource)
);


-- ================================================================
-- SECTION 3: VIEWS
-- ================================================================

-- Customer Profiles Public View (hides sensitive data for non-admins)
CREATE VIEW public.customer_profiles_public
WITH (security_invoker = on) AS
SELECT 
  id,
  user_id,
  full_name,
  CASE 
    WHEN has_any_role(auth.uid(), ARRAY['admin', 'manager', 'ceo']::app_role[]) 
    THEN email 
    ELSE NULL 
  END as email,
  CASE 
    WHEN has_any_role(auth.uid(), ARRAY['admin', 'manager', 'ceo']::app_role[]) 
    THEN phone 
    ELSE NULL 
  END as phone,
  created_at,
  updated_at
FROM public.customer_profiles;


-- ================================================================
-- SECTION 4: FUNCTIONS
-- ================================================================

-- Security Definer function to check if user has a specific role
-- CRITICAL: Prevents RLS recursion by using SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Security Definer function to check if user has any of specified roles
CREATE OR REPLACE FUNCTION public.has_any_role(_user_id uuid, _roles app_role[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = ANY(_roles)
  )
$$;

-- Generate user code based on role (e.g., ADM001, CSH005)
CREATE OR REPLACE FUNCTION public.generate_user_code(role_type employee_role)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  prefix text;
  next_num integer;
  new_code text;
BEGIN
  prefix := CASE role_type
    WHEN 'admin' THEN 'ADM'
    WHEN 'ceo' THEN 'CEO'
    WHEN 'manager' THEN 'MNG'
    WHEN 'supervisor' THEN 'SUP'
    WHEN 'cashier' THEN 'CSH'
    WHEN 'driver' THEN 'DRV'
    ELSE 'EMP'
  END;
  
  SELECT COALESCE(MAX(
    CASE 
      WHEN user_code ~ ('^' || prefix || '[0-9]+$') 
      THEN SUBSTRING(user_code FROM '[0-9]+$')::integer
      ELSE 0
    END
  ), 0) + 1
  INTO next_num
  FROM employees
  WHERE user_code LIKE prefix || '%';
  
  new_code := prefix || LPAD(next_num::text, 3, '0');
  RETURN new_code;
END;
$$;

-- Create employee with auth (for admin to pre-register employees)
CREATE OR REPLACE FUNCTION public.create_employee_with_auth(
  p_first_name text,
  p_last_name text,
  p_email text,
  p_phone text,
  p_role text,
  p_password text DEFAULT 'password123'
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_employee_id text;
  new_user_code text;
  result json;
BEGIN
  new_employee_id := 'EMP' || LPAD((SELECT COALESCE(COUNT(*), 0) + 1 FROM employees)::text, 4, '0');
  new_user_code := generate_user_code(p_role::employee_role);
  
  INSERT INTO employees (
    employee_id,
    user_code,
    first_name,
    last_name,
    role,
    email,
    phone,
    is_active,
    user_id
  ) VALUES (
    new_employee_id,
    new_user_code,
    p_first_name,
    p_last_name,
    p_role::employee_role,
    NULLIF(p_email, ''),
    NULLIF(p_phone, ''),
    true,
    NULL
  );
  
  result := json_build_object(
    'success', true,
    'employee_id', new_employee_id,
    'user_code', new_user_code,
    'message', 'Employee created. They can sign up using their email to link their account.'
  );
  
  RETURN result;
END;
$$;

-- Link employee on signup (trigger function)
CREATE OR REPLACE FUNCTION public.link_employee_on_signup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  emp_role employee_role;
  app_role_value app_role;
BEGIN
  UPDATE employees 
  SET user_id = NEW.id
  WHERE email = NEW.email 
    AND user_id IS NULL
  RETURNING role INTO emp_role;
  
  IF emp_role IS NOT NULL THEN
    app_role_value := emp_role::text::app_role;
    
    INSERT INTO user_roles (user_id, role)
    VALUES (NEW.id, app_role_value)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Handle new user role assignment (creates employee record if needed)
CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_code_val text;
BEGIN
  IF NEW.role != 'customer' THEN
    user_code_val := generate_user_code(NEW.role::text::employee_role);
    
    INSERT INTO public.employees (user_id, employee_id, user_code, first_name, last_name, role, email, phone)
    SELECT 
      NEW.user_id,
      'EMP' || LPAD((SELECT COALESCE(COUNT(*), 0) + 1 FROM employees)::text, 4, '0'),
      user_code_val,
      COALESCE((SELECT raw_user_meta_data->>'first_name' FROM auth.users WHERE id = NEW.user_id), 'New'),
      COALESCE((SELECT raw_user_meta_data->>'last_name' FROM auth.users WHERE id = NEW.user_id), 'Employee'),
      NEW.role::text::employee_role,
      (SELECT email FROM auth.users WHERE id = NEW.user_id),
      (SELECT phone FROM auth.users WHERE id = NEW.user_id)
    WHERE NOT EXISTS (
      SELECT 1 FROM employees WHERE user_id = NEW.user_id
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Get expiring products (within 30 days)
CREATE OR REPLACE FUNCTION public.get_expiring_products()
RETURNS TABLE(id uuid, name text, expiry_date date, days_until_expiry integer)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    id,
    name,
    expiry_date,
    (expiry_date - CURRENT_DATE)::INTEGER as days_until_expiry
  FROM products
  WHERE expiry_date IS NOT NULL
    AND expiry_date <= CURRENT_DATE + INTERVAL '30 days'
    AND expiry_date >= CURRENT_DATE
  ORDER BY expiry_date ASC;
$$;

-- Update updated_at column function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

-- Handle new user (create profile)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, email, phone)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'fullName', NEW.raw_user_meta_data->>'full_name', 'Unknown'),
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'phone', NEW.phone)
    );
    RETURN NEW;
EXCEPTION WHEN OTHERS THEN
    RAISE LOG 'Error creating profile: %', SQLERRM;
    RETURN NEW;
END;
$$;

-- Check user permission function
CREATE OR REPLACE FUNCTION public.check_user_permission(user_id uuid, resource_name text, permission_type text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    user_role_val user_role;
    has_permission BOOLEAN;
BEGIN
    SELECT role INTO user_role_val
    FROM public.profiles
    WHERE id = user_id AND is_active = true;
    
    IF user_role_val IS NULL THEN
        RETURN false;
    END IF;
    
    SELECT 
        CASE permission_type
            WHEN 'read' THEN can_read
            WHEN 'create' THEN can_create
            WHEN 'update' THEN can_update
            WHEN 'delete' THEN can_delete
            ELSE false
        END INTO has_permission
    FROM public.permissions
    WHERE role = user_role_val AND resource = resource_name;
    
    RETURN COALESCE(has_permission, false);
END;
$$;

-- Get user role function
CREATE OR REPLACE FUNCTION public.get_user_role(user_id uuid)
RETURNS user_role
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    role_val user_role;
BEGIN
    SELECT role INTO role_val
    FROM public.profiles
    WHERE id = user_id AND is_active = true;
    
    RETURN role_val;
END;
$$;


-- ================================================================
-- SECTION 5: TRIGGERS
-- ================================================================

-- Link employee when user signs up with matching email
CREATE TRIGGER on_auth_user_created_link_employee
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.link_employee_on_signup();

-- Create employee when role is assigned
CREATE TRIGGER on_user_role_created
  AFTER INSERT ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_role();

-- Create profile when user signs up
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Auto-update timestamps
CREATE TRIGGER update_employees_updated_at
  BEFORE UPDATE ON public.employees
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_drivers_updated_at
  BEFORE UPDATE ON public.drivers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_deliveries_updated_at
  BEFORE UPDATE ON public.deliveries
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_customer_profiles_updated_at
  BEFORE UPDATE ON public.customer_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_gallery_images_updated_at
  BEFORE UPDATE ON public.gallery_images
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_announcements_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


-- ================================================================
-- SECTION 6: ENABLE ROW LEVEL SECURITY
-- ================================================================

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;


-- ================================================================
-- SECTION 7: RLS POLICIES
-- ================================================================

-- ==================== USER_ROLES POLICIES ====================

CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all roles"
ON public.user_roles FOR ALL
USING (has_role(auth.uid(), 'admin'))
WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Logged in users can view roles"
ON public.user_roles FOR SELECT
USING (auth.uid() IS NOT NULL);


-- ==================== EMPLOYEES POLICIES ====================

CREATE POLICY "Employees can view their own profile"
ON public.employees FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Admins, Managers and CEOs can view all employees"
ON public.employees FOR SELECT
USING (has_any_role(auth.uid(), ARRAY['admin', 'manager', 'ceo']::app_role[]));

CREATE POLICY "Admins, Managers and CEOs can modify employees"
ON public.employees FOR ALL
USING (has_any_role(auth.uid(), ARRAY['admin', 'manager', 'ceo']::app_role[]));


-- ==================== CUSTOMER_PROFILES POLICIES ====================

CREATE POLICY "Customers can view own profile"
ON public.customer_profiles FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Customers can insert own profile"
ON public.customer_profiles FOR INSERT
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Customers can update own profile"
ON public.customer_profiles FOR UPDATE
USING (user_id = auth.uid());

CREATE POLICY "Admins, Managers and CEOs can view customer profiles"
ON public.customer_profiles FOR SELECT
USING (has_any_role(auth.uid(), ARRAY['admin', 'manager', 'ceo']::app_role[]));

CREATE POLICY "Admins, Managers and CEOs can modify customer profiles"
ON public.customer_profiles FOR UPDATE
USING (has_any_role(auth.uid(), ARRAY['admin', 'manager', 'ceo']::app_role[]));


-- ==================== PRODUCTS POLICIES ====================

CREATE POLICY "Anyone can view products"
ON public.products FOR SELECT
USING (true);

CREATE POLICY "Employees can insert products"
ON public.products FOR INSERT
WITH CHECK (has_any_role(auth.uid(), ARRAY['admin', 'ceo', 'manager', 'supervisor', 'cashier']::app_role[]));

CREATE POLICY "Employees can update products"
ON public.products FOR UPDATE
USING (has_any_role(auth.uid(), ARRAY['admin', 'ceo', 'manager', 'supervisor']::app_role[]));

CREATE POLICY "Employees can delete products"
ON public.products FOR DELETE
USING (has_any_role(auth.uid(), ARRAY['admin', 'ceo', 'manager', 'supervisor']::app_role[]));


-- ==================== ORDERS POLICIES ====================

CREATE POLICY "All employees can view orders"
ON public.orders FOR SELECT
USING (EXISTS (SELECT 1 FROM employees WHERE user_id = auth.uid()));

CREATE POLICY "Employees can create orders"
ON public.orders FOR INSERT
WITH CHECK (EXISTS (SELECT 1 FROM employees WHERE user_id = auth.uid()));

CREATE POLICY "Managers, Supervisors and CEOs can update orders"
ON public.orders FOR UPDATE
USING (EXISTS (
  SELECT 1 FROM employees
  WHERE user_id = auth.uid()
  AND role IN ('manager', 'ceo', 'supervisor')
));

CREATE POLICY "Managers and CEOs can delete orders"
ON public.orders FOR DELETE
USING (EXISTS (
  SELECT 1 FROM employees
  WHERE user_id = auth.uid()
  AND role IN ('manager', 'ceo')
));


-- ==================== ORDER_ITEMS POLICIES ====================

CREATE POLICY "Employees can manage order items"
ON public.order_items FOR ALL
USING (EXISTS (SELECT 1 FROM employees WHERE user_id = auth.uid()));


-- ==================== DRIVERS POLICIES ====================

CREATE POLICY "Employees can view available drivers"
ON public.drivers FOR SELECT
USING (EXISTS (SELECT 1 FROM employees WHERE user_id = auth.uid()));

CREATE POLICY "Drivers can view and update their own status"
ON public.drivers FOR ALL
USING (EXISTS (
  SELECT 1 FROM employees
  WHERE user_id = auth.uid()
  AND id = drivers.employee_id
));


-- ==================== DELIVERIES POLICIES ====================

CREATE POLICY "Employees can view deliveries"
ON public.deliveries FOR SELECT
USING (EXISTS (SELECT 1 FROM employees WHERE user_id = auth.uid()));

CREATE POLICY "Employees can create deliveries"
ON public.deliveries FOR INSERT
WITH CHECK (EXISTS (
  SELECT 1 FROM employees
  WHERE user_id = auth.uid()
  AND role IN ('cashier', 'supervisor', 'manager', 'ceo')
));

CREATE POLICY "Drivers can update their deliveries"
ON public.deliveries FOR UPDATE
USING (EXISTS (
  SELECT 1 FROM drivers d
  JOIN employees e ON d.employee_id = e.id
  WHERE e.user_id = auth.uid()
  AND d.id = deliveries.driver_id
));


-- ==================== GALLERY_IMAGES POLICIES ====================

CREATE POLICY "Gallery images are viewable by everyone"
ON public.gallery_images FOR SELECT
USING (is_active = true);

CREATE POLICY "Managers can manage gallery images"
ON public.gallery_images FOR ALL
USING (EXISTS (
  SELECT 1 FROM employees
  WHERE user_id = auth.uid()
  AND role IN ('manager', 'ceo')
));


-- ==================== ANNOUNCEMENTS POLICIES ====================

CREATE POLICY "Active announcements are viewable by everyone"
ON public.announcements FOR SELECT
USING (
  is_active = true 
  AND start_date <= now() 
  AND (end_date IS NULL OR end_date >= now())
);

CREATE POLICY "Managers can manage announcements"
ON public.announcements FOR ALL
USING (EXISTS (
  SELECT 1 FROM employees
  WHERE user_id = auth.uid()
  AND role IN ('manager', 'ceo')
));


-- ==================== PROFILES POLICIES ====================

CREATE POLICY "Users can view own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles"
ON public.profiles FOR SELECT
USING (EXISTS (
  SELECT 1 FROM profiles p
  WHERE p.id = auth.uid() AND p.role = 'admin'
));

CREATE POLICY "Admins can modify profiles"
ON public.profiles FOR ALL
USING (EXISTS (
  SELECT 1 FROM profiles p
  WHERE p.id = auth.uid() AND p.role = 'admin'
));


-- ==================== PERMISSIONS POLICIES ====================

CREATE POLICY "Authenticated users can view permissions"
ON public.permissions FOR SELECT
USING (auth.role() = 'authenticated');


-- ================================================================
-- SECTION 8: STORAGE BUCKETS
-- ================================================================

-- Create product-images bucket (public)
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for product-images
CREATE POLICY "Anyone can view product images"
ON storage.objects FOR SELECT
USING (bucket_id = 'product-images');

CREATE POLICY "Employees can upload product images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'product-images' 
  AND EXISTS (SELECT 1 FROM public.employees WHERE user_id = auth.uid())
);

CREATE POLICY "Employees can update product images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'product-images' 
  AND EXISTS (SELECT 1 FROM public.employees WHERE user_id = auth.uid())
);

CREATE POLICY "Employees can delete product images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'product-images' 
  AND EXISTS (SELECT 1 FROM public.employees WHERE user_id = auth.uid())
);


-- ================================================================
-- SECTION 9: SEED DATA
-- ================================================================

-- Insert default roles
INSERT INTO public.roles (role_name) VALUES 
  ('admin'),
  ('ceo'),
  ('manager'),
  ('supervisor'),
  ('cashier'),
  ('driver'),
  ('customer')
ON CONFLICT (role_name) DO NOTHING;

-- Insert default permissions
INSERT INTO public.permissions (role, resource, can_read, can_create, can_update, can_delete) VALUES
  ('admin', 'products', true, true, true, true),
  ('admin', 'orders', true, true, true, true),
  ('admin', 'employees', true, true, true, true),
  ('admin', 'customers', true, true, true, true),
  ('manager', 'products', true, true, true, true),
  ('manager', 'orders', true, true, true, false),
  ('manager', 'employees', true, true, true, false),
  ('manager', 'customers', true, true, true, false),
  ('editor', 'products', true, true, true, false),
  ('editor', 'orders', true, true, true, false),
  ('viewer', 'products', true, false, false, false),
  ('viewer', 'orders', true, false, false, false),
  ('guest', 'products', true, false, false, false)
ON CONFLICT (role, resource) DO NOTHING;


-- ================================================================
-- SECTION 10: CREATE INITIAL ADMIN USER
-- ================================================================
-- After running this script, create your admin user through Supabase Auth UI
-- Then run the following to assign admin role:
-- 
-- INSERT INTO public.user_roles (user_id, role)
-- VALUES ('<your-admin-user-id>', 'admin');
--
-- Or create an employee record first:
-- SELECT create_employee_with_auth('Admin', 'User', 'admin@yourcompany.com', '+1234567890', 'admin');


-- ================================================================
-- END OF SETUP SCRIPT
-- ================================================================
