-- Fix RLS policies to include admin role for employees table
DROP POLICY IF EXISTS "Managers and CEOs can view all employees" ON public.employees;
DROP POLICY IF EXISTS "Only managers and CEOs can modify employees" ON public.employees;

CREATE POLICY "Admins, Managers and CEOs can view all employees" 
ON public.employees 
FOR SELECT 
USING (
  has_any_role(auth.uid(), ARRAY['admin', 'manager', 'ceo']::app_role[])
);

CREATE POLICY "Admins, Managers and CEOs can modify employees" 
ON public.employees 
FOR ALL 
USING (
  has_any_role(auth.uid(), ARRAY['admin', 'manager', 'ceo']::app_role[])
);

-- Fix RLS policies for customer_profiles table
DROP POLICY IF EXISTS "Managers and CEOs can view customer profiles" ON public.customer_profiles;

CREATE POLICY "Admins, Managers and CEOs can view customer profiles" 
ON public.customer_profiles 
FOR SELECT 
USING (
  has_any_role(auth.uid(), ARRAY['admin', 'manager', 'ceo']::app_role[])
);

CREATE POLICY "Admins, Managers and CEOs can modify customer profiles" 
ON public.customer_profiles 
FOR UPDATE 
USING (
  has_any_role(auth.uid(), ARRAY['admin', 'manager', 'ceo']::app_role[])
);

-- Create customer_profiles_public view to hide sensitive contact info from non-admin users
-- First drop if exists
DROP VIEW IF EXISTS public.customer_profiles_public;

-- Create view that hides email/phone for non-admins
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