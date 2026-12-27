'use client'

import { useId, useState } from 'react'
import { EXAM_GROUPS, getPreset, type ExamPreset, type ExamPresetId } from '../data/examPresets'
import { goalsFor } from '../lib/examGoals'
import { t, type UiLang } from '../lib/i18n'
import { Icon } from './Icons'

type Props = {
  value: ExamPresetId | null
  onChange: (id: ExamPresetId) => void
  uiLang: UiLang
}

/** The first thing the exam checks, taken from the same rules that mark the mock. */
function mainTarget(preset: ExamPreset, uiLang: UiLang): string {
  const copy = t(uiLang)
  const langs = preset.language === 'either' ? (['english', 'hindi'] as const) : [preset.language]
  const goals = langs.map((l) => goalsFor(preset, l)[0])
  const needs = [...new Set(goals.map((g) => g.need))].join(' / ')
  const { id, outOf } = goals[0]
  if (id === 'error') return copy.pickErrors.replace('{n}', needs)
  if (id === 'marks') return copy.pickMarks.replace('{n}', needs).replace('{m}', String(outOf))
  if (id === 'kdph') return `${needs} KDPH`
  return `${needs} ${copy.wpmShort}`
}

/** Exams in groups that can be compared line by line, with a search box. */
export function ExamPicker({ value, onChange, uiLang }: Props) {
  const copy = t(uiLang)
  const baseId = useId()
  const [query, setQuery] = useState('')
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const groups = EXAM_GROUPS.map((group) => ({
    ...group,
    presets: group.ids.map(getPreset).filter((p) => {
      const hay = `${p.name} ${p.nameHi} ${group.label} ${group.labelHi} ${p.body}`.toLowerCase()
      return words.every((w) => hay.includes(w))
    }),
  })).filter((group) => group.presets.length > 0)

  return (
    <div className="min-w-0">
      <label className="block font-medium text-ink">
        <span className="block">{copy.preset}</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            // Inside a form, Enter in the search box must not submit it.
            if (e.key === 'Enter') e.preventDefault()
          }}
          placeholder={copy.searchExam}
          className="field mt-2 block w-full font-normal"
        />
      </label>
      {groups.length === 0 && <p className="mt-4 text-ink-soft">{copy.noExamFound}</p>}
      {groups.map((group, i) => (
        <div
          key={group.id}
          role="group"
          aria-label={uiLang === 'hi' ? group.labelHi : group.label}
          className="mt-7"
        >
          <div className="exam-row pb-2 text-[0.9375rem] text-ink-soft" aria-hidden="true">
            <span className="font-medium text-ink">
              {uiLang === 'hi' ? group.labelHi : group.label}
            </span>
            {i === 0 && group.id !== 'custom' && (
              <>
                <span className="max-sm:hidden">{copy.pickLanguage}</span>
                <span className="max-sm:hidden">{copy.time}</span>
                <span className="max-sm:hidden">{copy.pickTarget}</span>
              </>
            )}
          </div>
          <div className="border-t border-edge">
            {group.presets.map((p) => {
              const nameId = `${baseId}${p.id}`
              const lang =
                p.language === 'either'
                  ? `${copy.english} / ${copy.hindi}`
                  : p.language === 'hindi'
                    ? copy.hindi
                    : copy.english
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={value === p.id}
                  aria-labelledby={nameId}
                  aria-describedby={p.id === 'custom' ? undefined : `${nameId}-facts`}
                  onClick={() => onChange(p.id)}
                  className="exam-row exam-option"
                >
                  <span id={nameId} className="flex items-center gap-2.5 text-ink">
                    <span>{uiLang === 'hi' ? p.nameHi : p.name}</span>
                    {value === p.id && <Icon name="check" className="h-4 w-4" />}
                  </span>
                  {p.id === 'custom' ? (
                    <span className="text-ink-soft sm:col-span-3">{copy.pickCustom}</span>
                  ) : (
                    <span id={`${nameId}-facts`} className="exam-facts">
                      <span>{lang}</span>
                      <span>{copy.pickMinutes.replace('{n}', String(p.durationMin))}</span>
                      <span>{mainTarget(p, uiLang)}</span>
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
