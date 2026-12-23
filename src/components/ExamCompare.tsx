'use client'

import { useState } from 'react'
import { EXAM_MISTAKE_RULES } from '../data/examRules'
import { displayToken, type ExamComparison } from '../lib/examScore'
import type { UiLang } from '../lib/i18n'
import { t } from '../lib/i18n'

const TONE: Record<string, string> = {
  omitted: 'bg-coral/25 ring-1 ring-coral/50',
  substituted: 'bg-coral/25 ring-1 ring-coral/50',
  extra: 'bg-amber/30 ring-1 ring-amber/50',
  spelling: 'bg-coral/20 ring-1 ring-coral/40',
  incomplete: 'bg-coral/20 ring-1 ring-coral/40',
  repeated: 'bg-amber/25 ring-1 ring-amber/40',
  capital: 'bg-brand/20 ring-1 ring-brand/40',
  spacing: 'bg-brand/15 ring-1 ring-brand/30',
  punctuation: 'bg-brand/15 ring-1 ring-brand/30',
  paragraph: 'bg-brand/15 ring-1 ring-brand/30',
}

type Props = {
  comparison: ExamComparison
  lang: UiLang
}

export function ExamCompare({ comparison, lang }: Props) {
  const copy = t(lang)
  const [open, setOpen] = useState<number | null>(null)
  return (
    <section className="desk-panel p-5 sm:p-6">
      <h2 className="title text-2xl text-ink">{copy.comparison}</h2>
      <p className="mt-1 text-ink-soft">{copy.tapMistake}</p>
      <p
        className="mt-4 text-[1.0625rem] leading-9 text-ink"
      >
        {comparison.expectedAlign.map((row, i) => {
          const kinds = row.kinds
          const tone = kinds[0] ? TONE[kinds[0]] : ''
          const extras = comparison.extraTyped.filter((e) => e.afterExpectedIndex === i - 1)
          return (
            <span key={i}>
              {extras.map((ex, xi) => (
                <button
                  key={`x-${i}-${xi}`}
                  type="button"
                  onClick={() => setOpen(10000 + i * 20 + xi)}
                  className={`mr-1 rounded-md px-1 ${TONE.extra}`}
                >
                  {displayToken(ex.token)}
                  <span className="ml-1 text-[13px] font-semibold">
                    {lang === 'hi' ? EXAM_MISTAKE_RULES.extra.labelHi : 'Extra'}
                  </span>
                </button>
              ))}
              <button
                type="button"
                disabled={kinds.length === 0}
                onClick={() => setOpen(i)}
                className={kinds.length ? `rounded-md px-1 ${tone}` : 'cursor-text'}
              >
                {displayToken(row.expected)}
                {kinds[0] && (
                  <span className="ml-1 text-[13px] font-semibold">
                    {lang === 'hi'
                      ? EXAM_MISTAKE_RULES[kinds[0]].labelHi
                      : EXAM_MISTAKE_RULES[kinds[0]].label}
                  </span>
                )}
              </button>{' '}
            </span>
          )
        })}
        {comparison.extraTyped
          .filter((e) => e.afterExpectedIndex >= comparison.expectedAlign.length - 1)
          .map((ex, xi) => (
            <button
              key={`tail-${xi}`}
              type="button"
              onClick={() => setOpen(20000 + xi)}
              className={`mr-1 rounded-md px-1 ${TONE.extra}`}
            >
              {displayToken(ex.token)}
              <span className="ml-1 text-[13px] font-semibold">
                {lang === 'hi' ? EXAM_MISTAKE_RULES.extra.labelHi : 'Extra'}
              </span>
            </button>
          ))}
      </p>
      {open != null && (
        <RuleCard
          comparison={comparison}
          open={open}
          lang={lang}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  )
}

function RuleCard({
  comparison,
  open,
  lang,
  onClose,
}: {
  comparison: ExamComparison
  open: number
  lang: UiLang
  onClose: () => void
}) {
  let kind = comparison.expectedAlign[open]?.kinds[0]
  if (open >= 10000) kind = 'extra'
  if (!kind) return null
  const rule = EXAM_MISTAKE_RULES[kind]
  return (
    <div className="mt-4 rounded-2xl bg-panel-muted px-5 py-4 text-ink">
      <div className="flex items-start justify-between gap-3">
        <p className="font-semibold">
          {lang === 'hi' ? rule.labelHi : rule.label} ({rule.severity === 'full' ? '1.0' : '0.5'})
        </p>
        <button
          type="button"
          aria-label={t(lang).close}
          className="-m-2 h-11 w-11 text-2xl leading-none text-ink"
          onClick={onClose}
        >
          ×
        </button>
      </div>
      <p className="mt-1 text-ink-soft">{lang === 'hi' ? rule.explainHi : rule.explain}</p>
    </div>
  )
}
