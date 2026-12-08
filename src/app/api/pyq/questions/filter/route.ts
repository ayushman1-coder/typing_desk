import { badRequest, json } from '../../../../../lib/pyq/http'
import { filterQuestionIds } from '../../../../../lib/pyq/queries'
import type { QuestionFilters } from '../../../../../lib/pyq/types'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  let body: QuestionFilters = {}
  try {
    body = (await request.json()) as QuestionFilters
  } catch {
    return badRequest('invalid_json')
  }
  try {
    const ids = await filterQuestionIds(body)
    return json({ count: ids.length, ids })
  } catch {
    return json({ count: 0, ids: [] })
  }
}
