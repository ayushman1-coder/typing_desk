/**
 * Two-way sync without double counting.
 * The server adds what it receives, so the device sends only what is new since its
 * last sync (the "baseline"), then takes the merged totals back.
 */
import { emptyPerf, type KeyPerf, type KeyPerfMap } from './keyStats'
import type { TestResult } from './stats'

const MAX_HISTORY = 50
const MAX_KNOWN_IDS = 400

export type SyncBaseline = {
  sub: string
  keys: Record<string, { correct: number; incorrect: number; correctMs: number }>
  sessionIds: string[]
}

export type CloudCopy = { sessions: TestResult[]; keyStats: KeyPerfMap }

const hits = (p: { correct: number; incorrect: number }) => p.correct + p.incorrect
const newest = <T>(rows: T[], n: number) => (n > 0 ? rows.slice(-n) : [])

export function parseBaseline(raw: string | null): SyncBaseline | null {
  if (!raw) return null
  try {
    const b = JSON.parse(raw) as SyncBaseline
    return b && typeof b.sub === 'string' && b.keys && Array.isArray(b.sessionIds) ? b : null
  } catch {
    return null
  }
}

/** Key presses made on this device since the last sync. */
export function newKeyStats(local: KeyPerfMap, baseline: SyncBaseline | null): KeyPerfMap {
  const out: KeyPerfMap = {}
  for (const [key, perf] of Object.entries(local)) {
    const old = baseline?.keys[key] ?? { correct: 0, incorrect: 0, correctMs: 0 }
    const correct = Math.max(0, perf.correct - old.correct)
    const incorrect = Math.max(0, perf.incorrect - old.incorrect)
    if (correct + incorrect === 0) continue
    out[key] = {
      correct,
      incorrect,
      correctMs: correct > 0 ? Math.max(0, perf.correctMs - old.correctMs) : 0,
      samples: newest(perf.samples, correct),
      outcomes: newest(perf.outcomes, correct + incorrect),
    }
  }
  return out
}

export function newSessions(local: TestResult[], baseline: SyncBaseline | null): TestResult[] {
  const known = new Set(baseline?.sessionIds ?? [])
  return local.filter((s) => s.counted !== false && !known.has(s.id))
}

/**
 * What the device keeps after a sync. `localNow` is read after the reply, because
 * the learner may have typed while the request was running.
 */
export function mergeCloud(opts: {
  sub: string
  baseline: SyncBaseline | null
  sentFrom: KeyPerfMap
  localKeys: KeyPerfMap
  localHistory: TestResult[]
  cloud: CloudCopy
}): { keys: KeyPerfMap; history: TestResult[]; baseline: SyncBaseline } {
  const { baseline, cloud, sentFrom, localKeys, localHistory, sub } = opts
  const otherAccount = baseline != null && baseline.sub !== sub

  const during = newKeyStats(localKeys, {
    sub,
    sessionIds: [],
    keys: sentFrom,
  })
  const keys: KeyPerfMap = {}
  const base: SyncBaseline['keys'] = {}
  const names = new Set([
    ...Object.keys(cloud.keyStats),
    ...(otherAccount ? [] : Object.keys(localKeys)),
    ...Object.keys(during),
  ])
  for (const key of names) {
    const remote: KeyPerf = cloud.keyStats[key] ?? emptyPerf()
    const sent = sentFrom[key] ?? emptyPerf()
    // If the cloud copy was deleted elsewhere, this device keeps its own numbers.
    const settled = !otherAccount && hits(sent) > hits(remote) ? sent : remote
    base[key] = {
      correct: settled.correct,
      incorrect: settled.incorrect,
      correctMs: settled.correctMs,
    }
    const extra = during[key] ?? emptyPerf()
    keys[key] = {
      correct: settled.correct + extra.correct,
      incorrect: settled.incorrect + extra.incorrect,
      correctMs: settled.correctMs + extra.correctMs,
      samples: [...settled.samples, ...extra.samples].slice(-80),
      outcomes: [...settled.outcomes, ...extra.outcomes].slice(-80),
    }
  }

  const known = new Set(baseline?.sessionIds ?? [])
  const mine = otherAccount ? localHistory.filter((s) => !known.has(s.id)) : localHistory
  const have = new Set(mine.map((s) => s.id))
  // A run synced before and now missing here was discarded or aged out. Leave it out.
  const added = cloud.sessions.filter((s) => !have.has(s.id) && (otherAccount || !known.has(s.id)))
  const history = [...mine, ...added].sort((a, b) => b.at - a.at).slice(0, MAX_HISTORY)

  const ids = new Set([...cloud.sessions.map((s) => s.id), ...(otherAccount ? [] : known)])
  return {
    keys,
    history,
    baseline: { sub, keys: base, sessionIds: [...ids].slice(0, MAX_KNOWN_IDS) },
  }
}
