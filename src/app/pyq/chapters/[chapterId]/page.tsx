'use client'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useGuest } from '@/components/pyq/GuestProvider'
import type { ChapterSummary, Question } from '@/lib/pyq/types'

export default function ChapterDetailPage() {
  const params = useParams<{ chapterId: string }>()
  const chapterId = decodeURIComponent(params.chapterId)
  const { guestId, ready, fetchJson } = useGuest()
  const router = useRouter()
  const [chapter, setChapter] = useState<ChapterSummary | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    void fetch(`/api/pyq/chapters/${encodeURIComponent(chapterId)}`, {
      headers: guestId ? { 'X-Guest-Id': guestId } : undefined,
    })
      .then((r) => r.json())
      .then((data: { chapter?: ChapterSummary; questions?: Question[]; error?: string }) => {
        if (data.error) {
          setError(data.error)
          setChapter(null)
          setQuestions([])
          return
        }
        setChapter(data.chapter || null)
        setQuestions(data.questions || [])
        setError('')
      })
      .catch(() => setError('failed_to_load'))
      .finally(() => setLoading(false))
  }, [chapterId, guestId])

  async function start(mode: 'practice' | 'test', limit?: number) {
    if (!ready || !guestId || busy || questions.length === 0) return
    setBusy(true)
    try {
      const ids = (limit ? questions.slice(0, limit) : questions).map((q) => q.id)
      const data = await fetchJson<{ attempt: { id: string } }>(
        '/api/pyq/attempts',
        {
          method: 'POST',
          body: JSON.stringify({
            guestId,
            mode,
            sourceType: 'chapter',
            title: chapter?.name || 'Chapter practice',
            questionIds: ids,
            filters: { chapterIds: [chapterId] },
            durationSec: mode === 'test' ? Math.max(ids.length * 120, 600) : null,
          }),
        },
      )
      router.push(
        mode === 'test'
          ? `/pyq/test/${data.attempt.id}`
          : `/pyq/practice/${data.attempt.id}`,
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : 'start_failed')
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6 rise-in">
      <div>
        <p className="text-sm font-semibold text-teal">
          <Link href="/pyq/chapters" className="hover:underline">
            Chapters
          </Link>
        </p>
        <h1 className="font-display text-3xl font-bold text-ink">
          {chapter?.name || 'Chapter'}
        </h1>
        <p className="mt-1 text-sm text-ink-soft">
          {chapter?.subjectId} · {questions.length} questions
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy || questions.length === 0}
          onClick={() => void start('practice', 25)}
          className="rounded bg-teal px-4 py-2 text-sm font-semibold text-on-strong disabled:opacity-50"
        >
          Practice 25
        </button>
        <button
          type="button"
          disabled={busy || questions.length === 0}
          onClick={() => void start('practice')}
          className="rounded border border-edge px-4 py-2 text-sm font-semibold disabled:opacity-50"
        >
          Practice all
        </button>
        <button
          type="button"
          disabled={busy || questions.length === 0}
          onClick={() => void start('test', 30)}
          className="rounded bg-ink px-4 py-2 text-sm font-semibold text-mist disabled:opacity-50"
        >
          Test mode (30)
        </button>
      </div>
      {loading ? <p className="text-sm text-ink-soft">Loading questions…</p> : null}
      {error ? <p className="text-sm text-wrong">{error}</p> : null}
      {!loading && !error && questions.length === 0 ? (
        <p className="text-sm text-ink-soft">No questions found for this chapter.</p>
      ) : null}
      <ul className="space-y-2 text-sm">
        {questions.slice(0, 40).map((q, i) => (
          <li key={q.id} className="desk-panel px-3 py-2">
            <span className="font-semibold">Q{i + 1}</span>
            <span className="text-ink-soft">
              {' '}
              · {q.year ?? '—'} · {q.type}
            </span>
            {q.stemLatex ? (
              <p className="mt-1 line-clamp-2 text-ink">
                {q.stemLatex.replace(/\$/g, '').slice(0, 140)}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
      {questions.length > 40 ? (
        <p className="text-sm text-ink-soft">
          Showing first 40 of {questions.length}. Use Practice to attempt the full set.
        </p>
      ) : null}
    </div>
  )
}
