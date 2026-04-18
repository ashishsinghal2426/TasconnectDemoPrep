import { NextRequest, NextResponse } from 'next/server'
import db from '@/lib/db'
import { hashPassword, validatePasswordComplexity } from '@/lib/auth'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { token, new_password } = body

    if (!token || !new_password) {
      return NextResponse.json({ error: 'Token and new password are required.' }, { status: 400 })
    }

    if (!validatePasswordComplexity(new_password)) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters with uppercase, lowercase, and a digit.' },
        { status: 400 }
      )
    }

    const resetToken = db
      .prepare(
        `SELECT * FROM password_reset_tokens
         WHERE token = ? AND is_deleted = 0`
      )
      .get(token) as Record<string, unknown> | undefined

    if (!resetToken) {
      return NextResponse.json({ error: 'Invalid or unknown reset token.' }, { status: 400 })
    }

    if (resetToken.is_used === 1) {
      return NextResponse.json({ error: 'This reset token has already been used.' }, { status: 400 })
    }

    const expiresAt = new Date(resetToken.expires_at as string).getTime()
    if (Date.now() > expiresAt) {
      return NextResponse.json(
        { error: 'Reset token has expired. Please request a new one.' },
        { status: 400 }
      )
    }

    const { hash, salt } = await hashPassword(new_password)

    // Update password
    db.prepare(
      `UPDATE driver_users
       SET password_hash = ?, password_salt = ?,
           password_last_changed_at = datetime('now'),
           updated_at = datetime('now'), updated_by_user_id = 'SYSTEM'
       WHERE user_id = ?`
    ).run(hash, salt, resetToken.user_id)

    // Mark token used
    db.prepare(
      `UPDATE password_reset_tokens
       SET is_used = 1, used_at = datetime('now'),
           updated_at = datetime('now'), updated_by_user_id = 'SYSTEM'
       WHERE token = ?`
    ).run(token)

    // Invalidate all active sessions
    db.prepare(
      `UPDATE sessions
       SET is_active = 0, logged_out_at = datetime('now'), logged_out_reason = 'ADMIN_REVOKE',
           updated_at = datetime('now'), updated_by_user_id = 'SYSTEM'
       WHERE user_id = ? AND is_active = 1`
    ).run(resetToken.user_id)

    return NextResponse.json({ message: 'Password updated successfully. Please log in.' })
  } catch (err) {
    console.error('[reset-password]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
