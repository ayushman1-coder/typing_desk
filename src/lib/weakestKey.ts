import { keyAccuracy, keySpeedWpm, keyStrength, MIN_KEY_HITS, type KeyPerfMap } from './keyStats'

export type PracticeLessonId = 'both-up' | 'both-down' | 'both-mix' | 'capitals' | 'punctuation' | 'code'

/** The key that needs work most, or null when nothing stands out yet. */
export function weakestKey(stats: KeyPerfMap, script: 'english' | 'hindi'): string | null {
  const rows = Object.entries(stats).filter(([key, perf]) => {
    const fits =
      script === 'hindi' ? /^[\u0900-\u097F]$/.test(key) : /^[a-z,.;:!?'"]$/.test(key)
    return fits && perf.correct + perf.incorrect >= MIN_KEY_HITS && keyAccuracy(perf) < 97
  })
  if (rows.length === 0) return null
  const top = Math.max(1, ...rows.map(([, perf]) => keySpeedWpm(perf)))
  // The most missed key first. Between equals, the slower one.
  rows.sort(
    (a, b) =>
      keyAccuracy(a[1]) - keyAccuracy(b[1]) || keyStrength(a[1], top) - keyStrength(b[1], top),
  )
  return rows[0]![0]
}

/** The Practice drill that uses this key. */
export function lessonForKey(key: string): PracticeLessonId {
  if (/[^a-z]/.test(key)) return 'punctuation'
  if ('zxcvbnm'.includes(key)) return 'both-down'
  if ('qwertyuiop'.includes(key)) return 'both-up'
  return 'both-mix'
}
