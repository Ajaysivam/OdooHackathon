-- PLM Seed Data for PostgreSQL
-- Run: psql -U postgres -d plm_odoo -f server/seed.sql

-- Users
INSERT INTO users (name, email, password, role) VALUES
('John Mitchell', 'john.mitchell@company.com', 'password123', 'Engineering User'),
('Sarah Chen', 'sarah.chen@company.com', 'password123', 'Approver'),
('Mike Rodriguez', 'mike.rodriguez@company.com', 'password123', 'Operations User'),
('Emma Thompson', 'emma.thompson@company.com', 'password123', 'Admin');

-- Products
INSERT INTO products (id, name, current_version, sale_price, cost_price, status, created_at, updated_at) VALUES
(1, 'iPhone 17', '3.2.1', 1299.00, 450.00, 'Active', '2025-08-15', '2026-03-10'),
(2, 'Wooden Table', '2.0.0', 599.00, 180.00, 'Active', '2025-06-20', '2026-02-28'),
(3, 'Laptop Frame', '1.5.0', 89.00, 32.00, 'Active', '2025-09-01', '2026-03-15'),
(4, 'Steel Cabinet', '1.2.0', 349.00, 120.00, 'Archived', '2024-11-10', '2025-12-01'),
(5, 'Office Chair Pro', '4.1.0', 449.00, 165.00, 'Active', '2025-03-22', '2026-03-18');

-- Reset sequence
SELECT setval('products_id_seq', (SELECT MAX(id) FROM products));

-- Product Attachments
INSERT INTO product_attachments (product_id, filename) VALUES
(1, 'spec-sheet.pdf'),
(1, 'design-files.zip'),
(2, 'assembly-guide.pdf'),
(3, 'cad-drawings.dwg'),
(3, 'material-specs.pdf'),
(4, 'dimensions.pdf'),
(5, 'ergonomics-report.pdf'),
(5, 'fabric-samples.zip');

-- Product Versions
INSERT INTO product_versions (product_id, version, status, created_at) VALUES
(1, '3.2.1', 'Current', '2026-03-10'),
(1, '3.2.0', 'Previous', '2026-02-15'),
(1, '3.1.0', 'Previous', '2026-01-08'),
(1, '3.0.0', 'Previous', '2025-11-20'),
(2, '2.0.0', 'Current', '2026-02-28'),
(2, '1.1.0', 'Previous', '2025-12-10');

-- Bill of Materials
INSERT INTO bom (id, product_id, version, status, created_at, updated_at) VALUES
(1, 1, '3.2.1', 'Active', '2025-08-20', '2026-03-10'),
(2, 2, '2.0.0', 'Active', '2025-06-25', '2026-02-28'),
(3, 3, '1.5.0', 'Active', '2025-09-05', '2026-03-15');

SELECT setval('bom_id_seq', (SELECT MAX(id) FROM bom));

-- BOM Components
-- iPhone 17
INSERT INTO bom_components (bom_id, component_product, quantity) VALUES
(1, 'OLED Display Panel', 1),
(1, 'A19 Processor Chip', 1),
(1, 'Battery Cell 5000mAh', 1),
(1, 'Camera Module', 3),
(1, 'Aluminum Frame', 1),
(1, 'Glass Back Panel', 1),
(1, 'Screws (T5)', 12);

-- Wooden Table
INSERT INTO bom_components (bom_id, component_product, quantity) VALUES
(2, 'Oak Wood Top', 1),
(2, 'Wooden Legs', 4),
(2, 'Metal Brackets', 8),
(2, 'Wood Screws', 24),
(2, 'Felt Pads', 4);

-- Laptop Frame
INSERT INTO bom_components (bom_id, component_product, quantity) VALUES
(3, 'Aluminum Sheet', 2),
(3, 'Hinge Assembly', 2),
(3, 'Mounting Points', 6),
(3, 'Screws (M2)', 18);

-- BOM Operations
-- iPhone 17
INSERT INTO bom_operations (bom_id, name, time, work_center) VALUES
(1, 'Component Assembly', 45, 'Assembly Line A'),
(1, 'Quality Testing', 15, 'QC Station 1'),
(1, 'Firmware Installation', 10, 'Software Station'),
(1, 'Final Packaging', 5, 'Packaging Line');

-- Wooden Table
INSERT INTO bom_operations (bom_id, name, time, work_center) VALUES
(2, 'Wood Cutting', 30, 'Woodshop A'),
(2, 'Sanding', 20, 'Finishing Station'),
(2, 'Assembly', 25, 'Assembly Line B'),
(2, 'Finishing & Polish', 35, 'Finishing Station'),
(2, 'Quality Inspection', 10, 'QC Station 2');

-- Laptop Frame
INSERT INTO bom_operations (bom_id, name, time, work_center) VALUES
(3, 'CNC Machining', 60, 'CNC Station 1'),
(3, 'Deburring', 15, 'Finishing Station'),
(3, 'Anodizing', 45, 'Surface Treatment'),
(3, 'Assembly', 20, 'Assembly Line A');

-- Engineering Change Orders
INSERT INTO eco (id, title, type, product_id, bom_id, bom_version, created_by, effective_date, stage, version_update, created_at, updated_at) VALUES
(1, 'Update iPhone 17 Camera Specs', 'Product', 1, NULL, NULL, 'John Mitchell', '2026-04-01', 'Approval', true, '2026-03-15', '2026-03-18'),
(2, 'Wooden Table Material Change', 'BoM', 2, 2, '2.0.0', 'Sarah Chen', '2026-03-25', 'New', true, '2026-03-18', '2026-03-18'),
(3, 'Laptop Frame Weight Reduction', 'BoM', 3, 3, '1.5.0', 'Mike Rodriguez', '2026-04-15', 'Done', true, '2026-02-20', '2026-03-10'),
(4, 'Office Chair Fabric Update', 'Product', 5, NULL, NULL, 'Emma Thompson', '2026-04-20', 'Approval', false, '2026-03-17', '2026-03-19'),
(5, 'iPhone 17 Battery Upgrade', 'BoM', 1, 1, '3.2.1', 'John Mitchell', '2026-05-01', 'New', true, '2026-03-20', '2026-03-20');

SELECT setval('eco_id_seq', (SELECT MAX(id) FROM eco));

-- ECO Product Changes
INSERT INTO eco_product_changes (eco_id, old_sale_price, new_sale_price, old_cost_price, new_cost_price, added_attachments, removed_attachments) VALUES
(1, 1299.00, 1349.00, 450.00, 480.00, '{camera-upgrade-specs.pdf}', '{}'),
(4, 449.00, 449.00, 165.00, 172.00, '{new-fabric-samples.pdf}', '{fabric-samples.zip}');

-- ECO Component Changes
INSERT INTO eco_component_changes (eco_id, component_id, component_name, old_quantity, new_quantity) VALUES
(2, '1', 'Oak Wood Top', 1, 1),
(2, '2', 'Wooden Legs', 4, 4),
(2, '3', 'Metal Brackets', 8, 10),
(2, '4', 'Wood Screws', 24, 28),
(3, '1', 'Aluminum Sheet', 2, 2),
(3, '4', 'Screws (M2)', 18, 14),
(5, '3', 'Battery Cell 5000mAh', 1, 1);

-- ECO Operation Changes
INSERT INTO eco_operation_changes (eco_id, operation_id, operation_name, old_time, new_time, work_center) VALUES
(2, '3', 'Assembly', 25, 30, 'Assembly Line B'),
(3, '1', 'CNC Machining', 60, 55, 'CNC Station 1'),
(5, '1', 'Component Assembly', 45, 48, 'Assembly Line A');

-- Audit Logs
INSERT INTO audit_logs (action, "user", details, created_at) VALUES
('Product Created', 'John Mitchell', 'Created product: Office Chair Pro', '2026-03-20 14:32:00'),
('ECO Submitted', 'Sarah Chen', 'Submitted ECO: Wooden Table Material Change', '2026-03-19 11:15:00'),
('ECO Approved', 'Emma Thompson', 'Approved ECO: iPhone 17 Camera Specs', '2026-03-18 16:45:00'),
('BoM Updated', 'Mike Rodriguez', 'Updated BoM for Laptop Frame v1.5.0', '2026-03-17 09:20:00'),
('Product Archived', 'Emma Thompson', 'Archived product: Steel Cabinet', '2026-03-15 13:00:00'),
('ECO Created', 'John Mitchell', 'Created ECO: iPhone 17 Camera Specs', '2026-03-14 10:30:00'),
('Version Released', 'Sarah Chen', 'Released version 2.0.0 for Wooden Table', '2026-03-12 15:00:00'),
('ECO Applied', 'Mike Rodriguez', 'Applied ECO: Laptop Frame Weight Reduction', '2026-03-10 11:45:00');

-- ECO Stage Configuration
INSERT INTO eco_stages (name, sequence, approval_required, is_final_stage) VALUES
('New', 1, false, false),
('Approval', 2, true, false),
('Done', 3, false, true);

-- Approval Rules
INSERT INTO approval_rules (stage, role, mandatory) VALUES
('Approval', 'Approver', true),
('Approval', 'Admin', false),
('Done', 'Operations User', true);
