import { NextRequest, NextResponse } from 'next/server'
import db from '@/lib/db'

const SESSION_COOKIE = 'tasconnect_session'

export async function PUT(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    if (!token) {
      return NextResponse.json({ error: 'No session.' }, { status: 401 })
    }

    const result = db
      .prepare(
        `UPDATE sessions
         SET last_active_at = datetime('now'), updated_at = datetime('now')
         WHERE token = ? AND is_active = 1 AND is_deleted = 0`
      )
      .run(token)

    if (result.changes === 0) {
      return NextResponse.json({ error: 'Session not found.' }, { status: 401 })
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[session/heartbeat]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
