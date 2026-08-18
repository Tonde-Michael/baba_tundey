-- Create proper storage policies for product images

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Employees can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Product images are publicly accessible" ON storage.objects;

-- Allow employees to upload product images to the product-images bucket
CREATE POLICY "Employees can upload product images" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'product-images' 
  AND EXISTS (
    SELECT 1 FROM employees 
    WHERE employees.user_id = auth.uid()
  )
);

-- Allow employees to update product images
CREATE POLICY "Employees can update product images" 
ON storage.objects 
FOR UPDATE 
USING (
  bucket_id = 'product-images' 
  AND EXISTS (
    SELECT 1 FROM employees 
    WHERE employees.user_id = auth.uid()
  )
);

-- Allow public access to view product images
CREATE POLICY "Product images are publicly accessible" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'product-images');

-- Allow employees to delete product images if needed
CREATE POLICY "Employees can delete product images" 
ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'product-images' 
  AND EXISTS (
    SELECT 1 FROM employees 
    WHERE employees.user_id = auth.uid()
  )
);