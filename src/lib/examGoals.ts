import { markingOf, type ExamLangCode, type ExamPreset } from '../data/examPresets'
import type { ExamMock } from './examStorage'
import type { ExamScore } from './examScore'

/** One thing an exam checks before it says "qualified". */
export type ExamGoal = {
  id: 'kdph' | 'net' | 'gross' | 'error' | 'marks'
  need: number
  /** Marks only: the full marks. */
  outOf?: number
  /** Errors must stay under the number; everything else must reach it. */
  better: 'high' | 'low'
}

/** The pass rules used by scoreExam, as numbers a learner can aim at. */
export function goalsFor(preset: ExamPreset, language: ExamLangCode): ExamGoal[] {
  const wpm = language === 'hindi' ? preset.wpmHindi : preset.wpmEnglish
  const net: ExamGoal = { id: 'net', need: wpm, better: 'high' }
  const gross: ExamGoal = { id: 'gross', need: wpm, better: 'high' }
  const error = (need: number): ExamGoal => ({ id: 'error', need, better: 'low' })
  switch (markingOf(preset)) {
    case 'speed-only':
    case 'epfo-correct':
    case 'upsssc-free5':
    case 'cpct-correct':
    case 'rrb-net':
      return [net]
    case 'ssc-error':
      return [error(preset.maxErrorPct.UR)]
    case 'court-mistakes':
    case 'jja-mistakes':
    case 'delhi-mistakes':
      return [gross, error(3)]
    case 'rssb-marks':
      return [{ id: 'marks', need: 9, outOf: 25, better: 'high' }]
    case 'patna-accuracy':
      return [gross, error(language === 'hindi' ? 15 : 10)]
    case 'allahabad-marks':
      return [gross, { id: 'marks', need: 25, outOf: 50, better: 'high' }]
    default:
      return [
        preset.kdPerHour > 0 ? { id: 'kdph', need: preset.kdPerHour, better: 'high' } : net,
        error(preset.maxErrorPct.UR),
      ]
  }
}

export function goalValue(goal: ExamGoal, score: ExamScore): number {
  if (goal.id === 'kdph') return score.keyDepressionsPerHour
  if (goal.id === 'net') return score.netWpm
  if (goal.id === 'gross') return score.grossWpm
  if (goal.id === 'marks') return score.marks ?? 0
  return Math.min(100, score.errorPercent)
}

export function goalMet(goal: ExamGoal, value: number): boolean {
  return goal.better === 'high' ? value >= goal.need : value <= goal.need
}

/** Average over the given mocks, or null when there are none. */
export function goalAverage(goal: ExamGoal, mocks: ExamMock[]): number | null {
  if (mocks.length === 0) return null
  const mean = mocks.reduce((sum, m) => sum + goalValue(goal, m.score), 0) / mocks.length
  return goal.id === 'error' || goal.id === 'marks' ? Math.round(mean * 10) / 10 : Math.round(mean)
}
