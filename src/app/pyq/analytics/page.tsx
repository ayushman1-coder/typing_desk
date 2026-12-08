'use client'

import { useEffect, useState } from 'react'
import {
  ActivityLineChart,
  ChapterAccuracyChart,
  SubjectAccuracyChart,
} from '@/components/pyq/Charts'
import { useGuest } from '@/components/pyq/GuestProvider'
import type {
  ChapterStatRow,
  DailyActivityRow,
  SubjectStatRow,
} from '@/lib/pyq/types'

const RANGES = [
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: '90d', label: '90 days' },
  { id: 'all', label: 'All' },
] as const

export default function AnalyticsPage() {
  const { guestId, ready, fetchJson } = useGuest()
  const [range, setRange] = useState<(typeof RANGES)[number]['id']>('30d')
  const [subjects, setSubjects] = useState<SubjectStatRow[]>([])
  const [chapters, setChapters] = useState<ChapterStatRow[]>([])
  const [activity, setActivity] = useState<DailyActivityRow[]>([])

  useEffect(() => {
    if (!ready || !guestId) return
    void fetchJson<{
      subjects: SubjectStatRow[]
      chapters: ChapterStatRow[]
      activity: DailyActivityRow[]
    }>(
      `/api/pyq/analytics?guestId=${encodeURIComponent(guestId)}&range=${range}`,
    )
      .then((data) => {
        setSubjects(data.subjects || [])
        setChapters(data.chapters || [])
        setActivity(data.activity || [])
      })
      .catch(() => {})
  }, [ready, guestId, range, fetchJson])

  return (
    <div className="space-y-6 rise-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">
            Analytics
          </h1>
          <p className="mt-1 text-ink-soft">
            Accuracy, chapter strength, and daily volume.
          </p>
        </div>
        <div className="flex flex-wrap gap-1">
          {RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              className={`rounded border px-3 py-1.5 text-sm font-semibold ${
                range === r.id
                  ? 'border-ink bg-ink text-mist'
                  : 'border-edge text-ink-soft'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <section className="desk-panel p-4">
        <h2 className="mb-2 font-display text-lg font-bold text-ink">
          Daily activity
        </h2>
        <ActivityLineChart data={activity} />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="desk-panel p-4">
          <h2 className="mb-2 font-display text-lg font-bold text-ink">
            Subjects
          </h2>
          <SubjectAccuracyChart data={subjects} />
        </section>
        <section className="desk-panel p-4">
          <h2 className="mb-2 font-display text-lg font-bold text-ink">
            Chapters
          </h2>
          <ChapterAccuracyChart data={chapters} />
        </section>
      </div>
    </div>
  )
}
