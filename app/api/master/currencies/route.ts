import { NextResponse } from 'next/server'
import db from '@/lib/db'

export async function GET() {
  try {
    const rows = db
      .prepare(
        `SELECT currency_code, currency_name, currency_symbol, decimal_precision
         FROM currencies_master
         WHERE status = 'ACTIVE' AND is_deleted = 0
         ORDER BY currency_code`
      )
      .all() as Record<string, unknown>[]
    return NextResponse.json({ currencies: rows })
  } catch (err) {
    console.error('[master/currencies]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
