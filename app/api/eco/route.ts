import { NextRequest, NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db';

// GET /api/eco - List all ECOs
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const stage = searchParams.get('stage');
    const productId = searchParams.get('productId');

    let sql = `
      SELECT e.*, p.name as product_name
      FROM eco e
      JOIN products p ON p.id = e.product_id
    `;
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (stage && stage !== 'all') {
      params.push(stage);
      conditions.push(`e.stage = $${params.length}`);
    } else {
      conditions.push(`e.stage != 'Rejected'`);
    }
    if (productId) {
      params.push(parseInt(productId));
      conditions.push(`e.product_id = $${params.length}`);
    }
    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }
    sql += ' ORDER BY e.updated_at DESC';

    const ecos = await query(sql, params);

    const result = await Promise.all(ecos.map(async (eco) => {
      // Get product changes
      const productChanges = await queryOne(
        'SELECT * FROM eco_product_changes WHERE eco_id = $1',
        [eco.id]
      );

      // Get component changes
      const componentChanges = await query(
        'SELECT * FROM eco_component_changes WHERE eco_id = $1',
        [eco.id]
      );

      // Get operation changes
      const operationChanges = await query(
        'SELECT * FROM eco_operation_changes WHERE eco_id = $1',
        [eco.id]
      );

      return {
        id: String(eco.id),
        title: eco.title,
        type: eco.type,
        productId: String(eco.product_id),
        productName: eco.product_name,
        bomId: eco.bom_id ? String(eco.bom_id) : undefined,
        bomVersion: eco.bom_version || undefined,
        createdBy: eco.created_by,
        effectiveDate: eco.effective_date,
        stage: eco.stage,
        versionUpdate: eco.version_update,
        productChanges: productChanges ? {
          oldSalePrice: parseFloat(productChanges.old_sale_price),
          newSalePrice: parseFloat(productChanges.new_sale_price),
          oldCostPrice: parseFloat(productChanges.old_cost_price),
          newCostPrice: parseFloat(productChanges.new_cost_price),
          addedAttachments: productChanges.added_attachments || [],
          removedAttachments: productChanges.removed_attachments || [],
        } : undefined,
        componentChanges: componentChanges.length > 0 ? componentChanges.map(c => ({
          componentId: c.component_id,
          componentName: c.component_name,
          oldQuantity: c.old_quantity,
          newQuantity: c.new_quantity,
        })) : undefined,
        operationChanges: operationChanges.length > 0 ? operationChanges.map(o => ({
          operationId: o.operation_id,
          operationName: o.operation_name,
          oldTime: o.old_time,
          newTime: o.new_time,
          workCenter: o.work_center,
        })) : undefined,
        createdAt: eco.created_at,
        updatedAt: eco.updated_at,
      };
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error('Get ECOs error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/eco - Create a new ECO
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      title, type, productId, bomId, bomVersion,
      createdBy, effectiveDate, versionUpdate,
      productChanges, componentChanges, operationChanges
    } = body;

    if (!title || !type || !productId) {
      return NextResponse.json({ error: 'Title, type, and product are required' }, { status: 400 });
    }

    const eco = await queryOne(
      `INSERT INTO eco (title, type, product_id, bom_id, bom_version, created_by, effective_date, stage, version_update)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'New', $8) RETURNING *`,
      [
        title, type, parseInt(productId),
        bomId ? parseInt(bomId) : null,
        bomVersion || null,
        createdBy || 'System',
        effectiveDate || null,
        versionUpdate !== undefined ? versionUpdate : true,
      ]
    );

    if (!eco) {
      return NextResponse.json({ error: 'Failed to create ECO' }, { status: 500 });
    }

    // Insert product changes
    if (productChanges && type === 'Product') {
      await query(
        `INSERT INTO eco_product_changes (eco_id, old_sale_price, new_sale_price, old_cost_price, new_cost_price, added_attachments, removed_attachments)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          eco.id,
          productChanges.oldSalePrice, productChanges.newSalePrice,
          productChanges.oldCostPrice, productChanges.newCostPrice,
          productChanges.addedAttachments || [],
          productChanges.removedAttachments || [],
        ]
      );
    }

    // Insert component changes
    if (componentChanges && componentChanges.length > 0) {
      for (const c of componentChanges) {
        await query(
          `INSERT INTO eco_component_changes (eco_id, component_id, component_name, old_quantity, new_quantity)
           VALUES ($1, $2, $3, $4, $5)`,
          [eco.id, c.componentId || '', c.componentName, c.oldQuantity, c.newQuantity]
        );
      }
    }

    // Insert operation changes
    if (operationChanges && operationChanges.length > 0) {
      for (const o of operationChanges) {
        await query(
          `INSERT INTO eco_operation_changes (eco_id, operation_id, operation_name, old_time, new_time, work_center)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [eco.id, o.operationId || '', o.operationName, o.oldTime, o.newTime, o.workCenter]
        );
      }
    }

    // Build detailed audit data snapshot
    const auditData: any = {
      type: 'ECO',
      ecoId: String(eco.id),
      ecoType: type,
      productId: String(productId),
      bomId: bomId ? String(bomId) : null,
      bomVersion: bomVersion || null,
      versionUpdate: versionUpdate !== undefined ? versionUpdate : true,
      effectiveDate: effectiveDate || null,
    };

    if (productChanges && type === 'Product') {
      auditData.productChanges = {
        oldSalePrice: productChanges.oldSalePrice,
        newSalePrice: productChanges.newSalePrice,
        oldCostPrice: productChanges.oldCostPrice,
        newCostPrice: productChanges.newCostPrice,
        addedAttachments: productChanges.addedAttachments || [],
        removedAttachments: productChanges.removedAttachments || [],
      };
    }

    if (componentChanges && componentChanges.length > 0) {
      auditData.componentChanges = componentChanges.map((c: any) => ({
        name: c.componentName,
        oldQty: c.oldQuantity,
        newQty: c.newQuantity,
      }));
    }

    if (operationChanges && operationChanges.length > 0) {
      auditData.operationChanges = operationChanges.map((o: any) => ({
        name: o.operationName,
        oldTime: o.oldTime,
        newTime: o.newTime,
        workCenter: o.workCenter,
      }));
    }

    // Audit log with detailed data
    await query(
      `INSERT INTO audit_logs (action, "user", details, data) VALUES ($1, $2, $3, $4)`,
      ['ECO Created', createdBy || 'System', `Created ECO: ${title}`, JSON.stringify(auditData)]
    );

    return NextResponse.json({ id: String(eco.id), message: 'ECO created' }, { status: 201 });
  } catch (error) {
    console.error('Create ECO error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
