import { localDay } from './dates'
import {
  keyAccuracy,
  keySpeedWpm,
  WEAK_ACCURACY,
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
  const day = localDay()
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

export function clearKeySnapshots(): void {
  try {
    localStorage.removeItem(SNAP_KEY)
  } catch {
    /* ignore */
  }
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
    .filter((r) => r.hits >= MIN_KEY_HITS && r.accuracy < WEAK_ACCURACY)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, limit)
}
