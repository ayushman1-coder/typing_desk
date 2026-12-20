import {
  KEY_STAGES,
  STARTER_KEYS,
  UNLOCK_ORDER,
  peekUnlockQueue,
  totalLetterCount,
} from '../data/keyPath'
import {
  keyAccuracy,
  keySpeedWpm,
  loadKeyStats,
  MIN_KEY_HITS,
  type KeyPerfMap,
} from './keyStats'

/** New curriculum — flat unlocked set (not contiguous old stages). */
const UNLOCKED_KEY = 'typing-desk-unlocked-v2'
/** Legacy stage index from the all-home-row starter. */
const LEGACY_STAGE_KEY = 'typing-desk-key-stage-v1'

/** ~95% accuracy before a letter counts as “ready”. */
const MIN_ACC_TO_UNLOCK = 95
/**
 * Per-key speed gate (WPM). Beginners are often 20–30 WPM; 32 sits at the
 * top of that band so unlock rewards clean, steady work.
 */
const MIN_WPM_TO_UNLOCK = 32
const MIN_HITS_PER_NEW = 25

/** How far ahead in the queue we may shuffle when picking the next key(s). */
const PICK_WINDOW = 3

export type KeyProgress = {
  stageId: number
  unlockedLetters: string[]
  unlockedCount: number
  totalLetters: number
  nextLabel: string | null
  nextLetters: string[]
  justUnlocked: string | null
  readyCount: number
  needReadyForOne: number
  needReadyForTwo: number
}

export type UnlockRequirements = {
  minAccuracy: number
  minWpm: number
  minHits: number
}

function starterSet(): Set<string> {
  return new Set<string>(STARTER_KEYS)
}

function parseUnlocked(raw: string | null): Set<string> | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return null
    const letters = parsed
      .filter((x): x is string => typeof x === 'string')
      .map((x) => x.toLowerCase())
      .filter((x) => /^[a-z]$/.test(x))
    if (letters.length < STARTER_KEYS.length) return null
    return new Set(letters)
  } catch {
    return null
  }
}

export function loadUnlockedKeys(): Set<string> {
  try {
    const parsed = parseUnlocked(localStorage.getItem(UNLOCKED_KEY))
    if (parsed) return parsed
    // Curriculum changed — start fresh on the mixed starter (ignore legacy stage).
    if (localStorage.getItem(LEGACY_STAGE_KEY) != null) {
      localStorage.removeItem(LEGACY_STAGE_KEY)
    }
  } catch {
    /* ignore */
  }
  return starterSet()
}

export function saveUnlockedKeys(keys: Set<string>): void {
  try {
    const letters = [...keys]
      .map((c) => c.toLowerCase())
      .filter((c) => /^[a-z]$/.test(c))
      .sort()
    localStorage.setItem(UNLOCKED_KEY, JSON.stringify(letters))
  } catch {
    /* ignore */
  }
}

/** Progress index: 0 = starter only; then +1 per letter beyond starter. */
export function loadKeyStage(): number {
  const unlocked = loadUnlockedKeys()
  let extra = 0
  for (const ch of UNLOCK_ORDER) {
    if (unlocked.has(ch)) extra += 1
  }
  return Math.min(extra, KEY_STAGES.length - 1)
}

export function saveKeyStage(stageId: number): void {
  // Rebuild unlocked set from contiguous stages (used rarely; prefer saveUnlockedKeys).
  const set = new Set<string>([' '])
  const max = Math.max(0, Math.min(KEY_STAGES.length - 1, Math.floor(stageId)))
  for (let i = 0; i <= max; i++) {
    for (const ch of KEY_STAGES[i].add) {
      if (/[a-z]/.test(ch)) set.add(ch)
    }
  }
  saveUnlockedKeys(set)
}

export function clearKeyStage(): void {
  try {
    localStorage.removeItem(UNLOCKED_KEY)
    localStorage.removeItem(LEGACY_STAGE_KEY)
  } catch {
    /* ignore */
  }
}

export function allowedLetters(_stageId = loadKeyStage()): Set<string> {
  const set = loadUnlockedKeys()
  set.add(' ')
  return set
}

export function letterReady(stats: KeyPerfMap, ch: string): boolean {
  const perf = stats[ch]
  if (!perf) return false
  const hits = perf.correct + perf.incorrect
  return (
    hits >= MIN_HITS_PER_NEW &&
    keyAccuracy(perf) >= MIN_ACC_TO_UNLOCK &&
    keySpeedWpm(perf) >= MIN_WPM_TO_UNLOCK
  )
}

/** Ready keys needed among the open set to unlock +1 / +2. */
export function readyThresholds(unlockedCount: number): {
  forOne: number
  forTwo: number
} {
  const total = Math.max(0, unlockedCount)
  return {
    forOne: Math.max(4, Math.ceil((total * 2) / 3)),
    forTwo: total,
  }
}

/**
 * How many new keys to open from current readiness.
 * Example with 6 open: 4 ready → +1; all 6 ready → +2.
 */
export function keysToUnlockCount(readyCount: number, unlockedCount: number): number {
  if (unlockedCount < 1) return 0
  const { forOne, forTwo } = readyThresholds(unlockedCount)
  if (readyCount >= forTwo && forTwo > 0) return 2
  if (readyCount >= forOne) return 1
  return 0
}

/**
 * Pick the next letter(s) from the curriculum queue.
 * Prefers earlier keys; ~35% of the time swaps among the first two in the window
 * so unlocks are not a rigid grind.
 */
export function pickNextKeys(
  unlocked: Set<string>,
  count: number,
  random = Math.random,
): string[] {
  const window = peekUnlockQueue(unlocked, PICK_WINDOW)
  if (!window.length || count <= 0) return []
  const pool = [...window]
  const picked: string[] = []
  for (let n = 0; n < count && pool.length; n++) {
    let idx = 0
    if (pool.length > 1 && random() < 0.35) {
      idx = Math.floor(random() * Math.min(2, pool.length))
    }
    picked.push(pool.splice(idx, 1)[0]!)
  }
  return picked
}

/** How close open letters are to unlocking the next set. */
export function unlockReadiness(
  stats: KeyPerfMap = loadKeyStats(),
  _stageId = loadKeyStage(),
): {
  letters: {
    key: string
    hits: number
    accuracy: number
    wpm: number
    ready: boolean
  }[]
  allReady: boolean
  readyCount: number
  unlockSlots: number
  requirements: UnlockRequirements
} {
  const unlocked = [...loadUnlockedKeys()].filter((c) => /[a-z]/.test(c)).sort()
  const rows = unlocked.map((key) => {
    const perf = stats[key]
    const hits = perf ? perf.correct + perf.incorrect : 0
    const accuracy = perf ? keyAccuracy(perf) : 0
    const wpm = perf ? keySpeedWpm(perf) : 0
    return {
      key,
      hits,
      accuracy,
      wpm,
      ready: letterReady(stats, key),
    }
  })
  const readyCount = rows.filter((r) => r.ready).length
  return {
    letters: rows,
    allReady: rows.length > 0 && readyCount === rows.length,
    readyCount,
    unlockSlots: keysToUnlockCount(readyCount, rows.length),
    requirements: {
      minAccuracy: MIN_ACC_TO_UNLOCK,
      minWpm: MIN_WPM_TO_UNLOCK,
      minHits: MIN_HITS_PER_NEW,
    },
  }
}

/**
 * Open 1–2 next keys when enough of the current set is ready.
 * Returns newly unlocked letters (joined) or null.
 */
export function maybeUnlockNextStage(
  stats: KeyPerfMap = loadKeyStats(),
): { stageId: number; unlocked: string | null } {
  const unlocked = loadUnlockedKeys()
  const letters = [...unlocked].filter((c) => /[a-z]/.test(c))
  const ready = letters.filter((ch) => letterReady(stats, ch)).length
  const slots = keysToUnlockCount(ready, letters.length)
  const add = pickNextKeys(unlocked, slots)
  if (!add.length) {
    return { stageId: loadKeyStage(), unlocked: null }
  }
  for (const ch of add) unlocked.add(ch)
  saveUnlockedKeys(unlocked)
  return { stageId: loadKeyStage(), unlocked: add.join('') }
}

/** Server and first client paint: starter keys, no localStorage. */
export function starterKeyProgress(): KeyProgress {
  const unlocked = starterSet()
  const letters = [...unlocked].filter((c) => /[a-z]/.test(c)).sort()
  const nextLetters = peekUnlockQueue(unlocked, 2)
  const { forOne, forTwo } = readyThresholds(letters.length)
  return {
    stageId: 0,
    unlockedLetters: letters,
    unlockedCount: letters.length,
    totalLetters: totalLetterCount(),
    nextLabel: nextLetters.length ? 'Up next' : null,
    nextLetters,
    justUnlocked: null,
    readyCount: 0,
    needReadyForOne: forOne,
    needReadyForTwo: forTwo,
  }
}

export function getKeyProgress(_stageId = loadKeyStage()): KeyProgress {
  const unlocked = loadUnlockedKeys()
  const letters = [...unlocked].filter((c) => /[a-z]/.test(c)).sort()
  const nextLetters = peekUnlockQueue(unlocked, 2)
  const nextLabel =
    nextLetters.length === 0
      ? null
      : nextLetters.length === 1
        ? KEY_STAGES.find((s) => s.add === nextLetters[0])?.label ?? 'Next'
        : 'Up next'
  const stats = typeof window !== 'undefined' ? loadKeyStats() : {}
  const readyCount = letters.filter((ch) => letterReady(stats, ch)).length
  const { forOne, forTwo } = readyThresholds(letters.length)
  return {
    stageId: loadKeyStage(),
    unlockedLetters: letters,
    unlockedCount: letters.length,
    totalLetters: totalLetterCount(),
    nextLabel,
    nextLetters,
    justUnlocked: null,
    readyCount,
    needReadyForOne: forOne,
    needReadyForTwo: forTwo,
  }
}

export {
  MIN_KEY_HITS,
  MIN_ACC_TO_UNLOCK,
  MIN_WPM_TO_UNLOCK,
  MIN_HITS_PER_NEW,
}
