import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import { listEntityProducts, enableEntityProduct } from '@/lib/entities'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    if (!token || !getSessionByToken(token)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    }
    return NextResponse.json({ products: listEntityProducts(params.id) })
  } catch (err) {
    console.error('[entities/[id]/products GET]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const body = await req.json()
    if (!body.product_id) {
      return NextResponse.json({ error: 'product_id is required.' }, { status: 400 })
    }
    enableEntityProduct(params.id, body.product_id, session.userId)
    return NextResponse.json({ success: true }, { status: 201 })
  } catch (err) {
    console.error('[entities/[id]/products POST]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
