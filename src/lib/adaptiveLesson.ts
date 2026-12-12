import { COMMON_WORDS, REAL_WORDS } from '../data/texts'
import {
  keyAccuracy,
  keySpeedWpm,
  loadKeyStats,
  MIN_KEY_HITS,
  type KeyPerf,
  type KeyPerfMap,
} from './keyStats'
import { allowedLetters, loadKeyStage } from './keyProgress'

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

  // Cold start: drill home-row letters that are unlocked.
  const seed = [...allowed].filter((c) => /[asdfjklgh]/.test(c)).slice(0, 4)
  return focus.length ? [...new Set([...focus, ...seed])].slice(0, 4) : seed
}

function filterPool(pool: string[], allowed: Set<string>): string[] {
  return pool.filter((w) => wordAllowed(w, allowed))
}

function makePseudoWord(focus: string[], allowed: string[], len = 4): string {
  const letters = allowed.filter((c) => /[a-z]/.test(c))
  if (!letters.length) return 'as'
  const out: string[] = []
  const n = Math.max(3, Math.min(6, len))
  for (let i = 0; i < n; i++) {
    const useFocus = focus.length > 0 && Math.random() < 0.55
    const bag = useFocus ? focus : letters
    out.push(bag[Math.floor(Math.random() * bag.length)]!)
  }
  return out.join('')
}

function weightedPick(pool: string[], focus: string[]): string {
  if (!pool.length) return makePseudoWord(focus, focus.length ? focus : ['a', 's'])
  // Prefer words that contain a focus letter.
  const rich = pool.filter((w) => focus.some((k) => w.toLowerCase().includes(k)))
  const bag = rich.length && Math.random() < 0.75 ? rich : pool
  return bag[Math.floor(Math.random() * bag.length)]!
}

export function buildAdaptivePlan(
  stats: KeyPerfMap = loadKeyStats(),
  stageId = loadKeyStage(),
): AdaptivePlan {
  const allowed = allowedLetters(stageId)
  const focusKeys = rankFocusKeys(stats, allowed, 4)
  const label = focusKeys.length
    ? `Adaptive · focus ${focusKeys.join(' ').toUpperCase()}`
    : `Adaptive · stage ${stageId + 1}`
  return { focusKeys, allowed, stageId, source: label }
}

function seededUnit(n: number): number {
  const x = Math.sin(n * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

export function generateAdaptiveWords(
  count: number,
  plan: AdaptivePlan = buildAdaptivePlan(),
  random = true,
): string[] {
  const allowedList = [...plan.allowed].filter((c) => /[a-z]/.test(c))
  const pools = [
    ...filterPool(COMMON_WORDS, plan.allowed),
    ...filterPool(REAL_WORDS, plan.allowed),
  ]
  const uniquePools = [...new Set(pools.map((w) => w.toLowerCase()))]
  const focus = plan.focusKeys.length ? plan.focusKeys : allowedList.slice(0, 4)

  if (!random) {
    // Stable first paint (SSR / hydration) — home-friendly stems only.
    const stems =
      uniquePools.length > 0
        ? uniquePools
        : ['ask', 'dad', 'fall', 'salad', 'flask', 'hall', 'jade', 'lass']
    const words: string[] = []
    let i = 0
    while (words.length < count) {
      words.push(stems[i % stems.length]!)
      i += 1
    }
    return words
  }

  const words: string[] = []
  let salt = count * 17 + focus.join('').length
  while (words.length < count) {
    salt += 1
    if (uniquePools.length > 8 && seededUnit(salt) < 0.7) {
      words.push(weightedPick(uniquePools, focus))
    } else {
      words.push(
        makePseudoWord(focus, allowedList, 3 + Math.floor(seededUnit(salt + 3) * 3)),
      )
    }
  }
  return words.slice(0, count)
}

export function buildAdaptiveText(
  count: number,
  stats?: KeyPerfMap,
  random = true,
): { text: string; source: string; focusKeys: string[]; wordCount: number } {
  // Starter/SSR must ignore personal stats so server and client markup match.
  const plan = random
    ? buildAdaptivePlan(stats ?? loadKeyStats())
    : buildAdaptivePlan({}, 0)
  const words = generateAdaptiveWords(count, plan, random)
  return {
    text: words.join(' '),
    source: plan.source,
    focusKeys: plan.focusKeys,
    wordCount: words.length,
  }
}

export { MIN_KEY_HITS }
