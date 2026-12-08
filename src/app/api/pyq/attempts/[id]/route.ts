import { json, notFound, requireGuest } from '../../../../../lib/pyq/http'
import { getAttempt, getAttemptQuestions } from '../../../../../lib/pyq/queries'

export const dynamic = 'force-dynamic'

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params
  const guest = await requireGuest(request)
  if (guest instanceof Response) return guest

  try {
    const attempt = await getAttempt(id, guest)
    if (!attempt) return notFound('attempt_not_found')

    // Practice/test: answers only after submit. Test never leaks early.
    const includeAnswers = attempt.status === 'submitted'
    const questions = await getAttemptQuestions(id, { includeAnswers })
    return json({ attempt, questions })
  } catch {
    return notFound('attempt_not_found')
  }
}
