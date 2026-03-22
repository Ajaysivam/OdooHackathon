import { NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db';

// GET /api/audit-logs - List audit logs
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const bomId = searchParams.get('bomId');
    
    let logs;
    if (bomId) {
      // Get product name for this BoM to improve filtering for older logs
      const bom = await queryOne(
        "SELECT p.name FROM bom b JOIN products p ON b.product_id = p.id WHERE b.id = $1",
        [parseInt(bomId)]
      );
      const productName = bom?.name;

      logs = await query(
        `SELECT * FROM audit_logs 
         WHERE (details ILIKE $1 OR details ILIKE $2 OR data->>'bomId' = $3)
         OR (details ILIKE $4 AND action ILIKE '%BoM%')
         ORDER BY created_at DESC LIMIT 50`,
        [`%#${bomId}%`, `%BoM #${bomId}%`, bomId, productName ? `%${productName}%` : null]
      );
    } else {
      logs = await query(
        `SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 50`
      );
    }

    const formatted = logs.map((log: any) => {
      let extractedBomId = log.data?.bomId;
      if (!extractedBomId && log.details) {
        // Try to parse ID from "Created BoM #123" or "Updated BoM #123" or "BoM #123"
        const match = log.details.match(/BoM\s+#(\d+)/i);
        if (match) extractedBomId = match[1];
      }
      
      return {
        id: String(log.id),
        action: log.action,
        user: log.user,
        timestamp: log.created_at,
        details: log.details,
        data: log.data,
        bomId: extractedBomId ? String(extractedBomId) : null,
      };
    });

    return NextResponse.json(formatted);
  } catch (error) {
    console.error('Get audit logs error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
