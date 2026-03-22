import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
  try {
    await query('ALTER TABLE eco ADD COLUMN IF NOT EXISTS submission_comment TEXT');
    await query('ALTER TABLE eco ADD COLUMN IF NOT EXISTS rejection_comment TEXT');
    return NextResponse.json({ success: true, message: "Migration completed successfully." });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
