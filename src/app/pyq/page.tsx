'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { StatsCards } from '@/components/pyq/StatsCards'
import { SubjectAccuracyChart } from '@/components/pyq/Charts'
import { useGuest } from '@/components/pyq/GuestProvider'
import type {
  AttemptSummary,
  ChapterStatRow,
  DashboardStats,
  SubjectStatRow,
} from '@/lib/pyq/types'

export default function PyqDashboardPage() {
  const { ready, guestId, fetchJson } = useGuest()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [subjects, setSubjects] = useState<SubjectStatRow[]>([])
  const [recent, setRecent] = useState<AttemptSummary[]>([])
  const [weak, setWeak] = useState<ChapterStatRow[]>([])

  useEffect(() => {
    if (!ready || !guestId) return
    void fetchJson<{
      stats: DashboardStats
      subjects: SubjectStatRow[]
      recent: AttemptSummary[]
      recommendations: { weakChapters: ChapterStatRow[] }
    }>(`/api/pyq/dashboard?guestId=${encodeURIComponent(guestId)}`)
      .then((data) => {
        setStats(data.stats)
        setSubjects(data.subjects || [])
        setRecent(data.recent || [])
        setWeak(data.recommendations?.weakChapters || [])
      })
      .catch(() => {})
  }, [ready, guestId, fetchJson])

  return (
    <div className="space-y-8 rise-in">
      <section className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-ink">Dashboard</h1>
        <p className="max-w-2xl text-ink-soft">
          Track your JEE Main PYQ practice. Progress is stored for this browser
          guest profile.
        </p>
      </section>

      {stats ? <StatsCards stats={stats} /> : <SkeletonCards />}

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="desk-panel p-4">
          <h2 className="mb-3 font-display text-lg font-bold text-ink">
            Subject accuracy
          </h2>
          <SubjectAccuracyChart data={subjects} />
        </div>
        <div className="desk-panel space-y-3 p-4">
          <h2 className="font-display text-lg font-bold text-ink">
            Quick start
          </h2>
          <div className="grid gap-2 sm:grid-cols-2">
            <QuickLink href="/pyq/years" label="Browse by year" />
            <QuickLink href="/pyq/chapters" label="Chapter practice" />
            <QuickLink href="/pyq/custom" label="Build custom test" />
            <QuickLink href="/pyq/revision" label="Revise mistakes" />
          </div>
          {weak.length > 0 ? (
            <div className="pt-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
                Weak chapters
              </p>
              <ul className="mt-1 space-y-1 text-sm">
                {weak.slice(0, 5).map((c) => (
                  <li key={c.chapterId}>
                    <Link
                      href={`/pyq/chapters/${c.chapterId}`}
                      className="text-teal hover:underline"
                    >
                      {c.chapterName}
                    </Link>{' '}
                    <span className="text-ink-soft">
                      ({Math.round(c.accuracy * 100)}%)
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </section>

      <section className="desk-panel p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-ink">
            Recent attempts
          </h2>
          <Link
            href="/pyq/history"
            className="text-sm font-semibold text-teal hover:underline"
          >
            View all
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="text-sm text-ink-soft">
            No attempts yet. Start with a paper or chapter set.
          </p>
        ) : (
          <ul className="divide-y divide-edge">
            {recent.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
              >
                <div>
                  <Link
                    href={
                      a.status === 'submitted'
                        ? `/pyq/history/${a.id}`
                        : a.mode === 'test'
                          ? `/pyq/test/${a.id}`
                          : `/pyq/practice/${a.id}`
                    }
                    className="font-semibold text-ink hover:underline"
                  >
                    {a.title}
                  </Link>
                  <p className="text-ink-soft">
                    {a.mode} · {a.status}
                    {a.status === 'submitted'
                      ? ` · ${a.marksObtained}/${a.maxMarks}`
                      : ''}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function QuickLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="rounded border border-edge bg-mist/70 px-3 py-3 text-sm font-semibold text-ink transition hover:border-teal hover:bg-panel-muted"
    >
      {label}
    </Link>
  )
}

function SkeletonCards() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="desk-panel h-20 animate-pulse bg-panel-muted" />
      ))}
    </div>
  )
}
