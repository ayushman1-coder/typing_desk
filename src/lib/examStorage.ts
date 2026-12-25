import { type ExamCategory, type ExamLangCode, type ExamPresetId } from '../data/examPresets'
import type { ExamScore, MinuteSample } from './examScore'

import { readStorage, removeStorage, STORAGE, writeStorage } from './storageKeys'

import { bumpStreak, loadStreak } from './streak'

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

/** For people who want to type better and have no exam. */
export type TypingGoal = {
  wpm: number
  level: 'new' | 'knows'
  /** Adds coding practice to the daily tasks. */
  code: boolean
}

export const GOAL_SPEEDS = [25, 40, 60] as const

export function loadTypingGoal(): TypingGoal | null {
  try {
    const goal = JSON.parse(readStorage(STORAGE.typingGoal) ?? 'null') as TypingGoal | null
    return goal && GOAL_SPEEDS.some((wpm) => wpm === goal.wpm) ? goal : null
  } catch {
    return null
  }
}

/** Null goes back to the exam plan. */
export function saveTypingGoal(goal: TypingGoal | null): void {
  if (goal) writeStorage(STORAGE.typingGoal, JSON.stringify(goal))
  else removeStorage(STORAGE.typingGoal)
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

/** One damaged entry must not take down the pages that list the mocks. */
function isMock(mock: ExamMock | null | undefined): mock is ExamMock {
  return (
    typeof mock?.id === 'string' &&
    [mock.at, mock.score?.netWpm, mock.score?.errorPercent].every(Number.isFinite) &&
    Array.isArray(mock.minutes)
  )
}

export function loadMocks(): ExamMock[] {
  try {
    const raw = readStorage(STORAGE.mocks, STORAGE.mocksLegacy)
    if (!raw) return []
    const parsed = JSON.parse(raw) as ExamMock[]
    return Array.isArray(parsed) ? parsed.filter(isMock) : []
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

/** Average exam net speed over the last five mocks in each language. */
export function averagesByLanguage(mocks: ExamMock[]) {
  const of = (lang: ExamLangCode) => {
    const rows = mocks.filter((m) => m.language === lang).slice(0, 5)
    const wpm = rows.reduce((sum, m) => sum + m.score.netWpm, 0) / Math.max(1, rows.length)
    return { wpm: Math.round(wpm), n: rows.length }
  }
  return { english: of('english'), hindi: of('hindi') }
}
