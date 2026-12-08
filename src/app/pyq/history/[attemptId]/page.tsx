'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { MathText } from '@/components/pyq/MathText'
import { useGuest } from '@/components/pyq/GuestProvider'
import type { AttemptQuestion, AttemptSummary } from '@/lib/pyq/types'

export default function AttemptReportPage() {
  const { attemptId } = useParams<{ attemptId: string }>()
  const { guestId, ready, fetchJson, headers } = useGuest()
  const [attempt, setAttempt] = useState<AttemptSummary | null>(null)
  const [questions, setQuestions] = useState<AttemptQuestion[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (!ready || !guestId) return
    void fetchJson<{
      attempt: AttemptSummary
      questions: AttemptQuestion[]
    }>(`/api/pyq/attempts/${attemptId}?guestId=${encodeURIComponent(guestId)}`)
      .then((data) => {
        setAttempt(data.attempt)
        setQuestions(data.questions || [])
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'failed'))
  }, [ready, guestId, attemptId, fetchJson])

  if (error) {
    return <p className="text-wrong">{error}</p>
  }
  if (!attempt) {
    return <p className="text-ink-soft">Loading report…</p>
  }

  return (
    <div className="space-y-6 rise-in">
      <div>
        <p className="text-sm font-semibold text-teal">
          <Link href="/pyq/history" className="hover:underline">
            History
          </Link>
        </p>
        <h1 className="font-display text-3xl font-bold text-ink">
          {attempt.title}
        </h1>
        <p className="mt-1 text-ink-soft">
          {attempt.mode} · {attempt.status}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Score" value={`${attempt.marksObtained}/${attempt.maxMarks}`} />
        <Stat
          label="Accuracy"
          value={`${Math.round((attempt.accuracy ?? 0) * 100)}%`}
        />
        <Stat label="Correct" value={String(attempt.correctCount)} />
        <Stat label="Wrong" value={String(attempt.incorrectCount)} />
      </div>

      {attempt.status === 'submitted' ? (
        <a
          href={`/api/pyq/attempts/${attemptId}/report.pdf`}
          className="inline-flex rounded border border-edge px-3 py-2 text-sm font-semibold text-ink hover:bg-panel-muted"
          onClick={(e) => {
            e.preventDefault()
            void fetch(`/api/pyq/attempts/${attemptId}/report.pdf`, {
              headers: headers(),
            })
              .then((r) => r.blob())
              .then((blob) => {
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url
                a.download = `attempt-${attemptId}.pdf`
                a.click()
                URL.revokeObjectURL(url)
              })
          }}
        >
          Download PDF report
        </a>
      ) : (
        <Link
          href={
            attempt.mode === 'test'
              ? `/pyq/test/${attemptId}`
              : `/pyq/practice/${attemptId}`
          }
          className="inline-flex rounded bg-ink px-4 py-2 text-sm font-semibold text-mist"
        >
          Resume attempt
        </Link>
      )}

      <ul className="space-y-3">
        {questions.map((q, i) => (
          <li key={q.questionId} className="desk-panel space-y-2 p-4 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <p className="font-semibold text-ink">Q{i + 1}</p>
              <p
                className={
                  q.isCorrect == null
                    ? 'text-ink-soft'
                    : q.isCorrect
                      ? 'text-correct'
                      : 'text-wrong'
                }
              >
                {q.isCorrect == null
                  ? 'Unattempted'
                  : q.isCorrect
                    ? 'Correct'
                    : 'Incorrect'}{' '}
                · {q.marksAwarded ?? 0} marks · {q.activeSeconds}s
              </p>
            </div>
            {q.question ? (
              <div className="text-ink">
                <MathText latex={q.question.stemLatex.slice(0, 400)} />
              </div>
            ) : null}
            {attempt.status === 'submitted' && q.question ? (
              <p className="text-ink-soft">
                Answer:{' '}
                {q.question.type === 'numerical'
                  ? q.question.correctValue
                  : q.question.correctOption}{' '}
                · Yours:{' '}
                {q.selectedOption || q.numericalResponse || '—'}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="desk-panel p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
        {label}
      </p>
      <p className="mt-1 font-display text-xl font-bold text-ink">{value}</p>
    </div>
  )
}
