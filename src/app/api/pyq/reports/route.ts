import { nanoid } from 'nanoid'
import { sql } from '../../../../lib/db'
import { badRequest, json, requireGuest } from '../../../../lib/pyq/http'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  // Admin-lite: list open reports (no auth in V1)
  const status = new URL(request.url).searchParams.get('status') || 'open'
  try {
    const rows = await sql(
      `select id, guest_id as "guestId", question_id as "questionId",
              category, details, status, created_at as "createdAt",
              admin_note as "adminNote"
       from question_reports
       where ($1 = 'all' or status = $1)
       order by created_at desc
       limit 200`,
      [status],
    )
    return json({ reports: rows })
  } catch {
    return json({ reports: [] })
  }
}

export async function POST(request: Request) {
  let body: {
    guestId?: string
    questionId?: string
    category?: string
    details?: string
  } = {}
  try {
    body = await request.json()
  } catch {
    return badRequest('invalid_json')
  }
  const guest = await requireGuest(request, body.guestId)
  if (guest instanceof Response) return guest
  if (!body.questionId) return badRequest('question_id_required')
  const category = String(body.category || 'other').slice(0, 80)
  const details = String(body.details || '').slice(0, 2000)
  const id = nanoid()
  await sql(
    `insert into question_reports (id, guest_id, question_id, category, details)
     values ($1,$2,$3,$4,$5)`,
    [id, guest, body.questionId, category, details],
  )
  return json({ id }, 201)
}
