'use client'

import { useState } from 'react'
import { EXAM_GROUPS, getPreset, type ExamPresetId } from '../data/examPresets'
import { t, type UiLang } from '../lib/i18n'

type Props = {
  value: ExamPresetId | null
  onChange: (id: ExamPresetId) => void
  uiLang: UiLang
}

/** Exams in groups, with a search box. */
export function ExamPicker({ value, onChange, uiLang }: Props) {
  const copy = t(uiLang)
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
    <div>
      <label className="block text-sm font-medium text-ink">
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
          className="mt-2 block min-h-11 w-full rounded-lg border border-edge bg-panel-muted px-3 text-base text-ink sm:max-w-sm sm:text-sm"
        />
      </label>
      {groups.length === 0 && <p className="mt-3 text-sm text-ink-soft">{copy.noExamFound}</p>}
      <div className="mt-4 grid gap-x-8 gap-y-5 md:grid-cols-2">
        {groups.map((group) => (
          <div key={group.id} role="group" aria-label={uiLang === 'hi' ? group.labelHi : group.label}>
            <p className="text-sm font-semibold text-ink-soft">
              {uiLang === 'hi' ? group.labelHi : group.label}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {group.presets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={value === p.id}
                  onClick={() => onChange(p.id)}
                  className={`min-h-10 rounded-lg border px-3 py-1.5 text-left text-sm font-medium ${
                    value === p.id
                      ? 'border-teal bg-teal text-on-strong'
                      : 'border-edge bg-panel text-ink-soft hover:bg-panel-muted'
                  }`}
                >
                  {uiLang === 'hi' ? p.nameHi : p.name}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
