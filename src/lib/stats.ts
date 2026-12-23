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
  /** Whole words typed with no wrong characters. */
  correctWords: number
  /** Whole words that contained at least one wrong character. */
  incorrectWords: number
  consistency: number
  weakKeys: { key: string; misses: number }[]
  tip: string
  /** Finished words that contained at least one wrong character. */
  mistypedWords?: string[]
  /** False when the run was too short to save or affect best/average. */
  counted?: boolean
  endedReason?: 'idle' | 'manual' | 'complete' | 'timer' | 'short'
  /** Passage language for live exam / Hindi runs. Practice is English. */
  language?: 'english' | 'hindi'
}

/** A run counts only after 15 seconds of typing or 50 characters. */
export const MIN_COUNTED_MS = 15_000
export const MIN_COUNTED_CHARS = 50

/** A key is named as a leak only after this many hits in the sample. */
export const MIN_WEAK_KEY_HITS = 10

const CHAR_EQUIV: Record<string, string> = {
  '—': '-',
  '–': '-',
  '−': '-',
  '“': '"',
  '”': '"',
  '„': '"',
  '‘': "'",
  '’': "'",
  '…': '.',
}

/** Treat typographic dashes and quotes as their keyboard equivalents. */
export function charsMatch(typed: string, expected: string): boolean {
  if (typed === expected) return true
  return (CHAR_EQUIV[typed] ?? typed) === (CHAR_EQUIV[expected] ?? expected)
}

/** Count finished words as correct/incorrect from typed vs expected text. */
export function countWordOutcomes(
  expected: string,
  typed: string,
): { correctWords: number; incorrectWords: number; mistypedWords: string[] } {
  const expWords = expected.split(/(\s+)/)
  let correctWords = 0
  let incorrectWords = 0
  const mistypedWords: string[] = []
  let offset = 0
  for (const part of expWords) {
    if (!part || /^\s+$/.test(part)) {
      offset += part.length
      continue
    }
    const end = offset + part.length
    if (typed.length < end) break
    const slice = typed.slice(offset, end)
    let ok = slice.length === part.length
    if (ok) {
      for (let i = 0; i < part.length; i++) {
        if (!charsMatch(slice[i], part[i])) {
          ok = false
          break
        }
      }
    }
    if (ok) correctWords += 1
    else {
      incorrectWords += 1
      mistypedWords.push(part)
    }
    offset = end
  }
  return { correctWords, incorrectWords, mistypedWords }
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
  lang: 'en' | 'hi' = 'en',
): string {
  const hi = lang === 'hi'
  if (personalBest && personalBest > 0 && netWpm > 0) {
    const delta = netWpm - personalBest
    if (delta >= 5) {
      return hi
        ? `पिछले सर्वश्रेष्ठ से ${delta} WPM तेज़। यही लय रखें।`
        : `${delta} WPM faster than your old best. Keep this rhythm.`
    }
    if (delta < -15 && accuracy >= 92) {
      return hi
        ? `आप अपने सर्वोत्तम (${personalBest}) से ${Math.abs(delta)} शब्द/मिनट पीछे हैं। शुद्धता ठीक है, इसलिए गति धीरे-धीरे बढ़ाएँ।`
        : `${Math.abs(delta)} WPM below your best of ${personalBest}. Your accuracy is fine, so add speed slowly.`
    }
  }
  if (accuracy < 92) {
    const key = weakKeys[0]?.key
    return key
      ? hi
        ? `गति थोड़ी घटाएँ। सबसे ज़्यादा गलती "${key}" कुंजी पर है, पहले इसे सुधारें।`
        : `Slow down a little. The "${key}" key costs you the most, so fix that before you chase speed.`
      : hi
        ? 'शुद्धता पहले। 95% से ऊपर रहने तक गति घटाएँ, फिर धीरे बढ़ाएँ।'
        : 'Accuracy first. Slow down until you stay above 95%, then speed up bit by bit.'
  }
  if (weakKeys.length > 0 && weakKeys[0].misses >= 3) {
    return hi
      ? `"${weakKeys[0].key}" कुंजी को सीखें मोड में दोहराएँ। यही आपकी गति रोक रही है।`
      : `Drill the "${weakKeys[0].key}" key in Learn mode. It is slowing you down.`
  }
  if (netWpm < 40) {
    return hi
      ? 'नींव अच्छी है। अभ्यास में छोटे अक्षरों के ड्रिल करें ताकि दोनों हाथ बराबर चलें, फिर गति बढ़ाएँ।'
      : 'A good base. Do the small-letter drills in Practice so both hands keep up, then go for speed.'
  }
  if (netWpm < 70) {
    return hi
      ? 'अच्छी गति। अभ्यास के ऊँचे अध्याय आज़माएँ। कठिन शब्दों से गति टिकती है।'
      : 'Good pace. Try the higher chapters in Practice. Harder words build speed that lasts.'
  }
  return hi
    ? 'मज़बूत अंक। वास्तविक परीक्षा मॉक पर इसे साबित करें।'
    : 'Strong score. Now prove it in a full mock.'
}

export function formatKeyLabel(key: string): string {
  if (key === ' ') return 'Space'
  if (key === '\n') return 'Enter'
  return key
}
