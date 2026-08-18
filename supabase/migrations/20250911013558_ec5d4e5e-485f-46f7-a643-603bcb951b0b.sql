-- Add gallery images table for mall services
CREATE TABLE public.gallery_images (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.gallery_images ENABLE ROW LEVEL SECURITY;

-- Create policies for gallery images
CREATE POLICY "Gallery images are viewable by everyone" 
ON public.gallery_images 
FOR SELECT 
USING (is_active = true);

CREATE POLICY "Only managers can manage gallery images" 
ON public.gallery_images 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM employees 
  WHERE user_id = auth.uid() 
  AND role IN ('manager', 'ceo')
));

-- Add ads and announcements table
CREATE TABLE public.announcements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  image_url TEXT,
  target_group TEXT NOT NULL DEFAULT 'all', -- 'all', 'customers', 'employees', 'drivers'
  is_active BOOLEAN NOT NULL DEFAULT true,
  start_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  end_date TIMESTAMP WITH TIME ZONE,
  created_by UUID REFERENCES employees(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

-- Create policies for announcements
CREATE POLICY "Active announcements are viewable by everyone" 
ON public.announcements 
FOR SELECT 
USING (is_active = true AND start_date <= now() AND (end_date IS NULL OR end_date >= now()));

CREATE POLICY "Only managers can manage announcements" 
ON public.announcements 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM employees 
  WHERE user_id = auth.uid() 
  AND role IN ('manager', 'ceo')
));

-- Add triggers for timestamp updates
CREATE TRIGGER update_gallery_images_updated_at
BEFORE UPDATE ON public.gallery_images
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_announcements_updated_at
BEFORE UPDATE ON public.announcements
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert sample employees with auth users (you'll need to create these users in Supabase Auth)
-- CEO
INSERT INTO public.employees (id, employee_id, first_name, last_name, role, email, phone, user_id, is_active) VALUES 
('550e8400-e29b-41d4-a716-446655440001', 'EMP001', 'Kwame', 'Asante', 'ceo', 'kwame.asante@drgracemail.com', '+233244123456', '550e8400-e29b-41d4-a716-446655440001', true);

-- Manager
INSERT INTO public.employees (id, employee_id, first_name, last_name, role, email, phone, user_id, is_active) VALUES 
('550e8400-e29b-41d4-a716-446655440002', 'EMP002', 'Ama', 'Mensah', 'manager', 'ama.mensah@drgracemail.com', '+233244123457', '550e8400-e29b-41d4-a716-446655440002', true);

-- Supervisor
INSERT INTO public.employees (id, employee_id, first_name, last_name, role, email, phone, user_id, is_active) VALUES 
('550e8400-e29b-41d4-a716-446655440003', 'EMP003', 'Kofi', 'Boateng', 'supervisor', 'kofi.boateng@drgracemail.com', '+233244123458', '550e8400-e29b-41d4-a716-446655440003', true);

-- Cashiers
INSERT INTO public.employees (id, employee_id, first_name, last_name, role, email, phone, user_id, is_active) VALUES 
('550e8400-e29b-41d4-a716-446655440004', 'EMP004', 'Akosua', 'Darko', 'cashier', 'akosua.darko@drgracemail.com', '+233244123459', '550e8400-e29b-41d4-a716-446655440004', true),
('550e8400-e29b-41d4-a716-446655440005', 'EMP005', 'Yaw', 'Oppong', 'cashier', 'yaw.oppong@drgracemail.com', '+233244123460', '550e8400-e29b-41d4-a716-446655440005', true);

-- Drivers
INSERT INTO public.drivers (id, employee_id, license_number, vehicle_type, vehicle_plate, status) VALUES 
('660e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440006', 'DL123456789', 'motorbike', 'GW-2024-A', 'available'),
('660e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440007', 'DL987654321', 'car', 'GW-2024-B', 'available'),
('660e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440008', 'DL456789123', 'truck', 'GW-2024-C', 'available');

-- Driver employees
INSERT INTO public.employees (id, employee_id, first_name, last_name, role, email, phone, user_id, is_active) VALUES 
('550e8400-e29b-41d4-a716-446655440006', 'EMP006', 'Kwabena', 'Asiedu', 'driver', 'kwabena.asiedu@drgracemail.com', '+233244123461', '550e8400-e29b-41d4-a716-446655440006', true),
('550e8400-e29b-41d4-a716-446655440007', 'EMP007', 'Efua', 'Amoah', 'driver', 'efua.amoah@drgracemail.com', '+233244123462', '550e8400-e29b-41d4-a716-446655440007', true),
('550e8400-e29b-41d4-a716-446655440008', 'EMP008', 'Kweku', 'Gyasi', 'driver', 'kweku.gyasi@drgracemail.com', '+233244123463', '550e8400-e29b-41d4-a716-446655440008', true);

-- Sample products with Ghana context
INSERT INTO public.products (name, description, category, price, stock_quantity, barcode, shop_name, image_url) VALUES 
('Kente Cloth', 'Traditional Ghanaian woven cloth', 'clothing', 250.00, 15, '7701234567890', 'Ghana Heritage Store', '/api/placeholder/300/200'),
('Gari (1kg)', 'Premium quality cassava flakes', 'food', 8.50, 100, '7701234567891', 'Tropical Foods', '/api/placeholder/300/200'),
('Shea Butter (250ml)', 'Pure organic shea butter from Northern Ghana', 'cosmetics', 35.00, 50, '7701234567892', 'Natural Beauty', '/api/placeholder/300/200'),
('Waakye Leaves', 'Dried millet leaves for traditional cooking', 'food', 5.00, 75, '7701234567893', 'Tropical Foods', '/api/placeholder/300/200'),
('Adinkra T-Shirt', 'Cotton t-shirt with traditional Adinkra symbols', 'clothing', 45.00, 30, '7701234567894', 'Ghana Heritage Store', '/api/placeholder/300/200'),
('Palm Oil (1L)', 'Fresh red palm oil', 'food', 15.00, 60, '7701234567895', 'Tropical Foods', '/api/placeholder/300/200'),
('African Black Soap', 'Traditional Ghanaian black soap', 'cosmetics', 12.00, 80, '7701234567896', 'Natural Beauty', '/api/placeholder/300/200'),
('Banku Mix (1kg)', 'Fermented corn and cassava dough mix', 'food', 6.50, 90, '7701234567897', 'Tropical Foods', '/api/placeholder/300/200'),
('Dashiki Shirt', 'Traditional African print shirt', 'clothing', 55.00, 20, '7701234567898', 'Ghana Heritage Store', '/api/placeholder/300/200'),
('Cocoa Butter Lotion', 'Moisturizing lotion with Ghana cocoa butter', 'cosmetics', 28.00, 45, '7701234567899', 'Natural Beauty', '/api/placeholder/300/200'),
('Plantain Chips', 'Crispy fried plantain chips', 'food', 4.50, 120, '7701234568000', 'Snack Corner', '/api/placeholder/300/200'),
('Kola Nuts', 'Traditional ceremonial kola nuts', 'food', 18.00, 25, '7701234568001', 'Traditional Herbs', '/api/placeholder/300/200');

-- Sample gallery images
INSERT INTO public.gallery_images (title, description, image_url, category) VALUES 
('Dr. Grace Mall Exterior', 'Beautiful exterior view of Dr. Grace Mall in Essikado', '/api/placeholder/800/600', 'building'),
('Shopping Plaza', 'Main shopping area with modern facilities', '/api/placeholder/800/600', 'interior'),
('Food Court', 'Spacious food court serving local and international cuisines', '/api/placeholder/800/600', 'dining'),
('Traditional Market Section', 'Authentic Ghanaian market experience', '/api/placeholder/800/600', 'market'),
('Customer Service Center', 'Dedicated customer service area', '/api/placeholder/800/600', 'services'),
('Parking Facility', 'Ample parking space for all visitors', '/api/placeholder/800/600', 'facilities');

-- Sample announcements
INSERT INTO public.announcements (title, content, target_group, image_url, created_by, end_date) VALUES 
('Grand Opening Celebration', 'Join us for the grand opening of Dr. Grace Mall with exciting offers and cultural performances!', 'all', '/api/placeholder/600/400', '550e8400-e29b-41d4-a716-446655440001', '2024-12-31 23:59:59'),
('Employee Training Program', 'Mandatory training session for all staff members on customer service excellence.', 'employees', '/api/placeholder/600/400', '550e8400-e29b-41d4-a716-446655440002', '2024-11-30 23:59:59'),
('Free Delivery Weekend', 'Enjoy free delivery services within Sekondi-Takoradi Metropolitan area this weekend!', 'customers', '/api/placeholder/600/400', '550e8400-e29b-41d4-a716-446655440001', '2024-10-15 23:59:59');