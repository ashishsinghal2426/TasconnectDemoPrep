import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import { listEntityUsers } from '@/lib/entities'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    if (!token || !getSessionByToken(token)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    }
    return NextResponse.json({ users: listEntityUsers(params.id) })
  } catch (err) {
    console.error('[entities/[id]/users GET]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
