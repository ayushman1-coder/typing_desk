'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { FilterPanel } from '@/components/pyq/FilterPanel'
import { useGuest } from '@/components/pyq/GuestProvider'
import { friendlyPyqError } from '@/lib/pyq/format'
import type { QuestionFilters, SubjectChapters } from '@/lib/pyq/types'

export default function CustomTestPage() {
  const { guestId, ready, fetchJson } = useGuest()
  const router = useRouter()
  const [filters, setFilters] = useState<QuestionFilters>({
    limit: 30,
  })
  const [count, setCount] = useState<number | null>(null)
  const [totalMatching, setTotalMatching] = useState<number | null>(null)
  const [ids, setIds] = useState<string[]>([])
  const [years, setYears] = useState<number[]>([])
  const [subjects, setSubjects] = useState<{ id: string; name: string }[]>([])
  const [chapters, setChapters] = useState<
    { id: string; name: string; subjectId: string }[]
  >([])
  const [mode, setMode] = useState<'practice' | 'test'>('test')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    void Promise.all([
      fetch('/api/pyq/meta/years').then((r) => r.json()),
      fetch('/api/pyq/meta/chapters').then((r) => r.json()),
    ])
      .then(([y, c]) => {
        setYears((y.years || []).map((row: { year: number }) => row.year))
        const subs = (c.subjects || []) as SubjectChapters[]
        setSubjects(subs.map((s) => ({ id: s.id, name: s.name })))
        setChapters(
          subs.flatMap((s) =>
            s.chapters.map((ch) => ({
              id: ch.id,
              name: ch.name,
              subjectId: s.id,
            })),
          ),
        )
      })
      .catch(() => {})
  }, [])

  async function preview() {
    try {
      const data = await fetchJson<{
        count: number
        totalCount: number
        ids: string[]
      }>('/api/pyq/questions/filter', {
        method: 'POST',
        body: JSON.stringify({ ...filters, limit: filters.limit ?? 30 }),
      })
      setCount(data.count)
      setTotalMatching(data.totalCount)
      setIds(data.ids)
      setError('')
    } catch (e) {
      setError(
        friendlyPyqError(e instanceof Error ? e.message : 'filter_failed'),
      )
    }
  }

  async function start() {
    if (!ready || !guestId || busy) return
    setBusy(true)
    try {
      let questionIds = ids
      if (questionIds.length === 0) {
        const data = await fetchJson<{
          count: number
          totalCount: number
          ids: string[]
        }>('/api/pyq/questions/filter', {
          method: 'POST',
          body: JSON.stringify({ ...filters, limit: filters.limit ?? 30 }),
        })
        questionIds = data.ids
        setCount(data.count)
        setTotalMatching(data.totalCount)
        setIds(data.ids)
      }
      if (questionIds.length === 0) {
        setError(friendlyPyqError('no_questions'))
        setBusy(false)
        return
      }
      const created = await fetchJson<{ attempt: { id: string } }>(
        '/api/pyq/attempts',
        {
          method: 'POST',
          body: JSON.stringify({
            guestId,
            mode,
            sourceType: 'custom',
            title: 'Custom test',
            filters,
            questionIds,
            durationSec:
              mode === 'test'
                ? Math.max(questionIds.length * 120, 900)
                : null,
          }),
        },
      )
      router.push(
        mode === 'test'
          ? `/pyq/test/${created.attempt.id}`
          : `/pyq/practice/${created.attempt.id}`,
      )
    } catch (e) {
      setError(
        friendlyPyqError(e instanceof Error ? e.message : 'start_failed'),
      )
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6 rise-in">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink">
          Custom Test
        </h1>
        <p className="mt-1 text-ink-soft">
          Combine filters to build a practice set or timed mock.
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <FilterPanel
          value={filters}
          onChange={(next) => {
            setFilters(next)
            setIds([])
            setCount(null)
            setTotalMatching(null)
          }}
          years={years}
          subjects={subjects}
          chapters={chapters}
          showCount={count}
          totalMatching={totalMatching}
          onPreview={() => void preview()}
        />
        <div className="desk-panel space-y-3 p-4 h-fit">
          <label className="block space-y-1 text-sm">
            <span className="font-semibold text-ink-soft">Question limit</span>
            <input
              type="number"
              min={1}
              max={90}
              value={filters.limit ?? 30}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  limit: Number(e.target.value) || 30,
                })
              }
              className="w-full rounded border border-edge bg-mist px-2 py-2"
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-semibold text-ink-soft">Mode</span>
            <select
              value={mode}
              onChange={(e) =>
                setMode(e.target.value === 'practice' ? 'practice' : 'test')
              }
              className="w-full rounded border border-edge bg-mist px-2 py-2"
            >
              <option value="test">Timed test</option>
              <option value="practice">Practice</option>
            </select>
          </label>
          {error ? <p className="text-sm text-wrong">{error}</p> : null}
          <button
            type="button"
            disabled={busy}
            onClick={() => void start()}
            className="w-full rounded bg-ink px-4 py-2.5 text-sm font-semibold text-mist disabled:opacity-50"
          >
            {busy ? 'Starting…' : 'Start'}
          </button>
        </div>
      </div>
    </div>
  )
}
