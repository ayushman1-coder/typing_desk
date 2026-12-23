import {
  ADAPTIVE_REAL_WORDS,
  HOME_ROW_WORDS,
  STARTER_MIX_WORDS,
  uniqueWords,
} from '../data/adaptiveWords'
import { COMMON_WORDS, REAL_WORDS } from '../data/texts'
import {
  keyAccuracy,
  keySpeedWpm,
  loadKeyStats,
  MIN_KEY_HITS,
  type KeyPerf,
  type KeyPerfMap,
} from './keyStats'
import { allowedLetters, loadKeyStage, starterSet } from './keyProgress'

export type AdaptivePlan = {
  focusKeys: string[]
  allowed: Set<string>
  stageId: number
  source: string
}

function letterOnly(word: string): string {
  return word.toLowerCase().replace(/[^a-z]/g, '')
}

function wordAllowed(word: string, allowed: Set<string>): boolean {
  const letters = letterOnly(word)
  if (!letters) return false
  for (const ch of letters) {
    if (!allowed.has(ch)) return false
  }
  return true
}

/** Weakness score: higher = needs more practice. */
function weaknessScore(perf: KeyPerf): number {
  const hits = perf.correct + perf.incorrect
  if (hits < 8) return 0.55
  const acc = keyAccuracy(perf) / 100
  const wpm = keySpeedWpm(perf)
  const slow = wpm > 0 ? Math.max(0, 1 - Math.min(1, wpm / 50)) : 0.5
  return (1 - acc) * 0.7 + slow * 0.3
}

export function rankFocusKeys(
  stats: KeyPerfMap,
  allowed: Set<string>,
  limit = 4,
): string[] {
  const rows: { key: string; score: number; hits: number }[] = []
  for (const [key, perf] of Object.entries(stats)) {
    const k = key.toLowerCase()
    if (!/^[a-z]$/.test(k) || !allowed.has(k)) continue
    const hits = perf.correct + perf.incorrect
    if (hits < 5) continue
    rows.push({ key: k, score: weaknessScore(perf), hits })
  }
  rows.sort((a, b) => b.score - a.score || b.hits - a.hits)
  const focus = rows.slice(0, limit).map((r) => r.key)
  if (focus.length >= 2) return focus

  const seed = [...allowed].filter((c) => /[a-z]/.test(c)).slice(0, 4)
  return focus.length ? [...new Set([...focus, ...seed])].slice(0, 4) : seed
}

function filterPool(pool: string[], allowed: Set<string>): string[] {
  return pool.filter((w) => wordAllowed(w, allowed))
}

/** Prefer short readable words early; longer words once the alphabet grows. */
function scoreWord(word: string, focus: string[], allowedCount: number): number {
  const letters = letterOnly(word)
  const len = letters.length
  let score = 0
  if (allowedCount <= 8) {
    if (len >= 2 && len <= 5) score += 3
    else if (len === 6) score += 1
    else score -= 2
  } else if (len >= 3 && len <= 8) {
    score += 2
  }
  const focusHits = focus.filter((k) => letters.includes(k)).length
  score += focusHits * 2
  return score
}

function pickRealWord(
  pool: string[],
  focus: string[],
  allowedCount: number,
  random: boolean,
  salt: number,
): string | null {
  if (!pool.length) return null
  const ranked = pool
    .map((w) => ({ w, s: scoreWord(w, focus, allowedCount) }))
    .sort((a, b) => b.s - a.s)
  const top = ranked.slice(0, Math.min(40, ranked.length)).filter((r) => r.s >= 0)
  const bag = top.length ? top : ranked.slice(0, 20)
  if (!random) return bag[salt % bag.length]!.w
  const rich = bag.filter((r) => focus.some((k) => r.w.includes(k)))
  const use = rich.length && Math.random() < 0.8 ? rich : bag
  return use[Math.floor(Math.random() * use.length)]!.w
}

/** Last resort: short pronounceable-ish stems from allowed letters (rarely used). */
function makeFallbackStem(focus: string[], allowed: string[]): string {
  const letters = allowed.filter((c) => /[a-z]/.test(c))
  if (!letters.length) return 'as'
  const vowels = letters.filter((c) => 'aeiou'.includes(c))
  const cons = letters.filter((c) => !'aeiou'.includes(c))
  const c = (bag: string[]) =>
    bag.length ? bag[Math.floor(Math.random() * bag.length)]! : letters[0]!
  if (cons.length && vowels.length) {
    return `${c(focus.length ? focus : cons)}${c(vowels)}${c(cons)}`
  }
  return `${c(letters)}${c(letters)}`
}

export function buildAdaptivePlan(
  stats: KeyPerfMap = loadKeyStats(),
  stageId = loadKeyStage(),
  allowed = allowedLetters(),
): AdaptivePlan {
  const focusKeys = rankFocusKeys(stats, allowed, 4)
  const unlocked = [...allowed].filter((c) => /[a-z]/.test(c)).length
  const label = focusKeys.length
    ? `Learn · ${unlocked} keys · focus ${focusKeys.join(' ').toUpperCase()}`
    : `Learn · ${unlocked} keys · stage ${stageId + 1}`
  return { focusKeys, allowed, stageId, source: label }
}

function realWordPool(allowed: Set<string>): string[] {
  const pools = [
    ...STARTER_MIX_WORDS,
    ...HOME_ROW_WORDS,
    ...ADAPTIVE_REAL_WORDS,
    ...COMMON_WORDS,
    ...REAL_WORDS,
  ]
  return uniqueWords(filterPool(pools, allowed))
}

export function generateAdaptiveWords(
  count: number,
  plan: AdaptivePlan = buildAdaptivePlan(),
  random = true,
): string[] {
  const allowedList = [...plan.allowed].filter((c) => /[a-z]/.test(c))
  const uniquePools = realWordPool(plan.allowed)
  const focus = plan.focusKeys.length ? plan.focusKeys : allowedList.slice(0, 4)
  const allowedCount = allowedList.length

  const words: string[] = []
  let salt = count * 17 + focus.join('').length
  let guard = 0
  while (words.length < count && guard < count * 8) {
    salt += 1
    guard += 1
    const picked = pickRealWord(uniquePools, focus, allowedCount, random, salt)
    if (picked) {
      words.push(picked)
      continue
    }
    // Extremely small alphabet with no dictionary hits — tiny real fallbacks.
    const tiny = filterPool(HOME_ROW_WORDS, plan.allowed)
    if (tiny.length) {
      words.push(tiny[salt % tiny.length]!)
      continue
    }
    words.push(random ? makeFallbackStem(focus, allowedList) : 'as')
  }
  return words.slice(0, count)
}

export function buildAdaptiveText(
  count: number,
  stats?: KeyPerfMap,
  random = true,
): { text: string; source: string; focusKeys: string[]; wordCount: number } {
  const plan = random
    ? buildAdaptivePlan(stats ?? loadKeyStats())
    : // The server cannot see this browser's unlocked keys, so both start from the same six.
      buildAdaptivePlan({}, 0, starterSet())
  const words = generateAdaptiveWords(count, plan, random)
  return {
    text: words.join(' '),
    source: plan.source,
    focusKeys: plan.focusKeys,
    wordCount: words.length,
  }
}

export { MIN_KEY_HITS }
