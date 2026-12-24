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
import { Sign, TrainScene } from './TrainScene'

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
  if (!ready) return <div className="min-h-[60vh]" aria-busy="true" />

  const mine = targetMocks(mocks, target)

  return (
    <div className="rise-in space-y-6 sm:space-y-8">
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
          <TodayCard
            target={target}
            mocks={mocks}
            uiLang={uiLang}
            onChange={() => setEditing(true)}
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

const card = 'desk-panel p-5 sm:p-8'
const heading = 'title text-2xl sm:text-3xl text-ink'

/** The exam at the end of the line. The train moves on as today's tasks are done. */
function TargetScene({
  target,
  uiLang,
  progress,
  onChange,
}: {
  target: Onboarding
  uiLang: UiLang
  progress: number
  onChange: () => void
}) {
  const text = PLAN_TEXT[uiLang]
  const copy = t(uiLang)
  const preset = getPreset(target.presetId)
  const left = daysUntil(target.examDate)
  return (
    <TrainScene
      progress={progress}
      height="h-[20rem] sm:h-[19rem]"
      className="rounded-[2rem]"
      sign={
        left == null || left < 0 ? (
          <Sign>{copy.nav.exam}</Sign>
        ) : left === 0 ? (
          <Sign>{text.today}</Sign>
        ) : (
          <Sign big>
            <span className="big-number block text-6xl sm:text-7xl">{left}</span>
            <span className="block text-lg sm:text-xl">{left === 1 ? text.dayLeft : text.daysLeft}</span>
          </Sign>
        )
      }
    >
      <div className="relative z-20 max-w-xl px-5 pt-5 text-ink sm:px-8 sm:pt-7">
        <h2 className="title text-2xl sm:text-4xl">{uiLang === 'hi' ? preset.nameHi : preset.name}</h2>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-4 font-semibold">
          <span>
            {target.language === 'hindi' ? copy.hindi : copy.english}
            {target.examDate ? `, ${formatDayMonthYear(target.examDate, uiLang)}` : ''}
          </span>
          <button
            type="button"
            onClick={onChange}
            className="min-h-11 font-bold underline decoration-2 underline-offset-4"
          >
            {text.change}
          </button>
        </p>
        {left == null && (
          <p className="max-w-xs font-medium">
            {text.noDate} {text.addDate}
          </p>
        )}
        {left != null && left < 0 && <p className="max-w-xs font-medium">{text.passed}</p>}
      </div>
    </TrainScene>
  )
}

function TodayCard({
  target,
  mocks,
  uiLang,
  onChange,
  onOpenChart,
}: {
  target: Onboarding
  mocks: ExamMock[]
  uiLang: UiLang
  onChange: () => void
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
    <>
      <TargetScene
        target={target}
        uiLang={uiLang}
        progress={rows.length ? done / rows.length : 0}
        onChange={onChange}
      />
      <section className={card}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className={heading}>{text.tasksTitle}</h2>
        <p className="text-lg font-bold text-ink" role="status">
          {fill(text.doneOf, { n: done, m: rows.length })}
        </p>
      </div>
      {examDay ? (
        <p className="mt-2 text-lg font-medium text-ink">{text.examDay}</p>
      ) : done === rows.length ? (
        <p className="mt-2 text-lg font-bold text-correct">{text.allDone}</p>
      ) : null}

      <ul className="mt-5 space-y-3">
        {rows.map(({ task, progress, done: isDone }) => {
          const words = describe(task, target, uiLang)
          const action = `btn shrink-0 ${task.id === next ? 'btn-main' : 'btn-plain'}`
          const label =
            task.kind === 'chart' || task.kind === 'review'
              ? text.open
              : isDone
                ? text.again
                : text.start
          return (
            <li key={task.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl bg-panel-muted px-4 py-4 sm:px-5">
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
                    className={`flex h-8 w-8 items-center justify-center rounded-full border-[3px] ${
                      isDone ? 'border-night bg-sun text-night' : 'border-ink-soft'
                    }`}
                  >
                    {isDone && (
                      <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
                        <path
                          d="M3 8.5l3.2 3.2L13 5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </span>
                </button>
                <div className="min-w-0">
                  <h3 className={`text-xl font-bold ${isDone ? 'text-ink-soft line-through decoration-2' : 'text-ink'}`}>
                    {words.title}
                  </h3>
                  <p className="mt-0.5 text-ink-soft">{words.why}</p>
                  {progress && (
                    <p className="mt-1 font-bold tabular-nums text-ink">
                      {fill(progress.unit === 'min' ? text.minutesOf : text.mocksOf, {
                        have: Math.min(progress.have, progress.need),
                        need: progress.need,
                      })}
                    </p>
                  )}
                </div>
              </div>
              {task.kind === 'chart' ? (
                <button type="button" onClick={onOpenChart} className={`${action} ml-11 sm:ml-0`}>
                  {label}
                </button>
              ) : (
                <Link href={hrefFor(task, target)} className={`${action} ml-11 sm:ml-0`}>
                  {label}
                </Link>
              )}
            </li>
          )
        })}
      </ul>

      <p className="mt-5 text-ink-soft">
        {streak.count > 0 && (
          <span className="font-bold text-ink">
            {streak.count === 1 ? text.streakOne : fill(text.streak, { n: streak.count })}
            {'. '}
          </span>
        )}
        {streak.count > 0 ? text.streakHint : text.streakNone}
      </p>
      </section>
    </>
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
      <p className="mt-1.5 text-ink-soft">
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
        <p className="mt-4 text-ink-soft">{text.noErrorRule}</p>
      )}
      <p className="mt-6 border-t-2 border-edge pt-4 text-ink-soft">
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
          className="link"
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
        <h3 className="text-xl font-bold text-ink">{name}</h3>
        {status && (
          <p className={`text-lg font-bold ${met ? 'text-correct' : 'text-coral'}`}>{status}</p>
        )}
      </div>
      <div className="relative mt-2.5 h-5 rounded-full bg-panel-muted" aria-hidden="true">
        {value != null && (
          <div
            className={`h-full rounded-full ${met ? 'bg-correct' : 'bg-train'}`}
            style={{ width: `${Math.min(100, Math.max(1.5, (value / scale) * 100))}%` }}
          />
        )}
        <span
          className="absolute -top-1.5 h-8 w-1.5 -translate-x-1/2 rounded-full bg-ink"
          style={{ left: `${(goal.need / scale) * 100}%` }}
        />
      </div>
      <p className="mt-2 flex flex-wrap justify-between gap-x-4 font-medium tabular-nums text-ink-soft">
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
      <p className="mt-1.5 text-ink-soft">
        {mocks.length === 1 ? text.mistakesFromOne : fill(text.mistakesFrom, { n: mocks.length })}
      </p>
      <ul className="mt-2 divide-y-2 divide-edge">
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
                <h3 className="text-xl font-bold text-ink">
                  {uiLang === 'hi' ? rule.labelHi : rule.label}
                </h3>
                <p className="mt-0.5 text-ink-soft">
                  {row.count === 1 ? text.once : fill(text.times, { n: row.count })},{' '}
                  {fill(text.each, { w: rule.severity === 'full' ? '1' : '½' })}
                </p>
                {example && (
                  <p className="mt-1 break-words text-ink">
                    {fill(example, { expected: `“${expected}”`, typed: `“${typed}”` })}
                  </p>
                )}
              </div>
              {!hindi && lesson && (
                <Link
                  href={`/practice?lesson=${lesson}`}
                  className="btn btn-plain"
                >
                  {text.practise}
                </Link>
              )}
            </li>
          )
        })}
      </ul>
      <p className="border-t-2 border-edge pt-3">
        <Link
          href="/analysis"
          className="link inline-flex min-h-11 items-center"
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
    'flex min-h-14 cursor-pointer items-center justify-between gap-3 py-3 text-xl font-bold text-ink'
  return (
    <section className={card}>
      <h2 className={heading}>{text.basicsTitle}</h2>
      <div className="mt-2 divide-y-2 divide-edge">
        <details
          className="plan-details"
          open={chartOpen}
          onToggle={(e) => onChartToggle(e.currentTarget.open)}
        >
          <summary className={summary}>{text.bFingers}</summary>
          <div className="pb-5">
            <p className="mb-4 max-w-2xl leading-relaxed text-ink-soft">
              {text.bFingersNote} {hindi ? text.bFingersHi : ''}
            </p>
            <FingerChart uiLang={uiLang} layout={hindi ? hindiLayout : 'english'} />
          </div>
        </details>
        <details className="plan-details">
          <summary className={summary}>{text.bSit}</summary>
          <ul className="max-w-2xl list-disc space-y-2 pb-5 pl-5 leading-relaxed text-ink-soft">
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
                  <h3 className="text-lg font-bold text-ink">{title}</h3>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 leading-relaxed text-ink-soft">
                    {lines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="mt-4 text-ink-soft">{text.bMarksNote}</p>
          </div>
        </details>
      </div>
    </section>
  )
}
