'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { EXAM_MISTAKE_RULES } from '../data/examRules'
import { getPreset, markingOf } from '../data/examPresets'
import { useLocalData, useStored } from '../hooks/useStored'
import {
  buildTasks,
  chartSeen,
  daysUntil,
  lessonForMistake,
  loadPlan,
  markChartSeen,
  planKey,
  savePlan,
  targetMocks,
  taskProgress,
  topMistakes,
  type PlanTask,
} from '../lib/dailyPlan'
import { formatDayMonthYear, localDay } from '../lib/dates'
import { goalAverage, goalMet, goalsFor, type ExamGoal } from '../lib/examGoals'
import {
  loadHindiLayout,
  loadMocks,
  loadOnboarding,
  loadStreak,
  type ExamMock,
  type HindiLayout,
  type Onboarding,
} from '../lib/examStorage'
import { t, type UiLang } from '../lib/i18n'
import { loadKeyStats, type KeyPerfMap } from '../lib/keyStats'
import { fill, PLAN_TEXT } from '../lib/planText'
import type { TestResult } from '../lib/stats'
import { loadHistory } from '../lib/storage'
import { weakestKey } from '../lib/weakestKey'
import { FingerChart } from './FingerChart'
import { PlanSetup } from './PlanSetup'

const NO_MOCKS: ExamMock[] = []
const NO_RUNS: TestResult[] = []
const NO_KEYS: KeyPerfMap = {}
const NO_STREAK = { count: 0, lastDay: '' }
const inBrowser = () => true
const readStreak = () => loadStreak()

export function PlanPanel({ uiLang }: { uiLang: UiLang }) {
  const ready = useStored(inBrowser, false)
  const [version, setVersion] = useState(0)
  const [editing, setEditing] = useState(false)
  const target = useLocalData(loadOnboarding, null, version)
  const mocks = useLocalData(loadMocks, NO_MOCKS)
  const basicsRef = useRef<HTMLDivElement>(null)
  const [chartOpen, setChartOpen] = useState(false)

  // Nothing is drawn until the browser's data is read, so a returning learner
  // never sees the setup form flash first.
  if (!ready) return <div className="mt-6 min-h-[60vh]" aria-busy="true" />

  const mine = targetMocks(mocks, target)

  return (
    <div className="rise-in mt-6 space-y-5 sm:space-y-6">
      {!target || editing ? (
        <PlanSetup
          uiLang={uiLang}
          current={target}
          onCancel={target ? () => setEditing(false) : undefined}
          onSaved={() => {
            setEditing(false)
            setVersion((v) => v + 1)
            window.scrollTo({ top: 0 })
          }}
        />
      ) : (
        <>
          <TargetCard target={target} uiLang={uiLang} onChange={() => setEditing(true)} />
          <TodayCard
            target={target}
            mocks={mocks}
            uiLang={uiLang}
            onOpenChart={() => {
              setChartOpen(true)
              basicsRef.current?.scrollIntoView({ block: 'start' })
            }}
          />
          <GapCard target={target} mocks={mine} uiLang={uiLang} />
          <MistakesCard mocks={mine.slice(0, 5)} uiLang={uiLang} />
        </>
      )}

      <div ref={basicsRef} className="scroll-mt-4">
        <Basics
          uiLang={uiLang}
          hindi={target?.language === 'hindi'}
          chartOpen={chartOpen}
          onChartToggle={setChartOpen}
        />
      </div>
    </div>
  )
}

const card = 'desk-panel p-4 sm:p-6'
const heading = 'text-xl font-semibold text-ink'

function TargetCard({
  target,
  uiLang,
  onChange,
}: {
  target: Onboarding
  uiLang: UiLang
  onChange: () => void
}) {
  const text = PLAN_TEXT[uiLang]
  const copy = t(uiLang)
  const preset = getPreset(target.presetId)
  const left = daysUntil(target.examDate)
  return (
    <section className={`${card} flex flex-wrap items-center justify-between gap-x-6 gap-y-4`}>
      <div className="min-w-0">
        <h2 className={heading}>{uiLang === 'hi' ? preset.nameHi : preset.name}</h2>
        <p className="mt-1 text-sm text-ink-soft">
          {target.language === 'hindi' ? copy.hindi : copy.english}
          {target.examDate ? ` · ${formatDayMonthYear(target.examDate)}` : ''}
        </p>
        <button
          type="button"
          onClick={onChange}
          className="mt-3 min-h-11 rounded-xl border border-edge px-4 text-sm font-semibold text-ink hover:bg-panel-muted sm:min-h-10"
        >
          {text.change}
        </button>
      </div>
      {left == null ? (
        <p className="max-w-xs text-sm text-ink-soft">
          <span className="block font-semibold text-ink">{text.noDate}</span>
          {text.addDate}
        </p>
      ) : left < 0 ? (
        <p className="max-w-xs text-sm text-ink-soft">{text.passed}</p>
      ) : left === 0 ? (
        <p className="text-2xl font-semibold text-teal">{text.today}</p>
      ) : (
        <p className="flex items-baseline gap-2 text-ink">
          <span className="text-5xl font-semibold tabular-nums text-teal">{left}</span>
          <span className="text-base font-medium">{left === 1 ? text.dayLeft : text.daysLeft}</span>
        </p>
      )}
    </section>
  )
}

function TodayCard({
  target,
  mocks,
  uiLang,
  onOpenChart,
}: {
  target: Onboarding
  mocks: ExamMock[]
  uiLang: UiLang
  onOpenChart: () => void
}) {
  const text = PLAN_TEXT[uiLang]
  const history = useLocalData(loadHistory, NO_RUNS)
  const keyStats = useLocalData(loadKeyStats, NO_KEYS)
  const streak = useLocalData(readStreak, NO_STREAK)
  const saved = useLocalData(loadPlan, null)
  const today = localDay()
  const key = planKey(target)
  const current = saved && saved.day === today && saved.target === key ? saved : null

  const fresh = useMemo(
    () =>
      buildTasks({
        target,
        mocks,
        weakKey: weakestKey(keyStats, target.language),
        chartSeen: chartSeen(),
      }),
    [target, mocks, keyStats],
  )
  const tasks = current?.tasks ?? fresh
  const ticks = current?.ticks ?? {}

  // Once per day and target. Without the check, blocked storage would retry forever.
  const triedRef = useRef('')
  useEffect(() => {
    const stamp = `${today}|${key}`
    if (current || triedRef.current === stamp) return
    triedRef.current = stamp
    savePlan({ day: today, target: key, tasks: fresh, ticks: {} })
  }, [current, fresh, key, today])

  const rows = tasks.map((task) => {
    const progress = taskProgress(task, target, history, mocks)
    return { task, progress, done: ticks[task.id] ?? (progress ? progress.have >= progress.need : false) }
  })
  const done = rows.filter((r) => r.done).length
  const next = rows.find((r) => !r.done)?.task.id
  const examDay = daysUntil(target.examDate) === 0

  const setTick = (task: PlanTask, value: boolean) => {
    if (task.kind === 'chart' && value) markChartSeen()
    savePlan({ day: today, target: key, tasks, ticks: { ...ticks, [task.id]: value } })
  }

  return (
    <section className={card}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className={heading}>{text.tasksTitle}</h2>
        <p className="text-sm font-medium text-ink-soft" role="status">
          {fill(text.doneOf, { n: done, m: rows.length })}
        </p>
      </div>
      <div className="mt-3 flex gap-1.5" aria-hidden="true">
        {rows.map((r, i) => (
          <span
            key={r.task.id}
            className={`h-1.5 flex-1 rounded-full ${i < done ? 'bg-teal' : 'bg-edge'}`}
          />
        ))}
      </div>
      {examDay ? (
        <p className="mt-3 text-sm font-medium text-ink">{text.examDay}</p>
      ) : done === rows.length ? (
        <p className="mt-3 text-sm font-medium text-correct">{text.allDone}</p>
      ) : null}

      <ul className="mt-2 divide-y divide-edge">
        {rows.map(({ task, progress, done: isDone }) => {
          const words = describe(task, target, uiLang)
          const action = `inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl px-5 text-sm font-semibold ${
            task.id === next
              ? 'bg-teal text-on-strong hover:opacity-90'
              : 'border border-edge text-ink hover:bg-panel-muted'
          }`
          const label =
            task.kind === 'chart' || task.kind === 'review'
              ? text.open
              : isDone
                ? text.again
                : text.start
          return (
            <li key={task.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
              <div className="flex min-w-0 flex-1 basis-72 items-start gap-3">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isDone}
                  aria-label={`${words.title}: ${isDone ? text.untick : text.tick}`}
                  title={isDone ? text.untick : text.tick}
                  onClick={() => setTick(task, !isDone)}
                  className="-m-2 flex h-11 w-11 shrink-0 items-center justify-center"
                >
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                      isDone ? 'border-teal bg-teal text-on-strong' : 'border-ink-soft'
                    }`}
                  >
                    {isDone && (
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
                        <path
                          d="M3 8.5l3.2 3.2L13 5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </span>
                </button>
                <div className="min-w-0">
                  <h3 className={`text-base font-semibold ${isDone ? 'text-ink-soft' : 'text-ink'}`}>
                    {words.title}
                  </h3>
                  <p className="mt-0.5 text-sm leading-relaxed text-ink-soft">{words.why}</p>
                  {progress && (
                    <p className="mt-1 text-sm font-medium tabular-nums text-ink">
                      {fill(progress.unit === 'min' ? text.minutesOf : text.mocksOf, {
                        have: Math.min(progress.have, progress.need),
                        need: progress.need,
                      })}
                    </p>
                  )}
                </div>
              </div>
              {task.kind === 'chart' ? (
                <button type="button" onClick={onOpenChart} className={`${action} ml-10 sm:ml-0`}>
                  {label}
                </button>
              ) : (
                <Link href={hrefFor(task, target)} className={`${action} ml-10 sm:ml-0`}>
                  {label}
                </Link>
              )}
            </li>
          )
        })}
      </ul>

      <p className="border-t border-edge pt-4 text-sm text-ink-soft">
        {streak.count > 0 && (
          <span className="font-semibold text-ink">
            {streak.count === 1 ? text.streakOne : fill(text.streak, { n: streak.count })}
            {'. '}
          </span>
        )}
        {streak.count > 0 ? text.streakHint : text.streakNone}
      </p>
    </section>
  )
}

function hrefFor(task: PlanTask, target: Onboarding): string {
  if (task.kind === 'learn') return '/'
  if (task.kind === 'lesson') return `/practice?lesson=${task.lesson}`
  if (task.kind === 'live') return `/exam?live=${target.language}`
  if (task.kind === 'mock') return `/exam?preset=${target.presetId}&lang=${target.language}`
  return '/analysis'
}

function describe(task: PlanTask, target: Onboarding, uiLang: UiLang): { title: string; why: string } {
  const text = PLAN_TEXT[uiLang]
  const keyName = (key: string) => (/[a-z]/.test(key) ? key.toUpperCase() : `“${key}”`)
  switch (task.kind) {
    case 'learn':
      return { title: text.tLearn, why: text.wLearn }
    case 'chart':
      return { title: text.tChart, why: text.wChart }
    case 'review':
      return { title: text.tReview, why: text.wReview }
    case 'mock': {
      const min = getPreset(target.presetId).durationMin
      return {
        title: task.count > 1 ? fill(text.tMocks, { n: task.count }) : text.tMock,
        why: fill(task.first ? text.wMockFirst : text.wMock, { min }),
      }
    }
    case 'live':
      return {
        title: target.language === 'hindi' ? text.tLiveHi : text.tLive,
        why: task.key ? fill(text.wLiveKey, { key: keyName(task.key) }) : text.wLive,
      }
    case 'lesson': {
      if (task.key) {
        const key = keyName(task.key)
        return { title: fill(text.tWeak, { key }), why: fill(text.wWeak, { key }) }
      }
      if (task.mistake) {
        const rule = EXAM_MISTAKE_RULES[task.mistake]
        const mistake = uiLang === 'hi' ? rule.labelHi : rule.label
        return {
          title: fill(text.tFix, { mistake: uiLang === 'hi' ? mistake : mistake.toLowerCase() }),
          why: `${text.lessons[task.lesson]}. ${text.wDrill}`,
        }
      }
      if (task.id === 'warm') return { title: text.tWarm, why: text.wWarm }
      return { title: fill(text.tDrill, { lesson: text.lessons[task.lesson] }), why: text.wDrill }
    }
  }
}

function GapCard({
  target,
  mocks,
  uiLang,
}: {
  target: Onboarding
  mocks: ExamMock[]
  uiLang: UiLang
}) {
  const text = PLAN_TEXT[uiLang]
  const preset = getPreset(target.presetId)
  const goals = goalsFor(preset, target.language)
  const recent = mocks.slice(0, 3)
  const last = mocks.slice(0, 5)
  const passed = last.filter((m) => m.score.qualified).length
  const marking = markingOf(preset)
  return (
    <section className={card}>
      <h2 className={heading}>{text.gapTitle}</h2>
      <p className="mt-1 text-sm text-ink-soft">
        {recent.length === 0
          ? text.gapNone
          : recent.length === 1
            ? text.gapFromOne
            : fill(text.gapFrom, { n: recent.length })}
      </p>
      <div className="mt-5 space-y-5">
        {goals.map((goal) => (
          <GoalRow key={goal.id} goal={goal} value={goalAverage(goal, recent)} uiLang={uiLang} />
        ))}
      </div>
      {(marking === 'speed-only' || marking === 'epfo-correct') && (
        <p className="mt-4 text-sm text-ink-soft">{text.noErrorRule}</p>
      )}
      <p className="mt-4 border-t border-edge pt-4 text-sm text-ink-soft">
        {last.length > 0 && (
          <span className="font-semibold text-ink">
            {last.length === 1
              ? passed
                ? text.passedLast
                : text.failedLast
              : fill(text.passedOf, { q: passed, n: last.length })}{' '}
          </span>
        )}
        <a
          href={preset.noticeUrl}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-teal hover:underline"
        >
          {text.notice}
        </a>
      </p>
    </section>
  )
}

function GoalRow({ goal, value, uiLang }: { goal: ExamGoal; value: number | null; uiLang: UiLang }) {
  const text = PLAN_TEXT[uiLang]
  const name = {
    kdph: text.goalKdph,
    net: text.goalNet,
    gross: text.goalGross,
    error: text.goalError,
    marks: text.goalMarks,
  }[goal.id]
  const show = (n: number) =>
    `${(Math.round(n * 10) / 10).toLocaleString('en-IN')}${goal.id === 'error' ? '%' : ''}`
  const met = value != null && goalMet(goal, value)
  const low = goal.better === 'low'
  // The marker sits at the number to reach, so both kinds of goal read the same way.
  const scale = Math.max(goal.need * (low ? 2 : 1.25), value ?? 0)
  const status =
    value == null
      ? ''
      : met
        ? low
          ? text.within
          : text.reached
        : fill(low ? text.over : text.toGo, { n: show(Math.abs(goal.need - value)) })
  const needLabel = `${low ? text.limit : text.need}: ${show(goal.need)}${
    goal.outOf ? ` / ${goal.outOf}` : ''
  }`
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h3 className="text-base font-semibold text-ink">{name}</h3>
        {status && (
          <p className={`text-sm font-semibold ${met ? 'text-correct' : 'text-coral'}`}>{status}</p>
        )}
      </div>
      <div className="relative mt-2 h-3 rounded-full bg-edge" aria-hidden="true">
        {value != null && (
          <div
            className={`h-full rounded-full ${met ? 'bg-teal' : 'bg-coral'}`}
            style={{ width: `${Math.min(100, Math.max(1.5, (value / scale) * 100))}%` }}
          />
        )}
        <span
          className="absolute -top-1 h-5 w-1 -translate-x-1/2 rounded bg-ink"
          style={{ left: `${(goal.need / scale) * 100}%` }}
        />
      </div>
      <p className="mt-2 flex flex-wrap justify-between gap-x-4 text-sm tabular-nums text-ink-soft">
        <span>{value == null ? '' : `${text.you}: ${show(value)}`}</span>
        <span>{needLabel}</span>
      </p>
    </div>
  )
}

function MistakesCard({ mocks, uiLang }: { mocks: ExamMock[]; uiLang: UiLang }) {
  const text = PLAN_TEXT[uiLang]
  const rows = useMemo(() => topMistakes(mocks).slice(0, 3), [mocks])
  if (rows.length === 0) return null
  const hindi = mocks[0]?.language === 'hindi'
  return (
    <section className={card}>
      <h2 className={heading}>{text.mistakesTitle}</h2>
      <p className="mt-1 text-sm text-ink-soft">
        {mocks.length === 1 ? text.mistakesFromOne : fill(text.mistakesFrom, { n: mocks.length })}
      </p>
      <ul className="mt-2 divide-y divide-edge">
        {rows.map((row) => {
          const rule = EXAM_MISTAKE_RULES[row.kind]
          const { expected, typed } = row.example ?? {}
          const example =
            expected && typed
              ? expected === typed
                ? ''
                : text.youTyped
              : expected
                ? text.youSkipped
                : typed
                  ? text.youAdded
                  : ''
          const lesson = lessonForMistake(row.kind)
          return (
            <li key={row.kind} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div className="min-w-0 flex-1 basis-64">
                <h3 className="text-base font-semibold text-ink">
                  {uiLang === 'hi' ? rule.labelHi : rule.label}
                </h3>
                <p className="mt-0.5 text-sm text-ink-soft">
                  {row.count === 1 ? text.once : fill(text.times, { n: row.count })},{' '}
                  {fill(text.each, { w: rule.severity === 'full' ? '1' : '½' })}
                </p>
                {example && (
                  <p className="mt-1 break-words text-sm text-ink">
                    {fill(example, { expected: `“${expected}”`, typed: `“${typed}”` })}
                  </p>
                )}
              </div>
              {!hindi && lesson && (
                <Link
                  href={`/practice?lesson=${lesson}`}
                  className="inline-flex min-h-11 items-center rounded-xl border border-edge px-4 text-sm font-semibold text-ink hover:bg-panel-muted"
                >
                  {text.practise}
                </Link>
              )}
            </li>
          )
        })}
      </ul>
      <p className="border-t border-edge pt-3">
        <Link
          href="/analysis"
          className="inline-flex min-h-11 items-center text-sm font-semibold text-teal hover:underline"
        >
          {text.seeAll}
        </Link>
      </p>
    </section>
  )
}

function Basics({
  uiLang,
  hindi,
  chartOpen,
  onChartToggle,
}: {
  uiLang: UiLang
  hindi: boolean
  chartOpen: boolean
  onChartToggle: (open: boolean) => void
}) {
  const text = PLAN_TEXT[uiLang]
  const hindiLayout = useStored<HindiLayout>(loadHindiLayout, 'inscript')
  const summary =
    'flex min-h-12 cursor-pointer items-center justify-between gap-3 py-3 text-base font-semibold text-ink'
  return (
    <section className={card}>
      <h2 className={heading}>{text.basicsTitle}</h2>
      <div className="mt-2 divide-y divide-edge">
        <details
          className="plan-details"
          open={chartOpen}
          onToggle={(e) => onChartToggle(e.currentTarget.open)}
        >
          <summary className={summary}>{text.bFingers}</summary>
          <div className="pb-5">
            <p className="mb-4 max-w-2xl text-sm leading-relaxed text-ink-soft">
              {text.bFingersNote} {hindi ? text.bFingersHi : ''}
            </p>
            <FingerChart uiLang={uiLang} layout={hindi ? hindiLayout : 'english'} />
          </div>
        </details>
        <details className="plan-details">
          <summary className={summary}>{text.bSit}</summary>
          <ul className="max-w-2xl list-disc space-y-2 pb-5 pl-5 text-sm leading-relaxed text-ink-soft">
            {text.bSitList.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </details>
        <details className="plan-details">
          <summary className={summary}>{text.bMarks}</summary>
          <div className="pb-5">
            <div className="grid gap-5 sm:grid-cols-2">
              {(
                [
                  [text.full, text.fullList],
                  [text.half, text.halfList],
                ] as const
              ).map(([title, lines]) => (
                <div key={title}>
                  <h3 className="text-sm font-semibold text-ink">{title}</h3>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-soft">
                    {lines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="mt-4 text-sm text-ink-soft">{text.bMarksNote}</p>
          </div>
        </details>
      </div>
    </section>
  )
}
