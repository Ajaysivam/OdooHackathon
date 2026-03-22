import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

// GET /api/dashboard - Dashboard statistics
export async function GET() {
  try {
    // Active products count
    const activeProducts = await query(
      `SELECT COUNT(*) as count FROM products WHERE status = 'Active'`
    );

    // Active BOMs count
    const activeBoms = await query(
      `SELECT COUNT(*) as count FROM bom WHERE status = 'Active'`
    );

    // Open ECOs count (not Done)
    const openEcos = await query(
      `SELECT COUNT(*) as count FROM eco WHERE stage != 'Done'`
    );

    // Pending approvals
    const pendingApprovals = await query(
      `SELECT COUNT(*) as count FROM eco WHERE stage = 'Approval'`
    );

    // Recent ECOs (up to 5)
    const recentEcos = await query(
      `SELECT e.*, p.name as product_name FROM eco e
       JOIN products p ON p.id = e.product_id
       ORDER BY e.updated_at DESC LIMIT 5`
    );

    // Pending approval ECOs
    const approvalQueue = await query(
      `SELECT e.*, p.name as product_name FROM eco e
       JOIN products p ON p.id = e.product_id
       WHERE e.stage = 'Approval'
       ORDER BY e.updated_at DESC`
    );

    // Recent audit logs
    const recentLogs = await query(
      `SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 5`
    );

    return NextResponse.json({
      stats: {
        activeProducts: parseInt(activeProducts[0]?.count || '0'),
        activeBoms: parseInt(activeBoms[0]?.count || '0'),
        openEcos: parseInt(openEcos[0]?.count || '0'),
        pendingApprovals: parseInt(pendingApprovals[0]?.count || '0'),
      },
      recentEcos: recentEcos.map(eco => ({
        id: String(eco.id),
        title: eco.title,
        type: eco.type,
        productId: String(eco.product_id),
        productName: eco.product_name,
        createdBy: eco.created_by,
        effectiveDate: eco.effective_date,
        stage: eco.stage,
        createdAt: eco.created_at,
        updatedAt: eco.updated_at,
      })),
      approvalQueue: approvalQueue.map(eco => ({
        id: String(eco.id),
        title: eco.title,
        productName: eco.product_name,
        stage: eco.stage,
      })),
      recentActivity: recentLogs.map(log => ({
        id: String(log.id),
        action: log.action,
        user: log.user,
        timestamp: log.created_at,
        details: log.details,
      })),
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
