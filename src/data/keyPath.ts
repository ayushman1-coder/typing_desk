/**
 * Progressive Learn unlock path (touch-typing curriculum).
 *
 * Starter mixes home anchors (F J D K) with one upper reach (E) and one
 * lower reach (N) so early drills are not stuck on a single home-row grind.
 * Further letters follow a finger-pair order (middle → ring → index → pinky,
 * upper then lower), matching common courses (TypingCoach / Learnford).
 */

export type KeyStage = {
  id: number
  /** Letters added at this stage (lowercase). */
  add: string
  label: string
}

/** First open set — 6 keys, both hands, home + upper + lower. */
export const STARTER_KEYS = ['f', 'j', 'd', 'k', 'e', 'n'] as const

/**
 * Remaining letters in pedagogical unlock order.
 * Light randomization (in keyProgress) only picks among the next few of these.
 */
export const UNLOCK_ORDER = [
  'i', // pair with E — middle finger up
  's', // home ring left
  'l', // home ring right
  'r', // index up
  'u', // index up
  't', // index center (builds “the” with later h)
  'h', // home bridge / “the”
  'o', // ring up
  'w', // ring up
  'a', // pinky home
  'c', // middle down
  'm', // index down
  'g', // home bridge
  'y', // index up
  'p', // pinky up
  'b', // index down
  'v', // index down
  'q', // pinky up
  'x', // ring down
  'z', // pinky down
] as const

/** Stages for UI labels: 0 = starter, then one letter each. */
export const KEY_STAGES: KeyStage[] = [
  { id: 0, add: STARTER_KEYS.join(''), label: 'Starter mix' },
  ...UNLOCK_ORDER.map((ch, i) => ({
    id: i + 1,
    add: ch,
    label: labelFor(ch),
  })),
]

function labelFor(ch: string): string {
  const upper = 'eiortuywqp'
  const lower = 'ncmbvxz'
  const home = 'asdfghjkl'
  if (upper.includes(ch)) return `Upper · ${ch.toUpperCase()}`
  if (lower.includes(ch)) return `Lower · ${ch.toUpperCase()}`
  if (home.includes(ch)) return `Home · ${ch.toUpperCase()}`
  return ch.toUpperCase()
}

/** All letters unlocked through `stageId` (inclusive), plus space. */
export function lettersThroughStage(stageId: number): Set<string> {
  const set = new Set<string>([' '])
  const max = Math.max(0, Math.min(stageId, KEY_STAGES.length - 1))
  for (let i = 0; i <= max; i++) {
    for (const ch of KEY_STAGES[i].add) set.add(ch)
  }
  return set
}

export function totalLetterCount(): number {
  return STARTER_KEYS.length + UNLOCK_ORDER.length
}

export function unlockedLetterCount(stageId: number): number {
  let n = 0
  const max = Math.max(0, Math.min(stageId, KEY_STAGES.length - 1))
  for (let i = 0; i <= max; i++) {
    n += KEY_STAGES[i].add.replace(/[^a-z]/g, '').length
  }
  return n
}

/** Next letters still locked, in curriculum order (up to `limit`). */
export function peekUnlockQueue(
  unlocked: Iterable<string>,
  limit = 3,
): string[] {
  const have = new Set(
    [...unlocked].map((c) => c.toLowerCase()).filter((c) => /[a-z]/.test(c)),
  )
  const out: string[] = []
  for (const ch of UNLOCK_ORDER) {
    if (have.has(ch)) continue
    out.push(ch)
    if (out.length >= limit) break
  }
  return out
}
