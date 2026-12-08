import { json, requireGuest } from '../../../../lib/pyq/http'
import { getQuestion, revisionQuestionIds } from '../../../../lib/pyq/queries'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const guest = await requireGuest(request)
  if (guest instanceof Response) return guest
  const kind = new URL(request.url).searchParams.get('kind') || 'wrong'
  try {
    const ids = await revisionQuestionIds(guest, kind, 40)
    const questions = []
    for (const id of ids.slice(0, 40)) {
      const q = await getQuestion(id, { includeAnswer: false })
      if (q) questions.push(q)
    }
    return json({ kind, ids, questions })
  } catch {
    return json({ kind, ids: [], questions: [] })
  }
}
