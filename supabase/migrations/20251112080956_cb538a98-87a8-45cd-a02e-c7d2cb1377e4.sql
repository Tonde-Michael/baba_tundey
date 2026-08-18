-- Create app_role enum with all system roles
CREATE TYPE public.app_role AS ENUM ('admin', 'ceo', 'manager', 'supervisor', 'cashier', 'driver', 'customer');

-- Create user_roles table for secure role management
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    created_by UUID REFERENCES auth.users(id),
    UNIQUE (user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles (prevents infinite recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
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

-- Create function to check if user has any of multiple roles
CREATE OR REPLACE FUNCTION public.has_any_role(_user_id UUID, _roles app_role[])
RETURNS BOOLEAN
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

-- RLS Policies for user_roles
CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Admins can view all roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage all roles"
ON public.user_roles
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Create function to automatically create employee record when user role is assigned
CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- If this is not a customer role and no employee record exists, create one
  IF NEW.role != 'customer' THEN
    INSERT INTO public.employees (user_id, employee_id, first_name, last_name, role, email)
    SELECT 
      NEW.user_id,
      'EMP' || LPAD((SELECT COALESCE(COUNT(*), 0) + 1 FROM employees)::text, 4, '0'),
      COALESCE((SELECT raw_user_meta_data->>'first_name' FROM auth.users WHERE id = NEW.user_id), 'New'),
      COALESCE((SELECT raw_user_meta_data->>'last_name' FROM auth.users WHERE id = NEW.user_id), 'Employee'),
      NEW.role::text::employee_role,
      (SELECT email FROM auth.users WHERE id = NEW.user_id)
    WHERE NOT EXISTS (
      SELECT 1 FROM employees WHERE user_id = NEW.user_id
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger to auto-create employee records
CREATE TRIGGER on_user_role_created
  AFTER INSERT ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_role();

-- Insert first admin user (update the user_id after you sign up)
-- To use this: 
-- 1. Sign up at /auth
-- 2. Get your user_id from auth.users table
-- 3. Run: INSERT INTO user_roles (user_id, role) VALUES ('your-user-id-here', 'admin');

COMMENT ON TABLE public.user_roles IS 'Secure role management table. Roles should only be assigned here, never stored directly on user profiles.';
COMMENT ON FUNCTION public.has_role IS 'Security definer function to check user roles without RLS recursion';
COMMENT ON FUNCTION public.has_any_role IS 'Check if user has any of the specified roles';