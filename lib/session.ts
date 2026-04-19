import db from '@/lib/db'

const SESSION_COOKIE = 'tasconnect_session'
const IDLE_TIMEOUT_SECONDS = 600

export type SessionContext = {
  userId: string
  entityId: string
  roleCode: string
  driverCode: string
  userEmail: string
}

export { SESSION_COOKIE }

export function getSessionByToken(token: string): SessionContext | null {
  const session = db
    .prepare(
      `SELECT s.user_id, s.entity_id, s.role_code, s.driver_code,
              s.last_active_at, u.user_email
       FROM sessions s
       JOIN driver_users u ON u.user_id = s.user_id
       WHERE s.token = ? AND s.is_active = 1 AND s.is_deleted = 0`
    )
    .get(token) as Record<string, unknown> | undefined

  if (!session) return null

  const rawTs = (session.last_active_at as string).replace(' ', 'T') + 'Z'
  const idleSeconds = (Date.now() - new Date(rawTs).getTime()) / 1000

  if (idleSeconds > IDLE_TIMEOUT_SECONDS) {
    db.prepare(
      `UPDATE sessions
       SET is_active = 0, logged_out_at = datetime('now'), logged_out_reason = 'IDLE_TIMEOUT',
           updated_at = datetime('now'), updated_by_user_id = 'SYSTEM'
       WHERE token = ?`
    ).run(token)
    return null
  }

  db.prepare(
    `UPDATE sessions SET last_active_at = datetime('now'), updated_at = datetime('now') WHERE token = ?`
  ).run(token)

  return {
    userId: session.user_id as string,
    entityId: session.entity_id as string,
    roleCode: session.role_code as string,
    driverCode: session.driver_code as string,
    userEmail: session.user_email as string,
  }
}
