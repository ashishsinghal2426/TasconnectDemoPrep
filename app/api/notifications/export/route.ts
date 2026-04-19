import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import db from '@/lib/db'

interface NotificationRow {
  message: string
  created_at: string
  is_read: number
}

/** Escape a single CSV cell value per RFC 4180. */
function escapeCsvValue(value: string): string {
  if (value.includes('"') || value.includes(',') || value.includes('\n') || value.includes('\r')) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

/** Format a SQLite datetime string (UTC) as "DD MMM YYYY HH:mm". */
function formatDateTime(sqliteDatetime: string): string {
  const date = new Date(`${sqliteDatetime.replace(' ', 'T')}Z`)
  const day = String(date.getUTCDate()).padStart(2, '0')
  const month = date.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' })
  const year = date.getUTCFullYear()
  const hours = String(date.getUTCHours()).padStart(2, '0')
  const minutes = String(date.getUTCMinutes()).padStart(2, '0')
  return `${day} ${month} ${year} ${hours}:${minutes}`
}

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const idsParam = req.nextUrl.searchParams.get('ids')
    const selectedIds = idsParam ? idsParam.split(',').filter(Boolean) : []

    let rows: NotificationRow[]
    if (selectedIds.length > 0) {
      const placeholders = selectedIds.map(() => '?').join(', ')
      rows = db
        .prepare(
          `SELECT message, created_at, is_read
           FROM   notifications
           WHERE  user_id   = ?
             AND  notification_id IN (${placeholders})
             AND  is_deleted = 0
           ORDER  BY created_at DESC`
        )
        .all(session.userId, ...selectedIds) as NotificationRow[]
    } else {
      rows = db
        .prepare(
          `SELECT message, created_at, is_read
           FROM   notifications
           WHERE  user_id   = ?
             AND  is_deleted = 0
           ORDER  BY created_at DESC`
        )
        .all(session.userId) as NotificationRow[]
    }

    const header = '#,Message,Date & Time,Status'
    const dataLines = rows.map((row, index) => {
      const rowNumber = String(index + 1)
      const message = escapeCsvValue(row.message)
      const dateTime = escapeCsvValue(formatDateTime(row.created_at))
      const status = row.is_read === 1 ? 'Read' : 'Unread'
      return `${rowNumber},${message},${dateTime},${status}`
    })

    const csvString = [header, ...dataLines].join('\r\n')

    return new NextResponse(csvString, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="notifications.csv"',
      },
    })
  } catch (err) {
    console.error('[notifications/export GET]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
