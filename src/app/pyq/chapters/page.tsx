'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import type { SubjectChapters } from '@/lib/pyq/types'

export default function ChaptersPage() {
  const [subjects, setSubjects] = useState<SubjectChapters[]>([])
  const [active, setActive] = useState('physics')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    void fetch('/api/pyq/meta/chapters')
      .then((r) => r.json())
      .then((data: { subjects?: SubjectChapters[] }) => {
        const list = data.subjects || []
        setSubjects(list)
        if (list[0]?.id) setActive(list[0].id)
      })
      .catch(() => setSubjects([]))
      .finally(() => setLoading(false))
  }, [])

  const current = useMemo(
    () => subjects.find((s) => s.id === active) || subjects[0],
    [subjects, active],
  )

  const filtered = useMemo(() => {
    const chapters = current?.chapters || []
    const q = query.trim().toLowerCase()
    if (!q) return chapters
    return chapters.filter((c) => c.name.toLowerCase().includes(q))
  }, [current, query])

  return (
    <div className="space-y-6">
      <header className="pyq-fade-up space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal">
          Chapter practice
        </p>
        <h1 className="font-display text-4xl font-bold tracking-tight text-ink">
          Pick a chapter. Start drilling.
        </h1>
        <p className="max-w-2xl text-ink-soft">
          Every chapter bank comes from the imported PYQ dataset — tap one to
          see questions, then practise or run a short test.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-2 pyq-fade-up-delay">
        {subjects.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={active === s.id}
            onClick={() => setActive(s.id)}
            className={`pyq-chip capitalize ${active === s.id ? 'is-active' : ''}`}
          >
            {s.name}
            <span className="ml-1 opacity-70">({s.chapters.length})</span>
          </button>
        ))}
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter chapters…"
          className="ml-auto min-w-[12rem] flex-1 rounded-md border border-edge bg-panel px-3 py-2 text-sm outline-none focus:border-teal sm:max-w-xs"
        />
      </div>

      {loading ? (
        <p className="text-sm text-ink-soft">Loading chapters…</p>
      ) : !subjects.length ? (
        <p className="desk-panel p-4 text-sm text-ink-soft">
          No chapters imported yet.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 pyq-fade-up-delay-2">
          {filtered.map((c) => (
            <Link
              key={c.id}
              href={`/pyq/chapters/${encodeURIComponent(c.id)}`}
              className="pyq-tile group"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-ink group-hover:text-teal">
                    {c.name}
                  </p>
                  <p className="mt-1 text-sm capitalize text-ink-soft">
                    {c.subjectId}
                  </p>
                </div>
                <div className="rounded-md bg-panel-muted px-2.5 py-1 text-right">
                  <p className="font-display text-lg font-bold text-ink">
                    {c.questionCount}
                  </p>
                  <p className="text-[0.65rem] uppercase tracking-wide text-ink-soft">
                    Qs
                  </p>
                </div>
              </div>
            </Link>
          ))}
          {!filtered.length ? (
            <p className="text-sm text-ink-soft sm:col-span-2">
              No chapters match “{query}”.
            </p>
          ) : null}
        </div>
      )}
    </div>
  )
}
