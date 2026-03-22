import { query } from '@/lib/db';

async function migrateRoles() {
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
    console.log("✓ Created 'roles' table");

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
      // Use ON CONFLICT DO NOTHING to avoid duplicate errors on re-runs
      await query(`
        INSERT INTO roles (name, description, is_system, permissions)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (name) DO NOTHING
      `, [role.name, role.description, role.is_system, JSON.stringify(role.permissions)]);
    }
    console.log("✓ Seeded default system roles");

    console.log("Migration completed successfully.");
    process.exit(0);
  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  }
}

migrateRoles();
