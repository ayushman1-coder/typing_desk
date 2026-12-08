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
  const stemAssets = question.assets.filter(
    (a) => a.role === 'stem' || a.role === 'question' || a.role === 'image',
  )

  return (
    <article className="desk-panel space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1 text-sm text-ink-soft">
          <p className="font-semibold text-ink">
            {index != null ? `Q${index + 1}` : 'Question'}
            {question.qNo != null ? ` · Paper #${question.qNo}` : ''}
          </p>
          <p>
            {question.subjectId}
            {question.year != null ? ` · ${question.year}` : ''}
            {question.type ? ` · ${question.type}` : ''}
            {question.marks != null ? ` · +${question.marks}` : ''}
          </p>
        </div>
        {guestId ? (
          <BookmarkButton guestId={guestId} questionId={question.id} />
        ) : null}
      </div>

      <div className="prose-math text-base leading-relaxed text-ink">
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
                  className={`flex w-full items-start gap-3 rounded border px-3 py-2.5 text-left transition ${
                    selected
                      ? 'border-teal bg-teal/10'
                      : 'border-edge bg-mist/60 hover:bg-panel-muted'
                  } ${isCorrect ? 'ring-2 ring-correct' : ''}`}
                >
                  <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-edge bg-panel font-semibold">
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
