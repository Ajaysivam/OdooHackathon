import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // Drop the constraint
    await query('ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;');

    return NextResponse.json({ success: true, message: 'Constraint dropped successfully' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
