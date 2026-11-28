export type KeyPerf = {
  correct: number
  incorrect: number
  /** Sum of inter-keystroke ms for correct hits (for avg speed). */
  correctMs: number
}

export type KeyPerfMap = Record<string, KeyPerf>

const KEY_STATS_KEY = 'meridian-key-stats-v1'

export function emptyPerf(): KeyPerf {
  return { correct: 0, incorrect: 0, correctMs: 0 }
}

export function loadKeyStats(): KeyPerfMap {
  try {
    const raw = localStorage.getItem(KEY_STATS_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as KeyPerfMap
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function saveKeyStats(stats: KeyPerfMap): void {
  localStorage.setItem(KEY_STATS_KEY, JSON.stringify(stats))
}

export function mergeKeyStats(base: KeyPerfMap, delta: KeyPerfMap): KeyPerfMap {
  const next: KeyPerfMap = { ...base }
  for (const [key, perf] of Object.entries(delta)) {
    const cur = next[key] ?? emptyPerf()
    next[key] = {
      correct: cur.correct + perf.correct,
      incorrect: cur.incorrect + perf.incorrect,
      correctMs: cur.correctMs + perf.correctMs,
    }
  }
  return next
}

export function clearKeyStats(): void {
  localStorage.removeItem(KEY_STATS_KEY)
}

export function keyAccuracy(perf: KeyPerf): number {
  const total = perf.correct + perf.incorrect
  if (total === 0) return 100
  return (perf.correct / total) * 100
}

/** Higher = faster (chars per minute for this key). */
export function keySpeedCpm(perf: KeyPerf): number {
  if (perf.correct === 0 || perf.correctMs <= 0) return 0
  const minutes = perf.correctMs / 60000
  return perf.correct / minutes
}

/**
 * Combined score 0–1: darker keys should be stronger (high accuracy + relative speed).
 */
export function keyStrength(perf: KeyPerf, maxCpm: number): number {
  const total = perf.correct + perf.incorrect
  if (total === 0) return -1
  const acc = keyAccuracy(perf) / 100
  const speed = maxCpm > 0 ? Math.min(1, keySpeedCpm(perf) / maxCpm) : 0
  // Weight accuracy slightly more — fast wrong keys shouldn't look “strong”.
  return acc * 0.65 + speed * 0.35
}
