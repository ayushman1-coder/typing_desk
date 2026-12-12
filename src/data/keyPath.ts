/**
 * Progressive key unlock path (Keybr-style curriculum).
 * Each stage adds letters; practice text may only use letters unlocked so far.
 */

export type KeyStage = {
  id: number
  /** Letters added at this stage (lowercase). */
  add: string
  label: string
}

export const KEY_STAGES: KeyStage[] = [
  { id: 0, add: 'asdfjkl;', label: 'Home row' },
  { id: 1, add: 'gh', label: 'Home bridge' },
  { id: 2, add: 'ei', label: 'First vowels' },
  { id: 3, add: 'ru', label: 'Upper mid' },
  { id: 4, add: 'wo', label: 'W / O' },
  { id: 5, add: 'qp', label: 'Q / P' },
  { id: 6, add: 'ty', label: 'T / Y' },
  { id: 7, add: 'vn', label: 'Lower mid' },
  { id: 8, add: 'cm', label: 'C / M' },
  { id: 9, add: 'xb', label: 'X / B' },
  { id: 10, add: 'z', label: 'Z' },
]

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
  return KEY_STAGES.reduce((n, s) => n + s.add.replace(/[^a-z]/g, '').length, 0)
}

export function unlockedLetterCount(stageId: number): number {
  let n = 0
  const max = Math.max(0, Math.min(stageId, KEY_STAGES.length - 1))
  for (let i = 0; i <= max; i++) {
    n += KEY_STAGES[i].add.replace(/[^a-z]/g, '').length
  }
  return n
}
