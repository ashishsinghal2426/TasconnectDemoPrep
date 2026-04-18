import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import db from '@/lib/db'

interface Notification {
  notification_id: string
  user_id: string
  entity_id: string | null
  message: string
  data: string | null
  is_read: number
  created_at: string
  created_by_user_id: string
  updated_at: string | null
  updated_by_user_id: string | null
}

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const notifications = db
      .prepare(
        `SELECT notification_id, user_id, entity_id, message, data, is_read,
                created_at, created_by_user_id, updated_at, updated_by_user_id
         FROM   notifications
         WHERE  user_id = ?
           AND  is_deleted = 0
         ORDER  BY created_at DESC`
      )
      .all(session.userId) as Notification[]

    return NextResponse.json({ notifications })
  } catch (err) {
    console.error('[notifications GET]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
