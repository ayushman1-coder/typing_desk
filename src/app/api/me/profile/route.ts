import { requireIdentity } from '../../../../../cursor/identity'
import { updateProfileExtras, upsertProfile } from '../../../../lib/account'

export const dynamic = 'force-dynamic'

export async function PATCH(request: Request) {
  const identity = await requireIdentity(request)
  if (identity instanceof Response) return identity
  if (identity.kind !== 'person') {
    return Response.json({ error: 'not_a_person' }, { status: 403 })
  }

  await upsertProfile({
    sub: identity.sub,
    email: identity.email || '',
    name: identity.name || '',
  })

  const body = (await request.json().catch(() => ({}))) as {
    name?: string
    phone?: string
  }

  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : undefined
  const phone =
    typeof body.phone === 'string'
      ? body.phone.replace(/[^\d+\s()-]/g, '').trim().slice(0, 24)
      : undefined

  const profile = await updateProfileExtras(identity.sub, { name, phone })
  return Response.json(
    { profile },
    { headers: { 'cache-control': 'private, no-store' } },
  )
}
