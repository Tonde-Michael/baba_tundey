-- Ensure product-images bucket exists and is public
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Drop existing storage policies to recreate them
DROP POLICY IF EXISTS "Anyone can view product images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Employees can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Employees can update product images" ON storage.objects;
DROP POLICY IF EXISTS "Employees can delete product images" ON storage.objects;

-- Create storage policies for product-images bucket
CREATE POLICY "Anyone can view product images"
ON storage.objects FOR SELECT
USING (bucket_id = 'product-images');

CREATE POLICY "Authenticated users can upload product images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'product-images');

CREATE POLICY "Employees can update product images"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'product-images' AND
  public.has_any_role(auth.uid(), ARRAY['admin', 'ceo', 'manager', 'supervisor']::app_role[])
);

CREATE POLICY "Employees can delete product images"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'product-images' AND
  public.has_any_role(auth.uid(), ARRAY['admin', 'ceo', 'manager', 'supervisor']::app_role[])
);

-- Drop conflicting RLS policies on products table
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON products;
DROP POLICY IF EXISTS "Only employees can modify products" ON products;
DROP POLICY IF EXISTS "Allow select for all" ON products;

-- Create clear RLS policies for products table using new role system
CREATE POLICY "Anyone can view products"
ON products FOR SELECT
USING (true);

CREATE POLICY "Employees can insert products"
ON products FOR INSERT
TO authenticated
WITH CHECK (
  public.has_any_role(auth.uid(), ARRAY['admin', 'ceo', 'manager', 'supervisor', 'cashier']::app_role[])
);

CREATE POLICY "Employees can update products"
ON products FOR UPDATE
TO authenticated
USING (
  public.has_any_role(auth.uid(), ARRAY['admin', 'ceo', 'manager', 'supervisor']::app_role[])
);

CREATE POLICY "Employees can delete products"
ON products FOR DELETE
TO authenticated
USING (
  public.has_any_role(auth.uid(), ARRAY['admin', 'ceo', 'manager', 'supervisor']::app_role[])
);