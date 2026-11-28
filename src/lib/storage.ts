import type { TestResult } from './stats'

const HISTORY_KEY = 'meridian-history-v1'
const MAX_HISTORY = 50

export function loadHistory(): TestResult[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as TestResult[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveResult(result: TestResult): TestResult[] {
  const history = [result, ...loadHistory()].slice(0, MAX_HISTORY)
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history))
  return history
}

export function clearHistory(): void {
  localStorage.removeItem(HISTORY_KEY)
}

export function personalBest(history: TestResult[]): number {
  if (history.length === 0) return 0
  return Math.max(...history.map((h) => h.netWpm))
}

export function averageWpm(history: TestResult[], n = 10): number {
  const slice = history.slice(0, n)
  if (slice.length === 0) return 0
  return Math.round(slice.reduce((s, h) => s + h.netWpm, 0) / slice.length)
}
