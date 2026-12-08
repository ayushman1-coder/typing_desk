import { json, notFound } from '../../../../lib/http'
import { getQuestion } from '../../../../lib/queries'

export const dynamic = 'force-dynamic'

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params
  try {
    // Public question fetch never includes answers/solutions.
    const question = await getQuestion(id, { includeAnswer: false })
    if (!question) return notFound('question_not_found')
    return json({ question })
  } catch {
    return notFound('question_not_found')
  }
}
