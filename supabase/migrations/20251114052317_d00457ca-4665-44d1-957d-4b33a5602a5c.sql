-- Create customer profiles table
CREATE TABLE IF NOT EXISTS public.customer_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  full_name text NOT NULL,
  phone text,
  email text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

-- Enable RLS on customer profiles
ALTER TABLE public.customer_profiles ENABLE ROW LEVEL SECURITY;

-- Customers can view and update their own profile
CREATE POLICY "Customers can view own profile"
  ON public.customer_profiles
  FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Customers can update own profile"
  ON public.customer_profiles
  FOR UPDATE
  USING (user_id = auth.uid());

CREATE POLICY "Customers can insert own profile"
  ON public.customer_profiles
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- Employees can view customer profiles
CREATE POLICY "Employees can view customer profiles"
  ON public.customer_profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM employees WHERE user_id = auth.uid()
    )
  );

-- Add user_code column to employees table if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='employees' AND column_name='user_code') THEN
    ALTER TABLE public.employees ADD COLUMN user_code text UNIQUE;
  END IF;
END $$;

-- Function to generate user code based on role
CREATE OR REPLACE FUNCTION generate_user_code(role_type employee_role)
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
  -- Set prefix based on role
  prefix := CASE role_type
    WHEN 'ceo' THEN 'CEO'
    WHEN 'manager' THEN 'MNG'
    WHEN 'supervisor' THEN 'SUP'
    WHEN 'cashier' THEN 'CSH'
    WHEN 'driver' THEN 'DRV'
    ELSE 'EMP'
  END;
  
  -- Get the next number for this role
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
  
  -- Generate the code with zero padding
  new_code := prefix || LPAD(next_num::text, 3, '0');
  
  RETURN new_code;
END;
$$;

-- Update the employee creation trigger to generate user codes
CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  user_code_val text;
BEGIN
  -- If this is not a customer role and no employee record exists, create one
  IF NEW.role != 'customer' THEN
    -- Generate user code based on role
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

-- Create trigger for customer profile creation
CREATE OR REPLACE FUNCTION public.handle_new_customer()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- If user has customer role, create customer profile
  IF EXISTS (SELECT 1 FROM user_roles WHERE user_id = NEW.user_id AND role = 'customer') THEN
    INSERT INTO public.customer_profiles (user_id, full_name, email, phone)
    VALUES (
      NEW.user_id,
      COALESCE(NEW.raw_user_meta_data->>'full_name', 'Customer'),
      NEW.email,
      NEW.phone
    )
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger on auth.users for customer profile creation
DROP TRIGGER IF EXISTS on_customer_created ON auth.users;
CREATE TRIGGER on_customer_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_customer();

-- Add trigger for updated_at on customer_profiles
DROP TRIGGER IF EXISTS update_customer_profiles_updated_at ON customer_profiles;
CREATE TRIGGER update_customer_profiles_updated_at
  BEFORE UPDATE ON customer_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Update existing employees to have user codes (if they don't have one)
DO $$
DECLARE
  emp_record RECORD;
BEGIN
  FOR emp_record IN 
    SELECT id, role FROM employees WHERE user_code IS NULL
  LOOP
    UPDATE employees 
    SET user_code = generate_user_code(emp_record.role)
    WHERE id = emp_record.id;
  END LOOP;
END $$;