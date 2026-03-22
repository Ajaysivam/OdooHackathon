import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

// GET /api/settings/rules - Get approval rules
export async function GET() {
  try {
    const rules = await query('SELECT * FROM approval_rules ORDER BY id');

    const formatted = rules.map(r => ({
      id: String(r.id),
      stage: r.stage,
      role: r.role,
      mandatory: r.mandatory,
    }));

    return NextResponse.json(formatted);
  } catch (error) {
    console.error('Get rules error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT /api/settings/rules - Update approval rules
export async function PUT(request: NextRequest) {
  try {
    const { rules } = await request.json();

    await query('DELETE FROM approval_rules');

    for (const rule of rules) {
      await query(
        'INSERT INTO approval_rules (stage, role, mandatory) VALUES ($1, $2, $3)',
        [rule.stage, rule.role, rule.mandatory]
      );
    }

    return NextResponse.json({ message: 'Rules updated' });
  } catch (error) {
    console.error('Update rules error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
