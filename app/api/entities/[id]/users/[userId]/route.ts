import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import { getEntityUser, updateEntityUser, softDeleteEntityUser } from '@/lib/entities'

export async function GET(req: NextRequest, { params }: { params: { id: string; userId: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    if (!token || !getSessionByToken(token)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    }
    const user = getEntityUser(params.id, params.userId)
    if (!user) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
    return NextResponse.json({ user })
  } catch (err) {
    console.error('[entities/[id]/users/[userId] GET]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string; userId: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const body = await req.json()
    const updated = updateEntityUser(params.id, params.userId, body, session.userId)
    if (!updated) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[entities/[id]/users/[userId] PUT]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string; userId: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const deleted = softDeleteEntityUser(params.id, params.userId, session.userId)
    if (!deleted) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[entities/[id]/users/[userId] DELETE]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
