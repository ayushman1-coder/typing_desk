import { clearKeyStats, loadKeyStats, saveKeyStats, type KeyPerfMap } from './keyStats'
import type { TestResult } from './stats'

const HISTORY_KEY = 'meridian-history-v1'
const MAX_HISTORY = 50

export type ModeBucket = 'practice' | 'real' | 'common' | 'learn' | 'exam' | 'other'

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

export function discardResult(id: string): TestResult[] {
  const history = loadHistory().filter((h) => h.id !== id)
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history))
  return history
}

export function clearHistory(): void {
  localStorage.removeItem(HISTORY_KEY)
}

export function countedHistory(history: TestResult[]): TestResult[] {
  return history.filter((h) => h.counted !== false)
}

export function personalBest(history: TestResult[]): number {
  const rows = countedHistory(history)
  if (rows.length === 0) return 0
  return Math.max(...rows.map((h) => h.netWpm))
}

/** Best excluding a specific run (for fair comparison after this run saved). */
export function personalBestExcluding(history: TestResult[], id: string): number {
  const rest = history.filter((h) => h.id !== id)
  return personalBest(rest)
}

export function averageWpm(history: TestResult[], n = 10): number {
  const slice = countedHistory(history).slice(0, n)
  if (slice.length === 0) return 0
  return Math.round(slice.reduce((s, h) => s + h.netWpm, 0) / slice.length)
}

export function averageAccuracy(history: TestResult[], n = 10): number {
  const slice = countedHistory(history).slice(0, n)
  if (slice.length === 0) return 0
  return Math.round((slice.reduce((s, h) => s + h.accuracy, 0) / slice.length) * 10) / 10
}

export function modeBucket(mode: string): ModeBucket {
  if (mode.startsWith('practice') || mode.startsWith('ch')) return 'practice'
  if (mode.startsWith('learn')) return 'learn'
  if (mode.startsWith('exam')) return 'exam'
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
  practice: 'Practice chapters',
  real: 'Real English',
  common: 'Common words',
  learn: 'Learn',
  exam: 'Exam',
  other: 'Other',
}

export function formatModeLabel(mode: string): string {
  if (mode.startsWith('practice:')) {
    const match = mode.match(/practice:ch(\d+):L(\d+):(\d+)m/)
    if (match) return `Practice · Ch ${match[1]} L${match[2]} · ${match[3]} min`
    return 'Practice'
  }
  if (mode.startsWith('learn:')) {
    const lesson = mode.slice('learn:'.length).replace(/-/g, ' ')
    return lesson ? `Learn · ${lesson}` : 'Learn'
  }
  if (mode.startsWith('exam:')) {
    const parts = mode.split(':')
    const lang = parts[1] ? parts[1][0].toUpperCase() + parts[1].slice(1) : 'Exam'
    const minutes = parts[2] ?? ''
    return minutes ? `Exam · ${lang} · ${minutes}` : `Exam · ${lang}`
  }
  if (mode.startsWith('real')) {
    return mode.includes('punct') ? 'Real English · punctuation' : 'Real English'
  }
  if (mode.startsWith('common')) {
    return mode.includes('punct') ? 'Common words · punctuation' : 'Common words'
  }
  return mode
}

export function statsByMode(history: TestResult[]): ModeStats[] {
  const groups = new Map<ModeBucket, TestResult[]>()
  for (const h of countedHistory(history)) {
    const b = modeBucket(h.mode)
    const list = groups.get(b) ?? []
    list.push(h)
    groups.set(b, list)
  }

  const order: ModeBucket[] = ['practice', 'real', 'common', 'exam', 'learn', 'other']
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

export type ProgressExport = {
  version: 1
  exportedAt: number
  history: TestResult[]
  keyStats: KeyPerfMap
}

export function exportProgress(): ProgressExport {
  return {
    version: 1,
    exportedAt: Date.now(),
    history: loadHistory(),
    keyStats: loadKeyStats(),
  }
}

export function importProgress(data: {
  version: number
  history: TestResult[]
  keyStats: KeyPerfMap
}): { ok: true } | { ok: false; error: string } {
  if (!data || (data.version !== 1 && data.version !== 2)) {
    return { ok: false, error: 'Unsupported file version' }
  }
  if (!Array.isArray(data.history)) return { ok: false, error: 'Invalid history' }
  if (!data.keyStats || typeof data.keyStats !== 'object') {
    return { ok: false, error: 'Invalid key stats' }
  }
  localStorage.setItem(HISTORY_KEY, JSON.stringify(data.history.slice(0, MAX_HISTORY)))
  saveKeyStats(data.keyStats)
  return { ok: true }
}

export function clearAllProgress(): void {
  clearHistory()
  clearKeyStats()
}
