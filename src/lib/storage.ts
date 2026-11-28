import type { TestResult } from './stats'

const HISTORY_KEY = 'meridian-history-v1'
const MAX_HISTORY = 50

export type ModeBucket = 'real' | 'common' | 'quotes' | 'learn' | 'other'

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

export function averageAccuracy(history: TestResult[], n = 10): number {
  const slice = history.slice(0, n)
  if (slice.length === 0) return 0
  return Math.round((slice.reduce((s, h) => s + h.accuracy, 0) / slice.length) * 10) / 10
}

export function modeBucket(mode: string): ModeBucket {
  if (mode.startsWith('learn')) return 'learn'
  if (mode.startsWith('quotes')) return 'quotes'
  if (mode.startsWith('common')) return 'common'
  if (mode.startsWith('real')) return 'real'
  return 'other'
}

export type ModeStats = {
  bucket: ModeBucket
  label: string
  count: number
  bestNet: number
  avgNet: number
  bestRaw: number
  avgRaw: number
  avgAccuracy: number
}

const LABELS: Record<ModeBucket, string> = {
  real: 'Real English',
  common: 'Common words',
  quotes: 'Quotes',
  learn: 'Learn',
  other: 'Other',
}

export function statsByMode(history: TestResult[]): ModeStats[] {
  const groups = new Map<ModeBucket, TestResult[]>()
  for (const h of history) {
    const b = modeBucket(h.mode)
    const list = groups.get(b) ?? []
    list.push(h)
    groups.set(b, list)
  }

  const order: ModeBucket[] = ['real', 'common', 'quotes', 'learn', 'other']
  return order
    .filter((b) => (groups.get(b)?.length ?? 0) > 0)
    .map((bucket) => {
      const list = groups.get(bucket) ?? []
      const n = list.length
      return {
        bucket,
        label: LABELS[bucket],
        count: n,
        bestNet: Math.max(...list.map((h) => h.netWpm)),
        avgNet: Math.round(list.reduce((s, h) => s + h.netWpm, 0) / n),
        bestRaw: Math.max(...list.map((h) => h.rawWpm)),
        avgRaw: Math.round(list.reduce((s, h) => s + h.rawWpm, 0) / n),
        avgAccuracy:
          Math.round((list.reduce((s, h) => s + h.accuracy, 0) / n) * 10) / 10,
      }
    })
}
