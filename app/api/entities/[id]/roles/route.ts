import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import { listEntityRoles, addEntityRole } from '@/lib/entities'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    if (!token || !getSessionByToken(token)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    }
    return NextResponse.json({ roles: listEntityRoles(params.id) })
  } catch (err) {
    console.error('[entities/[id]/roles GET]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const body = await req.json()
    if (!body.role_code) {
      return NextResponse.json({ error: 'role_code is required.' }, { status: 400 })
    }
    addEntityRole(params.id, body.role_code, body.role_scope ?? null, session.userId)
    return NextResponse.json({ success: true }, { status: 201 })
  } catch (err) {
    console.error('[entities/[id]/roles POST]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
