export type CharStat = {
  correct: number
  incorrect: number
}

export type KeyErrorMap = Record<string, number>

export type TestResult = {
  id: string
  at: number
  mode: string
  durationSec: number
  rawWpm: number
  netWpm: number
  accuracy: number
  correctChars: number
  incorrectChars: number
  totalChars: number
  consistency: number
  weakKeys: { key: string; misses: number }[]
  tip: string
  endedReason?: 'idle' | 'manual' | 'complete' | 'timer'
}

/** Standard: 1 word = 5 characters including spaces. */
export function calcRawWpm(charsTyped: number, elapsedMs: number): number {
  if (elapsedMs <= 0) return 0
  const minutes = elapsedMs / 60000
  return Math.round((charsTyped / 5) / minutes)
}

/**
 * Net WPM from correct characters only (real transferable speed).
 * Accuracy is reported separately — do not subtract full error counts again
 * (that old formula zeroed net WPM after a few mistakes).
 */
export function calcNetWpm(
  correctChars: number,
  _incorrectChars: number,
  elapsedMs: number,
): number {
  if (elapsedMs <= 0) return 0
  const minutes = elapsedMs / 60000
  return Math.max(0, Math.round(correctChars / 5 / minutes))
}

export function calcAccuracy(correct: number, incorrect: number): number {
  const total = correct + incorrect
  if (total === 0) return 100
  return Math.round((correct / total) * 1000) / 10
}

/** Rough consistency from WPM samples — lower variance = higher consistency. */
export function calcConsistency(samples: number[]): number {
  if (samples.length < 2) return 100
  const mean = samples.reduce((a, b) => a + b, 0) / samples.length
  if (mean === 0) return 100
  const variance =
    samples.reduce((sum, v) => sum + (v - mean) ** 2, 0) / samples.length
  const cv = Math.sqrt(variance) / mean
  return Math.max(0, Math.min(100, Math.round((1 - cv) * 100)))
}

export function topWeakKeys(
  errors: KeyErrorMap,
  limit = 5,
): { key: string; misses: number }[] {
  return Object.entries(errors)
    .map(([key, misses]) => ({ key, misses }))
    .filter((e) => e.misses > 0)
    .sort((a, b) => b.misses - a.misses)
    .slice(0, limit)
}

export function coachingTip(
  netWpm: number,
  accuracy: number,
  weakKeys: { key: string; misses: number }[],
  personalBest?: number,
): string {
  if (personalBest && personalBest > 0 && netWpm > 0) {
    const delta = netWpm - personalBest
    if (delta >= 5) {
      return `New personal best territory — ${netWpm} net vs your best ${personalBest}. Keep this rhythm.`
    }
    if (delta < -15 && accuracy >= 92) {
      return `You're ${Math.abs(delta)} WPM under your best (${personalBest}). Accuracy is fine — ease into speed.`
    }
  }
  if (accuracy < 92) {
    const key = weakKeys[0]?.key
    return key
      ? `Slow down 10–15%. Your biggest leak is "${key}" — fix that before chasing speed.`
      : 'Prioritize accuracy. Drop speed until you stay above 95%, then raise it gradually.'
  }
  if (weakKeys.length > 0 && weakKeys[0].misses >= 3) {
    return `Drill the "${weakKeys[0].key}" key in Learn mode. Weak fingers cap your ceiling.`
  }
  if (netWpm < 40) {
    return 'Solid foundation. Use Learn → Both · upper / lower so both hands stay honest before racing the clock.'
  }
  if (netWpm < 70) {
    return 'Good pace. Switch to Real English mode — punctuation is where transferable speed is built.'
  }
  return 'Strong score. Try Exam Practice to prove it on a timed passage.'
}

export function formatKeyLabel(key: string): string {
  if (key === ' ') return 'Space'
  if (key === '\n') return 'Enter'
  return key
}
