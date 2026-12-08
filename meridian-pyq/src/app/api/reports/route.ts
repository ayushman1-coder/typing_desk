import { nanoid } from 'nanoid'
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

  const limited = rateLimit(clientKey(request, 'reports-get'), 60)
  if (!limited.ok) return rateLimitResponse(limited.retryAfterSec)

  try {
    const rows = await sql(
      `select id, question_id as "questionId",
              category, details, status, created_at as "createdAt",
              admin_note as "adminNote"
       from question_reports
       where guest_id = $1
       order by created_at desc
       limit 100`,
      [guest],
    )
    return json({ reports: rows })
  } catch {
    return json({ reports: [] })
  }
}

export async function POST(request: Request) {
  const limited = rateLimit(clientKey(request, 'reports-post'), 20)
  if (!limited.ok) return rateLimitResponse(limited.retryAfterSec)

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
