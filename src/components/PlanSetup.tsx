'use client'

import { useRef, useState } from 'react'
import { getPreset, type ExamLangCode, type ExamPresetId } from '../data/examPresets'
import { localDay } from '../lib/dates'
import { saveOnboarding, type Onboarding } from '../lib/examStorage'
import { t, type UiLang } from '../lib/i18n'
import { PLAN_TEXT } from '../lib/planText'
import { ExamPicker } from './ExamPicker'

type Props = {
  uiLang: UiLang
  current: Onboarding | null
  onSaved: () => void
  onCancel?: () => void
}

/** Exam, language, date and level. The later questions appear once an exam is chosen. */
export function PlanSetup({ uiLang, current, onSaved, onCancel }: Props) {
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
