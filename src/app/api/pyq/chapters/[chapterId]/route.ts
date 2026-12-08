import { NextResponse } from 'next/server'
import { sql } from '../../../../../lib/db'

export async function GET(
  request: Request,
  ctx: { params: Promise<{ chapterId: string }> },
) {
  const { chapterId } = await ctx.params
  const guestId = request.headers.get('x-guest-id') || ''
  const chapters = await sql(`select * from chapters where id = $1`, [
    chapterId,
  ])
  if (!chapters[0]) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 })
  }
  const totals = await sql<{ n: number }>(
    `select count(*)::int as n from questions where chapter_id = $1`,
    [chapterId],
  )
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
  const total = totals[0]?.n || 0
  return NextResponse.json({
    chapter: chapters[0],
    stats: {
      total,
      attempted,
      correct,
      incorrect,
      unattempted: Math.max(0, total - attempted),
    },
  })
}
