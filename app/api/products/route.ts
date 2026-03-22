import { NextRequest, NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db';

// GET /api/products - List all products
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const search = searchParams.get('search');

    let sql = `
      SELECT p.*, 
        COALESCE(
          json_agg(pa.filename) FILTER (WHERE pa.id IS NOT NULL), '[]'
        ) as attachments
      FROM products p
      LEFT JOIN product_attachments pa ON pa.product_id = p.id
    `;
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (status && status !== 'all') {
      params.push(status);
      conditions.push(`p.status = $${params.length}`);
    }

    if (search) {
      params.push(`%${search}%`);
      conditions.push(`p.name ILIKE $${params.length}`);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' GROUP BY p.id ORDER BY p.updated_at DESC';

    const products = await query(sql, params);

    // Format response to match frontend types
    const formatted = products.map(p => ({
      id: String(p.id),
      name: p.name,
      currentVersion: parseFloat(p.current_version || '1.0').toFixed(1),
      salePrice: parseFloat(p.sale_price),
      costPrice: parseFloat(p.cost_price),
      status: p.status,
      createdAt: p.created_at?.toISOString?.() || p.created_at,
      updatedAt: p.updated_at?.toISOString?.() || p.updated_at,
      attachments: p.attachments || [],
    }));

    return NextResponse.json(formatted);
  } catch (error) {
    console.error('Get products error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/products - Create a new product
export async function POST(request: NextRequest) {
  try {
    const { name, salePrice, costPrice } = await request.json();

    if (!name) {
      return NextResponse.json({ error: 'Product name is required' }, { status: 400 });
    }

    const product = await queryOne(
      `INSERT INTO products (name, sale_price, cost_price, current_version, status)
       VALUES ($1, $2, $3, '1.0', 'Active')
       RETURNING *`,
      [name, salePrice || 0, costPrice || 0]
    );

    // Also create the initial version
    if (product) {
      await query(
        `INSERT INTO product_versions (product_id, version, status) VALUES ($1, '1.0', 'Current')`,
        [product.id]
      );

      // Add audit log
      await query(
        `INSERT INTO audit_logs (action, "user", details) VALUES ($1, $2, $3)`,
        ['Product Created', 'System', `Created product: ${name}`]
      );
    }

    return NextResponse.json({
      id: String(product?.id),
      name: product?.name,
      currentVersion: parseFloat(product?.current_version || '1.0').toFixed(1),
      salePrice: parseFloat(product?.sale_price),
      costPrice: parseFloat(product?.cost_price),
      status: product?.status,
      createdAt: product?.created_at,
      updatedAt: product?.updated_at,
      attachments: [],
    }, { status: 201 });
  } catch (error) {
    console.error('Create product error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
