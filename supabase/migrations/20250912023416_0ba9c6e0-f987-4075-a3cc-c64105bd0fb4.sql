-- Make user_id nullable so we can create employees before auth users
ALTER TABLE public.employees ALTER COLUMN user_id DROP NOT NULL;

-- Insert sample employees for different roles
INSERT INTO public.employees (employee_id, first_name, last_name, role, email, phone) VALUES
('EMP001', 'Michael', 'Tonde', 'ceo', 'michaeltonde03@gmail.com', '+233 24 123 4567'),
('EMP002', 'Sarah', 'Asante', 'manager', 'sarah.asante@drgracemall.com', '+233 24 234 5678'),
('EMP003', 'James', 'Mensah', 'supervisor', 'james.mensah@drgracemall.com', '+233 24 345 6789'),
('EMP004', 'Grace', 'Osei', 'cashier', 'grace.osei@drgracemall.com', '+233 24 456 7890'),
('EMP005', 'Samuel', 'Koffi', 'cashier', 'samuel.koffi@drgracemall.com', '+233 24 567 8901'),
('EMP006', 'Mary', 'Adu', 'supervisor', 'mary.adu@drgracemall.com', '+233 24 678 9012'),
('EMP007', 'Kwame', 'Boateng', 'cashier', 'kwame.boateng@drgracemall.com', '+233 24 789 0123'),
('EMP008', 'Akosua', 'Frempong', 'cashier', 'akosua.frempong@drgracemall.com', '+233 24 890 1234');

-- Insert sample drivers
INSERT INTO public.drivers (employee_id, license_number, vehicle_plate, vehicle_type, status) VALUES
((SELECT id FROM employees WHERE employee_id = 'EMP007'), 'DL123456789', 'GW 1234-20', 'motorcycle', 'available'),
((SELECT id FROM employees WHERE employee_id = 'EMP008'), 'DL987654321', 'GW 5678-20', 'van', 'available');

-- Insert sample gallery images
INSERT INTO public.gallery_images (title, description, category, image_url) VALUES
('Mall Entrance', 'Main entrance of Dr. Grace Mall in Essikado', 'exterior', '/placeholder.svg'),
('Food Court Area', 'Spacious food court with local and international cuisines', 'interior', '/placeholder.svg'),
('Shopping Arcade', 'Modern shopping arcade with various retail stores', 'interior', '/placeholder.svg'),
('Event Space', 'Multi-purpose event space for community gatherings', 'events', '/placeholder.svg'),
('Pharmacy Section', 'Well-stocked pharmacy with licensed pharmacists', 'services', '/placeholder.svg'),
('Parking Area', 'Ample parking space for customers and visitors', 'exterior', '/placeholder.svg');

-- Insert sample announcements
INSERT INTO public.announcements (title, content, target_group, start_date, end_date, created_by) VALUES
('Grand Opening Celebration', 'Join us for the grand opening of Dr. Grace Mall! Special discounts and entertainment for the whole family.', 'all', NOW(), NOW() + INTERVAL '30 days', (SELECT id FROM employees WHERE role = 'ceo' LIMIT 1)),
('New Pharmacy Services', 'Our licensed pharmacy now offers blood pressure and diabetes screening services.', 'all', NOW(), NOW() + INTERVAL '60 days', (SELECT id FROM employees WHERE role = 'manager' LIMIT 1)),
('Staff Meeting Notice', 'Monthly staff meeting scheduled for all supervisors and managers.', 'staff', NOW(), NOW() + INTERVAL '7 days', (SELECT id FROM employees WHERE role = 'ceo' LIMIT 1));