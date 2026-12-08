'use client'

import type { Question } from '@/lib/pyq/types'
import { MathText } from './MathText'
import { BookmarkButton } from './BookmarkButton'

type Props = {
  question: Question
  index?: number
  selectedOption?: string | null
  numericalResponse?: string | null
  onSelectOption?: (label: string) => void
  onNumerical?: (value: string) => void
  showAnswer?: boolean
  disabled?: boolean
  guestId?: string
}

export function QuestionCard({
  question,
  index,
  selectedOption,
  numericalResponse,
  onSelectOption,
  onNumerical,
  showAnswer,
  disabled,
  guestId,
}: Props) {
  const stemAssets = question.assets.filter((a) =>
    ['stem', 'stem_figure', 'question', 'image'].includes(a.role),
  )

  return (
    <article className="pyq-exam-frame space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1.5">
          <p className="font-display text-lg font-bold text-ink">
            {index != null ? `Question ${index + 1}` : 'Question'}
            {question.qNo != null ? (
              <span className="ml-2 text-sm font-semibold text-ink-soft">
                Paper #{question.qNo}
              </span>
            ) : null}
          </p>
          <div className="flex flex-wrap gap-1.5 text-[0.7rem] font-semibold uppercase tracking-wide text-ink-soft">
            <span className="rounded bg-panel-muted px-2 py-0.5 capitalize">
              {question.subjectId}
            </span>
            {question.year != null ? (
              <span className="rounded bg-panel-muted px-2 py-0.5">
                {question.year}
              </span>
            ) : null}
            <span className="rounded bg-panel-muted px-2 py-0.5">
              {question.type.replace(/_/g, ' ')}
            </span>
            {question.marks != null ? (
              <span className="rounded bg-panel-muted px-2 py-0.5">
                +{question.marks}
              </span>
            ) : null}
          </div>
        </div>
        {guestId ? (
          <BookmarkButton guestId={guestId} questionId={question.id} />
        ) : null}
      </div>

      <div className="prose-math text-[1.05rem] leading-relaxed text-ink sm:text-lg">
        <MathText latex={question.stemLatex} />
      </div>

      {stemAssets.length > 0 ? (
        <div className="flex flex-col gap-3">
          {stemAssets.map((a) =>
            a.url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={a.id + a.role}
                src={a.url}
                alt={a.alt || 'Question figure'}
                className="max-h-80 w-auto max-w-full rounded border border-edge bg-white object-contain"
              />
            ) : null,
          )}
        </div>
      ) : null}

      {question.type === 'numerical' ? (
        <label className="block space-y-1">
          <span className="text-sm font-semibold text-ink-soft">
            Numerical answer
          </span>
          <input
            type="text"
            inputMode="decimal"
            disabled={disabled}
            value={numericalResponse ?? ''}
            onChange={(e) => onNumerical?.(e.target.value)}
            className="w-full max-w-xs rounded border border-edge bg-mist px-3 py-2 font-mono text-ink outline-none focus:border-teal"
          />
        </label>
      ) : (
        <ul className="space-y-2">
          {question.options.map((opt) => {
            const selected = selectedOption === opt.label
            const isCorrect =
              showAnswer &&
              question.correctOption != null &&
              normalize(question.correctOption).includes(normalize(opt.label))
            return (
              <li key={opt.label}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectOption?.(opt.label)}
                  className={`flex w-full items-start gap-3 rounded-lg border px-3 py-3 text-left transition ${
                    isCorrect
                      ? 'border-correct bg-correct/10'
                      : selected
                        ? 'border-teal bg-teal/10'
                        : 'border-edge bg-panel hover:border-teal/40 hover:bg-panel-muted'
                  }`}
                >
                  <span
                    className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-bold ${
                      selected || isCorrect
                        ? 'border-teal bg-teal text-on-strong'
                        : 'border-edge bg-panel text-ink'
                    }`}
                  >
                    {opt.label}
                  </span>
                  <span className="min-w-0 flex-1">
                    {opt.latex ? <MathText latex={opt.latex} /> : null}
                    {opt.assetUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={opt.assetUrl}
                        alt={`Option ${opt.label}`}
                        className="mt-2 max-h-40 w-auto max-w-full rounded border border-edge bg-white object-contain"
                      />
                    ) : null}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {showAnswer ? (
        <div className="rounded border border-edge bg-panel-muted/70 p-3 text-sm">
          <p className="font-semibold text-ink">Answer</p>
          {question.type === 'numerical' ? (
            <p className="mt-1 font-mono">{question.correctValue ?? '—'}</p>
          ) : (
            <p className="mt-1">{question.correctOption ?? '—'}</p>
          )}
          {question.solutionLatex ? (
            <div className="mt-2 text-ink-soft">
              <MathText latex={question.solutionLatex} />
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  )
}

function normalize(v: string): string {
  return v.trim().toUpperCase()
}
