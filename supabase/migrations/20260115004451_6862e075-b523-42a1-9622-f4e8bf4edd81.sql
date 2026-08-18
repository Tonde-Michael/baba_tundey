-- Insert test employees for each role (with null user_id for later linking)
-- These employees can register with their email to get linked automatically

INSERT INTO employees (employee_id, first_name, last_name, email, phone, role, is_active, user_id)
VALUES 
  ('ADM001', 'Admin', 'Tester', 'admin@mallsync.test', '+233501234567', 'admin', true, NULL),
  ('CEO001', 'Chief', 'Executive', 'ceo@mallsync.test', '+233501234568', 'ceo', true, NULL),
  ('MGR001', 'Manager', 'Tester', 'manager@mallsync.test', '+233501234569', 'manager', true, NULL),
  ('SPV001', 'Supervisor', 'Tester', 'supervisor@mallsync.test', '+233501234570', 'supervisor', true, NULL),
  ('CSH001', 'Cashier', 'Tester', 'cashier@mallsync.test', '+233501234571', 'cashier', true, NULL),
  ('DRV001', 'Driver', 'Tester', 'driver@mallsync.test', '+233501234572', 'driver', true, NULL)
ON CONFLICT (employee_id) DO NOTHING;