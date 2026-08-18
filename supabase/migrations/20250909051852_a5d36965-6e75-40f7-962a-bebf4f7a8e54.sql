-- Create enum types for better data organization
CREATE TYPE public.product_category as enum (
  'electronics', 'clothing', 'food_beverages', 'home_garden', 
  'health_beauty', 'sports_outdoors', 'books_media', 'toys_games', 'other'
);

CREATE TYPE public.employee_role as enum ('cashier', 'supervisor', 'manager', 'ceo', 'driver');

CREATE TYPE public.vehicle_type as enum ('bike', 'car', 'truck');

CREATE TYPE public.delivery_status as enum ('pending', 'assigned', 'in_transit', 'delivered', 'cancelled');

CREATE TYPE public.driver_status as enum ('available', 'busy', 'offline');

-- Create products table with comprehensive product information
CREATE TABLE public.products (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  category product_category NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  barcode TEXT UNIQUE NOT NULL,
  image_url TEXT,
  shop_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create employees table with access levels
CREATE TABLE public.employees (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL UNIQUE,
  employee_id TEXT UNIQUE NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  role employee_role NOT NULL,
  phone TEXT,
  email TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create drivers table for delivery management
CREATE TABLE public.drivers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID REFERENCES public.employees(id) ON DELETE CASCADE,
  license_number TEXT UNIQUE NOT NULL,
  vehicle_type vehicle_type NOT NULL,
  vehicle_plate TEXT NOT NULL,
  status driver_status DEFAULT 'offline',
  current_latitude DECIMAL(10, 8),
  current_longitude DECIMAL(11, 8),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create orders table
CREATE TABLE public.orders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_name TEXT,
  customer_phone TEXT,
  total_amount DECIMAL(10,2) NOT NULL,
  payment_method TEXT,
  cashier_id UUID REFERENCES public.employees(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create order items table
CREATE TABLE public.order_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id),
  quantity INTEGER NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  total_price DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create deliveries table
CREATE TABLE public.deliveries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  driver_id UUID REFERENCES public.drivers(id),
  destination_address TEXT NOT NULL,
  destination_latitude DECIMAL(10, 8) NOT NULL,
  destination_longitude DECIMAL(11, 8) NOT NULL,
  vehicle_type vehicle_type NOT NULL,
  delivery_fee DECIMAL(10,2) NOT NULL,
  estimated_distance DECIMAL(5,2),
  status delivery_status DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliveries ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for products (public read access for customer view)
CREATE POLICY "Products are viewable by everyone" 
ON public.products FOR SELECT USING (true);

CREATE POLICY "Only employees can modify products" 
ON public.products FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.employees 
    WHERE user_id = auth.uid() AND role IN ('manager', 'ceo', 'supervisor')
  )
);

-- Create RLS policies for employees
CREATE POLICY "Employees can view their own profile" 
ON public.employees FOR SELECT 
USING (user_id = auth.uid());

CREATE POLICY "Managers and CEOs can view all employees" 
ON public.employees FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.employees 
    WHERE user_id = auth.uid() AND role IN ('manager', 'ceo')
  )
);

CREATE POLICY "Only managers and CEOs can modify employees" 
ON public.employees FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.employees 
    WHERE user_id = auth.uid() AND role IN ('manager', 'ceo')
  )
);

-- Create RLS policies for drivers
CREATE POLICY "Drivers can view and update their own status" 
ON public.drivers FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.employees 
    WHERE user_id = auth.uid() AND id = drivers.employee_id
  )
);

CREATE POLICY "Employees can view available drivers" 
ON public.drivers FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.employees 
    WHERE user_id = auth.uid()
  )
);

-- Create RLS policies for orders
CREATE POLICY "Employees can manage orders" 
ON public.orders FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.employees 
    WHERE user_id = auth.uid()
  )
);

-- Create RLS policies for order items
CREATE POLICY "Employees can manage order items" 
ON public.order_items FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.employees 
    WHERE user_id = auth.uid()
  )
);

-- Create RLS policies for deliveries
CREATE POLICY "Employees and drivers can view deliveries" 
ON public.deliveries FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.employees 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Employees can create deliveries" 
ON public.deliveries FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.employees 
    WHERE user_id = auth.uid() AND role IN ('cashier', 'supervisor', 'manager', 'ceo')
  )
);

CREATE POLICY "Drivers can update their deliveries" 
ON public.deliveries FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM public.drivers d
    JOIN public.employees e ON d.employee_id = e.id
    WHERE e.user_id = auth.uid() AND d.id = deliveries.driver_id
  )
);

-- Create storage bucket for product images
INSERT INTO storage.buckets (id, name, public) VALUES ('product-images', 'product-images', true);

-- Create storage policies
CREATE POLICY "Product images are publicly accessible" 
ON storage.objects FOR SELECT USING (bucket_id = 'product-images');

CREATE POLICY "Employees can upload product images" 
ON storage.objects FOR INSERT 
WITH CHECK (
  bucket_id = 'product-images' AND
  EXISTS (
    SELECT 1 FROM public.employees 
    WHERE user_id = auth.uid() AND role IN ('manager', 'ceo', 'supervisor')
  )
);

-- Create functions for updating timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_products_updated_at
    BEFORE UPDATE ON public.products
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_employees_updated_at
    BEFORE UPDATE ON public.employees
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_drivers_updated_at
    BEFORE UPDATE ON public.drivers
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_orders_updated_at
    BEFORE UPDATE ON public.orders
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_deliveries_updated_at
    BEFORE UPDATE ON public.deliveries
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Insert sample data
INSERT INTO public.products (name, description, category, price, stock_quantity, barcode, shop_name) VALUES
('Samsung Galaxy S23', 'Latest smartphone with advanced camera', 'electronics', 999.99, 25, '8801234567890', 'TechWorld'),
('Nike Air Max', 'Premium running shoes', 'clothing', 149.99, 40, '8801234567891', 'SportZone'),
('Organic Coffee Beans', 'Premium arabica coffee', 'food_beverages', 24.99, 100, '8801234567892', 'Fresh Market'),
('Wireless Headphones', 'Bluetooth noise-canceling headphones', 'electronics', 299.99, 15, '8801234567893', 'TechWorld'),
('Winter Jacket', 'Warm waterproof jacket', 'clothing', 89.99, 30, '8801234567894', 'Fashion Hub'),
('Protein Powder', 'Whey protein supplement', 'health_beauty', 49.99, 50, '8801234567895', 'Health Store'),
('Gaming Laptop', 'High-performance gaming laptop', 'electronics', 1299.99, 8, '8801234567896', 'TechWorld'),
('Yoga Mat', 'Non-slip exercise mat', 'sports_outdoors', 29.99, 35, '8801234567897', 'FitGear'),
('Kitchen Blender', 'High-speed blender for smoothies', 'home_garden', 79.99, 20, '8801234567898', 'HomeEssentials'),
('Board Game Set', 'Family entertainment board games', 'toys_games', 39.99, 25, '8801234567899', 'GameCenter');