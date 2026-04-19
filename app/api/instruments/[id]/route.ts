import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import { getInstrumentById, updateInstrument, softDeleteInstrument } from '@/lib/invoices'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    if (!token || !getSessionByToken(token)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    }
    const instrument = getInstrumentById(params.id)
    if (!instrument) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
    return NextResponse.json({ instrument })
  } catch (err) {
    console.error('[instruments/[id] GET]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const body = await req.json()
    const updated = updateInstrument(params.id, body, session.userId)
    if (!updated) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[instruments/[id] PUT]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const deleted = softDeleteInstrument(params.id, session.userId)
    if (!deleted) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[instruments/[id] DELETE]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
