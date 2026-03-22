import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
  console.log("Starting Roles migration...");

  try {
    // 1. Create the `roles` table
    await query(`
      CREATE TABLE IF NOT EXISTS roles (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) UNIQUE NOT NULL,
        description TEXT,
        permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
        is_system BOOLEAN DEFAULT false,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // 2. Insert default system roles if they don't exist
    const defaultRoles = [
      {
        name: 'Admin',
        description: 'Full system access and configuration',
        is_system: true,
        permissions: {
          viewProducts: true, editProducts: true,
          viewBom: true, editBom: true,
          viewEco: true, editEco: true, createEco: true, approveEco: true,
          viewReports: true, manageSettings: true, manageUsers: true
        }
      },
      {
        name: 'Engineering User',
        description: 'Read and write access to core engineering data',
        is_system: true,
        permissions: {
          viewProducts: true, editProducts: true,
          viewBom: true, editBom: true,
          viewEco: true, editEco: true, createEco: true, approveEco: false,
          viewReports: false, manageSettings: false, manageUsers: false
        }
      },
      {
        name: 'Approver',
        description: 'Can review and approve/reject ECOs',
        is_system: true,
        permissions: {
          viewProducts: true, editProducts: false,
          viewBom: true, editBom: false,
          viewEco: true, editEco: false, createEco: false, approveEco: true,
          viewReports: true, manageSettings: false, manageUsers: false
        }
      },
      {
        name: 'Operations User',
        description: 'Read-only access to final production data',
        is_system: true,
        permissions: {
          viewProducts: true, editProducts: false,
          viewBom: true, editBom: false,
          viewEco: false, editEco: false, createEco: false, approveEco: false,
          viewReports: false, manageSettings: false, manageUsers: false
        }
      }
    ];

    for (const role of defaultRoles) {
      await query(`
        INSERT INTO roles (name, description, is_system, permissions)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (name) DO NOTHING
      `, [role.name, role.description, role.is_system, JSON.stringify(role.permissions)]);
    }

    return NextResponse.json({ success: true, message: "Roles migration completed successfully." });
  } catch (error: any) {
    console.error("Migration failed:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
