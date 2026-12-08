import { badRequest, json, notFound, requireGuest } from '../../../../../../../lib/pyq/http'
import { saveAttemptResponse } from '../../../../../../../lib/pyq/queries'
import type { PaletteStatus } from '../../../../../../../lib/pyq/types'

export const dynamic = 'force-dynamic'

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; qid: string }> },
) {
  const { id, qid } = await context.params
  let body: {
    guestId?: string
    selectedOption?: string | null
    numericalResponse?: string | null
    status?: PaletteStatus
    deltaSeconds?: number
  } = {}
  try {
    body = await request.json()
  } catch {
    return badRequest('invalid_json')
  }

  const guest = await requireGuest(request, body.guestId)
  if (guest instanceof Response) return guest

  const updated = await saveAttemptResponse({
    attemptId: id,
    guestId: guest,
    questionId: qid,
    selectedOption: body.selectedOption,
    numericalResponse: body.numericalResponse,
    status: body.status,
    deltaSeconds: body.deltaSeconds,
  })
  if (!updated) return notFound('attempt_question_not_found')
  return json({ question: updated })
}
