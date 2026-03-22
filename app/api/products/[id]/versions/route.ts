import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

// GET /api/products/[id]/versions - Get product version history
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const versions = await query(
      `SELECT * FROM product_versions WHERE product_id = $1 ORDER BY created_at DESC`,
      [parseInt(id)]
    );

    const formatted = versions.map(v => ({
      id: String(v.id),
      productId: String(v.product_id),
      version: v.version,
      createdAt: v.created_at,
      status: v.status,
    }));

    return NextResponse.json(formatted);
  } catch (error) {
    console.error('Get versions error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
