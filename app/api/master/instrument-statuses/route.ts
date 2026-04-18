import { NextResponse } from 'next/server'
import db from '@/lib/db'

export async function GET() {
  try {
    const rows = db
      .prepare(
        `SELECT instrument_status_code, instrument_status_name, status_sequence,
                is_initial_state, is_terminal_state, description
         FROM instrument_status_master
         WHERE is_deleted = 0
         ORDER BY status_sequence`
      )
      .all() as Record<string, unknown>[]
    return NextResponse.json({ statuses: rows })
  } catch (err) {
    console.error('[master/instrument-statuses]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
