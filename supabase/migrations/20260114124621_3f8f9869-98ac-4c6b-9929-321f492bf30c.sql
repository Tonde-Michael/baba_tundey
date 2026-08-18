-- Make user_id nullable to allow employee pre-registration
ALTER TABLE employees ALTER COLUMN user_id DROP NOT NULL;

-- Also ensure the create_employee_with_auth function also adds the role to user_roles when employee signs up
-- Update the link_employee_on_signup trigger to also add user_roles
CREATE OR REPLACE FUNCTION link_employee_on_signup()
RETURNS TRIGGER AS $$
DECLARE
  emp_role employee_role;
  app_role_value app_role;
BEGIN
  -- Find matching employee by email and link them
  UPDATE employees 
  SET user_id = NEW.id
  WHERE email = NEW.email 
    AND user_id IS NULL
  RETURNING role INTO emp_role;
  
  -- If an employee was linked, also add to user_roles
  IF emp_role IS NOT NULL THEN
    -- Map employee_role to app_role (they use the same values)
    app_role_value := emp_role::text::app_role;
    
    INSERT INTO user_roles (user_id, role)
    VALUES (NEW.id, app_role_value)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;