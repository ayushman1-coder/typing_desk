'use client'

import type { AttemptQuestion, PaletteStatus } from '@/lib/pyq/types'

type Props = {
  items: Pick<AttemptQuestion, 'questionId' | 'orderIndex' | 'status'>[]
  currentIndex: number
  onSelect: (index: number) => void
}

const COLORS: Record<PaletteStatus, string> = {
  not_visited: 'bg-panel-muted text-ink-soft border-edge',
  not_answered: 'bg-wrong/15 text-wrong border-wrong/30',
  answered: 'bg-correct/20 text-correct border-correct/40',
  marked_review: 'bg-amber/20 text-amber border-amber/50',
  answered_marked_review:
    'bg-amber/30 text-amber border-amber ring-1 ring-correct/50',
}

export function QuestionPalette({ items, currentIndex, onSelect }: Props) {
  return (
    <div className="pyq-exam-frame p-4">
      <p className="mb-3 text-[0.7rem] font-bold uppercase tracking-[0.16em] text-ink-soft">
        Question palette
      </p>
      <div className="grid grid-cols-5 gap-1.5">
        {items.map((item) => {
          const active = item.orderIndex === currentIndex
          return (
            <button
              key={item.questionId}
              type="button"
              onClick={() => onSelect(item.orderIndex)}
              className={`h-9 rounded-md border text-sm font-bold transition ${COLORS[item.status]} ${
                active ? 'outline outline-2 outline-offset-1 outline-teal' : ''
              }`}
            >
              {item.orderIndex + 1}
            </button>
          )
        })}
      </div>
      <ul className="mt-4 space-y-1.5 text-xs text-ink-soft">
        <li className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-panel-muted border border-edge" />
          Not visited
        </li>
        <li className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-wrong/40" />
          Not answered
        </li>
        <li className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-correct/50" />
          Answered
        </li>
        <li className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber/60" />
          Marked for review
        </li>
      </ul>
    </div>
  )
}
