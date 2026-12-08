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
  try {
    const rows = await sql(
      `select id, name, filters, question_count as "questionCount",
              duration_sec as "durationSec", mode, order_mode as "orderMode",
              created_at as "createdAt", updated_at as "updatedAt"
       from saved_custom_tests
       where guest_id = $1
       order by updated_at desc`,
      [guest],
    )
    return json({ savedTests: rows })
  } catch {
    return json({ savedTests: [] })
  }
}

export async function POST(request: Request) {
  const limited = rateLimit(clientKey(request, 'saved-tests'), 30)
  if (!limited.ok) return rateLimitResponse(limited.retryAfterSec)

  let body: {
    guestId?: string
    name?: string
    filters?: unknown
    questionCount?: number
    durationSec?: number
    mode?: string
    orderMode?: string
  } = {}
  try {
    body = await request.json()
  } catch {
    return badRequest('invalid_json')
  }
  const guest = await requireGuest(request, body.guestId)
  if (guest instanceof Response) return guest
  const name = String(body.name || 'Saved test').slice(0, 120)
  const id = nanoid()
  await sql(
    `insert into saved_custom_tests (
       id, guest_id, name, filters, question_count, duration_sec, mode, order_mode
     ) values ($1,$2,$3,$4::jsonb,$5,$6,$7,$8)`,
    [
      id,
      guest,
      name,
      JSON.stringify(body.filters ?? {}),
      body.questionCount ?? null,
      body.durationSec ?? null,
      body.mode === 'practice' ? 'practice' : 'test',
      body.orderMode === 'original' ? 'original' : 'random',
    ],
  )
  return json({ id }, 201)
}
