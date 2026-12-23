import { clearKeyStats, loadKeyStats, saveKeyStats, type KeyPerfMap } from './keyStats'
import type { TestResult } from './stats'
import { clearKeySnapshots } from './keySnapshots'
import { clearChapterProgress } from './chapterProgress'
import { clearKeyStage } from './keyProgress'
import { bumpStreak } from './streak'
import {
  readStorage,
  removeStorage,
  runsChanged,
  STORAGE,
  writeStorage,
} from './storageKeys'

const MAX_HISTORY = 50

export type ModeBucket = 'practice' | 'real' | 'common' | 'learn' | 'exam' | 'other'

export function loadHistory(): TestResult[] {
  try {
    const raw = readStorage(STORAGE.history, STORAGE.historyLegacy)
    if (!raw) return []
    const parsed = JSON.parse(raw) as TestResult[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveResult(result: TestResult): TestResult[] {
  const history = [result, ...loadHistory()].slice(0, MAX_HISTORY)
  writeStorage(STORAGE.history, JSON.stringify(history), STORAGE.historyLegacy)
  if (result.counted !== false) bumpStreak()
  runsChanged()
  return history
}

/** Used by cloud sync, which merges runs from other devices. */
export function replaceHistory(history: TestResult[]): void {
  writeStorage(
    STORAGE.history,
    JSON.stringify(history.slice(0, MAX_HISTORY)),
    STORAGE.historyLegacy,
  )
}

export function discardResult(id: string): TestResult[] {
  const history = loadHistory().filter((h) => h.id !== id)
  writeStorage(STORAGE.history, JSON.stringify(history), STORAGE.historyLegacy)
  return history
}

export function clearHistory(): void {
  removeStorage(STORAGE.history, STORAGE.historyLegacy)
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
  if (mode.startsWith('learn:adaptive') || mode.startsWith('practice:adaptive'))
    return 'learn'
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
  practice: 'Practice · mixed',
  real: 'Real English',
  common: 'Common words',
  learn: 'Learn · adaptive',
  exam: 'Exam',
  other: 'Other',
}

export function formatModeLabel(mode: string, uiLang: 'en' | 'hi' = 'en'): string {
  const hi = uiLang === 'hi'
  if (mode.startsWith('learn:adaptive') || mode.startsWith('practice:adaptive')) {
    return hi ? 'सीखें · अनुकूल' : 'Learn · Adaptive'
  }
  if (mode.startsWith('practice:')) {
    const mix = mode.match(/practice:mix:([^:]+)/)
    if (mix) {
      const lesson = mix[1].replace(/-/g, ' ')
      return hi ? `अभ्यास · ${lesson}` : `Practice · ${lesson}`
    }
    const match = mode.match(/practice:ch(\d+):L(\d+)/)
    if (match) {
      return hi
        ? `अभ्यास · अध्याय ${match[1]} L${match[2]}`
        : `Practice · Ch ${match[1]} L${match[2]}`
    }
    return hi ? 'अभ्यास' : 'Practice'
  }
  if (mode.startsWith('learn:')) {
    const lesson = mode.slice('learn:'.length).replace(/-/g, ' ')
    return lesson
      ? hi
        ? `सीखें · ${lesson}`
        : `Learn · ${lesson}`
      : hi
        ? 'सीखें'
        : 'Learn'
  }
  if (mode.startsWith('exam:')) {
    const parts = mode.split(':')
    const langRaw = parts[1] ?? 'exam'
    const lang = hi
      ? langRaw === 'hindi'
        ? 'हिंदी'
        : langRaw === 'english'
          ? 'अंग्रेज़ी'
          : 'मिश्रित'
      : langRaw[0].toUpperCase() + langRaw.slice(1)
    const minutes = parts[2] ?? ''
    return minutes
      ? hi
        ? `परीक्षा · ${lang} · ${minutes}`
        : `Exam · ${lang} · ${minutes}`
      : hi
        ? `परीक्षा · ${lang}`
        : `Exam · ${lang}`
  }
  if (mode.startsWith('real')) {
    return mode.includes('punct')
      ? hi
        ? 'वास्तविक अंग्रेज़ी · विराम चिह्न'
        : 'Real English · punctuation'
      : hi
        ? 'वास्तविक अंग्रेज़ी'
        : 'Real English'
  }
  if (mode.startsWith('common')) {
    return mode.includes('punct')
      ? hi
        ? 'सामान्य शब्द · विराम चिह्न'
        : 'Common words · punctuation'
      : hi
        ? 'सामान्य शब्द'
        : 'Common words'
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
  writeStorage(
    STORAGE.history,
    JSON.stringify(data.history.slice(0, MAX_HISTORY)),
    STORAGE.historyLegacy,
  )
  saveKeyStats(data.keyStats)
  return { ok: true }
}

export function clearAllProgress(): void {
  clearHistory()
  clearKeyStats()
  clearKeyStage()
  clearChapterProgress()
  clearKeySnapshots()
  removeStorage(
    STORAGE.plan,
    STORAGE.chartSeen,
    STORAGE.examDraft,
    STORAGE.syncBaseline,
    STORAGE.mocks,
    STORAGE.mocksLegacy,
    STORAGE.onboarding,
    STORAGE.onboardingLegacy,
    STORAGE.streak,
    STORAGE.streakLegacy,
  )
}
