import {
  readStorage,
  removeStorage,
  STORAGE,
  writeStorage,
} from './storageKeys'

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
    const raw = readStorage(
      STORAGE.keyStats,
      STORAGE.keyStatsLegacyV2,
      STORAGE.keyStatsLegacyV1,
    )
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
  writeStorage(
    STORAGE.keyStats,
    JSON.stringify(stats),
    STORAGE.keyStatsLegacyV2,
    STORAGE.keyStatsLegacyV1,
  )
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

/** Remove one run's keystrokes from stored stats (used when that run is discarded). */
export function subtractKeyStats(base: KeyPerfMap, delta: KeyPerfMap): KeyPerfMap {
  const next: KeyPerfMap = { ...base }
  for (const [key, perf] of Object.entries(delta)) {
    const cur = normalizePerf(next[key])
    const sub = normalizePerf(perf)
    const correct = Math.max(0, cur.correct - sub.correct)
    const incorrect = Math.max(0, cur.incorrect - sub.incorrect)
    if (correct + incorrect === 0) {
      delete next[key]
      continue
    }
    next[key] = {
      correct,
      incorrect,
      correctMs: Math.max(0, cur.correctMs - sub.correctMs),
      samples: cur.samples.slice(0, Math.max(0, cur.samples.length - sub.samples.length)),
      outcomes: cur.outcomes.slice(
        0,
        Math.max(0, cur.outcomes.length - sub.outcomes.length),
      ),
    }
  }
  return next
}

export function clearKeyStats(): void {
  removeStorage(
    STORAGE.keyStats,
    STORAGE.keyStatsLegacyV2,
    STORAGE.keyStatsLegacyV1,
  )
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

/** Minimum hits before a key is ranked (avoids noisy one-off samples). */
export const MIN_KEY_HITS = 30

/** Real-life WPM for a key: 5 characters = 1 word. */
export function keySpeedWpm(perf: KeyPerf): number {
  return keySpeedCpm(perf) / 5
}

/**
 * Combined score 0–1 from real accuracy + relative WPM (not random).
 */
export function keyStrength(perf: KeyPerf, maxWpm: number): number {
  const total = perf.correct + perf.incorrect
  if (total < MIN_KEY_HITS) return -1
  const acc = keyAccuracy(perf) / 100
  const speed = maxWpm > 0 ? Math.min(1, keySpeedWpm(perf) / maxWpm) : 0
  return acc * 0.65 + speed * 0.35
}

export type StrengthTier =
  | 'super-strong'
  | 'strong'
  | 'average'
  | 'weak'
  | 'more-weak'
  | 'insufficient'

export function strengthTierLabel(tier: StrengthTier): string {
  switch (tier) {
    case 'super-strong':
      return 'Super strong'
    case 'strong':
      return 'Strong'
    case 'average':
      return 'Less strong'
    case 'weak':
      return 'Weak'
    case 'more-weak':
      return 'More weak'
    default:
      return 'Need 30+ hits'
  }
}

/** Assign graduated tiers from relative rank among keys with enough data. */
export function assignStrengthTiers(
  rankedAsc: { key: string; strength: number }[],
): Record<string, StrengthTier> {
  const out: Record<string, StrengthTier> = {}
  const n = rankedAsc.length
  if (n === 0) return out

  rankedAsc.forEach((row, index) => {
    const pct = n === 1 ? 0.5 : index / (n - 1) // 0 = weakest, 1 = strongest
    if (pct >= 0.8) out[row.key] = 'super-strong'
    else if (pct >= 0.6) out[row.key] = 'strong'
    else if (pct >= 0.4) out[row.key] = 'average'
    else if (pct >= 0.2) out[row.key] = 'weak'
    else out[row.key] = 'more-weak'
  })
  return out
}

export function tierFill(tier: StrengthTier): {
  background: string
  color: string
  borderColor: string
} {
  switch (tier) {
    case 'super-strong':
      return {
        background: 'color-mix(in srgb, var(--color-teal) 92%, var(--color-panel-muted))',
        color: 'var(--color-on-strong)',
        borderColor: 'color-mix(in srgb, var(--color-teal) 80%, var(--color-edge))',
      }
    case 'strong':
      return {
        background: 'color-mix(in srgb, var(--color-teal) 70%, var(--color-panel-muted))',
        color: 'var(--color-on-strong)',
        borderColor: 'color-mix(in srgb, var(--color-teal) 60%, var(--color-edge))',
      }
    case 'average':
      return {
        background: 'color-mix(in srgb, var(--color-teal) 42%, var(--color-panel-muted))',
        color: 'var(--color-ink)',
        borderColor: 'color-mix(in srgb, var(--color-teal) 35%, var(--color-edge))',
      }
    case 'weak':
      return {
        background: 'color-mix(in srgb, var(--color-amber) 45%, var(--color-panel-muted))',
        color: 'var(--color-ink)',
        borderColor: 'color-mix(in srgb, var(--color-amber) 40%, var(--color-edge))',
      }
    case 'more-weak':
      return {
        background: 'color-mix(in srgb, var(--color-coral) 55%, var(--color-panel-muted))',
        color: 'var(--color-on-strong)',
        borderColor: 'color-mix(in srgb, var(--color-coral) 45%, var(--color-edge))',
      }
    default:
      return {
        background: 'var(--color-panel-muted)',
        color: 'var(--color-pending)',
        borderColor: 'var(--color-edge)',
      }
  }
}
