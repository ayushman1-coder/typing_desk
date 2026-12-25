import { accountRoute } from '../../../../lib/accountRoute'
import {
  cloudCopy,
  MAX_SESSIONS_PER_ACCOUNT,
  mergeKeyStats,
  saveSessions,
  upsertProfile,
  type KeyStatInput,
  type SessionInput,
} from '../../../../lib/account'
import { requireAppPerson } from '../../../../lib/appIdentity'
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

const MAX_SESSIONS = 50
const MAX_KEYS = 80
const MAX_ID_LEN = 64
const MAX_MODE_LEN = 64
const MAX_TIP_LEN = 400
const MAX_SAMPLES = 80
const MAX_BODY_BYTES = 96 * 1024

const DAY_MS = 24 * 60 * 60 * 1000

/** Postgres cannot store the null character. */
function cleanText(raw: string, max: number): string {
  return raw.replaceAll('\u0000', '').slice(0, max)
}

function sanitizeSession(raw: unknown): SessionInput | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as Record<string, unknown>
  const id = typeof s.id === 'string' ? s.id.slice(0, MAX_ID_LEN) : ''
  if (!id || !/^[\w.-]+$/.test(id)) return null

  const at = Number(s.at)
  const durationSec = Number(s.durationSec)
  const rawWpm = Number(s.rawWpm)
  const netWpm = Number(s.netWpm)
  const accuracy = Number(s.accuracy)
  const correctChars = Number(s.correctChars)
  const incorrectChars = Number(s.incorrectChars)
  const totalChars = Number(s.totalChars)
  const consistency = Number(s.consistency)
  if (
    ![
      at,
      durationSec,
      rawWpm,
      netWpm,
      accuracy,
      correctChars,
      incorrectChars,
      totalChars,
      consistency,
    ].every((n) => Number.isFinite(n))
  ) {
    return null
  }

  const mode =
    typeof s.mode === 'string' ? cleanText(s.mode, MAX_MODE_LEN) : 'unknown'
  const tip = typeof s.tip === 'string' ? cleanText(s.tip, MAX_TIP_LEN) : ''
  const weakKeys = Array.isArray(s.weakKeys)
    ? s.weakKeys
        .slice(0, 10)
        .map((w) => {
          if (!w || typeof w !== 'object') return null
          const row = w as Record<string, unknown>
          const key = typeof row.key === 'string' ? cleanText(row.key, 8) : ''
          const misses = Number(row.misses)
          if (!key || !Number.isFinite(misses)) return null
          return {
            key,
            misses: Math.max(0, Math.min(10_000, Math.round(misses))),
          }
        })
        .filter((w): w is { key: string; misses: number } => w != null)
    : []

  return {
    id,
    at: Math.max(0, Math.min(Date.now() + DAY_MS, Math.round(at))),
    mode,
    durationSec: Math.max(0, Math.min(86_400, Math.round(durationSec))),
    rawWpm: Math.max(0, Math.min(500, Math.round(rawWpm))),
    netWpm: Math.max(0, Math.min(500, Math.round(netWpm))),
    accuracy: Math.max(0, Math.min(100, accuracy)),
    correctChars: Math.max(0, Math.min(1_000_000, Math.round(correctChars))),
    incorrectChars: Math.max(0, Math.min(1_000_000, Math.round(incorrectChars))),
    totalChars: Math.max(0, Math.min(1_000_000, Math.round(totalChars))),
    consistency: Math.max(0, Math.min(100, Math.round(consistency))),
    tip,
    weakKeys,
  }
}

function sanitizeKeyStat(raw: unknown): KeyStatInput | null {
  if (!raw || typeof raw !== 'object') return null
  const row = raw as Record<string, unknown>
  const key =
    typeof row.key === 'string'
      ? cleanText(row.key, 8)
      : typeof row.key_id === 'string'
        ? cleanText(row.key_id, 8)
        : ''
  if (!key) return null
  const correct = Number(row.correct)
  const incorrect = Number(row.incorrect)
  const correctMs = Number(row.correctMs ?? row.correct_ms)
  if (![correct, incorrect, correctMs].every((n) => Number.isFinite(n))) {
    return null
  }
  const samples = Array.isArray(row.samples)
    ? row.samples
        .filter((n): n is number => typeof n === 'number' && Number.isFinite(n))
        .slice(-MAX_SAMPLES)
    : []
  const outcomes = Array.isArray(row.outcomes)
    ? row.outcomes
        .filter((n): n is 0 | 1 => n === 0 || n === 1)
        .slice(-MAX_SAMPLES)
    : []
  return {
    key,
    correct: Math.max(0, Math.min(1_000_000, Math.round(correct))),
    incorrect: Math.max(0, Math.min(1_000_000, Math.round(incorrect))),
    correctMs: Math.max(0, Math.min(1_000_000_000, Math.round(correctMs))),
    samples,
    outcomes,
  }
}

async function syncAccount(request: Request) {
  const originFail = sameOriginOrFail(request)
  if (originFail) return withSecurityHeaders(originFail)

  const identity = await requireAppPerson(request)
  if (identity instanceof Response) return withSecurityHeaders(identity)

  const limited = rateLimit(identityKey(identity.sub, 'me-sync'), 30)
  if (!limited.ok) return rateLimitResponse(limited.retryAfterSec)
  const preview = previewIsolationResponse(identity.stage)
  if (preview) return withSecurityHeaders(preview)

  await upsertProfile({
    sub: identity.sub,
    email: identity.email || '',
    name: identity.name || '',
  })

  const parsed = await readJsonBody<{
    sessions?: unknown[]
    keyStats?: unknown[]
  }>(request, MAX_BODY_BYTES)
  if (!parsed.ok) return withSecurityHeaders(parsed.response)
  const body = parsed.data

  const sessions = (Array.isArray(body.sessions) ? body.sessions : [])
    .slice(0, MAX_SESSIONS)
    .map(sanitizeSession)
    .filter((s): s is SessionInput => s != null)

  const keyStats = (Array.isArray(body.keyStats) ? body.keyStats : [])
    .slice(0, MAX_KEYS)
    .map(sanitizeKeyStat)
    .filter((k): k is KeyStatInput => k != null)

  let prunedSessions = 0
  let prunedKeys = 0
  if (sessions.length) prunedSessions = await saveSessions(identity.sub, sessions)
  if (keyStats.length) prunedKeys = await mergeKeyStats(identity.sub, keyStats)

  // The merged totals go back, so the device can show runs made elsewhere.
  const cloud = await cloudCopy(identity.sub)

  return withSecurityHeaders(
    Response.json(
      {
        ok: true,
        sub: identity.sub,
        ...cloud,
        savedSessions: sessions.length,
        savedKeys: keyStats.length,
        prunedSessions,
        prunedKeys,
        maxSessionsPerAccount: MAX_SESSIONS_PER_ACCOUNT,
      },
      { headers: { 'cache-control': 'private, no-store' } },
    ),
  )
}

export const POST = accountRoute(syncAccount)
