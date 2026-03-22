import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

// GET /api/settings/stages - Get ECO stages
export async function GET() {
  try {
    const stages = await query('SELECT * FROM eco_stages ORDER BY sequence');

    const formatted = stages.map(s => ({
      id: String(s.id),
      name: s.name,
      sequence: s.sequence,
      approvalRequired: s.approval_required,
      isFinalStage: s.is_final_stage,
    }));

    return NextResponse.json(formatted);
  } catch (error) {
    console.error('Get stages error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT /api/settings/stages - Update ECO stages
export async function PUT(request: NextRequest) {
  try {
    const { stages } = await request.json();

    // Delete all and re-insert
    await query('DELETE FROM eco_stages');

    for (const stage of stages) {
      await query(
        'INSERT INTO eco_stages (name, sequence, approval_required, is_final_stage) VALUES ($1, $2, $3, $4)',
        [stage.name, stage.sequence, stage.approvalRequired, stage.isFinalStage]
      );
    }

    return NextResponse.json({ message: 'Stages updated' });
  } catch (error) {
    console.error('Update stages error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
