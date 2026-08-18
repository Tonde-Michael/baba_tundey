-- Add 'admin' to employee_role enum if not exists
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'admin' AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'employee_role')) THEN
        ALTER TYPE employee_role ADD VALUE 'admin';
    END IF;
END $$;

-- Update generate_user_code function to handle 'admin' role
CREATE OR REPLACE FUNCTION public.generate_user_code(role_type employee_role)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  prefix text;
  next_num integer;
  new_code text;
BEGIN
  -- Set prefix based on role
  prefix := CASE role_type
    WHEN 'admin' THEN 'ADM'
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
$function$;

-- Create a function to create employee with auth user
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
AS $function$
DECLARE
  new_user_id uuid;
  new_employee_id text;
  new_user_code text;
  result json;
BEGIN
  -- Generate employee_id and user_code
  new_employee_id := 'EMP' || LPAD((SELECT COALESCE(COUNT(*), 0) + 1 FROM employees)::text, 4, '0');
  new_user_code := generate_user_code(p_role::employee_role);
  
  -- Insert employee record without user_id first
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
    'message', 'Employee created. They can now sign up using their email to link their account.'
  );
  
  RETURN result;
END;
$function$;