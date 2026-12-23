'use client'

import { useMemo, useState } from 'react'
import { useLocalData, useStored } from '../hooks/useStored'
import { useRouter } from 'next/navigation'
import { EXAM_PRESETS, type ExamLangCode, type ExamPresetId } from '../data/examPresets'
import { EXAM_MISTAKE_RULES } from '../data/examRules'
import { buildPersonalGuide, fingerHintForKey, type GuideTip } from '../lib/guide'
import {
  averagesByLanguage,
  dailyPlan,
  latestAverages,
  rankedMistakeTypes,
  readinessLine,
} from '../lib/dailyPlan'
import {
  DEFAULT_ONBOARDING,
  loadMocks,
  loadOnboarding,
  loadStreak,
  saveOnboarding,
  targetFor,
  type ExamMock,
  type Onboarding,
} from '../lib/examStorage'
import { t, type UiLang } from '../lib/i18n'
import { formatDayMonthYear, localDay, parseDayMonthYear } from '../lib/dates'
import type { KeyPerfMap } from '../lib/keyStats'
import type { TestResult } from '../lib/stats'

type Props = {
  sessionKeyStats?: KeyPerfMap
  liveHistory?: TestResult[]
  onOpenLesson?: (lessonId: string) => void
  uiLang?: UiLang
}

const NO_MOCKS: ExamMock[] = []
const NO_STREAK = { count: 0, lastDay: '' }
const inBrowser = () => true
const loadToday = () => loadStreak()

export function GuidePanel({
  sessionKeyStats = {},
  liveHistory,
  onOpenLesson,
  uiLang = 'en',
}: Props) {
  const copy = t(uiLang)
  const router = useRouter()
  const [version, setVersion] = useState(0)
  const onboard = useLocalData(loadOnboarding, null, version)
  const mocks = useLocalData(loadMocks, NO_MOCKS)
  const streak = useLocalData(loadToday, NO_STREAK)
  const ready = useStored(inBrowser, false)
  const [edited, setEdited] = useState<Partial<Onboarding>>({})
  const [editing, setEditing] = useState(false)
  const [typedDate, setTypedDate] = useState<string | null>(null)
  const [examDateError, setExamDateError] = useState('')
  const draft: Onboarding = { ...DEFAULT_ONBOARDING, ...onboard, ...edited }
  const examDateText =
    typedDate ?? (onboard?.examDate ? formatDayMonthYear(onboard.examDate) : '')

  const guide = useMemo(() => {
    // Wait until local storage is read so server HTML matches the first client paint.
    if (!ready) {
      return {
        ready: false,
        summary: copy.noData,
        avgNet: 0,
        avgAcc: 0,
        bestNet: 0,
        runCount: 0,
        weakKeys: [],
        tips: [],
      }
    }
    return buildPersonalGuide(
      liveHistory,
      sessionKeyStats,
      mocks.length,
      mocks[0]
        ? {
            presetName: mocks[0].presetName,
            netWpm: mocks[0].score.netWpm,
            errorPercent: Math.min(100, mocks[0].score.errorPercent),
            qualified: mocks[0].score.qualified,
          }
        : null,
      uiLang,
    )
  }, [liveHistory, sessionKeyStats, ready, mocks, uiLang, copy])

  const go = (tip: GuideTip) => {
    if (!tip.action) return
    if (tip.action.lessonHint) {
      onOpenLesson?.(tip.action.lessonHint)
      router.push(`/practice?lesson=${encodeURIComponent(tip.action.lessonHint)}`)
      return
    }
    router.push(tip.action.href)
  }

  const target = onboard ? targetFor(onboard) : { wpm: 0, error: 0 }
  const you = latestAverages(mocks, onboard?.language)
  const byLang = averagesByLanguage(mocks)
  const ranked = rankedMistakeTypes(mocks, uiLang)
  const plan = dailyPlan(onboard, mocks, uiLang)
  const readyLine = readinessLine(mocks, onboard, uiLang)
  const wpmPct = target.wpm > 0 ? Math.min(100, Math.round((you.wpm / target.wpm) * 100)) : 0
  const errPct =
    target.error > 0 && you.n
      ? Math.min(100, Math.round((1 - you.error / Math.max(target.error, you.error || 1)) * 100))
      : 0

  return (
    <section className="rise-in mt-8 space-y-6">
      <div className="desk-panel p-5 sm:p-8">
        <p className="font-display text-xs font-semibold uppercase tracking-[0.18em] text-teal">
          {copy.onboardingTitle}
        </p>
        {editing || !onboard ? (
          <form
            className="mt-4 space-y-3"
            onSubmit={(e) => {
              e.preventDefault()
              const parsed = parseDayMonthYear(examDateText)
              if (parsed == null) {
                setExamDateError(copy.examDateHint)
                return
              }
              if (parsed && parsed < localDay()) {
                setExamDateError(copy.examDatePast)
                return
              }
              setExamDateError('')
              const next = { ...draft, examDate: parsed, category: 'UR' as const }
              saveOnboarding(next)
              setVersion((v) => v + 1)
              setEdited({})
              setTypedDate(null)
              setEditing(false)
            }}
          >
            <label className="block text-sm text-ink-soft">
              {copy.preset}
              <select
                className="mt-1 w-full rounded-xl border border-edge bg-panel-muted px-3 py-2 text-ink"
                value={draft.presetId}
                onChange={(e) => {
                  const presetId = e.target.value as ExamPresetId
                  const preset = EXAM_PRESETS.find((p) => p.id === presetId)
                  setEdited((d) => ({
                    ...d,
                    presetId,
                    language:
                      preset?.language === 'english' || preset?.language === 'hindi'
                        ? preset.language
                        : draft.language,
                  }))
                }}
              >
                {EXAM_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {uiLang === 'hi' ? p.nameHi : p.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-wrap gap-2">
              {(['english', 'hindi'] as ExamLangCode[])
                .filter((l) => {
                  const preset = EXAM_PRESETS.find((p) => p.id === draft.presetId)
                  return !preset || preset.language === 'either' || preset.language === l
                })
                .map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setEdited((d) => ({ ...d, language: l }))}
                  className={`rounded-full px-3 py-1.5 text-sm ${
                    draft.language === l ? 'bg-teal text-on-strong' : 'bg-panel-muted'
                  }`}
                >
                  {l === 'english' ? copy.english : copy.hindi}
                </button>
              ))}
            </div>
            <label className="block text-sm text-ink-soft">
              {copy.examDate}
              <input
                type="text"
                inputMode="numeric"
                placeholder="DD/MM/YYYY"
                aria-label={copy.examDateHint}
                className="mt-1 w-full rounded-xl border border-edge bg-panel-muted px-3 py-2 text-ink"
                value={examDateText}
                onChange={(e) => {
                  setTypedDate(e.target.value)
                  setExamDateError('')
                }}
              />
              <span
                role={examDateError ? 'alert' : undefined}
                className={`mt-1 block text-xs ${examDateError ? 'font-medium text-coral' : 'text-pending'}`}
              >
                {examDateError || copy.examDateHint}
              </span>
            </label>
            <button
              type="submit"
              className="min-h-11 rounded-xl bg-teal px-4 py-2 text-sm font-semibold text-on-strong"
            >
              {copy.saveTarget}
            </button>
          </form>
        ) : (
          <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink">
                {uiLang === 'hi'
                  ? EXAM_PRESETS.find((p) => p.id === onboard.presetId)?.nameHi
                  : EXAM_PRESETS.find((p) => p.id === onboard.presetId)?.name}
              </h2>
              <p className="text-sm text-ink-soft">
                {onboard.language === 'hindi' ? copy.hindi : copy.english}
                {onboard.examDate ? ` · ${formatDayMonthYear(onboard.examDate)}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="rounded-xl border border-edge px-3 py-1.5 text-sm"
            >
              {copy.editTarget}
            </button>
          </div>
        )}
      </div>

      {onboard && (
        <div className="desk-panel p-5 sm:p-8">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.18em] text-teal">
            {copy.gapTitle}
          </p>
          <p className="mt-2 text-sm text-ink">
            {copy.youLine}: {you.n ? `${you.wpm} ${copy.youExamNet}, ${Math.min(100, you.error)}% ${copy.errorsWord}` : copy.noMocksYet}.{' '}
            {copy.targetLine}: {target.wpm ? `${target.wpm} ${copy.wpmUnit}, ` : ''}
            {copy.underErrors} {target.error}% {copy.errorsWord}.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <p className="rounded-xl bg-panel-muted px-3 py-2 text-sm">
              {copy.english}: {byLang.english.n ? `${byLang.english.wpm} ${copy.examNetLabel}, ${byLang.english.error}%` : '—'}
            </p>
            <p className="rounded-xl bg-panel-muted px-3 py-2 text-sm">
              {copy.hindi}: {byLang.hindi.n ? `${byLang.hindi.wpm} ${copy.examNetLabel}, ${byLang.hindi.error}%` : '—'}
            </p>
          </div>
          <Bar label={copy.speedTarget} pct={wpmPct} />
          <Bar label={copy.errorTarget} pct={Math.max(0, errPct)} />
          <p className="mt-3 text-sm font-medium text-ink">{readyLine}</p>
          <p className="mt-1 text-[11px] text-pending">{copy.formulaExam}</p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="desk-panel p-5">
          <p className="font-display text-lg font-bold text-ink">{copy.dailyPlan}</p>
          <p className="mt-2 text-sm text-ink-soft">{plan}</p>
        </div>
        <div className="desk-panel p-5">
          <p className="font-display text-lg font-bold text-ink">{copy.streak}</p>
          <p className="mt-2 font-display text-3xl font-bold text-teal">{streak.count}</p>
          <p className="text-xs text-pending">{streak.lastDay ? formatDayMonthYear(streak.lastDay) : '—'}</p>
        </div>
      </div>

      {ranked.length > 0 && (
        <div className="desk-panel p-5 sm:p-6">
          <h3 className="font-display text-lg font-bold text-ink">{copy.coachingTypes}</h3>
          <ul className="mt-4 space-y-3">
            {ranked.slice(0, 6).map((r) => (
              <li key={r.kind} className="rounded-xl bg-panel-muted px-3 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-ink">
                    {uiLang === 'hi'
                      ? EXAM_MISTAKE_RULES[r.kind].labelHi
                      : EXAM_MISTAKE_RULES[r.kind].label}{' '}
                    · {r.count}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (r.drill.lesson) onOpenLesson?.(r.drill.lesson)
                      router.push(
                        r.drill.lesson
                          ? `/practice?lesson=${encodeURIComponent(r.drill.lesson)}`
                          : r.drill.href,
                      )
                    }}
                    className="rounded-lg bg-teal px-3 py-1.5 text-xs font-semibold text-on-strong"
                  >
                    {r.drill.label}
                  </button>
                </div>
                {r.impact && <p className="mt-1 text-sm text-ink-soft">{r.impact}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="desk-panel p-5 sm:p-8">
        <p className="font-display text-xs font-semibold uppercase tracking-[0.18em] text-teal">
          {copy.personalGuide}
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {copy.perKey}
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-ink-soft sm:text-base">{guide.summary}</p>
        {guide.ready && (
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <Stat label={copy.runsDevice} value={String(guide.runCount)} />
            <Stat label={copy.avgPractice} value={guide.avgNet ? String(guide.avgNet) : '—'} />
            <Stat label={copy.avgAccuracy} value={guide.avgAcc ? `${guide.avgAcc}%` : '—'} />
          </div>
        )}
      </div>

      {guide.weakKeys.length > 0 && (
        <div className="desk-panel p-5 sm:p-6">
          <h3 className="font-display text-lg font-bold text-ink">{copy.weakKeys}</h3>
          <p className="mt-1 text-sm text-pending">{guide.summary}</p>
          <ul className="mt-4 space-y-2">
            {guide.weakKeys.map((k) => (
              <li
                key={k.key}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-panel-muted px-3 py-2.5"
              >
                <div>
                  <p className="font-mono text-base font-semibold text-ink">{k.label}</p>
                  <p className="text-xs text-pending">
                    {k.finger} · {fingerHintForKey(k.key, uiLang)}
                  </p>
                </div>
                <div className="text-right text-sm">
                  <p className="font-semibold text-coral">
                    {k.misses} {k.misses === 1 ? copy.miss : copy.misses}
                  </p>
                  <p className="text-pending">{k.accuracy}% {copy.accShort}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-3">
        <h3 className="font-display text-lg font-bold text-ink">{copy.nextSteps}</h3>
        {guide.tips.map((tip) => (
          <article
            key={tip.id}
            className={`rounded-2xl border px-5 py-4 ${
              tip.priority === 'high'
                ? 'border-coral/30 bg-coral/10'
                : tip.priority === 'medium'
                  ? 'border-amber/35 bg-amber/10'
                  : 'border-edge bg-panel'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-pending">
                  {uiLang === 'hi'
                    ? { high: 'उच्च', medium: 'मध्यम', low: 'सामान्य' }[tip.priority]
                    : tip.priority}{' '}
                  {copy.priority}
                </p>
                <h4 className="mt-0.5 font-display text-lg font-bold text-ink">{tip.title}</h4>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">{tip.body}</p>
              </div>
              {tip.action && (
                <button
                  type="button"
                  onClick={() => go(tip)}
                  className="shrink-0 rounded-xl bg-teal px-4 py-2 text-sm font-semibold text-on-strong hover:opacity-90"
                >
                  {tip.action.label}
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function Bar({ label, pct }: { label: string; pct: number }) {
  return (
    <div className="mt-3">
      <div className="flex justify-between text-xs text-pending">
        <span>{label}</span>
        <span>{pct}%</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-panel-muted">
        <div className="h-full rounded-full bg-teal" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-panel-muted px-4 py-3">
      <p className="text-[11px] uppercase tracking-wider text-pending">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-ink">{value}</p>
    </div>
  )
}
