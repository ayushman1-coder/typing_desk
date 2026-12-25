import { getPreset } from '../data/examPresets'
import { EXAM_MISTAKE_RULES, type MistakeKind } from '../data/examRules'
import { localDay } from './dates'
import { finishedPassage } from './examScore'
import type { ExamMock, Onboarding, TypingGoal } from './examStorage'
import type { TestResult } from './stats'
import { readStorage, runsChanged, STORAGE, writeStorage } from './storageKeys'
import { lessonForKey, type PracticeLessonId } from './weakestKey'

export function daysUntil(examDate: string, now = new Date()): number | null {
  if (!examDate) return null
  // Whole calendar days in the learner's own time zone.
  const exam = Date.parse(`${examDate}T00:00:00`)
  const today = Date.parse(`${localDay(now)}T00:00:00`)
  if (!Number.isFinite(exam)) return null
  return Math.round((exam - today) / 86_400_000)
}

/** Mocks of the target exam only, newest first. */
export function targetMocks(mocks: ExamMock[], target: Onboarding | null): ExamMock[] {
  if (!target) return []
  return mocks.filter((m) => m.presetId === target.presetId && m.language === target.language)
}

export type TopMistake = {
  kind: MistakeKind
  count: number
  example: { expected?: string; typed?: string } | null
}

/**
 * Mistakes in the given mocks, most costly first. Words after the last typed word
 * are unfinished work, so they are left out here even when the exam marks them.
 */
export function topMistakes(mocks: ExamMock[]): TopMistake[] {
  const found = new Map<MistakeKind, TopMistake>()
  for (const mock of mocks) {
    const { expectedAlign, mistakes } = mock.score.comparison
    let reached = -1
    expectedAlign.forEach((row, i) => {
      if (row.typed) reached = i
    })
    for (const m of mistakes) {
      if (m.kind === 'omitted' && m.index > reached) continue
      const row = found.get(m.kind) ?? { kind: m.kind, count: 0, example: null }
      row.count += 1
      if (!row.example && (m.expected || m.typed)) {
        row.example = { expected: m.expected, typed: m.typed }
      }
      found.set(m.kind, row)
    }
  }
  const cost = (row: TopMistake) =>
    row.count * (EXAM_MISTAKE_RULES[row.kind].severity === 'full' ? 1 : 0.5)
  return [...found.values()].sort((a, b) => cost(b) - cost(a))
}

const MISTAKE_LESSON: Partial<Record<MistakeKind, PracticeLessonId>> = {
  omitted: 'both-mix',
  substituted: 'both-mix',
  extra: 'both-mix',
  spelling: 'both-mix',
  incomplete: 'both-mix',
  repeated: 'both-mix',
  capital: 'capitals',
  spacing: 'punctuation',
  punctuation: 'punctuation',
}

export function lessonForMistake(kind: MistakeKind): PracticeLessonId | null {
  return MISTAKE_LESSON[kind] ?? null
}

export type PlanTask =
  | { id: string; kind: 'learn'; minutes: number }
  | {
      id: string
      kind: 'lesson'
      minutes: number
      lesson: PracticeLessonId
      key?: string
      mistake?: MistakeKind
    }
  | { id: string; kind: 'live'; minutes: number; key?: string }
  | { id: string; kind: 'mock'; count: number; first?: boolean }
  | { id: string; kind: 'chart' }
  | { id: string; kind: 'review' }

/** Days between mocks: the closer the exam, the more often. */
export function mockEvery(daysLeft: number | null): number {
  if (daysLeft == null || daysLeft < 0 || daysLeft > 45) return 3
  return daysLeft > 14 ? 2 : 1
}

export function buildTasks(opts: {
  target: Onboarding
  mocks: ExamMock[]
  weakKey: string | null
  chartSeen: boolean
  now?: Date
}): PlanTask[] {
  const { target, weakKey, chartSeen, now = new Date() } = opts
  const hindi = target.language === 'hindi'
  const left = daysUntil(target.examDate, now)
  const warm: PlanTask = hindi
    ? { id: 'warm', kind: 'live', minutes: 10, key: weakKey ?? undefined }
    : {
        id: 'warm',
        kind: 'lesson',
        minutes: 10,
        lesson: weakKey ? lessonForKey(weakKey) : 'both-mix',
        key: weakKey ?? undefined,
      }
  // Exam day: hands warm, nothing tiring.
  if (left === 0) return [{ ...warm, minutes: 5 }]

  const beginner = target.level === 'new' && (left == null || left < 0 || left > 14)
  if (beginner && !hindi) {
    return [
      chartSeen
        ? { id: 'rows', kind: 'lesson', minutes: 5, lesson: 'both-mix' }
        : { id: 'chart', kind: 'chart' },
      { id: 'learn', kind: 'learn', minutes: 10 },
      { id: 'upper', kind: 'lesson', minutes: 5, lesson: 'both-up' },
    ]
  }

  const mine = targetMocks(opts.mocks, target)
  const last = mine[0]
  const since = last
    ? Math.round(
        (Date.parse(`${localDay(now)}T00:00:00`) -
          Date.parse(`${localDay(new Date(last.at))}T00:00:00`)) /
          86_400_000,
      )
    : null
  const mockDue = since == null || since >= (beginner ? 7 : mockEvery(left))

  let second: PlanTask
  if (hindi) {
    second = last && chartSeen ? { id: 'review', kind: 'review' } : { id: 'chart', kind: 'chart' }
  } else {
    const warmLesson = warm.kind === 'lesson' ? warm.lesson : null
    const fix = topMistakes(mine.slice(0, 5)).find((row) => {
      const lesson = lessonForMistake(row.kind)
      return lesson != null && lesson !== warmLesson
    })
    const spare = (['both-mix', 'capitals'] as const).find((l) => l !== warmLesson) ?? 'capitals'
    second = {
      id: 'drill',
      kind: 'lesson',
      minutes: 5,
      lesson: fix ? lessonForMistake(fix.kind)! : spare,
      mistake: fix?.kind,
    }
  }

  let third: PlanTask
  if (mockDue) {
    const count = left != null && left >= 0 && left <= 7 && last ? 2 : 1
    third = { id: 'mock', kind: 'mock', count, first: !last }
  } else if (hindi) {
    third = second.kind === 'review' ? { id: 'chart', kind: 'chart' } : { id: 'review', kind: 'review' }
  } else {
    third = { id: 'timed', kind: 'live', minutes: 5 }
  }
  return [warm, second, third]
}

/** Three tasks for someone with a speed goal and no exam. */
export function buildGoalTasks(opts: {
  goal: TypingGoal
  weakKey: string | null
  chartSeen: boolean
  now?: Date
}): PlanTask[] {
  const { goal, weakKey, chartSeen, now = new Date() } = opts
  if (goal.level === 'new') {
    return [
      chartSeen
        ? { id: 'rows', kind: 'lesson', minutes: 5, lesson: 'both-mix' }
        : { id: 'chart', kind: 'chart' },
      { id: 'learn', kind: 'learn', minutes: 10 },
      { id: 'upper', kind: 'lesson', minutes: 5, lesson: 'both-up' },
    ]
  }
  const warm = weakKey ? lessonForKey(weakKey) : 'both-mix'
  // Capitals and punctuation take turns, unless the warm-up already has them.
  const turn = now.getDate() % 2 === 0 || warm === 'punctuation' ? 'capitals' : 'punctuation'
  return [
    { id: 'warm', kind: 'lesson', minutes: 5, lesson: warm, key: weakKey ?? undefined },
    { id: 'drill', kind: 'lesson', minutes: 5, lesson: goal.code ? 'code' : turn },
    { id: 'timed', kind: 'live', minutes: 5 },
  ]
}

/** Speed and mistakes over the last five runs. Code is left out, because it is slower to type. */
export function goalProgress(history: TestResult[]): { runs: number; wpm: number; error: number } | null {
  const runs = history
    .filter((h) => h.counted !== false && h.language !== 'hindi' && !/^exam:(hindi|mixed)|:code$/.test(h.mode))
    .slice(0, 5)
  if (runs.length === 0) return null
  const mean = (read: (h: TestResult) => number) => runs.reduce((sum, h) => sum + read(h), 0) / runs.length
  return {
    runs: runs.length,
    wpm: Math.round(mean((h) => h.netWpm)),
    error: Math.round(mean((h) => 100 - h.accuracy) * 10) / 10,
  }
}

/** What today's saved runs already cover, so tasks tick themselves. */
export function taskProgress(
  task: PlanTask,
  target: Onboarding | null,
  history: TestResult[],
  mocks: ExamMock[],
  now = new Date(),
): { have: number; need: number; unit: 'min' | 'mock' } | null {
  const today = localDay(now)
  if (task.kind === 'mock') {
    if (!target) return null
    const full = getPreset(target.presetId).durationMin * 60
    const have = targetMocks(mocks, target).filter(
      (m) =>
        localDay(new Date(m.at)) === today &&
        // An early submit after a few words is not a mock.
        (m.durationSec >= full / 2 || finishedPassage(m.passage, m.typed)),
    ).length
    return { have, need: task.count, unit: 'mock' }
  }
  if (task.kind === 'chart' || task.kind === 'review') return null
  const prefix =
    task.kind === 'learn'
      ? 'learn:adaptive'
      : task.kind === 'live'
        ? `exam:${target?.language ?? 'english'}:`
        : `practice:mix:${task.lesson}`
  const seconds = history
    .filter(
      (h) =>
        h.counted !== false && h.mode.startsWith(prefix) && localDay(new Date(h.at)) === today,
    )
    .reduce((sum, h) => sum + h.durationSec, 0)
  // Only typing time is recorded, so allow a little for the pauses between boxes.
  const have = seconds >= task.minutes * 54 ? task.minutes : Math.floor(seconds / 60)
  return { have, need: task.minutes, unit: 'min' }
}

export type SavedPlan = {
  day: string
  target: string
  tasks: PlanTask[]
  /** Ticks set by hand. They win over the automatic ones. */
  ticks: Record<string, boolean>
}

export function planKey(target: Onboarding): string {
  return [target.presetId, target.language, target.examDate, target.level ?? ''].join('|')
}

export function goalKey(goal: TypingGoal): string {
  return ['typing', goal.wpm, goal.level, goal.code ? 'code' : ''].join('|')
}

export function loadPlan(): SavedPlan | null {
  try {
    const plan = JSON.parse(readStorage(STORAGE.plan) ?? 'null') as SavedPlan | null
    return plan && Array.isArray(plan.tasks) && plan.ticks ? plan : null
  } catch {
    return null
  }
}

/** The tasks are kept for the day, so they do not change while the learner works. */
export function savePlan(plan: SavedPlan): void {
  writeStorage(STORAGE.plan, JSON.stringify(plan))
  runsChanged()
}

export const chartSeen = () => readStorage(STORAGE.chartSeen) === '1'

export function markChartSeen(): void {
  writeStorage(STORAGE.chartSeen, '1')
}
