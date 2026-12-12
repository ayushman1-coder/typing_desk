import {
  keyAccuracy,
  keySpeedWpm,
  loadKeyStats,
  MIN_KEY_HITS,
  type KeyPerfMap,
} from './keyStats'

const SNAP_KEY = 'typing-desk-key-snaps-v1'
const MAX_DAYS = 60

export type DayKeySnap = {
  day: string // YYYY-MM-DD
  keys: Record<string, { accuracy: number; wpm: number; hits: number }>
}

function todayKey(d = new Date()): string {
  return d.toISOString().slice(0, 10)
}

function loadAll(): DayKeySnap[] {
  try {
    const raw = localStorage.getItem(SNAP_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as DayKeySnap[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveAll(rows: DayKeySnap[]): void {
  try {
    localStorage.setItem(SNAP_KEY, JSON.stringify(rows.slice(-MAX_DAYS)))
  } catch {
    /* ignore */
  }
}

/** Snapshot current key stats for today (overwrite same day). */
export function recordKeySnapshot(stats: KeyPerfMap = loadKeyStats()): void {
  const day = todayKey()
  const keys: DayKeySnap['keys'] = {}
  for (const [key, perf] of Object.entries(stats)) {
    const hits = perf.correct + perf.incorrect
    if (hits < 5) continue
    keys[key] = {
      accuracy: Math.round(keyAccuracy(perf) * 10) / 10,
      wpm: Math.round(keySpeedWpm(perf) * 10) / 10,
      hits,
    }
  }
  const all = loadAll().filter((r) => r.day !== day)
  all.push({ day, keys })
  saveAll(all)
}

export function loadKeySnapshots(): DayKeySnap[] {
  return loadAll()
}

export function clearKeySnapshots(): void {
  try {
    localStorage.removeItem(SNAP_KEY)
  } catch {
    /* ignore */
  }
}

export type KeyImprovement = {
  key: string
  accuracyDelta: number
  wpmDelta: number
}

/** Compare latest snapshot to one ~7 days earlier (or oldest available). */
export function improvedKeysThisWeek(
  stats: KeyPerfMap = loadKeyStats(),
): KeyImprovement[] {
  const snaps = loadAll()
  if (snaps.length === 0) return []
  const latest = snaps[snaps.length - 1]!
  const weekAgo = todayKey(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000))
  let baseline = snaps[0]!
  for (const s of snaps) {
    if (s.day <= weekAgo) baseline = s
  }
  if (baseline.day === latest.day && snaps.length > 1) {
    baseline = snaps[Math.max(0, snaps.length - 2)]!
  }

  const out: KeyImprovement[] = []
  for (const [key, nowPerf] of Object.entries(stats)) {
    const hits = nowPerf.correct + nowPerf.incorrect
    if (hits < MIN_KEY_HITS) continue
    const before = baseline.keys[key]
    if (!before || before.hits < 10) continue
    const accNow = keyAccuracy(nowPerf)
    const wpmNow = keySpeedWpm(nowPerf)
    const accuracyDelta = accNow - before.accuracy
    const wpmDelta = wpmNow - before.wpm
    if (accuracyDelta >= 2 || wpmDelta >= 3) {
      out.push({ key, accuracyDelta, wpmDelta })
    }
  }
  return out.sort(
    (a, b) => b.accuracyDelta + b.wpmDelta - (a.accuracyDelta + a.wpmDelta),
  )
}

export function stillWeakKeys(stats: KeyPerfMap = loadKeyStats(), limit = 5) {
  return Object.entries(stats)
    .map(([key, perf]) => {
      const hits = perf.correct + perf.incorrect
      return {
        key,
        hits,
        accuracy: keyAccuracy(perf),
        wpm: keySpeedWpm(perf),
      }
    })
    .filter((r) => r.hits >= MIN_KEY_HITS && r.accuracy < 92)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, limit)
}
