'use client'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { MathText } from '@/components/pyq/MathText'
import { useGuest } from '@/components/pyq/GuestProvider'
import { formatQuestionType, friendlyPyqError } from '@/lib/pyq/format'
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
      .then(
        (data: {
          chapter?: ChapterSummary
          questions?: Question[]
          error?: string
        }) => {
          if (data.error) {
            setError(friendlyPyqError(data.error))
            setChapter(null)
            setQuestions([])
            return
          }
          setChapter(data.chapter || null)
          setQuestions(data.questions || [])
          setError('')
        },
      )
      .catch(() => setError(friendlyPyqError('failed_to_load')))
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
            durationSec:
              mode === 'test' ? Math.max(ids.length * 120, 600) : null,
          }),
        },
      )
      router.push(
        mode === 'test'
          ? `/pyq/test/${data.attempt.id}`
          : `/pyq/practice/${data.attempt.id}`,
      )
    } catch (e) {
      setError(
        friendlyPyqError(e instanceof Error ? e.message : 'start_failed'),
      )
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <header className="pyq-hero pyq-fade-up p-6 sm:p-7">
        <div className="relative z-[1] space-y-3">
          <Link
            href="/pyq/chapters"
            className="text-xs font-bold uppercase tracking-[0.18em] text-teal hover:underline"
          >
            ← All chapters
          </Link>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {chapter?.name || 'Chapter'}
          </h1>
          <p className="capitalize text-ink-soft">
            {chapter?.subjectId || '…'} · {questions.length} questions ready
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              disabled={busy || loading || questions.length === 0}
              onClick={() => void start('practice', 25)}
              className="pyq-cta pyq-cta-primary disabled:opacity-50"
            >
              Practice 25
            </button>
            <button
              type="button"
              disabled={busy || loading || questions.length === 0}
              onClick={() => void start('practice')}
              className="pyq-cta pyq-cta-secondary disabled:opacity-50"
            >
              Practice all
            </button>
            <button
              type="button"
              disabled={busy || loading || questions.length === 0}
              onClick={() => void start('test', 30)}
              className="pyq-cta pyq-cta-secondary disabled:opacity-50"
            >
              Timed test · 30
            </button>
          </div>
        </div>
      </header>

      {loading ? (
        <p className="text-sm text-ink-soft">Loading questions…</p>
      ) : null}
      {error ? <p className="text-sm text-wrong">{error}</p> : null}
      {!loading && !error && questions.length === 0 ? (
        <p className="desk-panel p-4 text-sm text-ink-soft">
          No questions found for this chapter.
        </p>
      ) : null}

      <ul className="space-y-2 pyq-fade-up-delay">
        {questions.slice(0, 40).map((q, i) => (
          <li key={q.id} className="pyq-tile">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">
              <span className="rounded bg-panel-muted px-2 py-0.5 text-ink">
                Q{i + 1}
              </span>
              <span>{q.year ?? 'Year —'}</span>
              <span>{formatQuestionType(q.type)}</span>
            </div>
            {q.stemLatex ? (
              <div className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink">
                <MathText latex={q.stemLatex.slice(0, 220)} />
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      {questions.length > 40 ? (
        <p className="text-sm text-ink-soft">
          Showing first 40 of {questions.length}. Start practice to attempt the
          full bank.
        </p>
      ) : null}
    </div>
  )
}
