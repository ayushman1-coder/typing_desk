import { nanoid } from 'nanoid'
import { json, requireGuest } from '../../../lib/http'
import { ensureGuest } from '../../../lib/queries'
import {
  clientKey,
  rateLimit,
  rateLimitResponse,
} from '../../../lib/rateLimit'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const guest = await requireGuest(request)
  if (guest instanceof Response) return guest
  return json({ guestId: guest })
}

export async function POST(request: Request) {
  const limited = rateLimit(clientKey(request, 'guest'), 60)
  if (!limited.ok) return rateLimitResponse(limited.retryAfterSec)

  let body: { guestId?: string } = {}
  try {
    body = (await request.json()) as { guestId?: string }
  } catch {
    body = {}
  }
  const guestId =
    (typeof body.guestId === 'string' && body.guestId.trim()) ||
    request.headers.get('x-guest-id')?.trim() ||
    nanoid()
  await ensureGuest(guestId)
  return json({ guestId })
}
