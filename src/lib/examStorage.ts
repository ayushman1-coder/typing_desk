import { type ExamCategory, type ExamLangCode, type ExamPresetId } from '../data/examPresets'
import type { ExamScore, MinuteSample } from './examScore'
import { clearKeyStats, loadKeyStats, saveKeyStats, type KeyPerfMap } from './keyStats'
import {
  clearHistory,
  loadHistory,
  type ProgressExport,
} from './storage'
import {
  readStorage,
  removeStorage,
  STORAGE,
  writeStorage,
} from './storageKeys'
import type { TestResult } from './stats'
import { bumpStreak, loadStreak, type Streak } from './streak'

const MAX_MOCKS = 80

export type HindiLayout = 'inscript' | 'remington'
export type UiLang = 'en' | 'hi'
export type DeviceKind = 'desktop' | 'phone'

export type Onboarding = {
  presetId: ExamPresetId
  language: ExamLangCode
  category: ExamCategory
  examDate: string
  /** Asked once, so beginners start with Learn instead of a mock. */
  level?: 'new' | 'knows'
  customWpm?: number
  customMaxError?: number
  customMinutes?: number
  customBackspace?: boolean
}

export type ExamMock = {
  id: string
  at: number
  presetId: ExamPresetId
  presetName: string
  category: ExamCategory
  language: ExamLangCode
  layout: HindiLayout
  device: DeviceKind
  durationSec: number
  passage: string
  typed: string
  source: string
  score: ExamScore
  minutes: MinuteSample[]
}

export { loadStreak }

export const DEFAULT_ONBOARDING: Onboarding = {
  presetId: 'ssc-cgl-dest',
  language: 'english',
  category: 'UR',
  examDate: '',
}

export function loadMocks(): ExamMock[] {
  try {
    const raw = readStorage(STORAGE.mocks, STORAGE.mocksLegacy)
    if (!raw) return []
    const parsed = JSON.parse(raw) as ExamMock[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveMock(mock: ExamMock): ExamMock[] {
  const next = [mock, ...loadMocks()].slice(0, MAX_MOCKS)
  writeStorage(STORAGE.mocks, JSON.stringify(next), STORAGE.mocksLegacy)
  bumpStreak()
  return next
}

export function loadOnboarding(): Onboarding | null {
  try {
    const raw = readStorage(STORAGE.onboarding, STORAGE.onboardingLegacy)
    if (!raw) return null
    return { ...DEFAULT_ONBOARDING, ...(JSON.parse(raw) as Onboarding) }
  } catch {
    return null
  }
}

export function saveOnboarding(data: Onboarding): void {
  writeStorage(STORAGE.onboarding, JSON.stringify(data), STORAGE.onboardingLegacy)
}

export function loadUiLang(): UiLang {
  try {
    return readStorage(STORAGE.uiLang, STORAGE.uiLangLegacy) === 'hi' ? 'hi' : 'en'
  } catch {
    return 'en'
  }
}

export function saveUiLang(lang: UiLang): void {
  writeStorage(STORAGE.uiLang, lang, STORAGE.uiLangLegacy)
}

export function loadHindiLayout(): HindiLayout {
  try {
    return readStorage(STORAGE.hindiLayout, STORAGE.hindiLayoutLegacy) === 'remington'
      ? 'remington'
      : 'inscript'
  } catch {
    return 'inscript'
  }
}

export function saveHindiLayout(layout: HindiLayout): void {
  writeStorage(STORAGE.hindiLayout, layout, STORAGE.hindiLayoutLegacy)
}

export function phoneAcked(): boolean {
  try {
    return readStorage(STORAGE.phoneAck, STORAGE.phoneAckLegacy) === '1'
  } catch {
    return false
  }
}

export function ackPhone(): void {
  writeStorage(STORAGE.phoneAck, '1', STORAGE.phoneAckLegacy)
}

export function detectPhone(): boolean {
  if (typeof navigator === 'undefined') return false
  const coarse =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(pointer: coarse)').matches
  return coarse || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
}

export type ProgressExportV2 = {
  version: 2
  exportedAt: number
  history: TestResult[]
  keyStats: KeyPerfMap
  mocks: ExamMock[]
  onboarding: Onboarding | null
  uiLang: UiLang
  hindiLayout: HindiLayout
  streak: Streak
}

export function exportAllProgress(): ProgressExportV2 {
  return {
    version: 2,
    exportedAt: Date.now(),
    history: loadHistory(),
    keyStats: loadKeyStats(),
    mocks: loadMocks(),
    onboarding: loadOnboarding(),
    uiLang: loadUiLang(),
    hindiLayout: loadHindiLayout(),
    streak: loadStreak(),
  }
}

export function importAllProgress(
  data: ProgressExportV2 | ProgressExport,
): { ok: true } | { ok: false; error: string } {
  if (!data || (data.version !== 1 && data.version !== 2)) {
    return { ok: false, error: 'Unsupported file version' }
  }
  if (!Array.isArray(data.history)) return { ok: false, error: 'Invalid history' }
  if (
    !data.keyStats ||
    typeof data.keyStats !== 'object' ||
    Array.isArray(data.keyStats) ||
    Object.getPrototypeOf(data.keyStats) !== Object.prototype
  ) {
    return { ok: false, error: 'Invalid key stats' }
  }
  // Drop prototype-polluting keys before writing localStorage.
  const safeHistory = data.history.slice(0, 50).filter((row) => row && typeof row === 'object')
  writeStorage(
    STORAGE.history,
    JSON.stringify(safeHistory),
    STORAGE.historyLegacy,
  )
  const safeKeys: KeyPerfMap = {}
  for (const [key, value] of Object.entries(data.keyStats)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue
    if (!value || typeof value !== 'object') continue
    safeKeys[key.slice(0, 8)] = value as KeyPerfMap[string]
  }
  saveKeyStats(safeKeys)
  if (data.version === 2) {
    const v2 = data as ProgressExportV2
    if (Array.isArray(v2.mocks)) {
      writeStorage(
        STORAGE.mocks,
        JSON.stringify(v2.mocks.slice(0, MAX_MOCKS)),
        STORAGE.mocksLegacy,
      )
    }
    if (v2.onboarding && typeof v2.onboarding === 'object') saveOnboarding(v2.onboarding)
    if (v2.uiLang === 'en' || v2.uiLang === 'hi') saveUiLang(v2.uiLang)
    if (v2.hindiLayout === 'inscript' || v2.hindiLayout === 'remington') {
      saveHindiLayout(v2.hindiLayout)
    }
    if (v2.streak && typeof v2.streak === 'object') {
      writeStorage(STORAGE.streak, JSON.stringify(v2.streak), STORAGE.streakLegacy)
    }
  }
  return { ok: true }
}

export function clearExamProgress(): void {
  removeStorage(
    STORAGE.mocks,
    STORAGE.mocksLegacy,
    STORAGE.onboarding,
    STORAGE.onboardingLegacy,
    STORAGE.streak,
    STORAGE.streakLegacy,
  )
}

export function clearEverything(): void {
  clearHistory()
  clearKeyStats()
  clearExamProgress()
}

export function mocksByLang(mocks: ExamMock[], lang?: ExamLangCode): ExamMock[] {
  if (!lang) return mocks
  return mocks.filter((m) => m.language === lang)
}

/** Average exam net speed over the last five mocks in each language. */
export function averagesByLanguage(mocks: ExamMock[]) {
  const of = (lang: ExamLangCode) => {
    const rows = mocks.filter((m) => m.language === lang).slice(0, 5)
    const wpm = rows.reduce((sum, m) => sum + m.score.netWpm, 0) / Math.max(1, rows.length)
    return { wpm: Math.round(wpm), n: rows.length }
  }
  return { english: of('english'), hindi: of('hindi') }
}
