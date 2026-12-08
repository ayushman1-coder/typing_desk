import { json } from '../../../../lib/pyq/http'
import { searchQuestions } from '../../../../lib/pyq/queries'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const q = url.searchParams.get('q') || ''
  const subject = url.searchParams.get('subject') || undefined
  const chapterId = url.searchParams.get('chapterId') || undefined
  const yearRaw = url.searchParams.get('year')
  const year = yearRaw ? Number(yearRaw) : undefined
  const limitRaw = url.searchParams.get('limit')
  const limit = limitRaw ? Number(limitRaw) : 30
  try {
    const questions = await searchQuestions({
      q,
      subject,
      chapterId,
      year: Number.isFinite(year) ? year : undefined,
      limit,
    })
    return json({ questions })
  } catch {
    return json({ questions: [] })
  }
}
