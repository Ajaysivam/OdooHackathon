-- PLM Database Schema for PostgreSQL
-- Run: psql -U postgres -f server/schema.sql

-- Create database
DROP DATABASE IF EXISTS plm_odoo;
CREATE DATABASE plm_odoo;

\c plm_odoo

-- Users table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL,
    avatar VARCHAR(500),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Products table
CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    current_version VARCHAR(50) DEFAULT '1.0.0',
    sale_price DECIMAL(12,2) NOT NULL DEFAULT 0,
    cost_price DECIMAL(12,2) NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Archived')),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Product attachments
CREATE TABLE product_attachments (
    id SERIAL PRIMARY KEY,
    product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
    filename VARCHAR(500) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Product versions
CREATE TABLE product_versions (
    id SERIAL PRIMARY KEY,
    product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
    version VARCHAR(50) NOT NULL,
    status VARCHAR(20) DEFAULT 'Current' CHECK (status IN ('Current', 'Previous')),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Bill of Materials
CREATE TABLE bom (
    id SERIAL PRIMARY KEY,
    product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
    version VARCHAR(50) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Archived')),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- BOM Components
CREATE TABLE bom_components (
    id SERIAL PRIMARY KEY,
    bom_id INTEGER REFERENCES bom(id) ON DELETE CASCADE,
    component_product VARCHAR(255) NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1
);

-- BOM Operations
CREATE TABLE bom_operations (
    id SERIAL PRIMARY KEY,
    bom_id INTEGER REFERENCES bom(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    time INTEGER NOT NULL DEFAULT 0,
    work_center VARCHAR(255) NOT NULL
);

-- Engineering Change Orders
CREATE TABLE eco (
    id SERIAL PRIMARY KEY,
    title VARCHAR(500) NOT NULL,
    type VARCHAR(20) NOT NULL CHECK (type IN ('Product', 'BoM')),
    product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
    bom_id INTEGER REFERENCES bom(id) ON DELETE SET NULL,
    bom_version VARCHAR(50),
    created_by VARCHAR(255) NOT NULL,
    effective_date DATE,
    stage VARCHAR(20) NOT NULL DEFAULT 'New' CHECK (stage IN ('New', 'Approval', 'Done')),
    version_update BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ECO Product Changes
CREATE TABLE eco_product_changes (
    id SERIAL PRIMARY KEY,
    eco_id INTEGER REFERENCES eco(id) ON DELETE CASCADE,
    old_sale_price DECIMAL(12,2),
    new_sale_price DECIMAL(12,2),
    old_cost_price DECIMAL(12,2),
    new_cost_price DECIMAL(12,2),
    added_attachments TEXT[] DEFAULT '{}',
    removed_attachments TEXT[] DEFAULT '{}'
);

-- ECO Component Changes
CREATE TABLE eco_component_changes (
    id SERIAL PRIMARY KEY,
    eco_id INTEGER REFERENCES eco(id) ON DELETE CASCADE,
    component_id VARCHAR(50),
    component_name VARCHAR(255) NOT NULL,
    old_quantity INTEGER NOT NULL,
    new_quantity INTEGER NOT NULL
);

-- ECO Operation Changes
CREATE TABLE eco_operation_changes (
    id SERIAL PRIMARY KEY,
    eco_id INTEGER REFERENCES eco(id) ON DELETE CASCADE,
    operation_id VARCHAR(50),
    operation_name VARCHAR(255) NOT NULL,
    old_time INTEGER NOT NULL,
    new_time INTEGER NOT NULL,
    work_center VARCHAR(255) NOT NULL
);

-- Audit Logs
CREATE TABLE audit_logs (
    id SERIAL PRIMARY KEY,
    action VARCHAR(255) NOT NULL,
    "user" VARCHAR(255) NOT NULL,
    details TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ECO Stage Configuration
CREATE TABLE eco_stages (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    sequence INTEGER NOT NULL,
    approval_required BOOLEAN DEFAULT false,
    is_final_stage BOOLEAN DEFAULT false
);

-- Approval Rules
CREATE TABLE approval_rules (
    id SERIAL PRIMARY KEY,
    stage VARCHAR(100) NOT NULL,
    role VARCHAR(50) NOT NULL,
    mandatory BOOLEAN DEFAULT false
);

-- Indexes for performance
CREATE INDEX idx_products_status ON products(status);
CREATE INDEX idx_product_versions_product_id ON product_versions(product_id);
CREATE INDEX idx_bom_product_id ON bom(product_id);
CREATE INDEX idx_bom_components_bom_id ON bom_components(bom_id);
CREATE INDEX idx_bom_operations_bom_id ON bom_operations(bom_id);
CREATE INDEX idx_eco_product_id ON eco(product_id);
CREATE INDEX idx_eco_stage ON eco(stage);
CREATE INDEX idx_eco_product_changes_eco_id ON eco_product_changes(eco_id);
CREATE INDEX idx_eco_component_changes_eco_id ON eco_component_changes(eco_id);
CREATE INDEX idx_eco_operation_changes_eco_id ON eco_operation_changes(eco_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_users_email ON users(email);
