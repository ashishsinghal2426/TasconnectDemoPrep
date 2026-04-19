import { NextRequest, NextResponse } from 'next/server'
import db from '@/lib/db'

const SESSION_COOKIE = 'tasconnect_session'
const IDLE_TIMEOUT_SECONDS = 600 // 10 minutes

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    if (!token) {
      return NextResponse.json({ error: 'No session.' }, { status: 401 })
    }

    const session = db
      .prepare(
        `SELECT s.*, u.user_email, u.user_role_code, u.user_status_code
         FROM sessions s
         JOIN driver_users u ON u.user_id = s.user_id
         WHERE s.token = ? AND s.is_active = 1 AND s.is_deleted = 0`
      )
      .get(token) as Record<string, unknown> | undefined

    if (!session) {
      return NextResponse.json({ error: 'Session not found.' }, { status: 401 })
    }

    // Idle timeout check
    // SQLite datetime('now') returns 'YYYY-MM-DD HH:MM:SS' in UTC — append Z so JS parses it correctly
    const rawTs = (session.last_active_at as string).replace(' ', 'T') + 'Z'
    const lastActive = new Date(rawTs).getTime()
    const idleSeconds = (Date.now() - lastActive) / 1000

    if (idleSeconds > IDLE_TIMEOUT_SECONDS) {
      db.prepare(
        `UPDATE sessions
         SET is_active = 0, logged_out_at = datetime('now'), logged_out_reason = 'IDLE_TIMEOUT',
             updated_at = datetime('now'), updated_by_user_id = 'SYSTEM'
         WHERE token = ?`
      ).run(token)

      const res = NextResponse.json({ reason: 'IDLE_TIMEOUT' }, { status: 401 })
      res.cookies.set(SESSION_COOKIE, '', { httpOnly: true, maxAge: 0, path: '/' })
      return res
    }

    // Refresh last_active_at
    db.prepare(
      `UPDATE sessions SET last_active_at = datetime('now'), updated_at = datetime('now') WHERE token = ?`
    ).run(token)

    return NextResponse.json({
      userId: session.user_id,
      entityId: session.entity_id,
      roleCode: session.role_code,
      driverCode: session.driver_code,
      userEmail: session.user_email,
    })
  } catch (err) {
    console.error('[session/validate]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
