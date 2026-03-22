import { NextRequest, NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db';

// GET /api/bom - List all BOMs
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId');
    const status = searchParams.get('status');

    let sql = `
      SELECT b.*, p.name as product_name
      FROM bom b
      JOIN products p ON p.id = b.product_id
    `;
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (productId) {
      params.push(parseInt(productId));
      conditions.push(`b.product_id = $${params.length}`);
    }
    if (status && status !== 'all') {
      params.push(status);
      conditions.push(`b.status = $${params.length}`);
    }
    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }
    sql += ' ORDER BY b.updated_at DESC';

    const boms = await query(sql, params);

    // Get components and operations for each BOM
    const result = await Promise.all(boms.map(async (bom) => {
      const components = await query(
        'SELECT * FROM bom_components WHERE bom_id = $1 ORDER BY id',
        [bom.id]
      );
      const operations = await query(
        'SELECT * FROM bom_operations WHERE bom_id = $1 ORDER BY id',
        [bom.id]
      );

      return {
        id: String(bom.id),
        productId: String(bom.product_id),
        productName: bom.product_name,
        version: parseFloat(bom.version || '1.0').toFixed(1),
        components: components.map(c => ({
          id: String(c.id),
          componentProduct: c.component_product,
          quantity: c.quantity,
        })),
        operations: operations.map(o => ({
          id: String(o.id),
          name: o.name,
          time: o.time,
          workCenter: o.work_center,
        })),
        status: bom.status,
        createdAt: bom.created_at,
        updatedAt: bom.updated_at,
      };
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error('Get BOMs error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/bom - Create a new BOM
export async function POST(request: NextRequest) {
  try {
    const { productId, version, components, operations, createdBy } = await request.json();

    if (!productId || !version) {
      return NextResponse.json({ error: 'Product ID and version are required' }, { status: 400 });
    }

    // Archive any previous active BOM for this product
    await query(
      `UPDATE bom SET status = 'Archived', updated_at = NOW() WHERE product_id = $1 AND status = 'Active'`,
      [parseInt(productId)]
    );

    const formattedVersion = parseFloat(version || '1.0').toFixed(1);

    const bom = await queryOne(
      `INSERT INTO bom (product_id, version, status) VALUES ($1, $2, 'Active') RETURNING *`,
      [parseInt(productId), formattedVersion]
    );

    if (!bom) {
      return NextResponse.json({ error: 'Failed to create BOM' }, { status: 500 });
    }

    // Insert components
    if (components && components.length > 0) {
      for (const comp of components) {
        await query(
          'INSERT INTO bom_components (bom_id, component_product, quantity) VALUES ($1, $2, $3)',
          [bom.id, comp.componentProduct, comp.quantity]
        );
      }
    }

    // Insert operations
    if (operations && operations.length > 0) {
      for (const op of operations) {
        await query(
          'INSERT INTO bom_operations (bom_id, name, time, work_center) VALUES ($1, $2, $3, $4)',
          [bom.id, op.name, op.time, op.workCenter]
        );
      }
    }

    const auditData = {
      type: 'BOM',
      bomId: bom.id,
      components: (components || []).map((c: any) => ({ name: c.componentProduct, qty: c.quantity })),
      operations: (operations || []).map((o: any) => ({ name: o.name, time: o.time, workCenter: o.workCenter })),
    };

    // Get product name for audit log
    const product = await queryOne('SELECT name FROM products WHERE id = $1', [parseInt(productId)]);

    await query(
      `INSERT INTO audit_logs (action, "user", details, data) VALUES ($1, $2, $3, $4)`,
      ['BoM Created', createdBy || 'System', `Created BoM #${bom.id} for ${product?.name || 'Unknown'} v${version}`, JSON.stringify(auditData)]
    );

    return NextResponse.json({ id: String(bom.id), message: 'BOM created' }, { status: 201 });
  } catch (error) {
    console.error('Create BOM error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
