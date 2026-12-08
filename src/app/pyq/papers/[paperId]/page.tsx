'use client'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useGuest } from '@/components/pyq/GuestProvider'
import {
  formatPaperHeading,
  formatQuestionType,
  friendlyPyqError,
} from '@/lib/pyq/format'
import type { ExamPaper, Question } from '@/lib/pyq/types'

export default function PaperPage() {
  const { paperId } = useParams<{ paperId: string }>()
  const { guestId, ready, fetchJson } = useGuest()
  const router = useRouter()
  const [paper, setPaper] = useState<ExamPaper | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setLoading(true)
    void fetch(`/api/pyq/papers/${encodeURIComponent(paperId)}`)
      .then((r) => r.json())
      .then((data: { paper?: ExamPaper; questions?: Question[]; error?: string }) => {
        if (data.error) {
          setError(friendlyPyqError(data.error))
          setPaper(null)
          setQuestions([])
          return
        }
        setPaper(data.paper || null)
        setQuestions(data.questions || [])
        setError('')
      })
      .catch(() => setError(friendlyPyqError('failed_to_load')))
      .finally(() => setLoading(false))
  }, [paperId])

  async function start(mode: 'practice' | 'test') {
    if (!ready || !guestId || busy) return
    setBusy(true)
    try {
      const data = await fetchJson<{ attempt: { id: string } }>(
        '/api/pyq/attempts',
        {
          method: 'POST',
          body: JSON.stringify({
            guestId,
            mode,
            sourceType: 'paper',
            title: paper ? formatPaperHeading(paper) : paperId,
            paperId,
            durationSec: mode === 'test' ? 180 * 60 : null,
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
    <div className="space-y-6 rise-in">
      <div>
        <p className="text-sm font-semibold text-teal">
          <Link href="/pyq/years" className="hover:underline">
            Years
          </Link>
          {paper ? (
            <>
              {' / '}
              <Link
                href={`/pyq/years/${paper.year}`}
                className="hover:underline"
              >
                {paper.year}
              </Link>
            </>
          ) : null}
        </p>
        <h1 className="font-display text-3xl font-bold text-ink">
          {paper ? formatPaperHeading(paper) : 'Paper'}
        </h1>
        <p className="mt-1 text-sm text-ink-soft">
          {loading
            ? 'Loading…'
            : `${questions.length || paper?.questionCount || 0} questions loaded`}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy || loading || questions.length === 0}
          onClick={() => void start('practice')}
          className="rounded bg-teal px-4 py-2 text-sm font-semibold text-on-strong disabled:opacity-50"
        >
          Practice
        </button>
        <button
          type="button"
          disabled={busy || loading || questions.length === 0}
          onClick={() => void start('test')}
          className="rounded bg-ink px-4 py-2 text-sm font-semibold text-mist disabled:opacity-50"
        >
          Timed test (3h)
        </button>
      </div>

      {error ? <p className="text-sm text-wrong">{error}</p> : null}

      <ul className="space-y-2 text-sm">
        {questions.slice(0, 20).map((q, i) => (
          <li key={q.id} className="desk-panel px-3 py-2">
            <span className="font-semibold">Q{q.qNo ?? i + 1}</span>
            <span className="text-ink-soft">
              {' '}
              · {q.subjectId} · {formatQuestionType(q.type)}
            </span>
          </li>
        ))}
        {questions.length > 20 ? (
          <li className="text-ink-soft">
            …and {questions.length - 20} more
          </li>
        ) : null}
      </ul>
    </div>
  )
}
