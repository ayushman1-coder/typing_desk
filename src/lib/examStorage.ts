import { getPreset, type ExamCategory, type ExamLangCode, type ExamPresetId } from '../data/examPresets'
import type { ExamScore, MinuteSample } from './examScore'
import { clearKeyStats, loadKeyStats, saveKeyStats, type KeyPerfMap } from './keyStats'
import {
  clearHistory,
  loadHistory,
  type ProgressExport,
} from './storage'
import type { TestResult } from './stats'

const MOCKS_KEY = 'meridian-exam-mocks-v1'
const ONBOARD_KEY = 'meridian-onboarding-v1'
const UI_LANG_KEY = 'meridian-ui-lang'
const LAYOUT_KEY = 'meridian-hindi-layout'
const STREAK_KEY = 'meridian-streak-v1'
const PHONE_ACK_KEY = 'meridian-phone-ack'
const MAX_MOCKS = 80

export type HindiLayout = 'inscript' | 'remington'
export type UiLang = 'en' | 'hi'
export type DeviceKind = 'desktop' | 'phone'

export type Onboarding = {
  presetId: ExamPresetId
  language: ExamLangCode
  category: ExamCategory
  examDate: string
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

export const DEFAULT_ONBOARDING: Onboarding = {
  presetId: 'ssc-cgl-dest',
  language: 'english',
  category: 'UR',
  examDate: '',
}

export function loadMocks(): ExamMock[] {
  try {
    const raw = localStorage.getItem(MOCKS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as ExamMock[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveMock(mock: ExamMock): ExamMock[] {
  const next = [mock, ...loadMocks()].slice(0, MAX_MOCKS)
  localStorage.setItem(MOCKS_KEY, JSON.stringify(next))
  bumpStreak()
  return next
}

export function loadOnboarding(): Onboarding | null {
  try {
    const raw = localStorage.getItem(ONBOARD_KEY)
    if (!raw) return null
    return { ...DEFAULT_ONBOARDING, ...(JSON.parse(raw) as Onboarding) }
  } catch {
    return null
  }
}

export function saveOnboarding(data: Onboarding): void {
  localStorage.setItem(ONBOARD_KEY, JSON.stringify(data))
}

export function loadUiLang(): UiLang {
  try {
    return localStorage.getItem(UI_LANG_KEY) === 'hi' ? 'hi' : 'en'
  } catch {
    return 'en'
  }
}

export function saveUiLang(lang: UiLang): void {
  localStorage.setItem(UI_LANG_KEY, lang)
}

export function loadHindiLayout(): HindiLayout {
  try {
    return localStorage.getItem(LAYOUT_KEY) === 'remington' ? 'remington' : 'inscript'
  } catch {
    return 'inscript'
  }
}

export function saveHindiLayout(layout: HindiLayout): void {
  localStorage.setItem(LAYOUT_KEY, layout)
}

export type Streak = { count: number; lastDay: string }

export function todayStamp(d = new Date()): string {
  return d.toISOString().slice(0, 10)
}

export function loadStreak(): Streak {
  try {
    const raw = localStorage.getItem(STREAK_KEY)
    if (!raw) return { count: 0, lastDay: '' }
    return JSON.parse(raw) as Streak
  } catch {
    return { count: 0, lastDay: '' }
  }
}

export function bumpStreak(): Streak {
  const prev = loadStreak()
  const today = todayStamp()
  if (prev.lastDay === today) return prev
  const y = new Date()
  y.setDate(y.getDate() - 1)
  const yesterday = todayStamp(y)
  const next: Streak =
    prev.lastDay === yesterday
      ? { count: prev.count + 1, lastDay: today }
      : { count: 1, lastDay: today }
  localStorage.setItem(STREAK_KEY, JSON.stringify(next))
  return next
}

export function phoneAcked(): boolean {
  try {
    return localStorage.getItem(PHONE_ACK_KEY) === '1'
  } catch {
    return false
  }
}

export function ackPhone(): void {
  localStorage.setItem(PHONE_ACK_KEY, '1')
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
  localStorage.setItem('meridian-history-v1', JSON.stringify(safeHistory))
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
      localStorage.setItem(MOCKS_KEY, JSON.stringify(v2.mocks.slice(0, MAX_MOCKS)))
    }
    if (v2.onboarding && typeof v2.onboarding === 'object') saveOnboarding(v2.onboarding)
    if (v2.uiLang === 'en' || v2.uiLang === 'hi') saveUiLang(v2.uiLang)
    if (v2.hindiLayout === 'inscript' || v2.hindiLayout === 'remington') {
      saveHindiLayout(v2.hindiLayout)
    }
    if (v2.streak && typeof v2.streak === 'object') {
      localStorage.setItem(STREAK_KEY, JSON.stringify(v2.streak))
    }
  }
  return { ok: true }
}

export function clearExamProgress(): void {
  localStorage.removeItem(MOCKS_KEY)
  localStorage.removeItem(ONBOARD_KEY)
  localStorage.removeItem(STREAK_KEY)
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

export function targetFor(onboard: Onboarding): { wpm: number; error: number } {
  const p = getPreset(onboard.presetId)
  const wpm =
    onboard.customWpm ??
    (onboard.language === 'hindi' ? p.wpmHindi : p.wpmEnglish) ??
    0
  const error = onboard.customMaxError ?? p.maxErrorPct[onboard.category]
  return { wpm, error }
}
