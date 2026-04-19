import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import { listPrograms, createProgram } from '@/lib/programs'

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    return NextResponse.json({ programs: listPrograms(session.entityId) })
  } catch (err) {
    console.error('[programs GET]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const body = await req.json()
    if (!body.counterparty_entity_id || !body.product_id || !body.instrument_id || !body.currency_code || !body.amount || !body.due_date || !body.bank_entity_id) {
      return NextResponse.json({ error: 'counterparty_entity_id, product_id, instrument_id, currency_code, amount, due_date, and bank_entity_id are required.' }, { status: 400 })
    }
    const programId = createProgram({ ...body, entity_id: session.entityId, created_by_user_id: session.userId })
    return NextResponse.json({ programId }, { status: 201 })
  } catch (err) {
    console.error('[programs POST]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
