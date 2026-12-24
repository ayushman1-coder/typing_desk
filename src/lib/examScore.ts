import {
  EXAM_MISTAKE_RULES,
  type MistakeKind,
} from '../data/examRules'
import {
  getPreset,
  markingOf,
  type ExamCategory,
  type ExamPreset,
  type ScoringUnit,
} from '../data/examPresets'

export type WordToken = {
  core: string
  prefixPunct: string
  suffixPunct: string
  wsAfter: string
}

export type AlignedMistake = {
  kind: MistakeKind
  severity: 'full' | 'half'
  expected?: string
  typed?: string
  /** Index in the expected word list (omitted / match) or typed list (extra). */
  index: number
  ruleId: MistakeKind
  explain: string
  label: string
}

export type ExamComparison = {
  passageWords: number
  attemptedWords: number
  fullMistakes: number
  halfMistakes: number
  errorPercent: number
  mistakes: AlignedMistake[]
  /** Parallel to expected tokens: aligned typed token or null if omitted. */
  expectedAlign: Array<{ expected: WordToken; typed: WordToken | null; kinds: MistakeKind[] }>
  extraTyped: Array<{ token: WordToken; afterExpectedIndex: number }>
}

export type MinuteSample = {
  minute: number
  keystrokes: number
  wpm: number
}

/** Speed in each minute of the test. A last part under 10 seconds is too short to show. */
export function minuteSamples(strokesByMinute: number[], elapsedMs: number): MinuteSample[] {
  const out: MinuteSample[] = []
  for (let i = 0; i * 60_000 < elapsedMs; i++) {
    const partMs = Math.min(60_000, elapsedMs - i * 60_000)
    if (partMs < 10_000 && i > 0) break
    const keystrokes = strokesByMinute[i] ?? 0
    out.push({ minute: i + 1, keystrokes, wpm: Math.round(keystrokes / 5 / (partMs / 60_000)) })
  }
  return out
}

export type ExamScore = {
  grossWpm: number
  netWpm: number
  wpmFormula: 'exam-net' | 'practice-net'
  keyDepressions: number
  keyDepressionsPerHour: number
  fullMistakes: number
  halfMistakes: number
  errorPercent: number
  qualified: boolean
  failReasons: string[]
  comparison: ExamComparison
  durationSec: number
  language: 'english' | 'hindi'
  /** Marks when the exam publishes a marks scheme. */
  marks?: number
  marksOutOf?: number
  correctWords?: number
  formulaNote: string
  /** True when words never reached are marked as omitted (absent on old mocks). */
  untypedCounted?: boolean
  /** Seconds used for the speed figure (absent on old mocks). */
  speedSec?: number
}

const WORD_RE = /[A-Za-z0-9\u0900-\u097F]/

export function keyDepressions(text: string): number {
  return Array.from(text).length
}

export function tokenizePassage(text: string): { leadingWs: string; words: WordToken[] } {
  const leading = text.match(/^\s*/)?.[0] ?? ''
  const rest = text.slice(leading.length)
  const parts = rest.split(/(\s+)/)
  const words: WordToken[] = []
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]
    if (!part || /^\s+$/.test(part)) continue
    const wsAfter = parts[i + 1] && /^\s+$/.test(parts[i + 1]) ? parts[i + 1] : ''
    let start = 0
    let end = part.length
    while (start < end && !WORD_RE.test(part[start])) start += 1
    while (end > start && !WORD_RE.test(part[end - 1])) end -= 1
    const prefixPunct = part.slice(0, start)
    const suffixPunct = part.slice(end)
    const core = part.slice(start, end) || part
    words.push({ core, prefixPunct, suffixPunct, wsAfter })
  }
  return { leadingWs: leading, words }
}

function norm(core: string): string {
  return core.toLocaleLowerCase()
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  const m = a.length
  const n = b.length
  if (m === 0) return n
  if (n === 0) return m
  const prev = new Array<number>(n + 1)
  const cur = new Array<number>(n + 1)
  for (let j = 0; j <= n; j++) prev[j] = j
  for (let i = 1; i <= m; i++) {
    cur[0] = i
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost)
    }
    for (let j = 0; j <= n; j++) prev[j] = cur[j]
  }
  return prev[n]
}

function similar(a: string, b: string): boolean {
  if (!a || !b) return false
  if (a === b) return true
  if (a.startsWith(b) || b.startsWith(a)) return true
  const maxLen = Math.max(a.length, b.length)
  return levenshtein(a, b) <= Math.max(1, Math.floor(maxLen * 0.34))
}

function lcsPairs(a: string[], b: string[]): Array<[number, number]> {
  const m = a.length
  const n = b.length
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0))
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1])
    }
  }
  const pairs: Array<[number, number]> = []
  let i = m
  let j = n
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) {
      pairs.push([i - 1, j - 1])
      i -= 1
      j -= 1
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      i -= 1
    } else {
      j -= 1
    }
  }
  pairs.reverse()
  return pairs
}

function classifyPair(exp: WordToken, typ: WordToken): MistakeKind[] {
  const kinds: MistakeKind[] = []
  const na = norm(exp.core)
  const nb = norm(typ.core)
  if (na === nb) {
    if (exp.core !== typ.core) kinds.push('capital')
  } else if (na.startsWith(nb) || nb.startsWith(na)) {
    kinds.push('incomplete')
  } else if (similar(na, nb)) {
    kinds.push('spelling')
  } else {
    kinds.push('substituted')
  }
  if (exp.prefixPunct !== typ.prefixPunct || exp.suffixPunct !== typ.suffixPunct) {
    kinds.push('punctuation')
  }
  const expBreak = /\n\n/.test(exp.wsAfter)
  const typBreak = /\n\n/.test(typ.wsAfter)
  if (expBreak !== typBreak) kinds.push('paragraph')
  const expSpaces = exp.wsAfter.replace(/\n/g, ' ')
  const typSpaces = typ.wsAfter.replace(/\n/g, ' ')
  if (!expBreak && !typBreak && expSpaces !== typSpaces) {
    kinds.push('spacing')
  } else if (exp.wsAfter.length !== typ.wsAfter.length && !expBreak && !typBreak) {
    kinds.push('spacing')
  }
  return kinds
}

function pushMistake(
  list: AlignedMistake[],
  kind: MistakeKind,
  index: number,
  expected?: string,
  typed?: string,
) {
  const rule = EXAM_MISTAKE_RULES[kind]
  list.push({
    kind,
    severity: rule.severity,
    expected,
    typed,
    index,
    ruleId: kind,
    explain: rule.explain,
    label: rule.label,
  })
}

/**
 * Word-level alignment (LCS on normalised cores) so a skipped or extra word
 * does not throw off the rest of the passage.
 */
export function compareExamText(
  passage: string,
  typed: string,
  errorBase: 'passage' | 'attempted' = 'passage',
): ExamComparison {
  const expTok = tokenizePassage(passage)
  const typTok = tokenizePassage(typed)
  const a = expTok.words.map((w) => norm(w.core))
  const b = typTok.words.map((w) => norm(w.core))
  const pairs = lcsPairs(a, b)
  const matchedA = new Set(pairs.map(([i]) => i))
  const matchedB = new Set(pairs.map(([, j]) => j))

  const mistakes: AlignedMistake[] = []
  const expectedAlign: ExamComparison['expectedAlign'] = expTok.words.map((expected) => ({
    expected,
    typed: null,
    kinds: [] as MistakeKind[],
  }))
  const extraTyped: ExamComparison['extraTyped'] = []

  // Greedily pair similar unmatched words in each gap (spelling / incomplete).
  const substB = new Set<number>()
  const substA = new Set<number>()
  const anchors: Array<[number, number]> = [[-1, -1], ...pairs, [a.length, b.length]]
  for (let k = 1; k < anchors.length; k++) {
    const [ai, bj] = anchors[k]
    const gapA = []
    const gapB = []
    for (let i = anchors[k - 1][0] + 1; i < ai; i++) gapA.push(i)
    for (let j = anchors[k - 1][1] + 1; j < bj; j++) gapB.push(j)
    const usedB = new Set<number>()
    const found: Array<[number, number]> = []
    for (const i of gapA) {
      const hit = gapB.find((j) => !usedB.has(j) && similar(a[i], b[j]))
      if (hit != null) {
        usedB.add(hit)
        substA.add(i)
        substB.add(hit)
        matchedA.add(i)
        matchedB.add(hit)
        pairs.push([i, hit])
        found.push([i, hit])
      }
    }
    // A different word typed in place of the right one is one mistake, not a
    // missing word and an extra word.
    for (const i of gapA) {
      if (matchedA.has(i)) continue
      const hit = gapB.find(
        (j) => !usedB.has(j) && found.every(([x, y]) => (x < i ? y < j : y > j)),
      )
      if (hit == null) continue
      usedB.add(hit)
      matchedA.add(i)
      matchedB.add(hit)
      pairs.push([i, hit])
      found.push([i, hit])
    }
  }
  pairs.sort((x, y) => x[0] - y[0])

  const pairByA = new Map<number, number>()
  for (const [i, j] of pairs) pairByA.set(i, j)

  let lastA = -1
  for (let i = 0; i < expTok.words.length; i++) {
    for (let j = lastA + 1; j < (pairByA.get(i) ?? -1); j++) {
      if (matchedB.has(j)) continue
      const tok = typTok.words[j]
      extraTyped.push({ token: tok, afterExpectedIndex: i - 1 })
      const prev = i > 0 ? norm(expTok.words[i - 1].core) : ''
      const kind: MistakeKind = prev && norm(tok.core) === prev ? 'repeated' : 'extra'
      pushMistake(mistakes, kind, j, undefined, displayToken(tok))
      matchedB.add(j)
    }
    const j = pairByA.get(i)
    if (j == null) {
      expectedAlign[i].kinds = ['omitted']
      pushMistake(mistakes, 'omitted', i, displayToken(expTok.words[i]))
      continue
    }
    lastA = j
    const kinds = classifyPair(expTok.words[i], typTok.words[j])
    expectedAlign[i].typed = typTok.words[j]
    expectedAlign[i].kinds = kinds
    for (const kind of kinds) {
      pushMistake(
        mistakes,
        kind,
        i,
        displayToken(expTok.words[i]),
        displayToken(typTok.words[j]),
      )
    }
  }
  for (let j = lastA + 1; j < typTok.words.length; j++) {
    if (matchedB.has(j)) continue
    const tok = typTok.words[j]
    extraTyped.push({ token: tok, afterExpectedIndex: expTok.words.length - 1 })
    const prev =
      expTok.words.length > 0 ? norm(expTok.words[expTok.words.length - 1].core) : ''
    const kind: MistakeKind = prev && norm(tok.core) === prev ? 'repeated' : 'extra'
    pushMistake(mistakes, kind, j, undefined, displayToken(tok))
  }

  if (expTok.leadingWs.replace(/\n/g, ' ') !== tokenizePassage(typed).leadingWs.replace(/\n/g, ' ')) {
    if (expTok.leadingWs.length !== tokenizePassage(typed).leadingWs.length) {
      // leading space mismatch counts once
      const el = expTok.leadingWs
      const tl = tokenizePassage(typed).leadingWs
      if (/\n\n/.test(el) !== /\n\n/.test(tl)) {
        pushMistake(mistakes, 'paragraph', 0)
      } else if (el !== tl) {
        pushMistake(mistakes, 'spacing', 0)
      }
    }
  }

  const fullMistakes = mistakes.filter((m) => m.severity === 'full').length
  const halfMistakes = mistakes.filter((m) => m.severity === 'half').length
  const passageWords = expTok.words.length
  const attemptedWords = Math.min(
    passageWords,
    typTok.words.length + expectedAlign.filter((r) => r.kinds.includes('omitted')).length,
  )
  const denom =
    errorBase === 'attempted'
      ? Math.max(1, typTok.words.length || attemptedWords)
      : Math.max(1, passageWords)
  const errorPercent = Math.min(
    100,
    Math.round(((fullMistakes + halfMistakes / 2) * 100 * 10) / denom) / 10,
  )

  return {
    passageWords,
    attemptedWords: typTok.words.length,
    fullMistakes,
    halfMistakes,
    errorPercent,
    mistakes,
    expectedAlign,
    extraTyped,
  }
}

export function displayToken(t: WordToken): string {
  return `${t.prefixPunct}${t.core}${t.suffixPunct}`
}

export function examGrossWpm(keystrokes: number, durationSec: number): number {
  if (durationSec <= 0) return 0
  return Math.round(keystrokes / 5 / (durationSec / 60))
}

/** Exam net WPM: gross minus (full + half/2) words per minute. */
export function examNetWpm(
  keystrokes: number,
  durationSec: number,
  full: number,
  half: number,
): number {
  if (durationSec <= 0) return 0
  const minutes = durationSec / 60
  const gross = keystrokes / 5 / minutes
  const penalty = (full + half / 2) / minutes
  return Math.max(0, Math.round(gross - penalty))
}

export function kdPerHour(keystrokes: number, durationSec: number): number {
  if (durationSec <= 0) return 0
  return Math.round(keystrokes / (durationSec / 3600))
}

export function qualifyExam(opts: {
  preset: ExamPreset
  category: ExamCategory
  language: 'english' | 'hindi'
  score: Pick<
    ExamScore,
    'netWpm' | 'errorPercent' | 'keyDepressionsPerHour' | 'grossWpm'
  >
  customMaxError?: number
  customWpm?: number
}): { qualified: boolean; failReasons: string[] } {
  const { preset, category, language, score } = opts
  const maxError = opts.customMaxError ?? preset.maxErrorPct[category]
  const reasons: string[] = []
  if (score.errorPercent > maxError + 1e-9) {
    reasons.push(
      `Error ${score.errorPercent}% exceeds the ${category} limit of ${maxError}%`,
    )
  }
  const unit: ScoringUnit = preset.scoringUnit
  if (unit === 'wpm') {
    const target =
      opts.customWpm ??
      (language === 'hindi' ? preset.wpmHindi : preset.wpmEnglish)
    if (target > 0 && score.netWpm < target) {
      reasons.push(`Exam net WPM ${score.netWpm} is below the ${target} WPM target`)
    }
  }
  if (unit === 'kd-per-hour' || unit === 'key-depressions') {
    if (preset.kdPerHour > 0 && score.keyDepressionsPerHour < preset.kdPerHour) {
      reasons.push(
        `${score.keyDepressionsPerHour} key depressions/hour is below ${preset.kdPerHour}`,
      )
    }
  }
  return { qualified: reasons.length === 0, failReasons: reasons }
}

function mistakeUnits(full: number, half: number): number {
  return full + half / 2
}

/**
 * How many passage words the candidate had reached when typing stopped.
 * Word-level edit distance against every passage prefix; the cheapest prefix wins.
 * A skipped word therefore moves the reached point forward and costs one mistake,
 * instead of one omitted word plus one extra word at the end.
 */
export function reachedWords(passage: string, typed: string): number {
  const a = tokenizePassage(passage).words.map((w) => norm(w.core))
  const b = tokenizePassage(typed).words.map((w) => norm(w.core))
  if (b.length === 0) return 0
  let row = Array.from({ length: b.length + 1 }, (_, j) => j)
  let best = 0
  let bestCost = row[b.length]
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(
        row[j] + 1,
        next[j - 1] + 1,
        row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
    }
    row = next
    const cost = row[b.length]
    const closer = Math.abs(i - b.length) < Math.abs(best - b.length)
    if (cost < bestCost || (cost === bestCost && closer)) {
      best = i
      bestCost = cost
    }
  }
  return best
}

/** True when the candidate typed through to the end of the passage. */
export function finishedPassage(passage: string, typed: string): boolean {
  const total = tokenizePassage(passage).words.length
  const typedCount = tokenizePassage(typed).words.length
  return total > 0 && typedCount >= total * 0.9 && reachedWords(passage, typed) >= total
}

/**
 * Mistakes inside the stretch the candidate actually typed.
 * Words left untyped after the last reached word are unfinished work, not mistakes.
 * Notices that allow 3% of words typed use this count.
 */
export function compareAttempt(passage: string, typed: string): ExamComparison {
  const body = typed.trimEnd()
  const expected = tokenizePassage(passage).words
  const reached = Math.max(1, reachedWords(passage, body))
  const prefix = expected
    .slice(0, reached)
    .map((word, i) => displayToken(word) + (i < reached - 1 ? word.wsAfter || ' ' : ''))
    .join('')
  return compareExamText(prefix, body, 'attempted')
}

export function mistakesOnAttempt(passage: string, typed: string): number {
  const sub = compareAttempt(passage, typed)
  return mistakeUnits(sub.fullMistakes, sub.halfMistakes)
}

function exactCorrectWords(comparison: ExamComparison): number {
  return comparison.expectedAlign.filter((row) => row.typed && row.kinds.length === 0).length
}

/** Keep the typed stretch aligned, and do not paint the untyped tail as omitted unless the scheme counts left-out words. */
function comparisonForDisplay(
  passage: string,
  attempt: ExamComparison,
  restAsOmitted: boolean,
): ExamComparison {
  const expected = tokenizePassage(passage).words
  const align = expected.map((word, i) => {
    if (i < attempt.expectedAlign.length) return attempt.expectedAlign[i]
    return {
      expected: word,
      typed: null,
      kinds: restAsOmitted ? (['omitted'] as MistakeKind[]) : [],
    }
  })
  return {
    ...attempt,
    passageWords: expected.length,
    expectedAlign: align,
  }
}

/** Delhi High Court rounding: fraction 0.01–0.49 becomes 0.5, 0.51–0.99 becomes 1. */
export function roundDelhiMistakes(raw: number): number {
  const whole = Math.floor(raw + 1e-9)
  const frac = raw - whole
  if (frac < 0.005) return whole
  if (frac <= 0.49 + 1e-9) return whole + 0.5
  if (frac >= 0.51 - 1e-9) return whole + 1
  return whole + 0.5
}

function speedTarget(preset: ExamPreset, language: 'english' | 'hindi', customWpm?: number): number {
  if (customWpm && customWpm > 0) return customWpm
  return language === 'hindi' ? preset.wpmHindi : preset.wpmEnglish
}

export function scoreExam(opts: {
  passage: string
  typed: string
  durationSec: number
  preset: ExamPreset
  category: ExamCategory
  language: 'english' | 'hindi'
  customMaxError?: number
  customWpm?: number
  /**
   * Full length of the exam. When the passage is not finished, speed is worked
   * out over this time, so submitting early cannot inflate the speed.
   */
  examDurationSec?: number
}): ExamScore {
  const usedSec = Math.max(1, opts.durationSec)
  const speedSec = finishedPassage(opts.passage, opts.typed)
    ? usedSec
    : Math.max(usedSec, opts.examDurationSec ?? usedSec)
  const comparison = compareExamText(opts.passage, opts.typed, opts.preset.errorBase)
  const kd = keyDepressions(opts.typed)
  const grossWpm = examGrossWpm(kd, speedSec)
  let netWpm = examNetWpm(
    kd,
    speedSec,
    comparison.fullMistakes,
    comparison.halfMistakes,
  )
  const kph = kdPerHour(kd, speedSec)
  const marking = markingOf(opts.preset)
  const minutes = speedSec / 60
  const attempt = compareAttempt(opts.passage, opts.typed)
  const attemptUnits = mistakeUnits(attempt.fullMistakes, attempt.halfMistakes)
  let shownFull = comparison.fullMistakes
  let shownHalf = comparison.halfMistakes
  let shownComparison = comparison
  const typedWords = comparison.attemptedWords
  const attemptError =
    typedWords === 0 ? 0 : Math.min(100, Math.round((attemptUnits * 1000) / typedWords) / 10)
  let shownError = Math.min(100, comparison.errorPercent)
  const target = speedTarget(opts.preset, opts.language, opts.customWpm)
  const reasons: string[] = []
  let marks: number | undefined
  let marksOutOf: number | undefined
  let correctWords: number | undefined
  let formulaNote = 'Exam net WPM = (keystrokes ÷ 5 − full − half/2) ÷ minutes'

  // SSC divides by the whole passage, so words never reached are omissions.
  // CPCT and custom mocks count mistakes on the words typed.
  const onTypedWords = opts.preset.errorBase === 'attempted' || opts.preset.id === 'custom'
  let untypedCounted = false

  if (marking === 'ssc-net' || marking === 'ssc-error' || opts.preset.id === 'custom') {
    if (onTypedWords) {
      shownFull = attempt.fullMistakes
      shownHalf = attempt.halfMistakes
      shownComparison = comparisonForDisplay(opts.passage, attempt, false)
      shownError = attemptError
      netWpm = examNetWpm(kd, speedSec, shownFull, shownHalf)
    } else {
      // Align only the stretch that was reached, then add the words after it as
      // omitted. Aligning against the whole passage could match the last typed
      // word to a later copy of it and invent mistakes in between.
      untypedCounted = true
      const leftOut = Math.max(0, comparison.passageWords - attempt.passageWords)
      shownFull = attempt.fullMistakes + leftOut
      shownHalf = attempt.halfMistakes
      shownComparison = comparisonForDisplay(opts.passage, attempt, true)
      shownError = Math.min(
        100,
        Math.round((mistakeUnits(shownFull, shownHalf) * 1000) / Math.max(1, comparison.passageWords)) / 10,
      )
      netWpm = examNetWpm(kd, speedSec, shownFull, shownHalf)
    }
    const verdict = qualifyExam({
      preset: opts.preset,
      category: opts.category,
      language: opts.language,
      score: {
        netWpm,
        errorPercent: shownError,
        keyDepressionsPerHour: kph,
        grossWpm,
      },
      customMaxError: opts.customMaxError,
      // SSC looks only at the error percentage. The length of its passage sets the speed.
      customWpm: marking === 'ssc-error' ? 0 : opts.customWpm,
    })
    reasons.push(...verdict.failReasons)
  } else if (marking === 'cpct-correct') {
    correctWords = exactCorrectWords(attempt)
    shownFull = attempt.fullMistakes
    shownHalf = attempt.halfMistakes
    shownComparison = comparisonForDisplay(opts.passage, attempt, false)
    shownError = attemptError
    netWpm = Math.floor(correctWords / minutes)
    formulaNote = 'CPCT net speed = correct words ÷ minutes.'
    if (netWpm < target) {
      reasons.push(`Net speed ${netWpm} is below the ${target} WPM target`)
    }
  } else if (marking === 'rrb-net') {
    const charged = Math.max(0, attemptUnits - typedWords * 0.05)
    shownFull = attempt.fullMistakes
    shownHalf = attempt.halfMistakes
    shownComparison = comparisonForDisplay(opts.passage, attempt, false)
    shownError = attemptError
    netWpm = Math.max(0, Math.floor((typedWords - 10 * charged) / minutes + 1e-9))
    formulaNote =
      'Railway net speed = (words typed − 10 × mistakes above 5% of the words typed) ÷ minutes. Full mistake 1, half mistake 0.5.'
    if (netWpm < target) {
      reasons.push(`Net speed ${netWpm} is below the ${target} WPM target`)
    }
  } else if (marking === 'speed-only') {
    netWpm = Math.max(0, Math.round(kd / 5 / minutes - attemptUnits / minutes))
    shownFull = attempt.fullMistakes
    shownHalf = attempt.halfMistakes
    shownComparison = comparisonForDisplay(opts.passage, attempt, false)
    shownError = attemptError
    formulaNote =
      'Exam net WPM = (keystrokes ÷ 5 − mistakes in the words typed) ÷ minutes. This notice does not publish an error percentage, so the mock qualifies on speed.'
    if (target > 0 && netWpm < target) {
      reasons.push(`Exam net WPM ${netWpm} is below the ${target} WPM target`)
    }
  } else if (marking === 'court-mistakes' || marking === 'jja-mistakes' || marking === 'delhi-mistakes') {
    const allowedRaw = typedWords * 0.03
    const allowed = marking === 'delhi-mistakes' ? roundDelhiMistakes(allowedRaw) : allowedRaw
    shownFull = attempt.fullMistakes
    shownHalf = attempt.halfMistakes
    shownComparison = comparisonForDisplay(opts.passage, attempt, false)
    netWpm = Math.max(0, Math.round(kd / 5 / minutes - attemptUnits / minutes))
    shownError = attemptError
    formulaNote =
      marking === 'delhi-mistakes'
        ? 'Speed uses characters with space. Mistakes may be up to 3% of words typed, rounded by the Delhi High Court rule.'
        : 'Speed uses characters with space. Mistakes may be up to 3% of the words typed.'
    if (grossWpm < target) {
      reasons.push(`Speed ${grossWpm} WPM is below the ${target} WPM target`)
    }
    if (attemptUnits > allowed + 1e-9) {
      reasons.push(
        `Mistakes ${attemptUnits} exceed the allowed ${Math.round(allowed * 100) / 100} (3% of ${typedWords} words typed)`,
      )
    }
  } else if (marking === 'epfo-correct') {
    correctWords = Math.max(0, exactCorrectWords(attempt) - attempt.extraTyped.length)
    shownFull = attempt.fullMistakes
    shownHalf = attempt.halfMistakes
    shownComparison = comparisonForDisplay(opts.passage, attempt, false)
    shownError = attemptError
    netWpm = Math.round(correctWords / minutes)
    formulaNote = 'EPFO speed = correct words ÷ minutes. A word counts only when it matches the passage.'
    if (netWpm < target) {
      reasons.push(`Correct-word speed ${netWpm} is below the ${target} WPM target`)
    }
  } else if (marking === 'upsssc-free5') {
    const wordsTyped = kd / 5
    const charged = Math.max(0, attemptUnits - 5)
    shownFull = attempt.fullMistakes
    shownHalf = attempt.halfMistakes
    shownComparison = comparisonForDisplay(opts.passage, attempt, false)
    shownError = attemptError
    netWpm = Math.max(0, Math.round((wordsTyped - 5 * charged) / minutes))
    formulaNote =
      'UPSSSC net speed = (words typed − 5 × mistakes after the first 5) ÷ minutes. Full mistake 1, half mistake 0.5.'
    if (netWpm < target) {
      reasons.push(`Net speed ${netWpm} is below the ${target} WPM target`)
    }
  } else if (marking === 'rssb-marks') {
    correctWords = exactCorrectWords(attempt)
    shownFull = attempt.fullMistakes
    shownHalf = attempt.halfMistakes
    shownComparison = comparisonForDisplay(opts.passage, attempt, false)
    const rate = opts.language === 'hindi' ? 0.0625 : 0.05
    marks = Math.min(25, Math.round(correctWords * rate * 10000) / 10000)
    marksOutOf = 25
    shownError = attemptError
    netWpm = Math.round(correctWords / minutes)
    formulaNote =
      opts.language === 'hindi'
        ? 'RSSB Hindi speed marks = correct words × 0.0625, maximum 25, minimum 9.'
        : 'RSSB English speed marks = correct words × 0.05, maximum 25, minimum 9.'
    if (marks < 9) {
      reasons.push(`Speed marks ${marks} are below the minimum of 9`)
    }
  } else if (marking === 'patna-accuracy') {
    const accuracy =
      typedWords === 0 ? 0 : Math.max(0, Math.round(((typedWords - attemptUnits) / typedWords) * 10000) / 100)
    shownFull = attempt.fullMistakes
    shownHalf = attempt.halfMistakes
    shownComparison = comparisonForDisplay(opts.passage, attempt, false)
    shownError = attemptError
    marks = accuracy
    marksOutOf = 100
    const need = opts.language === 'hindi' ? 85 : 90
    formulaNote =
      'Patna High Court: accuracy percent equals marks out of 100. This mock counts a word error as 1 and a capital, space or punctuation error as 0.5.'
    if (grossWpm < target) {
      reasons.push(`Speed ${grossWpm} WPM is below the ${target} WPM target`)
    }
    if (accuracy < need) {
      reasons.push(`Accuracy ${accuracy}% is below the ${need}% minimum`)
    }
  } else if (marking === 'allahabad-marks') {
    untypedCounted = true
    const leftOut = Math.max(0, comparison.passageWords - attempt.passageWords)
    const allahabadUnits = attemptUnits + leftOut
    marks = Math.max(0, Math.round((50 - allahabadUnits * 0.1) * 100) / 100)
    shownFull = attempt.fullMistakes + leftOut
    shownHalf = attempt.halfMistakes
    shownComparison = comparisonForDisplay(opts.passage, attempt, true)
    marksOutOf = 50
    formulaNote =
      'Allahabad High Court: 50 marks, minus 0.1 for each full mistake and 0.05 for each half mistake. Minimum 25 marks and 25 words per minute.'
    if (marks < 25) {
      reasons.push(`Typing marks ${marks} are below the minimum of 25`)
    }
    if (grossWpm < target) {
      reasons.push(`Speed ${grossWpm} WPM is below the ${target} WPM target`)
    }
  }

  return {
    grossWpm,
    netWpm,
    wpmFormula: 'exam-net',
    keyDepressions: kd,
    keyDepressionsPerHour: kph,
    fullMistakes: shownFull,
    halfMistakes: shownHalf,
    errorPercent: Math.min(100, shownError),
    qualified: reasons.length === 0,
    failReasons: reasons,
    comparison: shownComparison,
    durationSec: opts.durationSec,
    language: opts.language,
    marks,
    marksOutOf,
    correctWords,
    formulaNote,
    untypedCounted,
    speedSec,
  }
}

/** Acceptance fixture used in self-test and docs. */
export const ACCEPTANCE_PASSAGE = 'The National Portal opened today.'
export const ACCEPTANCE_TYPED = 'the  extra Portal opened today.'

export function runAcceptanceChecks(): string[] {
  const fails: string[] = []
  const c = compareExamText(ACCEPTANCE_PASSAGE, ACCEPTANCE_TYPED, 'passage')
  if (c.fullMistakes !== 1 || c.halfMistakes !== 2) {
    fails.push(
      `expected 1 full + 2 half, got ${c.fullMistakes} full + ${c.halfMistakes} half (${c.mistakes.map((m) => m.kind).join(', ')})`,
    )
  }
  const kinds = c.mistakes.map((m) => m.kind).sort()
  const want = ['capital', 'spacing', 'substituted'].sort()
  if (kinds.join() !== want.join()) {
    fails.push(`kinds ${kinds.join(',')} != ${want.join(',')}`)
  }
  const portal = c.expectedAlign.find((r) => r.expected.core === 'Portal')
  if (!portal?.typed || portal.typed.core !== 'Portal') {
    fails.push('words after the wrong word were not aligned')
  }

  const preset = getPreset('ssc-cgl-dest')
  const ur = qualifyExam({
    preset,
    category: 'UR',
    language: 'english',
    score: { netWpm: 40, errorPercent: 24, keyDepressionsPerHour: 9000, grossWpm: 40 },
  })
  const sc = qualifyExam({
    preset,
    category: 'SC',
    language: 'english',
    score: { netWpm: 40, errorPercent: 24, keyDepressionsPerHour: 9000, grossWpm: 40 },
  })
  if (ur.qualified) fails.push('UR should fail at 24% when limit is 20%')
  if (!sc.qualified) fails.push('SC should pass at 24% when limit is 30%')
  return fails
}
