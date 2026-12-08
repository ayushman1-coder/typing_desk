import { json, requireGuest } from '../../../../lib/pyq/http'
import { getQuestion, recommendations } from '../../../../lib/pyq/queries'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const guest = await requireGuest(request)
  if (guest instanceof Response) return guest
  try {
    const recs = await recommendations(guest)
    const questions = []
    for (const id of recs.suggestedIds.slice(0, 12)) {
      const q = await getQuestion(id, { includeAnswer: false })
      if (q) questions.push(q)
    }
    return json({ ...recs, questions })
  } catch {
    return json({ weakChapters: [], suggestedIds: [], questions: [] })
  }
}
