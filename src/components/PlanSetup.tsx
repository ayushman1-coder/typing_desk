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

  const choice = (on: boolean) =>
    `min-h-11 rounded-xl border px-4 py-2 text-left text-sm font-medium ${
      on ? 'border-teal bg-teal text-on-strong' : 'border-edge bg-panel text-ink hover:bg-panel-muted'
    }`

  return (
    <form
      noValidate
      className="desk-panel p-4 sm:p-6"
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
      {!current && <p className="mb-5 max-w-2xl text-base leading-relaxed text-ink">{text.intro}</p>}
      <ExamPicker value={presetId} onChange={setPresetId} uiLang={uiLang} />

      {!preset ? (
        <p className="mt-6 border-t border-edge pt-5 text-sm text-ink-soft">{text.pickFirst}</p>
      ) : (
        <div className="mt-6 space-y-6 border-t border-edge pt-6">
          <h2 className="text-xl font-semibold text-ink">
            {uiLang === 'hi' ? preset.nameHi : preset.name}
          </h2>
          {preset.language === 'either' && (
            <fieldset>
              <legend className="text-sm font-medium text-ink">{text.language}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {(['english', 'hindi'] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    aria-pressed={language === l}
                    onClick={() => setLanguage(l)}
                    className={choice(language === l)}
                  >
                    {l === 'english' ? copy.english : copy.hindi}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <fieldset>
            <legend className="text-sm font-medium text-ink">{text.level}</legend>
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
                  className={choice(level === id)}
                >
                  <span className="block font-semibold">{title}</span>
                  <span className={level === id ? '' : 'text-ink-soft'}>{note}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="plan-date" className="block text-sm font-medium text-ink">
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
              className="mt-2 min-h-11 w-full rounded-lg border border-edge bg-panel-muted px-3 text-base text-ink sm:w-56"
            />
            {late ? (
              <p id="plan-date-error" role="alert" className="mt-2 text-sm font-medium text-coral">
                {text.datePast}
              </p>
            ) : (
              // The field follows the browser's own date order, so spell the month out.
              date && (
                <p className="mt-2 text-sm text-ink-soft">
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
              className="min-h-11 rounded-xl bg-teal px-6 text-base font-semibold text-on-strong hover:opacity-90"
            >
              {current ? text.save : text.make}
            </button>
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="min-h-11 rounded-xl border border-edge px-5 text-sm font-semibold text-ink"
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
