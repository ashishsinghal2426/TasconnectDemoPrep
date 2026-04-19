import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import {
  getInstrumentById, getAllowedActions, transitionInstrumentStatus,
  getInvoicesByStatus, resolveDDProductId
} from '@/lib/invoices'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const body = await req.json()
    const { newStatusCode, remarks } = body
    if (!newStatusCode) {
      return NextResponse.json({ error: 'newStatusCode is required.' }, { status: 400 })
    }

    const instrument = getInstrumentById(params.id)
    if (!instrument) return NextResponse.json({ error: 'Instrument not found.' }, { status: 404 })

    const productId = resolveDDProductId()
    if (!productId) return NextResponse.json({ error: 'Product not found.' }, { status: 500 })

    const allowedActions = getAllowedActions(session.entityId, productId, instrument.instrument_status_code as string)
    const matchedAction = allowedActions.find(a => a.next_instrument_status_code === newStatusCode)
    if (!matchedAction) {
      return NextResponse.json(
        { error: `Transition from ${instrument.instrument_status_code} to ${newStatusCode} is not allowed.` },
        { status: 422 }
      )
    }

    transitionInstrumentStatus(
      params.id, newStatusCode,
      matchedAction.action_code, matchedAction.action_name,
      session.userId, remarks
    )

    const updatedInvoices = getInvoicesByStatus(session.entityId, productId, newStatusCode)
    const nextAllowedActions = getAllowedActions(session.entityId, productId, newStatusCode)
    return NextResponse.json({ invoices: updatedInvoices, allowedActions: nextAllowedActions })
  } catch (err) {
    console.error('[instruments/[id]/status POST]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
