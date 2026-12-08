'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

type YearRow = {
  year: number
  paperCount: number
  questionCount: number
}

export default function YearsPage() {
  const [years, setYears] = useState<YearRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    void fetch('/api/pyq/meta/years')
      .then((r) => r.json())
      .then((data: { years?: YearRow[] }) => setYears(data.years || []))
      .catch(() => setYears([]))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-6">
      <header className="pyq-fade-up space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal">
          PYQ by year
        </p>
        <h1 className="font-display text-4xl font-bold tracking-tight text-ink">
          Choose a year. Sit a real paper.
        </h1>
        <p className="max-w-2xl text-ink-soft">
          Browse sessions, exam dates and shifts exactly as stored from the
          official paper set.
        </p>
      </header>

      {loading ? (
        <p className="text-sm text-ink-soft">Loading years…</p>
      ) : years.length === 0 ? (
        <p className="desk-panel p-4 text-sm text-ink-soft">
          No papers imported yet. Run the JEE import when ready.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 pyq-fade-up-delay">
          {years.map((y, i) => (
            <Link
              key={y.year}
              href={`/pyq/years/${y.year}`}
              className="pyq-tile"
              style={{ animationDelay: `${Math.min(i, 8) * 0.03}s` }}
            >
              <p className="font-display text-3xl font-bold tracking-tight text-ink">
                {y.year}
              </p>
              <p className="mt-2 text-sm text-ink-soft">
                {y.paperCount} papers
              </p>
              <p className="text-sm font-semibold text-teal">
                {y.questionCount.toLocaleString()} questions
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
