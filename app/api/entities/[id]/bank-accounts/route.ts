import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import { listEntityBankAccounts } from '@/lib/entities'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    if (!token || !getSessionByToken(token)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    }
    return NextResponse.json({ bankAccounts: listEntityBankAccounts(params.id) })
  } catch (err) {
    console.error('[entities/[id]/bank-accounts GET]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
