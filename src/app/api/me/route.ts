import { getIdentity } from '../../../../cursor/identity'
import {
  accountSummary,
  getProfile,
  listKeyStats,
  listSessions,
  upsertProfile,
} from '../../../lib/account'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const identity = await getIdentity(request)
  if (!identity.verified) {
    return Response.json(
      { signedIn: false, reason: identity.reason },
      { headers: { 'cache-control': 'private, no-store' } },
    )
  }
  if (identity.kind !== 'person') {
    return Response.json(
      { signedIn: false, reason: 'not_a_person' },
      { headers: { 'cache-control': 'private, no-store' } },
    )
  }

  const profile = await upsertProfile({
    sub: identity.sub,
    email: identity.email || '',
    name: identity.name || '',
  })
  const stored = (await getProfile(identity.sub)) ?? profile
  const summary = await accountSummary(identity.sub)
  const sessions = await listSessions(identity.sub, 30)
  const keys = await listKeyStats(identity.sub)

  return Response.json(
    {
      signedIn: true,
      simulated: identity.simulated === true,
      stage: identity.stage,
      viewer: {
        sub: identity.sub,
        email: identity.email,
        emailVerified: identity.emailVerified,
        name: identity.name,
        appVisibility: identity.appVisibility,
      },
      profile: {
        email: stored.email,
        name: stored.name || identity.name || '',
        phone: stored.phone,
        createdAt: stored.created_at,
        updatedAt: stored.updated_at,
      },
      summary,
      sessions: sessions.map((s) => ({
        id: s.id,
        at: Number(s.at_ms),
        mode: s.mode,
        durationSec: s.duration_sec,
        rawWpm: s.raw_wpm,
        netWpm: s.net_wpm,
        accuracy: Number(s.accuracy),
        correctChars: s.correct_chars,
        incorrectChars: s.incorrect_chars,
        totalChars: s.total_chars,
        consistency: s.consistency,
        tip: s.tip,
        weakKeys:
          typeof s.weak_keys === 'string' ? JSON.parse(s.weak_keys) : s.weak_keys,
      })),
      keyStats: Object.fromEntries(
        keys.map((k) => [
          k.key_id,
          {
            correct: k.correct,
            incorrect: k.incorrect,
            correctMs: Number(k.correct_ms),
            samples:
              typeof k.samples === 'string' ? JSON.parse(k.samples) : k.samples ?? [],
            outcomes:
              typeof k.outcomes === 'string'
                ? JSON.parse(k.outcomes)
                : k.outcomes ?? [],
          },
        ]),
      ),
    },
    { headers: { 'cache-control': 'private, no-store' } },
  )
}
