import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userRole = searchParams.get('role');
    const userName = searchParams.get('user');

    if (!userRole || !userName) {
      return NextResponse.json([]);
    }

    if (userRole === "Admin") {
      const sql = `
        SELECT id, title, rejection_comment, created_by 
        FROM eco 
        WHERE stage = 'Rejected' 
          AND rejection_comment IS NOT NULL
        ORDER BY updated_at DESC
      `;
      const notifications = await query(sql);
      return NextResponse.json(notifications);
    } else if (userRole === "Engineering User" || userRole === "Operations User") {
      const sql = `
        SELECT id, title, rejection_comment 
        FROM eco 
        WHERE stage = 'Rejected' 
          AND TRIM(created_by) ILIKE TRIM($1)
          AND rejection_comment IS NOT NULL
        ORDER BY updated_at DESC
      `;
      const notifications = await query(sql, [userName]);
      return NextResponse.json(notifications);
    }

    return NextResponse.json([]);
  } catch (error) {
    console.error('Notifications fetch error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const ecoId = searchParams.get('ecoId');
    if (!ecoId) return NextResponse.json({ success: false });

    await query(`DELETE FROM eco WHERE id = $1`, [parseInt(ecoId)]);
    return NextResponse.json({ success: true });
  } catch(error) {
    return NextResponse.json({ success: false });
  }
}
