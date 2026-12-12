import {
  KEY_STAGES,
  lettersThroughStage,
  unlockedLetterCount,
  totalLetterCount,
} from '../data/keyPath'
import {
  keyAccuracy,
  loadKeyStats,
  MIN_KEY_HITS,
  type KeyPerfMap,
} from './keyStats'

const STAGE_KEY = 'typing-desk-key-stage-v1'
const MIN_ACC_TO_UNLOCK = 94
const MIN_HITS_PER_NEW = 25

export type KeyProgress = {
  stageId: number
  unlockedLetters: string[]
  unlockedCount: number
  totalLetters: number
  nextLabel: string | null
  justUnlocked: string | null
}

function clampStage(id: number): number {
  return Math.max(0, Math.min(KEY_STAGES.length - 1, Math.floor(id)))
}

export function loadKeyStage(): number {
  try {
    const raw = localStorage.getItem(STAGE_KEY)
    if (raw == null) return 0
    return clampStage(Number(raw))
  } catch {
    return 0
  }
}

export function saveKeyStage(stageId: number): void {
  try {
    localStorage.setItem(STAGE_KEY, String(clampStage(stageId)))
  } catch {
    /* ignore */
  }
}

export function clearKeyStage(): void {
  try {
    localStorage.removeItem(STAGE_KEY)
  } catch {
    /* ignore */
  }
}

export function allowedLetters(stageId = loadKeyStage()): Set<string> {
  return lettersThroughStage(stageId)
}

function stageReady(
  stats: KeyPerfMap,
  stageId: number,
): boolean {
  const stage = KEY_STAGES[stageId]
  if (!stage) return false
  const letters = stage.add.replace(/[^a-z]/g, '').split('')
  if (letters.length === 0) return true
  return letters.every((ch) => {
    const perf = stats[ch]
    if (!perf) return false
    const hits = perf.correct + perf.incorrect
    return hits >= MIN_HITS_PER_NEW && keyAccuracy(perf) >= MIN_ACC_TO_UNLOCK
  })
}

/**
 * Advance stage when current-stage letters are accurate enough.
 * Returns the new stage and any newly unlocked letters string.
 */
export function maybeUnlockNextStage(
  stats: KeyPerfMap = loadKeyStats(),
): { stageId: number; unlocked: string | null } {
  let stageId = loadKeyStage()
  let unlocked: string | null = null
  while (stageId < KEY_STAGES.length - 1 && stageReady(stats, stageId)) {
    stageId += 1
    unlocked = KEY_STAGES[stageId].add
    saveKeyStage(stageId)
  }
  return { stageId, unlocked }
}

export function getKeyProgress(stageId = loadKeyStage()): KeyProgress {
  const letters = [...lettersThroughStage(stageId)].filter((c) => /[a-z;]/.test(c))
  const next =
    stageId < KEY_STAGES.length - 1 ? KEY_STAGES[stageId + 1] : null
  return {
    stageId,
    unlockedLetters: letters,
    unlockedCount: unlockedLetterCount(stageId),
    totalLetters: totalLetterCount(),
    nextLabel: next ? `${next.label} (${next.add})` : null,
    justUnlocked: null,
  }
}

export { MIN_KEY_HITS, MIN_ACC_TO_UNLOCK }
