import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import { listEntities, createEntity } from '@/lib/entities'

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    if (!token || !getSessionByToken(token)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    }
    const typeCode = req.nextUrl.searchParams.get('type') ?? undefined
    return NextResponse.json({ entities: listEntities(typeCode) })
  } catch (err) {
    console.error('[entities GET]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const body = await req.json()
    if (!body.entity_code || !body.entity_name || !body.entity_type_code) {
      return NextResponse.json({ error: 'entity_code, entity_name, and entity_type_code are required.' }, { status: 400 })
    }
    const entityId = createEntity({ ...body, created_by_user_id: session.userId })
    return NextResponse.json({ entityId }, { status: 201 })
  } catch (err) {
    console.error('[entities POST]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
