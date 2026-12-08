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
    <div className="space-y-8">
      <section className="pyq-hero pyq-fade-up relative p-6 sm:p-8">
        <div className="relative z-[1] max-w-2xl space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-teal">
            Meridian PYQ
          </p>
          <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            Practice JEE Main the way the exam feels.
          </h1>
          <p className="text-base text-ink-soft sm:text-lg">
            Real previous-year papers and chapters. Instant practice feedback or
            full exam simulation — saved on this device as a guest.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link href="/pyq/years" className="pyq-cta pyq-cta-primary pulse-cta">
              Open a full paper
            </Link>
            <Link href="/pyq/chapters" className="pyq-cta pyq-cta-secondary">
              Chapter drill
            </Link>
            <Link href="/pyq/custom" className="pyq-cta pyq-cta-secondary">
              Build a custom test
            </Link>
          </div>
        </div>
      </section>

      {stats ? <StatsCards stats={stats} /> : <SkeletonCards />}

      <section className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="desk-panel pyq-fade-up-delay p-5">
          <div className="mb-4 flex items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-ink">
                Subject accuracy
              </h2>
              <p className="text-sm text-ink-soft">
                From your submitted attempts only
              </p>
            </div>
            <Link
              href="/pyq/analytics"
              className="text-sm font-semibold text-teal hover:underline"
            >
              Analytics
            </Link>
          </div>
          <SubjectAccuracyChart data={subjects} />
        </div>

        <div className="desk-panel pyq-fade-up-delay-2 space-y-4 p-5">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">
              Continue here
            </h2>
            <p className="text-sm text-ink-soft">
              Short paths for your next session
            </p>
          </div>
          <div className="grid gap-2">
            <QuickLink
              href="/pyq/years"
              title="PYQ by year"
              subtitle="Session → date → shift papers"
            />
            <QuickLink
              href="/pyq/chapters"
              title="Chapter practice"
              subtitle="Physics, Chemistry, Maths banks"
            />
            <QuickLink
              href="/pyq/revision"
              title="Wrong notebook"
              subtitle="Retry missed questions"
            />
          </div>
          {weak.length > 0 ? (
            <div className="border-t border-edge pt-3">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-soft">
                Needs revision
              </p>
              <ul className="mt-2 space-y-1.5">
                {weak.slice(0, 4).map((c) => (
                  <li key={c.chapterId}>
                    <Link
                      href={`/pyq/chapters/${encodeURIComponent(c.chapterId)}`}
                      className="group flex items-center justify-between gap-2 rounded-md px-2 py-1.5 hover:bg-panel-muted"
                    >
                      <span className="font-semibold text-ink group-hover:text-teal">
                        {c.chapterName}
                      </span>
                      <span className="text-xs text-ink-soft">
                        {Math.round(c.accuracy * 100)}%
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </section>

      <section className="desk-panel p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-ink">
            Recent attempts
          </h2>
          <Link
            href="/pyq/history"
            className="text-sm font-semibold text-teal hover:underline"
          >
            Full history
          </Link>
        </div>
        {recent.length === 0 ? (
          <div className="rounded-lg border border-dashed border-edge bg-panel-muted/40 px-4 py-8 text-center">
            <p className="font-display text-lg font-bold text-ink">
              No attempts yet
            </p>
            <p className="mt-1 text-sm text-ink-soft">
              Start with a year paper or a single chapter set.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Link href="/pyq/years" className="pyq-cta pyq-cta-primary">
                Browse years
              </Link>
              <Link href="/pyq/chapters" className="pyq-cta pyq-cta-secondary">
                Browse chapters
              </Link>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-edge">
            {recent.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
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
                    className="font-semibold text-ink hover:text-teal"
                  >
                    {a.title}
                  </Link>
                  <p className="text-sm text-ink-soft">
                    {a.mode} · {a.status}
                    {a.status === 'submitted'
                      ? ` · ${a.marksObtained}/${a.maxMarks}`
                      : ' · continue'}
                  </p>
                </div>
                <span className="rounded-md border border-edge px-2 py-1 text-xs font-semibold uppercase tracking-wide text-ink-soft">
                  {a.sourceType}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function QuickLink({
  href,
  title,
  subtitle,
}: {
  href: string
  title: string
  subtitle: string
}) {
  return (
    <Link href={href} className="pyq-tile">
      <p className="font-semibold text-ink">{title}</p>
      <p className="mt-0.5 text-sm text-ink-soft">{subtitle}</p>
    </Link>
  )
}

function SkeletonCards() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="pyq-stat h-24 animate-pulse bg-panel-muted" />
      ))}
    </div>
  )
}
