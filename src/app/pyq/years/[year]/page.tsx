'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { formatPaperListTitle } from '@/lib/pyq/format'

type Paper = {
  id: string
  examDate: string | null
  sessionLabel: string | null
  shift: number | null
  questionCount: number
}

export default function YearDetailPage() {
  const params = useParams<{ year: string }>()
  const year = params.year
  const [papers, setPapers] = useState<Paper[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    void fetch(`/api/pyq/papers?year=${encodeURIComponent(year)}`)
      .then((r) => r.json())
      .then((data: { papers?: Paper[] }) => setPapers(data.papers || []))
      .catch(() => setPapers([]))
      .finally(() => setLoading(false))
  }, [year])

  return (
    <div className="space-y-6 rise-in">
      <div>
        <p className="text-sm font-semibold text-teal">
          <Link href="/pyq/years" className="hover:underline">
            Years
          </Link>
        </p>
        <h1 className="font-display text-3xl font-bold text-ink">{year}</h1>
        <p className="mt-1 text-ink-soft">
          Choose a paper shift to practice or take a timed test.
        </p>
      </div>
      {loading ? (
        <p className="text-sm text-ink-soft">Loading papers…</p>
      ) : papers.length === 0 ? (
        <p className="desk-panel p-4 text-sm text-ink-soft">
          No papers for this year yet.
        </p>
      ) : (
        <ul className="space-y-2">
          {papers.map((p) => (
            <li key={p.id}>
              <Link
                href={`/pyq/papers/${p.id}`}
                className="desk-panel flex flex-wrap items-center justify-between gap-2 p-4 transition hover:border-teal"
              >
                <div>
                  <p className="font-semibold text-ink">
                    {formatPaperListTitle(p)}
                  </p>
                  <p className="text-sm text-ink-soft">{p.id}</p>
                </div>
                <span className="text-sm font-semibold text-ink-soft">
                  {p.questionCount} Qs
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
