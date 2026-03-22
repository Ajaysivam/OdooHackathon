import { NextRequest, NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db';

// GET /api/bom/[id] - Get single BOM with components and operations
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const bom = await queryOne(
      `SELECT b.*, p.name as product_name FROM bom b JOIN products p ON p.id = b.product_id WHERE b.id = $1`,
      [parseInt(id)]
    );

    if (!bom) {
      return NextResponse.json({ error: 'BOM not found' }, { status: 404 });
    }

    const components = await query(
      'SELECT * FROM bom_components WHERE bom_id = $1 ORDER BY id',
      [parseInt(id)]
    );

    const operations = await query(
      'SELECT * FROM bom_operations WHERE bom_id = $1 ORDER BY id',
      [parseInt(id)]
    );

    // Get all versions of this product
    const allVersions = await query(
      "SELECT id, version, status FROM bom WHERE product_id = $1 ORDER BY version DESC",
      [bom.product_id]
    );

    // Get the active version for comparison if this one is archived
    let activeVersion = null;
    if (bom.status === 'Archived') {
      const activeBom = await queryOne(
        `SELECT b.*, p.name as product_name
         FROM bom b
         JOIN products p ON b.product_id = p.id
         WHERE b.product_id = $1 AND b.status = 'Active'
         LIMIT 1`,
        [bom.product_id]
      );

      if (activeBom) {
        const [activeComponents, activeOperations] = await Promise.all([
          query("SELECT * FROM bom_components WHERE bom_id = $1 ORDER BY id", [activeBom.id]),
          query("SELECT * FROM bom_operations WHERE bom_id = $1 ORDER BY id", [activeBom.id]),
        ]);

        activeVersion = {
          id: String(activeBom.id),
          version: activeBom.version,
          components: activeComponents.map((c: any) => ({
            id: String(c.id),
            componentProduct: c.component_product,
            quantity: c.quantity
          })),
          operations: activeOperations.map((o: any) => ({
            id: String(o.id),
            name: o.name,
            time: o.time,
            workCenter: o.work_center
          }))
        };
      }
    }

    return NextResponse.json({
      id: String(bom.id),
      productId: String(bom.product_id),
      productName: bom.product_name,
      version: bom.version,
      status: bom.status,
      createdAt: bom.created_at,
      updatedAt: bom.updated_at,
      components: components.map((c: any) => ({
        id: String(c.id),
        componentProduct: c.component_product,
        quantity: c.quantity
      })),
      operations: operations.map((o: any) => ({
        id: String(o.id),
        name: o.name,
        time: o.time,
        workCenter: o.work_center
      })),
      allVersions: allVersions.map((v: any) => ({
        id: String(v.id),
        version: v.version,
        status: v.status,
      })),
      activeVersion: activeVersion
    });
  } catch (error) {
    console.error('Get BOM error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT /api/bom/[id] - Update BOM
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { components, operations, status, updatedBy } = await request.json();

    // Update BOM status if provided
    if (status) {
      await query(
        'UPDATE bom SET status = $1, updated_at = NOW() WHERE id = $2',
        [status, parseInt(id)]
      );
    } else {
      await query('UPDATE bom SET updated_at = NOW() WHERE id = $1', [parseInt(id)]);
    }

    // Update components if provided
    if (components) {
      await query('DELETE FROM bom_components WHERE bom_id = $1', [parseInt(id)]);
      for (const comp of components) {
        await query(
          'INSERT INTO bom_components (bom_id, component_product, quantity) VALUES ($1, $2, $3)',
          [parseInt(id), comp.componentProduct, comp.quantity]
        );
      }
    }

    // Update operations if provided
    if (operations) {
      await query('DELETE FROM bom_operations WHERE bom_id = $1', [parseInt(id)]);
      for (const op of operations) {
        await query(
          'INSERT INTO bom_operations (bom_id, name, time, work_center) VALUES ($1, $2, $3, $4)',
          [parseInt(id), op.name, op.time, op.workCenter]
        );
      }
    }

    const auditData = {
      type: 'BOM',
      bomId: parseInt(id),
      components: (components || []).map((c: any) => ({ name: c.componentProduct, qty: c.quantity })),
      operations: (operations || []).map((o: any) => ({ name: o.name, time: o.time, workCenter: o.workCenter })),
    };

    await query(
      `INSERT INTO audit_logs (action, "user", details, data) VALUES ($1, $2, $3, $4)`,
      ['BoM Updated', updatedBy || 'System', `Updated BoM #${id}`, JSON.stringify(auditData)]
    );

    return NextResponse.json({ message: 'BOM updated' });
  } catch (error) {
    console.error('Update BOM error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/bom/[id] - Archive BOM
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const bom = await queryOne(
      `UPDATE bom SET status = 'Archived', updated_at = NOW() WHERE id = $1 RETURNING *`,
      [parseInt(id)]
    );

    if (!bom) {
      return NextResponse.json({ error: 'BOM not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'BOM archived' });
  } catch (error) {
    console.error('Archive BOM error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
