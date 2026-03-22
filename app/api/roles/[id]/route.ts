import { NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    
    // In Next.js App Router (v13/14/15), request.json() must be handled carefully.
    const body = await request.json();
    const { name, description, permissions } = body;

    // Check if the role is a system role
    const role = await queryOne('SELECT id, is_system, name FROM roles WHERE id = $1', [id]);
    
    if (!role) {
      return NextResponse.json({ error: 'Role not found' }, { status: 404 });
    }

    // Prepare updates
    let updates = [];
    let values = [];
    let paramIndex = 1;

    // System roles can only have their permissions updated, not their names or descriptions.
    // For custom roles, the name and description can also be updated.
    if (!role.is_system) {
      if (name !== undefined) {
        updates.push(`name = $${paramIndex++}`);
        values.push(name.trim());
      }
      if (description !== undefined) {
        updates.push(`description = $${paramIndex++}`);
        values.push(description);
      }
    }

    if (permissions !== undefined) {
      updates.push(`permissions = $${paramIndex++}`);
      values.push(JSON.stringify(permissions));
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: 'No valid fields provided for update' }, { status: 400 });
    }

    // Add updated_at and id timestamp
    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    // If we're updating the name, we also need to update any users associated with this role
    // This is safe because only non-system roles can have their name changed.
    if (!role.is_system && name !== undefined && name.trim() !== role.name) {
      await query('UPDATE users SET role = $1 WHERE role = $2', [name.trim(), role.name]);
    }

    const result = await query(
      `UPDATE roles SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING id, name, description, is_system, permissions`,
      values
    );

    return NextResponse.json(result[0]);
  } catch (error: any) {
    console.error('Error updating role:', error);
    if (error.code === '23505') {
      return NextResponse.json({ error: 'A role with this name already exists' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;

    const role = await queryOne('SELECT id, is_system, name FROM roles WHERE id = $1', [id]);
    
    if (!role) {
      return NextResponse.json({ error: 'Role not found' }, { status: 404 });
    }

    if (role.is_system) {
      return NextResponse.json({ error: 'Cannot delete system roles' }, { status: 403 });
    }

    // Check if any users have this role
    const usersCount = await queryOne('SELECT COUNT(*) as count FROM users WHERE role = $1', [role.name]);
    if (parseInt(usersCount.count) > 0) {
      return NextResponse.json({ error: 'Cannot delete a role that is currently assigned to users' }, { status: 400 });
    }

    await query('DELETE FROM roles WHERE id = $1', [id]);

    return NextResponse.json({ success: true, message: 'Role deleted successfully' });
  } catch (error) {
    console.error('Error deleting role:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
