'use client'

import type { DashboardStats } from '@/lib/pyq/types'

type Card = { label: string; value: string; hint?: string }

export function StatsCards({ stats }: { stats: DashboardStats }) {
  const cards: Card[] = [
    {
      label: 'Solved',
      value: String(stats.totalAttempted),
      hint: 'answered questions',
    },
    {
      label: 'Accuracy',
      value: `${Math.round((stats.accuracy || 0) * 100)}%`,
      hint: 'correct ÷ attempted',
    },
    {
      label: 'Correct',
      value: String(stats.totalCorrect),
    },
    {
      label: 'Wrong',
      value: String(stats.totalIncorrect),
    },
    {
      label: 'Streak',
      value: `${stats.streak}d`,
      hint: 'active practice days',
    },
    {
      label: 'Tests',
      value: String(stats.testsCompleted),
    },
    {
      label: 'Bookmarks',
      value: String(stats.bookmarks),
    },
    {
      label: 'Study time',
      value: formatSec(stats.practiceSeconds + stats.testSeconds),
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {cards.map((c, i) => (
        <div
          key={c.label}
          className={`pyq-stat ${i < 4 ? 'pyq-fade-up-delay' : 'pyq-fade-up-delay-2'}`}
        >
          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
            {c.label}
          </p>
          <p className="mt-1 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {c.value}
          </p>
          {c.hint ? (
            <p className="mt-1 text-xs text-ink-soft">{c.hint}</p>
          ) : null}
        </div>
      ))}
    </div>
  )
}

function formatSec(sec: number): string {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}
