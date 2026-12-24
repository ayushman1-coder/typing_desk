'use client'

import { useState } from 'react'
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

  return (
    <form
      noValidate
      className="max-w-4xl"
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
      {!current && <p className="mb-7 max-w-2xl text-xl leading-relaxed text-ink">{text.intro}</p>}
      <ExamPicker value={presetId} onChange={setPresetId} uiLang={uiLang} />

      {!preset ? (
        <p className="mt-8 text-base font-medium text-ink-soft">{text.pickFirst}</p>
      ) : (
        <div className="sun-block mt-10 space-y-7 rounded-2xl p-6 sm:p-9">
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
            <div className="mt-2 grid gap-2 sm:max-w-xl sm:grid-cols-2">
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
                  <span className="block text-lg font-medium">{title}</span>
                  <span className="font-medium">{note}</span>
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
