import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import db from '@/lib/db'

export async function PATCH(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    let body: { notificationIds: unknown; isRead: unknown }
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
    }
    const { notificationIds, isRead } = body

    if (!Array.isArray(notificationIds) || notificationIds.length === 0) {
      return NextResponse.json(
        { error: 'notificationIds must be a non-empty array.' },
        { status: 400 }
      )
    }

    if (typeof isRead !== 'boolean') {
      return NextResponse.json(
        { error: 'isRead must be a boolean.' },
        { status: 400 }
      )
    }

    // Validate all IDs are strings
    if (!notificationIds.every((id) => typeof id === 'string')) {
      return NextResponse.json(
        { error: 'All notificationIds must be strings.' },
        { status: 400 }
      )
    }

    const ids = notificationIds as string[]

    // Build parameterised placeholders — always append AND user_id = ? to enforce ownership
    const placeholders = ids.map(() => '?').join(', ')
    const isReadInt = isRead ? 1 : 0

    const result = db
      .prepare(
        `UPDATE notifications
         SET    is_read            = ?,
                updated_at         = datetime('now'),
                updated_by_user_id = ?
         WHERE  notification_id IN (${placeholders})
           AND  user_id   = ?
           AND  is_deleted = 0`
      )
      .run(isReadInt, session.userId, ...ids, session.userId)

    return NextResponse.json({ updated: result.changes })
  } catch (err) {
    console.error('[notifications/read-status PATCH]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
