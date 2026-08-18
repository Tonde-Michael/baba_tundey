-- Add product management columns
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS expiry_date DATE,
ADD COLUMN IF NOT EXISTS low_stock_threshold INTEGER DEFAULT 10,
ADD COLUMN IF NOT EXISTS high_stock_threshold INTEGER DEFAULT 100;

-- Create index for expiry date queries
CREATE INDEX IF NOT EXISTS idx_products_expiry ON products(expiry_date) WHERE expiry_date IS NOT NULL;

-- Function to get products expiring soon (within 30 days)
CREATE OR REPLACE FUNCTION get_expiring_products()
RETURNS TABLE (
  id UUID,
  name TEXT,
  expiry_date DATE,
  days_until_expiry INTEGER
)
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

-- Update customer_profiles RLS to be more restrictive for employees
DROP POLICY IF EXISTS "Employees can view customer profiles" ON customer_profiles;

CREATE POLICY "Managers and CEOs can view customer profiles"
ON customer_profiles
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM employees 
    WHERE employees.user_id = auth.uid() 
    AND employees.role IN ('manager', 'ceo')
  )
);

-- Restrict orders access by role
DROP POLICY IF EXISTS "Employees can manage orders" ON orders;

CREATE POLICY "Cashiers can create orders"
ON orders
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM employees 
    WHERE employees.user_id = auth.uid()
  )
);

CREATE POLICY "All employees can view orders"
ON orders
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM employees 
    WHERE employees.user_id = auth.uid()
  )
);

CREATE POLICY "Managers and CEOs can update orders"
ON orders
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM employees 
    WHERE employees.user_id = auth.uid() 
    AND employees.role IN ('manager', 'ceo', 'supervisor')
  )
);

CREATE POLICY "Managers and CEOs can delete orders"
ON orders
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM employees 
    WHERE employees.user_id = auth.uid() 
    AND employees.role IN ('manager', 'ceo')
  )
);