import { NextResponse } from 'next/server'
import db from '@/lib/db'

export async function GET() {
  try {
    const rows = db
      .prepare(
        `SELECT product_id, product_code, product_name, product_family, product_variant, description
         FROM products
         WHERE status = 'ACTIVE' AND is_deleted = 0
         ORDER BY product_family, product_code`
      )
      .all() as Record<string, unknown>[]
    return NextResponse.json({ products: rows })
  } catch (err) {
    console.error('[master/products]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
