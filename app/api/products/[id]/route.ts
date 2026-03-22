import { NextRequest, NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db';

// GET /api/products/[id] - Get single product with attachments
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const product = await queryOne(
      `SELECT * FROM products WHERE id = $1`,
      [parseInt(id)]
    );

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    const attachments = await query(
      `SELECT filename FROM product_attachments WHERE product_id = $1`,
      [parseInt(id)]
    );

    const versions = await query(
      `SELECT * FROM product_versions WHERE product_id = $1 ORDER BY created_at DESC`,
      [parseInt(id)]
    );

    return NextResponse.json({
      id: String(product.id),
      name: product.name,
      currentVersion: parseFloat(product.current_version || '1.0').toFixed(1),
      salePrice: parseFloat(product.sale_price),
      costPrice: parseFloat(product.cost_price),
      status: product.status,
      createdAt: product.created_at,
      updatedAt: product.updated_at,
      attachments: attachments.map(a => a.filename),
      versions: versions.map(v => ({
        id: String(v.id),
        productId: String(v.product_id),
        version: parseFloat(v.version || '1.0').toFixed(1),
        createdAt: v.created_at,
        status: v.status,
      })),
    });
  } catch (error) {
    console.error('Get product error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT /api/products/[id] - Update product
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, salePrice, costPrice, status } = body;

    const product = await queryOne(
      `UPDATE products SET
        name = COALESCE($1, name),
        sale_price = COALESCE($2, sale_price),
        cost_price = COALESCE($3, cost_price),
        status = COALESCE($4, status),
        updated_at = NOW()
      WHERE id = $5 RETURNING *`,
      [name, salePrice, costPrice, status, parseInt(id)]
    );

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Add audit log
    await query(
      `INSERT INTO audit_logs (action, "user", details) VALUES ($1, $2, $3)`,
      ['Product Updated', 'System', `Updated product: ${product.name}`]
    );

    return NextResponse.json({
      id: String(product.id),
      name: product.name,
      currentVersion: parseFloat(product.current_version || '1.0').toFixed(1),
      salePrice: parseFloat(product.sale_price),
      costPrice: parseFloat(product.cost_price),
      status: product.status,
      createdAt: product.created_at,
      updatedAt: product.updated_at,
    });
  } catch (error) {
    console.error('Update product error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/products/[id] - Archive product
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const product = await queryOne(
      `UPDATE products SET status = 'Archived', updated_at = NOW() WHERE id = $1 RETURNING name`,
      [parseInt(id)]
    );

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Add audit log
    await query(
      `INSERT INTO audit_logs (action, "user", details) VALUES ($1, $2, $3)`,
      ['Product Archived', 'System', `Archived product: ${product.name}`]
    );

    return NextResponse.json({ message: 'Product archived' });
  } catch (error) {
    console.error('Archive product error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
