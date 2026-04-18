import { NextRequest, NextResponse } from 'next/server'
import db from '@/lib/db'
import { verifyPassword, generateToken } from '@/lib/auth'
import { v4 as uuidv4 } from 'uuid'

const SESSION_COOKIE = 'tasconnect_session'
const SESSION_DURATION_SECONDS = 60 * 60 * 8 // 8 hours

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { user_email, password, confirmOverride } = body

    if (!user_email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 })
    }

    // Look up user (case-insensitive email)
    const user = db
      .prepare(
        `SELECT * FROM driver_users WHERE LOWER(user_email) = LOWER(?) AND is_deleted = 0`
      )
      .get(user_email) as Record<string, unknown> | undefined

    if (!user) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 })
    }

    // Check account lock first
    if (user.is_locked === 1) {
      return NextResponse.json(
        { error: 'Your account has been locked. Please contact your administrator.' },
        { status: 403 }
      )
    }

    // Check status
    if (user.user_status_code !== 'ACTIVATED') {
      const msgs: Record<string, string> = {
        PENDING_ACTIVATION: 'Your account is pending activation. Please check your email.',
        SUSPENDED: 'Your account has been suspended.',
      }
      return NextResponse.json(
        { error: msgs[user.user_status_code as string] ?? 'Your account is not active.' },
        { status: 403 }
      )
    }

    // Verify password
    const valid = await verifyPassword(password, user.password_hash as string)
    if (!valid) {
      const newCount = (user.failed_login_count as number) + 1
      const lockNow = newCount >= 5
      db.prepare(
        `UPDATE driver_users
         SET failed_login_count = ?, is_locked = ?, locked_at = CASE WHEN ? THEN datetime('now') ELSE locked_at END,
             updated_at = datetime('now'), updated_by_user_id = 'SYSTEM'
         WHERE user_id = ?`
      ).run(newCount, lockNow ? 1 : 0, lockNow ? 1 : 0, user.user_id)

      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 })
    }

    // Success — reset failed count
    db.prepare(
      `UPDATE driver_users
       SET failed_login_count = 0, last_login_at = datetime('now'),
           updated_at = datetime('now'), updated_by_user_id = 'SYSTEM'
       WHERE user_id = ?`
    ).run(user.user_id)

    // Check for existing active session
    const existing = db
      .prepare(
        `SELECT session_pk, token FROM sessions
         WHERE user_id = ? AND is_active = 1 AND is_deleted = 0`
      )
      .get(user.user_id) as Record<string, unknown> | undefined

    if (existing && !confirmOverride) {
      return NextResponse.json({ duplicateSession: true }, { status: 409 })
    }

    if (existing) {
      db.prepare(
        `UPDATE sessions
         SET is_active = 0, logged_out_at = datetime('now'), logged_out_reason = 'DUPLICATE_LOGIN',
             updated_at = datetime('now'), updated_by_user_id = 'SYSTEM'
         WHERE user_id = ? AND is_active = 1`
      ).run(user.user_id)
    }

    // Create new session
    const token = generateToken()
    const sessionId = uuidv4()
    const expiresAt = new Date(Date.now() + SESSION_DURATION_SECONDS * 1000).toISOString()

    db.prepare(
      `INSERT INTO sessions
         (session_id, token, user_id, entity_id, role_code, driver_code,
          ip_address, user_agent, created_at, last_active_at, expires_at,
          is_active, created_by_user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'), ?, 1, 'SYSTEM')`
    ).run(
      sessionId,
      token,
      user.user_id,
      user.entity_id,
      user.user_role_code,
      user.driver_code,
      req.headers.get('x-forwarded-for') ?? req.headers.get('x-real-ip') ?? null,
      req.headers.get('user-agent') ?? null,
      expiresAt
    )

    const res = NextResponse.json({
      userId: user.user_id,
      roleCode: user.user_role_code,
      entityId: user.entity_id,
      driverCode: user.driver_code,
    })

    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'strict',
      path: '/',
      maxAge: SESSION_DURATION_SECONDS,
    })

    return res
  } catch (err) {
    console.error('[login]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
