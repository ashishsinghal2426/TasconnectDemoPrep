import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import {
  resolveDDProductId, validateEntityProduct, validateEntityUser,
  getInvoicesByStatus, getAllowedActions, listAllInstruments, createInstrument
} from '@/lib/invoices'

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    if (!validateEntityUser(session.entityId, session.userId)) {
      return NextResponse.json({ error: 'User not active for this entity.' }, { status: 403 })
    }

    const productId = resolveDDProductId()
    if (!productId || !validateEntityProduct(session.entityId, productId)) {
      return NextResponse.json({ error: 'Entity not enabled for Dynamic Discounting.' }, { status: 403 })
    }

    const statusCode = req.nextUrl.searchParams.get('status')
    if (!statusCode) {
      return NextResponse.json({ invoices: listAllInstruments(session.entityId) })
    }

    const invoices = getInvoicesByStatus(session.entityId, productId, statusCode)
    const allowedActions = getAllowedActions(session.entityId, productId, statusCode)
    return NextResponse.json({ invoices, allowedActions })
  } catch (err) {
    console.error('[instruments GET]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const body = await req.json()
    if (!body.source_document_number || !body.counterparty_entity_id || !body.due_date || !body.currency_code || !body.document_currency_amount) {
      return NextResponse.json({ error: 'source_document_number, counterparty_entity_id, due_date, currency_code, and document_currency_amount are required.' }, { status: 400 })
    }

    const instrumentId = createInstrument({
      ...body,
      entity_id: session.entityId,
      created_by_user_id: session.userId,
    })
    return NextResponse.json({ instrumentId }, { status: 201 })
  } catch (err) {
    console.error('[instruments POST]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
