import { badRequest, json } from '../../../../../lib/pyq/http'
import {
  countFilteredQuestions,
  filterQuestionIds,
} from '../../../../../lib/pyq/queries'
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
    // Drop empty difficulty filters so null-bank data still matches.
    const filters: QuestionFilters = { ...body }
    if (filters.difficulties && filters.difficulties.length === 0) {
      delete filters.difficulties
    }
    const [ids, totalCount] = await Promise.all([
      filterQuestionIds(filters),
      countFilteredQuestions(filters),
    ])
    return json({ count: ids.length, totalCount, ids })
  } catch {
    return json({ count: 0, totalCount: 0, ids: [] })
  }
}
