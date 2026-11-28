export type KeyPerf = {
  correct: number
  incorrect: number
  /** Sum of inter-keystroke ms for correct hits (for avg speed). */
  correctMs: number
  /** Recent correct-hit inter-keystroke times in ms (newest last). */
  samples: number[]
  /** Recent hit outcomes: 1 correct, 0 miss (newest last). */
  outcomes: number[]
}

export type KeyPerfMap = Record<string, KeyPerf>

const KEY_STATS_KEY = 'meridian-key-stats-v2'
const MAX_SAMPLES = 80
const MAX_OUTCOMES = 80

export function emptyPerf(): KeyPerf {
  return { correct: 0, incorrect: 0, correctMs: 0, samples: [], outcomes: [] }
}

function normalizePerf(raw: Partial<KeyPerf> | undefined): KeyPerf {
  const base = emptyPerf()
  if (!raw || typeof raw !== 'object') return base
  return {
    correct: Number(raw.correct) || 0,
    incorrect: Number(raw.incorrect) || 0,
    correctMs: Number(raw.correctMs) || 0,
    samples: Array.isArray(raw.samples)
      ? raw.samples.filter((n) => typeof n === 'number').slice(-MAX_SAMPLES)
      : [],
    outcomes: Array.isArray(raw.outcomes)
      ? raw.outcomes.filter((n) => n === 0 || n === 1).slice(-MAX_OUTCOMES)
      : [],
  }
}

export function loadKeyStats(): KeyPerfMap {
  try {
    const raw = localStorage.getItem(KEY_STATS_KEY) ?? localStorage.getItem('meridian-key-stats-v1')
    if (!raw) return {}
    const parsed = JSON.parse(raw) as KeyPerfMap
    if (!parsed || typeof parsed !== 'object') return {}
    const next: KeyPerfMap = {}
    for (const [key, perf] of Object.entries(parsed)) {
      next[key] = normalizePerf(perf)
    }
    return next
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
    const cur = normalizePerf(next[key])
    const add = normalizePerf(perf)
    next[key] = {
      correct: cur.correct + add.correct,
      incorrect: cur.incorrect + add.incorrect,
      correctMs: cur.correctMs + add.correctMs,
      samples: [...cur.samples, ...add.samples].slice(-MAX_SAMPLES),
      outcomes: [...cur.outcomes, ...add.outcomes].slice(-MAX_OUTCOMES),
    }
  }
  return next
}

export function clearKeyStats(): void {
  localStorage.removeItem(KEY_STATS_KEY)
  localStorage.removeItem('meridian-key-stats-v1')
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

export function msToCpm(ms: number): number {
  if (ms <= 0) return 0
  return 60000 / ms
}

export function sampleCpms(perf: KeyPerf): number[] {
  return (perf.samples ?? []).map(msToCpm)
}

export function mean(values: number[]): number {
  if (values.length === 0) return 0
  return values.reduce((a, b) => a + b, 0) / values.length
}

export function stdDev(values: number[]): number {
  if (values.length < 2) return 0
  const m = mean(values)
  const v = values.reduce((s, x) => s + (x - m) ** 2, 0) / values.length
  return Math.sqrt(v)
}

/** Lower fluctuation % = more consistent. */
export function fluctuationPct(values: number[]): number {
  const m = mean(values)
  if (m <= 0) return 0
  return Math.round((stdDev(values) / m) * 1000) / 10
}

/**
 * Combined score 0–1: darker keys should be stronger (high accuracy + relative speed).
 */
export function keyStrength(perf: KeyPerf, maxCpm: number): number {
  const total = perf.correct + perf.incorrect
  if (total === 0) return -1
  const acc = keyAccuracy(perf) / 100
  const speed = maxCpm > 0 ? Math.min(1, keySpeedCpm(perf) / maxCpm) : 0
  return acc * 0.65 + speed * 0.35
}
