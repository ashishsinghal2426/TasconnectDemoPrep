import { NextRequest, NextResponse } from 'next/server'
import db from '@/lib/db'
import { hashPassword, generateToken, generateTempPassword } from '@/lib/auth'
import { sendPasswordResetEmail } from '@/lib/email'

const SUCCESS_MSG = 'If this email is registered, a reset email has been sent.'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { user_email } = body

    if (!user_email) {
      return NextResponse.json({ error: 'Email is required.' }, { status: 400 })
    }

    const user = db
      .prepare(
        `SELECT user_id, user_email, user_status_code
         FROM driver_users WHERE LOWER(user_email) = LOWER(?) AND is_deleted = 0`
      )
      .get(user_email) as Record<string, unknown> | undefined

    // Always return same message to prevent enumeration
    if (!user || user.user_status_code === 'SUSPENDED') {
      return NextResponse.json({ message: SUCCESS_MSG })
    }

    // Generate temp password and reset token
    const tempPassword = generateTempPassword()
    const { hash, salt } = await hashPassword(tempPassword)
    const resetToken = generateToken()
    const baseUrl = process.env.BASE_URL ?? 'http://localhost:3000'
    const resetLink = `${baseUrl}/reset-password?token=${resetToken}`

    // Update password with temp password
    db.prepare(
      `UPDATE driver_users
       SET password_hash = ?, password_salt = ?,
           password_last_changed_at = datetime('now'),
           updated_at = datetime('now'), updated_by_user_id = 'SYSTEM'
       WHERE user_id = ?`
    ).run(hash, salt, user.user_id)

    // Store reset token (expires in 30 minutes)
    db.prepare(
      `INSERT INTO password_reset_tokens
         (token, user_id, user_email, requested_at, expires_at, is_used, created_by_user_id)
       VALUES (?, ?, ?, datetime('now'), datetime('now', '+30 minutes'), 0, 'SYSTEM')`
    ).run(resetToken, user.user_id, user.user_email)

    // Send email (dev: logs to console)
    await sendPasswordResetEmail(user.user_email as string, tempPassword, resetLink)

    return NextResponse.json({ message: SUCCESS_MSG })
  } catch (err) {
    console.error('[forgot-password]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
