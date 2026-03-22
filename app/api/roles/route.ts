import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
  try {
    // Get all roles, and count how many users have each role
    const result = await query(`
      SELECT 
        r.id, 
        r.name, 
        r.description, 
        r.is_system, 
        r.permissions,
        CAST(COUNT(u.id) AS INTEGER) as user_count
      FROM roles r
      LEFT JOIN users u ON u.role = r.name
      GROUP BY r.id
      ORDER BY r.is_system DESC, r.name ASC
    `);
    
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching roles:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { name, description, permissions } = await request.json();

    if (!name || name.trim() === '') {
      return NextResponse.json({ error: 'Role name is required' }, { status: 400 });
    }

    const defaultPermissions = {
      viewProducts: true, editProducts: false,
      viewBom: true, editBom: false,
      viewEco: true, editEco: false, createEco: false, approveEco: false,
      viewReports: false, manageSettings: false, manageUsers: false,
      ...permissions
    };

    const result = await query(
      `INSERT INTO roles (name, description, is_system, permissions) 
       VALUES ($1, $2, false, $3) 
       RETURNING id, name, description, is_system, permissions`,
      [name.trim(), description || '', JSON.stringify(defaultPermissions)]
    );

    return NextResponse.json(result[0], { status: 201 });
  } catch (error: any) {
    console.error('Error creating role:', error);
    if (error.code === '23505') { // Unique violation
      return NextResponse.json({ error: 'A role with this name already exists' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
