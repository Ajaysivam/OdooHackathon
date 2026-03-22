import { NextRequest, NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db';

// GET /api/eco/[id] - Get single ECO with all changes
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const eco = await queryOne(
      `SELECT e.*, p.name as product_name FROM eco e JOIN products p ON p.id = e.product_id WHERE e.id = $1`,
      [parseInt(id)]
    );

    if (!eco) {
      return NextResponse.json({ error: 'ECO not found' }, { status: 404 });
    }

    const productChanges = await queryOne(
      'SELECT * FROM eco_product_changes WHERE eco_id = $1',
      [parseInt(id)]
    );

    const componentChanges = await query(
      'SELECT * FROM eco_component_changes WHERE eco_id = $1',
      [parseInt(id)]
    );

    const operationChanges = await query(
      'SELECT * FROM eco_operation_changes WHERE eco_id = $1',
      [parseInt(id)]
    );

    return NextResponse.json({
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
      submissionComment: eco.submission_comment,
      rejectionComment: eco.rejection_comment,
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
    });
  } catch (error) {
    console.error('Get ECO error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT /api/eco/[id] - Update ECO (stage change or general update)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { stage, title, effectiveDate, submissionComment, rejectionComment } = body;
    console.log('Update ECO request:', { id, stage, title, rejectionComment });

    // Update basic fields
    const updates: string[] = ['updated_at = NOW()'];
    const updateParams: (string | number | boolean | null)[] = [];

    if (stage) {
      updateParams.push(stage);
      updates.push(`stage = $${updateParams.length}`);
    }
    if (title) {
      updateParams.push(title);
      updates.push(`title = $${updateParams.length}`);
    }
    if (effectiveDate) {
      updateParams.push(effectiveDate);
      updates.push(`effective_date = $${updateParams.length}`);
    }
    if (submissionComment !== undefined) {
      updateParams.push(submissionComment);
      updates.push(`submission_comment = $${updateParams.length}`);
    }
    if (rejectionComment !== undefined) {
      updateParams.push(rejectionComment);
      updates.push(`rejection_comment = $${updateParams.length}`);
    }

    console.log('Update query clauses:', updates);
    console.log('Update query params:', updateParams);

    updateParams.push(parseInt(id));

    const eco = await queryOne(
      `UPDATE eco SET ${updates.join(', ')} WHERE id = $${updateParams.length} RETURNING *`,
      updateParams
    );

    if (!eco) {
      return NextResponse.json({ error: 'ECO not found' }, { status: 404 });
    }

    // If stage changed to Done, apply the changes
    if (stage === 'Done') {
      // Apply product changes
      const productChanges = await queryOne(
        'SELECT * FROM eco_product_changes WHERE eco_id = $1',
        [parseInt(id)]
      );

      if (productChanges) {
        await query(
          `UPDATE products SET sale_price = $1, cost_price = $2, updated_at = NOW() WHERE id = $3`,
          [productChanges.new_sale_price, productChanges.new_cost_price, eco.product_id]
        );
      }

      // Fetch component and operation changes for the audit log
      const compChanges = await query(
        'SELECT * FROM eco_component_changes WHERE eco_id = $1',
        [parseInt(id)]
      );
      const opChanges = await query(
        'SELECT * FROM eco_operation_changes WHERE eco_id = $1',
        [parseInt(id)]
      );

      const auditData = {
        type: 'ECO',
        ecoId: id,
        productChanges: productChanges ? {
          oldSalePrice: productChanges.old_sale_price,
          newSalePrice: productChanges.new_sale_price,
          oldCostPrice: productChanges.old_cost_price,
          newCostPrice: productChanges.new_cost_price,
        } : null,
        componentChanges: compChanges.map(c => ({
          name: c.component_name,
          oldQty: c.old_quantity,
          newQty: c.new_quantity,
        })),
        operationChanges: opChanges.map(o => ({
          name: o.operation_name,
          oldTime: o.old_time,
          newTime: o.new_time,
          workCenter: o.work_center,
        })),
      };

      // If version update is requested, bump version
      if (eco.version_update) {
        const product = await queryOne('SELECT * FROM products WHERE id = $1', [eco.product_id]);
        if (product) {
          const currentV = parseFloat(product.current_version) || 1.0;
          const newVersion = (currentV + 0.1).toFixed(1);

          // Mark old version as Previous
          await query(
            `UPDATE product_versions SET status = 'Previous' WHERE product_id = $1 AND status = 'Current'`,
            [eco.product_id]
          );

          // Create new version
          await query(
            `INSERT INTO product_versions (product_id, version, status) VALUES ($1, $2, 'Current')`,
            [eco.product_id, newVersion]
          );

          // Update product current version
          await query(
            `UPDATE products SET current_version = $1, updated_at = NOW() WHERE id = $2`,
            [newVersion, eco.product_id]
          );
        }
      }

      await query(
        `INSERT INTO audit_logs (action, "user", details, data) VALUES ($1, $2, $3, $4)`,
        ['ECO Applied', eco.created_by, `Applied ECO: ${eco.title}`, JSON.stringify(auditData)]
      );
    } else if (stage === 'Approval') {
      // Fetch full change details for the audit snapshot
      const prodChanges = await queryOne(
        'SELECT * FROM eco_product_changes WHERE eco_id = $1',
        [parseInt(id)]
      );
      const compChangesSubmit = await query(
        'SELECT * FROM eco_component_changes WHERE eco_id = $1',
        [parseInt(id)]
      );
      const opChangesSubmit = await query(
        'SELECT * FROM eco_operation_changes WHERE eco_id = $1',
        [parseInt(id)]
      );

      const submitAuditData = {
        type: 'ECO',
        ecoId: id,
        ecoTitle: eco.title,
        ecoType: eco.type,
        stage: 'Approval',
        submissionComment: submissionComment || null,
        productChanges: prodChanges ? {
          oldSalePrice: prodChanges.old_sale_price,
          newSalePrice: prodChanges.new_sale_price,
          oldCostPrice: prodChanges.old_cost_price,
          newCostPrice: prodChanges.new_cost_price,
        } : null,
        componentChanges: compChangesSubmit.map(c => ({
          name: c.component_name,
          oldQty: c.old_quantity,
          newQty: c.new_quantity,
        })),
        operationChanges: opChangesSubmit.map(o => ({
          name: o.operation_name,
          oldTime: o.old_time,
          newTime: o.new_time,
          workCenter: o.work_center,
        })),
      };

      await query(
        `INSERT INTO audit_logs (action, "user", details, data) VALUES ($1, $2, $3, $4)`,
        ['ECO Submitted', eco.created_by, `Submitted ECO for approval: ${eco.title}`, JSON.stringify(submitAuditData)]
      );
    } else if (stage === 'Rejected') {
      // Fetch full change details for the rejection audit snapshot
      const prodChangesRej = await queryOne(
        'SELECT * FROM eco_product_changes WHERE eco_id = $1',
        [parseInt(id)]
      );
      const compChangesRej = await query(
        'SELECT * FROM eco_component_changes WHERE eco_id = $1',
        [parseInt(id)]
      );
      const opChangesRej = await query(
        'SELECT * FROM eco_operation_changes WHERE eco_id = $1',
        [parseInt(id)]
      );

      const rejectAuditData = {
        type: 'ECO',
        ecoId: id,
        ecoTitle: eco.title,
        ecoType: eco.type,
        stage: 'Rejected',
        rejectionComment: rejectionComment || null,
        productChanges: prodChangesRej ? {
          oldSalePrice: prodChangesRej.old_sale_price,
          newSalePrice: prodChangesRej.new_sale_price,
          oldCostPrice: prodChangesRej.old_cost_price,
          newCostPrice: prodChangesRej.new_cost_price,
        } : null,
        componentChanges: compChangesRej.map(c => ({
          name: c.component_name,
          oldQty: c.old_quantity,
          newQty: c.new_quantity,
        })),
        operationChanges: opChangesRej.map(o => ({
          name: o.operation_name,
          oldTime: o.old_time,
          newTime: o.new_time,
          workCenter: o.work_center,
        })),
      };

      await query(
        `INSERT INTO audit_logs (action, "user", details, data) VALUES ($1, $2, $3, $4)`,
        ['ECO Rejected', body.rejectionComment ? 'Approver' : 'System', `Rejected ECO: ${eco.title}`, JSON.stringify(rejectAuditData)]
      );
    }

    return NextResponse.json({ message: 'ECO updated' });
  } catch (error) {
    console.error('Update ECO error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
