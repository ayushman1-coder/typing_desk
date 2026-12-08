import { badRequest, json, notFound, requireGuest } from '../../../../../../lib/pyq/http'
import {
  getAttemptQuestions,
  submitAttempt,
} from '../../../../../../lib/pyq/queries'

export const dynamic = 'force-dynamic'

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params
  let body: { guestId?: string } = {}
  try {
    body = await request.json()
  } catch {
    body = {}
  }
  const guest = await requireGuest(request, body.guestId)
  if (guest instanceof Response) return guest

  try {
    const attempt = await submitAttempt(id, guest)
    if (!attempt) return notFound('attempt_not_found')
    const questions = await getAttemptQuestions(id, { includeAnswers: true })
    return json({ attempt, questions })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'submit_failed'
    return badRequest(message)
  }
}
