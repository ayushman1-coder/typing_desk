'use client'

import type { QuestionFilters } from '@/lib/pyq/types'

type Props = {
  value: QuestionFilters
  onChange: (next: QuestionFilters) => void
  years?: number[]
  subjects?: { id: string; name: string }[]
  chapters?: { id: string; name: string; subjectId: string }[]
  showCount?: number | null
  totalMatching?: number | null
  onPreview?: () => void
  /** Difficulty tags are sparse in the imported bank — hidden by default. */
  showDifficulty?: boolean
}

const TYPES = ['mcq_single', 'mcq_multi', 'numerical', 'assert_reason'] as const
const DIFFS = ['easy', 'medium', 'hard'] as const

export function FilterPanel({
  value,
  onChange,
  years = [],
  subjects = [],
  chapters = [],
  showCount,
  totalMatching,
  onPreview,
  showDifficulty = false,
}: Props) {
  function toggle<K extends keyof QuestionFilters>(
    key: K,
    item: string | number,
  ) {
    const current = (value[key] as Array<string | number> | undefined) ?? []
    const exists = current.includes(item)
    const next = exists
      ? current.filter((x) => x !== item)
      : [...current, item]
    onChange({ ...value, [key]: next })
  }

  return (
    <div className="desk-panel space-y-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-ink">Filters</h2>
        {showCount != null ? (
          <span className="text-sm font-semibold text-teal">
            {totalMatching != null && totalMatching !== showCount
              ? `${showCount} of ${totalMatching}`
              : `${showCount} questions`}
          </span>
        ) : null}
      </div>

      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
          Subject
        </legend>
        <div className="flex flex-wrap gap-2">
          {subjects.map((s) => (
            <Chip
              key={s.id}
              active={value.subjects?.includes(s.id)}
              onClick={() => toggle('subjects', s.id)}
              label={s.name}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
          Year
        </legend>
        <div className="flex max-h-28 flex-wrap gap-1 overflow-y-auto">
          {years.map((y) => (
            <Chip
              key={y}
              active={value.years?.includes(y)}
              onClick={() => toggle('years', y)}
              label={String(y)}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
          Type
        </legend>
        <div className="flex flex-wrap gap-2">
          {TYPES.map((t) => (
            <Chip
              key={t}
              active={value.types?.includes(t)}
              onClick={() => toggle('types', t)}
              label={t.replace(/_/g, ' ')}
            />
          ))}
        </div>
      </fieldset>

      {showDifficulty ? (
        <fieldset className="space-y-2">
          <legend className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
            Difficulty
          </legend>
          <div className="flex flex-wrap gap-2">
            {DIFFS.map((d) => (
              <Chip
                key={d}
                active={value.difficulties?.includes(d)}
                onClick={() => toggle('difficulties', d)}
                label={d}
              />
            ))}
          </div>
        </fieldset>
      ) : null}

      {chapters.length > 0 ? (
        <fieldset className="space-y-2">
          <legend className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
            Chapters
          </legend>
          <div className="max-h-40 space-y-1 overflow-y-auto text-sm">
            {chapters
              .filter(
                (c) =>
                  !value.subjects?.length ||
                  value.subjects.includes(c.subjectId),
              )
              .map((c) => (
              <label key={c.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={value.chapterIds?.includes(c.id) ?? false}
                  onChange={() => toggle('chapterIds', c.id)}
                />
                <span>
                  {c.name}{' '}
                  <span className="text-ink-soft">({c.subjectId})</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      {onPreview ? (
        <button
          type="button"
          onClick={onPreview}
          className="rounded border border-edge px-3 py-2 text-sm font-semibold text-ink hover:bg-panel-muted"
        >
          Preview count
        </button>
      ) : null}
    </div>
  )
}

function Chip({
  active,
  onClick,
  label,
}: {
  active?: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded border px-2.5 py-1 text-xs font-semibold ${
        active
          ? 'border-teal bg-teal text-on-strong'
          : 'border-edge text-ink-soft hover:bg-panel-muted'
      }`}
    >
      {label}
    </button>
  )
}
