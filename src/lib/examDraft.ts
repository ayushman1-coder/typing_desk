import type { CustomExamSettings, ExamLangCode, ExamPresetId } from '../data/examPresets'
import type { HindiLayout } from './examStorage'
import { readStorage, removeStorage, STORAGE, writeStorage } from './storageKeys'

/** A mock that was still open when the page closed or reloaded. */
export type ExamDraft = {
  presetId: ExamPresetId
  language: ExamLangCode
  layout: HindiLayout
  custom: CustomExamSettings
  passage: string
  source: string
  typed: string
  startedAt: number
  durationMin: number
  strokesByMinute: number[]
}

/** Offer an unfinished mock for a day, then forget it. */
const KEEP_MS = 24 * 60 * 60 * 1000

export function saveDraft(draft: ExamDraft): void {
  writeStorage(STORAGE.examDraft, JSON.stringify(draft))
}

export function clearDraft(): void {
  removeStorage(STORAGE.examDraft)
}

export function draftSnapshot(): string {
  return readStorage(STORAGE.examDraft) ?? ''
}

export function parseDraft(raw: string, now: number): ExamDraft | null {
  if (!raw) return null
  try {
    const d = JSON.parse(raw) as ExamDraft
    if (!d || typeof d.passage !== 'string' || typeof d.typed !== 'string') return null
    if (!d.passage || !d.custom || !Array.isArray(d.strokesByMinute)) return null
    if (!Number.isFinite(d.startedAt) || !(d.durationMin > 0)) return null
    if (now - d.startedAt > KEEP_MS) return null
    return d
  } catch {
    return null
  }
}
