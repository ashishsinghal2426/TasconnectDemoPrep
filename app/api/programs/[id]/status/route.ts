import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import { getProgramById, getAllowedProgramTransitions, transitionProgramStatus } from '@/lib/programs'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const body = await req.json()
    const { newStatusCode, remarks } = body
    if (!newStatusCode) return NextResponse.json({ error: 'newStatusCode is required.' }, { status: 400 })

    const program = getProgramById(params.id)
    if (!program) return NextResponse.json({ error: 'Program not found.' }, { status: 404 })

    const allowedTransitions = getAllowedProgramTransitions(
      session.entityId, program.product_id as string, program.program_status_code as string
    )
    const matched = allowedTransitions.find((t) => (t as Record<string, unknown>).next_program_status_code === newStatusCode)
    if (!matched) {
      return NextResponse.json(
        { error: `Transition from ${program.program_status_code} to ${newStatusCode} is not allowed.` },
        { status: 422 }
      )
    }

    transitionProgramStatus(
      params.id, session.entityId, newStatusCode,
      (matched as Record<string, unknown>).action_code as string,
      (matched as Record<string, unknown>).action_name as string,
      session.userId, remarks
    )
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[programs/[id]/status POST]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
