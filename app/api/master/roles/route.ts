import { NextResponse } from 'next/server'
import db from '@/lib/db'

export async function GET() {
  try {
    const rows = db
      .prepare(
        `SELECT role_code, role_name, role_description, role_category
         FROM roles
         WHERE status = 'ACTIVE' AND is_deleted = 0
         ORDER BY role_code`
      )
      .all() as Record<string, unknown>[]
    return NextResponse.json({ roles: rows })
  } catch (err) {
    console.error('[master/roles]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
