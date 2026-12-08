'use client'

import type { DashboardStats } from '@/lib/pyq/types'

type Card = { label: string; value: string }

export function StatsCards({ stats }: { stats: DashboardStats }) {
  const cards: Card[] = [
    { label: 'Attempted', value: String(stats.totalAttempted) },
    {
      label: 'Accuracy',
      value: `${Math.round((stats.accuracy || 0) * 100)}%`,
    },
    { label: 'Correct', value: String(stats.totalCorrect) },
    { label: 'Wrong', value: String(stats.totalIncorrect) },
    { label: 'Streak', value: `${stats.streak}d` },
    { label: 'Tests', value: String(stats.testsCompleted) },
    { label: 'Bookmarks', value: String(stats.bookmarks) },
    {
      label: 'Active time',
      value: formatSec(stats.practiceSeconds + stats.testSeconds),
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className="desk-panel p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
            {c.label}
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-ink">
            {c.value}
          </p>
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
