import { getIdentity, requireIdentity } from '../../../../cursor/identity'
import {
  accountSummary,
  deleteUserData,
  getProfile,
  listKeyStats,
  listSessions,
} from '../../../lib/account'
import {
  clientKey,
  identityKey,
  rateLimit,
  rateLimitResponse,
} from '../../../lib/rateLimit'
import {
  previewIsolationResponse,
  sameOriginOrFail,
  withSecurityHeaders,
} from '../../../lib/requestGuard'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const ipLimited = rateLimit(clientKey(request, 'me-get'), 60)
  if (!ipLimited.ok) return rateLimitResponse(ipLimited.retryAfterSec)

  const identity = await getIdentity(request)
  if (!identity.verified) {
    return withSecurityHeaders(
      Response.json(
        { signedIn: false, reason: identity.reason },
        { headers: { 'cache-control': 'private, no-store' } },
      ),
    )
  }
  if (identity.kind !== 'person') {
    return withSecurityHeaders(
      Response.json(
        { signedIn: false, reason: 'not_a_person' },
        { headers: { 'cache-control': 'private, no-store' } },
      ),
    )
  }

  const subLimited = rateLimit(identityKey(identity.sub, 'me-get'), 60)
  if (!subLimited.ok) return rateLimitResponse(subLimited.retryAfterSec)

  const preview = previewIsolationResponse(identity.stage)
  if (preview) return withSecurityHeaders(preview)

  const stored = await getProfile(identity.sub)
  if (!stored) {
    return withSecurityHeaders(
      Response.json(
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
          profile: null,
          summary: {
            sessionCount: 0,
            bestNetWpm: 0,
            avgNetWpm: 0,
            avgAccuracy: 0,
          },
          sessions: [],
          keyStats: {},
        },
        { headers: { 'cache-control': 'private, no-store' } },
      ),
    )
  }
  const summary = await accountSummary(identity.sub)
  const sessions = await listSessions(identity.sub, 30)
  const keys = await listKeyStats(identity.sub)

  return withSecurityHeaders(
    Response.json(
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
          weakKeys: (() => {
            try {
              const raw =
                typeof s.weak_keys === 'string'
                  ? JSON.parse(s.weak_keys)
                  : s.weak_keys
              return Array.isArray(raw) ? raw : []
            } catch {
              return []
            }
          })(),
        })),
          keyStats: Object.fromEntries(
          keys.map((k) => {
            const parseArr = (raw: unknown) => {
              try {
                const v = typeof raw === 'string' ? JSON.parse(raw) : raw
                return Array.isArray(v) ? v : []
              } catch {
                return []
              }
            }
            return [
              k.key_id,
              {
                correct: k.correct,
                incorrect: k.incorrect,
                correctMs: Number(k.correct_ms),
                samples: parseArr(k.samples),
                outcomes: parseArr(k.outcomes),
              },
            ]
          }),
        ),
      },
      { headers: { 'cache-control': 'private, no-store' } },
    ),
  )
}

/** Delete this signed-in user's cloud profile, sessions, and key stats. */
export async function DELETE(request: Request) {
  const originFail = sameOriginOrFail(request)
  if (originFail) return withSecurityHeaders(originFail)

  const identity = await requireIdentity(request)
  if (identity instanceof Response) return withSecurityHeaders(identity)
  if (identity.kind !== 'person') {
    return withSecurityHeaders(
      Response.json({ error: 'not_a_person' }, { status: 403 }),
    )
  }
  const limited = rateLimit(identityKey(identity.sub, 'me-delete'), 5)
  if (!limited.ok) return rateLimitResponse(limited.retryAfterSec)
  const preview = previewIsolationResponse(identity.stage)
  if (preview) return withSecurityHeaders(preview)

  const result = await deleteUserData(identity.sub)
  return withSecurityHeaders(
    Response.json(
      { ok: true, ...result },
      { headers: { 'cache-control': 'private, no-store' } },
    ),
  )
}
