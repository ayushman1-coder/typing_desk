import { badRequest, json, requireGuest } from '../../../../lib/pyq/http'
import { createAttempt, listAttempts } from '../../../../lib/pyq/queries'
import type { AttemptMode, AttemptSourceType, QuestionFilters } from '../../../../lib/pyq/types'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const guest = await requireGuest(request)
  if (guest instanceof Response) return guest
  try {
    const attempts = await listAttempts(guest)
    return json({ attempts })
  } catch {
    return json({ attempts: [] })
  }
}

export async function POST(request: Request) {
  let body: {
    guestId?: string
    mode?: AttemptMode
    sourceType?: AttemptSourceType
    title?: string
    paperId?: string
    filters?: QuestionFilters
    questionIds?: string[]
    durationSec?: number
  } = {}
  try {
    body = await request.json()
  } catch {
    return badRequest('invalid_json')
  }

  const guest = await requireGuest(request, body.guestId)
  if (guest instanceof Response) return guest

  const mode = body.mode === 'practice' ? 'practice' : 'test'
  const sourceType = (body.sourceType || 'custom') as AttemptSourceType
  const title = String(body.title || 'Practice set').slice(0, 200)

  try {
    const attempt = await createAttempt({
      guestId: guest,
      mode,
      sourceType,
      title,
      paperId: body.paperId,
      filters: body.filters,
      questionIds: body.questionIds,
      durationSec: body.durationSec,
    })
    return json({ attempt }, 201)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'create_failed'
    if (message === 'no_questions') return badRequest('no_questions')
    return json({ error: message }, 500)
  }
}
