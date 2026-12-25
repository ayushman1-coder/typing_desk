import {
  cloudCopy,
  saveProgress,
  type KeyStatInput,
  type ResultInput,
} from '../../../../lib/account'
import { readJsonBody } from '../../../../lib/requestGuard'
import { route } from '../../../../lib/route'

export const dynamic = 'force-dynamic'

const MAX_SESSIONS = 50
const MAX_KEYS = 80
const MAX_ID_LEN = 64
const MAX_MODE_LEN = 64
const MAX_TIP_LEN = 400
const MAX_SAMPLES = 80
const MAX_BODY_BYTES = 96 * 1024

const DAY_MS = 24 * 60 * 60 * 1000

/** The null character would cut a text short in the database. */
function cleanText(raw: string, max: number): string {
  return raw.replaceAll('\u0000', '').slice(0, max)
}

function sanitizeSession(raw: unknown): ResultInput | null {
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

/** Adds what is new on this device, then sends back the merged copy. */
export const POST = route('signedIn', 'address', async ({ request, db, person }) => {
  const body = await readJsonBody<{ sessions?: unknown; keyStats?: unknown }>(request, MAX_BODY_BYTES)
  if (!body.ok) return body.response
  const rows = (value: unknown, max: number) => (Array.isArray(value) ? value.slice(0, max) : [])
  const results = rows(body.data.sessions, MAX_SESSIONS)
    .map(sanitizeSession)
    .filter((s): s is ResultInput => s != null)
  const keys = new Map<string, KeyStatInput>()
  for (const row of rows(body.data.keyStats, MAX_KEYS)) {
    const stat = sanitizeKeyStat(row)
    if (stat) keys.set(stat.key, stat)
  }

  if (results.length > 0 || keys.size > 0) {
    await saveProgress(db, person.id, results, [...keys.values()])
  }
  return Response.json({ sub: person.id, ...(await cloudCopy(db, person.id)) })
})
