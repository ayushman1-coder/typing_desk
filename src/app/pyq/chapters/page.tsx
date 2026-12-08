'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import type { SubjectChapters } from '@/lib/pyq/types'

export default function ChaptersPage() {
  const [subjects, setSubjects] = useState<SubjectChapters[]>([])

  useEffect(() => {
    void fetch('/api/pyq/meta/chapters')
      .then((r) => r.json())
      .then((data: { subjects?: SubjectChapters[] }) =>
        setSubjects(data.subjects || []),
      )
      .catch(() => setSubjects([]))
  }, [])

  return (
    <div className="space-y-6 rise-in">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink">
          Chapter Practice
        </h1>
        <p className="mt-1 text-ink-soft">
          Drill questions by subject chapter.
        </p>
      </div>
      {subjects.length === 0 ? (
        <p className="desk-panel p-4 text-sm text-ink-soft">
          No chapters imported yet.
        </p>
      ) : (
        subjects.map((s) => (
          <section key={s.id} className="space-y-3">
            <h2 className="font-display text-xl font-bold capitalize text-ink">
              {s.name}
            </h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {s.chapters.map((c) => (
                <Link
                  key={c.id}
                  href={`/pyq/chapters/${encodeURIComponent(c.id)}`}
                  className="desk-panel flex items-center justify-between gap-2 p-3 transition hover:border-teal"
                >
                  <span className="font-semibold text-ink">{c.name}</span>
                  <span className="text-sm text-ink-soft">
                    {c.questionCount}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  )
}
