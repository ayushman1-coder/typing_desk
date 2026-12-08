import { json, notFound } from '../../../../../lib/pyq/http'
import { getQuestion } from '../../../../../lib/pyq/queries'

export const dynamic = 'force-dynamic'

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params
  const mode = new URL(request.url).searchParams.get('mode') || 'practice'
  const includeAnswer = mode !== 'test'
  try {
    const question = await getQuestion(id, { includeAnswer })
    if (!question) return notFound('question_not_found')
    return json({ question })
  } catch {
    return notFound('question_not_found')
  }
}
