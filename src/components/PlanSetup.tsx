'use client'

import { useRef, useState } from 'react'
import { getPreset, type ExamLangCode, type ExamPresetId } from '../data/examPresets'
import { localDay } from '../lib/dates'
import {
  GOAL_SPEEDS,
  saveOnboarding,
  saveTypingGoal,
  type Onboarding,
  type TypingGoal,
} from '../lib/examStorage'
import { t, type UiLang } from '../lib/i18n'
import { fill, PLAN_TEXT } from '../lib/planText'
import { ExamPicker } from './ExamPicker'

type FormProps = {
  uiLang: UiLang
  current: Onboarding | null
  onSaved: () => void
  onCancel?: () => void
}

/** First the kind of plan: type better, or prepare for an exam. */
export function PlanSetup({
  goal,
  ...form
}: FormProps & { goal: TypingGoal | null }) {
  const text = PLAN_TEXT[form.uiLang]
  const [kind, setKind] = useState<'typing' | 'exam' | null>(
    goal ? 'typing' : form.current ? 'exam' : null,
  )
  return (
    <div className="space-y-8">
      <fieldset>
        <legend className="text-lg font-medium text-ink">{text.forWhat}</legend>
        <div className="mt-3 grid max-w-3xl gap-3 sm:grid-cols-2">
          {(
            [
              ['typing', text.forTyping, text.forTypingNote],
              ['exam', text.forExam, text.forExamNote],
            ] as const
          ).map(([id, title, note]) => (
            <button
              key={id}
              type="button"
              aria-pressed={kind === id}
              onClick={() => setKind(id)}
              className="chip px-5 py-4"
            >
              <span className="block text-lg font-medium text-ink">{title}</span>
              <span>{note}</span>
            </button>
          ))}
        </div>
      </fieldset>
      {kind === 'typing' && <GoalSetup goal={goal} {...form} />}
      {kind === 'exam' && <ExamSetup {...form} />}
      {!kind && form.onCancel && (
        <button type="button" onClick={form.onCancel} className="btn btn-plain">
          {text.cancel}
        </button>
      )}
    </div>
  )
}

function GoalSetup({ uiLang, goal, onSaved, onCancel }: FormProps & { goal: TypingGoal | null }) {
  const text = PLAN_TEXT[uiLang]
  const [wpm, setWpm] = useState<(typeof GOAL_SPEEDS)[number]>(
    GOAL_SPEEDS.find((n) => n === goal?.wpm) ?? 40,
  )
  const [level, setLevel] = useState<TypingGoal['level']>(goal?.level ?? 'new')
  const [code, setCode] = useState(goal?.code ?? false)
  return (
    <form
      className="sun-block max-w-3xl space-y-6 p-6"
      onSubmit={(e) => {
        e.preventDefault()
        saveTypingGoal({ wpm, level, code: level === 'knows' && code })
        onSaved()
      }}
    >
      <p className="text-ink-soft">{text.introGoal}</p>
      <fieldset>
        <legend className="font-medium text-ink">{text.level}</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {(
            [
              ['new', text.levelNew, text.levelNewNote],
              ['knows', text.levelKnows, text.goalLevelKnowsNote],
            ] as const
          ).map(([id, title, note]) => (
            <button
              key={id}
              type="button"
              aria-pressed={level === id}
              onClick={() => setLevel(id)}
              className="chip"
            >
              <span className="block font-medium">{title}</span>
              <span>{note}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="font-medium text-ink">{text.goalSpeed}</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {GOAL_SPEEDS.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={wpm === n}
              onClick={() => setWpm(n)}
              className="chip"
            >
              <span className="block font-medium">{fill(text.perMinute, { n })}</span>
              <span>{text.goalSpeedNames[n]}</span>
            </button>
          ))}
        </div>
      </fieldset>
      {level === 'knows' && (
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={code}
            onChange={(e) => setCode(e.target.checked)}
            className="mt-1 h-5 w-5 shrink-0 accent-[var(--ink)]"
          />
          <span>
            <span className="block font-medium text-ink">{text.goalCode}</span>
            <span className="text-ink-soft">{text.goalCodeNote}</span>
          </span>
        </label>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn btn-main text-lg">
          {goal ? text.save : text.make}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn btn-plain">
            {text.cancel}
          </button>
        )}
      </div>
    </form>
  )
}

/** Exam, language, date and level. The later questions appear once an exam is chosen. */
function ExamSetup({ uiLang, current, onSaved, onCancel }: FormProps) {
  const text = PLAN_TEXT[uiLang]
  const copy = t(uiLang)
  const [presetId, setPresetId] = useState<ExamPresetId | null>(current?.presetId ?? null)
  const [language, setLanguage] = useState<ExamLangCode>(current?.language ?? 'english')
  const [date, setDate] = useState(current?.examDate ?? '')
  const [level, setLevel] = useState<'new' | 'knows'>(current?.level ?? 'knows')
  const [late, setLate] = useState(false)
  const preset = presetId ? getPreset(presetId) : null
  const nextRef = useRef<HTMLDivElement>(null)

  return (
    <form
      noValidate
      className="grid items-start gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_24rem]"
      onSubmit={(e) => {
        e.preventDefault()
        if (!preset) return
        if (date && date < localDay()) {
          setLate(true)
          return
        }
        saveOnboarding({
          ...current,
          presetId: preset.id,
          language: preset.language === 'either' ? language : preset.language,
          category: 'UR',
          examDate: date,
          level,
        })
        saveTypingGoal(null)
        onSaved()
      }}
    >
      {!current && <p className="max-w-2xl text-lg text-ink-soft lg:col-span-2">{text.intro}</p>}
      <ExamPicker
        value={presetId}
        onChange={(id) => {
          setPresetId(id)
          // The next step can be below the list, or cut off at its end. Move to it then.
          requestAnimationFrame(() => {
            const top = nextRef.current?.getBoundingClientRect().top ?? 0
            if (top < 0 || top > window.innerHeight / 2) {
              nextRef.current?.scrollIntoView({ block: 'start' })
            }
          })
        }}
        uiLang={uiLang}
      />

      {!preset ? (
        <p className="desk-panel p-6 text-ink-soft lg:sticky lg:top-6">{text.pickFirst}</p>
      ) : (
        <div ref={nextRef} className="sun-block scroll-mt-4 space-y-6 p-6 lg:sticky lg:top-6">
          <h2 className="title text-2xl text-ink">
            {uiLang === 'hi' ? preset.nameHi : preset.name}
          </h2>
          {preset.language === 'either' && (
            <fieldset>
              <legend className="text-base font-medium text-ink">{text.language}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {(['english', 'hindi'] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    aria-pressed={language === l}
                    onClick={() => setLanguage(l)}
                    className="chip"
                  >
                    {l === 'english' ? copy.english : copy.hindi}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <fieldset>
            <legend className="text-base font-medium text-ink">{text.level}</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {(
                [
                  ['new', text.levelNew, text.levelNewNote],
                  ['knows', text.levelKnows, text.levelKnowsNote],
                ] as const
              ).map(([id, title, note]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={level === id}
                  onClick={() => setLevel(id)}
                  className="chip"
                >
                  <span className="block font-medium">{title}</span>
                  <span>{note}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="plan-date" className="block text-base font-medium text-ink">
              {text.date}
            </label>
            <input
              id="plan-date"
              type="date"
              min={localDay()}
              value={date}
              aria-describedby={late ? 'plan-date-error' : undefined}
              onChange={(e) => {
                setDate(e.target.value)
                setLate(false)
              }}
              className="field mt-2 w-full sm:w-60"
            />
            {late ? (
              <p id="plan-date-error" role="alert" className="mt-2 font-medium text-coral">
                {text.datePast}
              </p>
            ) : (
              // The field follows the browser's own date order, so spell the month out.
              date && (
                <p className="mt-2 font-medium text-ink">
                  {new Date(`${date}T00:00:00`).toLocaleDateString(uiLang === 'hi' ? 'hi-IN' : 'en-IN', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
              )
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              className="btn btn-main text-lg"
            >
              {current ? text.save : text.make}
            </button>
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="btn btn-plain"
              >
                {text.cancel}
              </button>
            )}
          </div>
        </div>
      )}
    </form>
  )
}
