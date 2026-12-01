import { requireIdentity } from '../../../../../cursor/identity'
import { updateProfileExtras, upsertProfile } from '../../../../lib/account'
import {
  identityKey,
  rateLimit,
  rateLimitResponse,
} from '../../../../lib/rateLimit'
import {
  previewIsolationResponse,
  readJsonBody,
  sameOriginOrFail,
  withSecurityHeaders,
} from '../../../../lib/requestGuard'

export const dynamic = 'force-dynamic'

export async function PATCH(request: Request) {
  const originFail = sameOriginOrFail(request)
  if (originFail) return withSecurityHeaders(originFail)

  const identity = await requireIdentity(request)
  if (identity instanceof Response) return withSecurityHeaders(identity)
  if (identity.kind !== 'person') {
    return withSecurityHeaders(
      Response.json({ error: 'not_a_person' }, { status: 403 }),
    )
  }
  const limited = rateLimit(identityKey(identity.sub, 'me-profile'), 20)
  if (!limited.ok) return rateLimitResponse(limited.retryAfterSec)
  const preview = previewIsolationResponse(identity.stage)
  if (preview) return withSecurityHeaders(preview)

  await upsertProfile({
    sub: identity.sub,
    email: identity.email || '',
    name: identity.name || '',
  })

  const parsed = await readJsonBody<{ name?: string; phone?: string }>(
    request,
    4 * 1024,
  )
  if (!parsed.ok) return withSecurityHeaders(parsed.response)
  const body = parsed.data

  const name =
    typeof body.name === 'string' ? body.name.trim().slice(0, 80) : undefined
  const phone =
    typeof body.phone === 'string'
      ? body.phone.replace(/[^\d+\s()-]/g, '').trim().slice(0, 24)
      : undefined

  const profile = await updateProfileExtras(identity.sub, { name, phone })
  return withSecurityHeaders(
    Response.json(
      { profile },
      { headers: { 'cache-control': 'private, no-store' } },
    ),
  )
}
