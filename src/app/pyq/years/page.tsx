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

  useEffect(() => {
    void fetch('/api/pyq/meta/years')
      .then((r) => r.json())
      .then((data: { years?: YearRow[] }) => setYears(data.years || []))
      .catch(() => setYears([]))
  }, [])

  return (
    <div className="space-y-6 rise-in">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink">
          PYQ by Year
        </h1>
        <p className="mt-1 text-ink-soft">
          Open a year to browse sessions, dates, and shifts.
        </p>
      </div>
      {years.length === 0 ? (
        <p className="desk-panel p-4 text-sm text-ink-soft">
          No papers imported yet. Run the JEE import when ready.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {years.map((y) => (
            <Link
              key={y.year}
              href={`/pyq/years/${y.year}`}
              className="desk-panel block p-4 transition hover:border-teal"
            >
              <p className="font-display text-2xl font-bold text-ink">
                {y.year}
              </p>
              <p className="mt-1 text-sm text-ink-soft">
                {y.paperCount} papers · {y.questionCount} questions
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
