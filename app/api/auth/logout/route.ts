import { NextRequest, NextResponse } from 'next/server'
import db from '@/lib/db'

const SESSION_COOKIE = 'tasconnect_session'

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value

    if (token) {
      db.prepare(
        `UPDATE sessions
         SET is_active = 0, logged_out_at = datetime('now'), logged_out_reason = 'LOGOUT',
             updated_at = datetime('now'), updated_by_user_id = 'SYSTEM'
         WHERE token = ? AND is_active = 1`
      ).run(token)
    }

    const res = NextResponse.json({ ok: true })
    res.cookies.set(SESSION_COOKIE, '', { httpOnly: true, maxAge: 0, path: '/' })
    return res
  } catch (err) {
    console.error('[logout]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
