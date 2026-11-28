import { requireIdentity } from '../../../../../cursor/identity'
import {
  mergeKeyStats,
  saveSessions,
  upsertProfile,
  type KeyStatInput,
  type SessionInput,
} from '../../../../lib/account'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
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
    sessions?: SessionInput[]
    keyStats?: KeyStatInput[]
  }

  const sessions = Array.isArray(body.sessions) ? body.sessions.slice(0, 50) : []
  const keyStats = Array.isArray(body.keyStats) ? body.keyStats.slice(0, 80) : []

  if (sessions.length) await saveSessions(identity.sub, sessions)
  if (keyStats.length) await mergeKeyStats(identity.sub, keyStats)

  return Response.json(
    { ok: true, savedSessions: sessions.length, savedKeys: keyStats.length },
    { headers: { 'cache-control': 'private, no-store' } },
  )
}
