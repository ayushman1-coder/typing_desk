/**
 * Learn drills must force both hands. One-sided lessons (home-row / left /
 * right only) let a student cheat with a single hand on the wrong side.
 *
 * Hand map matches the FingerMap legend (not classic home-row H-on-right).
 */

const LEFT = new Set('qazxcv sdfb wer tgh'.replace(/\s/g, '').split(''))
const RIGHT = new Set('yui jkl nm op'.replace(/\s/g, '').split(''))
const UPPER = new Set('qwertyuiop'.split(''))
const LOWER = new Set('zxcvbnm'.split(''))
const HOME = new Set('asdfghjkl'.split(''))

export type HandNeed = {
  left: boolean
  right: boolean
  upper: boolean
  lower: boolean
  home: boolean
}

export function analyzeWord(raw: string): HandNeed {
  const letters = raw.toLowerCase().replace(/[^a-z]/g, '')
  let left = false
  let right = false
  let upper = false
  let lower = false
  let home = false
  for (const ch of letters) {
    if (LEFT.has(ch)) left = true
    if (RIGHT.has(ch)) right = true
    if (UPPER.has(ch)) upper = true
    if (LOWER.has(ch)) lower = true
    if (HOME.has(ch)) home = true
  }
  return { left, right, upper, lower, home }
}

/** Every learn word must use at least one left-hand and one right-hand letter. */
export function usesBothHands(word: string): boolean {
  const a = analyzeWord(word)
  return a.left && a.right
}

export function usesUpper(word: string): boolean {
  return analyzeWord(word).upper
}

export function usesLower(word: string): boolean {
  return analyzeWord(word).lower
}

export function assertBothHands(words: string[], label: string): string[] {
  const bad = words.filter((w) => !usesBothHands(w))
  if (bad.length) {
    throw new Error(`Learn lesson "${label}" has one-hand words: ${bad.join(', ')}`)
  }
  return words
}
