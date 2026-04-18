import { NextRequest, NextResponse } from 'next/server'
import db from '@/lib/db'
import { hashPassword, generateToken, validatePasswordComplexity } from '@/lib/auth'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { first_name, last_name, user_email, password, password_confirm } = body

    // Validation
    if (!first_name || !last_name || !user_email || !password || !password_confirm) {
      return NextResponse.json({ error: 'All fields are required.' }, { status: 400 })
    }

    if (password !== password_confirm) {
      return NextResponse.json({ error: 'Passwords do not match.' }, { status: 400 })
    }

    if (!validatePasswordComplexity(password)) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters with uppercase, lowercase, and a digit.' },
        { status: 400 }
      )
    }

    // Check for duplicate email
    const existing = db
      .prepare(
        `SELECT user_id FROM driver_users WHERE LOWER(user_email) = LOWER(?) AND is_deleted = 0`
      )
      .get(user_email)

    if (existing) {
      return NextResponse.json(
        { error: 'An account with this email already exists. Please log in.' },
        { status: 409 }
      )
    }

    const userId = generateToken()
    const { hash, salt } = await hashPassword(password)
    const defaultEntityId = process.env.DEFAULT_ENTITY_ID ?? 'ent-supp-fast-001'

    // Insert driver_users
    db.prepare(
      `INSERT INTO driver_users
         (user_id, user_email, password_hash, password_salt, user_role_code,
          driver_code, entity_id, user_status_code, failed_login_count, is_locked,
          password_last_changed_at, created_at, created_by_user_id)
       VALUES (?, ?, ?, ?, 'COUNTERPARTY_USER', 'SUPPLIER', ?, 'PENDING_ACTIVATION',
               0, 0, datetime('now'), datetime('now'), 'SYSTEM')`
    ).run(userId, user_email.toLowerCase(), hash, salt, defaultEntityId)

    // Insert entity_users
    db.prepare(
      `INSERT INTO entity_users
         (entity_id, user_id, user_email, first_name, last_name,
          role_code, driver_code, user_status_code, login_enabled,
          created_at, created_by_user_id)
       VALUES (?, ?, ?, ?, ?, 'COUNTERPARTY_USER', 'SUPPLIER', 'PENDING_ACTIVATION',
               1, datetime('now'), 'SYSTEM')`
    ).run(defaultEntityId, userId, user_email.toLowerCase(), first_name, last_name)

    return NextResponse.json(
      { message: 'Your account has been created. Please check your email to activate it.' },
      { status: 201 }
    )
  } catch (err) {
    console.error('[signup]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
