import { sql } from '../../../lib/db'
import { badRequest, json, requireGuest } from '../../../lib/http'
import {
  clientKey,
  rateLimit,
  rateLimitResponse,
} from '../../../lib/rateLimit'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const guest = await requireGuest(request)
  if (guest instanceof Response) return guest
  try {
    const rows = await sql(
      `select b.question_id as "questionId", b.created_at as "createdAt",
              q.stem_latex as "stemLatex", q.subject_id as "subjectId",
              q.year, q.type
       from bookmarks b
       join questions q on q.id = b.question_id
       where b.guest_id = $1
       order by b.created_at desc
       limit 200`,
      [guest],
    )
    return json({ bookmarks: rows })
  } catch {
    return json({ bookmarks: [] })
  }
}

export async function POST(request: Request) {
  const limited = rateLimit(clientKey(request, 'bookmarks'), 60)
  if (!limited.ok) return rateLimitResponse(limited.retryAfterSec)

  let body: { guestId?: string; questionId?: string } = {}
  try {
    body = await request.json()
  } catch {
    return badRequest('invalid_json')
  }
  const guest = await requireGuest(request, body.guestId)
  if (guest instanceof Response) return guest
  if (!body.questionId) return badRequest('question_id_required')

  await sql(
    `insert into bookmarks (guest_id, question_id)
     values ($1, $2)
     on conflict do nothing`,
    [guest, body.questionId],
  )
  return json({ ok: true })
}

export async function DELETE(request: Request) {
  let body: { guestId?: string; questionId?: string } = {}
  try {
    body = await request.json()
  } catch {
    /* query params fallback */
  }
  const url = new URL(request.url)
  const questionId =
    body.questionId || url.searchParams.get('questionId') || ''
  const guest = await requireGuest(
    request,
    body.guestId || url.searchParams.get('guestId'),
  )
  if (guest instanceof Response) return guest
  if (!questionId) return badRequest('question_id_required')

  await sql(
    `delete from bookmarks where guest_id = $1 and question_id = $2`,
    [guest, questionId],
  )
  return json({ ok: true })
}
