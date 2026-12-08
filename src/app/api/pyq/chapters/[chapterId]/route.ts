import { NextResponse } from 'next/server'
import { getChapter } from '../../../../../lib/pyq/queries'
import { sql } from '../../../../../lib/db'

export const dynamic = 'force-dynamic'

export async function GET(
  request: Request,
  ctx: { params: Promise<{ chapterId: string }> },
) {
  const { chapterId: rawId } = await ctx.params
  const chapterId = decodeURIComponent(rawId)
  const guestId = request.headers.get('x-guest-id') || ''

  const data = await getChapter(chapterId)
  if (!data) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 })
  }

  let attempted = 0
  let correct = 0
  let incorrect = 0
  if (guestId) {
    const stats = await sql<{
      attempted: number
      correct: number
      incorrect: number
    }>(
      `select
         count(distinct aq.question_id)::int as attempted,
         count(distinct aq.question_id) filter (where aq.is_correct)::int as correct,
         count(distinct aq.question_id) filter (where aq.is_correct = false)::int as incorrect
       from attempt_questions aq
       join test_attempts ta on ta.id = aq.attempt_id
       join questions q on q.id = aq.question_id
       where ta.guest_id = $1 and q.chapter_id = $2
         and (aq.selected_option is not null or aq.numerical_response is not null)`,
      [guestId, chapterId],
    )
    attempted = stats[0]?.attempted || 0
    correct = stats[0]?.correct || 0
    incorrect = stats[0]?.incorrect || 0
  }

  const total = data.chapter.questionCount
  return NextResponse.json({
    chapter: data.chapter,
    questions: data.questions,
    stats: {
      total,
      attempted,
      correct,
      incorrect,
      unattempted: Math.max(0, total - attempted),
    },
  })
}
