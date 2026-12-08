'use client'

import type { AttemptQuestion, PaletteStatus } from '@/lib/pyq/types'

type Props = {
  items: Pick<AttemptQuestion, 'questionId' | 'orderIndex' | 'status'>[]
  currentIndex: number
  onSelect: (index: number) => void
}

const COLORS: Record<PaletteStatus, string> = {
  not_visited: 'bg-panel-muted text-ink-soft border-edge',
  not_answered: 'bg-mist text-ink border-fog',
  answered: 'bg-teal text-on-strong border-teal',
  marked_review: 'bg-amber/20 text-amber border-amber',
  answered_marked_review: 'bg-amber text-on-strong border-amber',
}

export function QuestionPalette({ items, currentIndex, onSelect }: Props) {
  return (
    <div className="desk-panel p-3">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">
        Question palette
      </p>
      <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-6">
        {items.map((item) => {
          const active = item.orderIndex === currentIndex
          return (
            <button
              key={item.questionId}
              type="button"
              onClick={() => onSelect(item.orderIndex)}
              className={`h-9 rounded border text-sm font-semibold ${COLORS[item.status]} ${
                active ? 'ring-2 ring-ink' : ''
              }`}
            >
              {item.orderIndex + 1}
            </button>
          )
        })}
      </div>
      <ul className="mt-3 space-y-1 text-xs text-ink-soft">
        <li>
          <span className="mr-1 inline-block h-2.5 w-2.5 rounded bg-teal" /> Answered
        </li>
        <li>
          <span className="mr-1 inline-block h-2.5 w-2.5 rounded bg-panel-muted border border-edge" />{' '}
          Not visited
        </li>
        <li>
          <span className="mr-1 inline-block h-2.5 w-2.5 rounded bg-amber" /> Marked
        </li>
      </ul>
    </div>
  )
}
