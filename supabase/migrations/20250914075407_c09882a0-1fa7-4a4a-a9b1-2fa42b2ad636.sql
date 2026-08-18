-- Make barcode field optional for products
ALTER TABLE public.products 
ALTER COLUMN barcode DROP NOT NULL;