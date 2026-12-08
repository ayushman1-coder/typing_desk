'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import type {
  AttemptQuestion,
  AttemptSummary,
  PaletteStatus,
} from '@/lib/pyq/types'
import { useGuest } from './GuestProvider'
import { QuestionCard } from './QuestionCard'
import { QuestionPalette } from './QuestionPalette'
import { Timer } from './Timer'
import { ReportQuestionModal } from './ReportQuestionModal'

type Props = {
  attemptId: string
  mode: 'practice' | 'test'
}

export function AttemptRunner({ attemptId, mode }: Props) {
  const { guestId, ready, fetchJson } = useGuest()
  const router = useRouter()
  const [attempt, setAttempt] = useState<AttemptSummary | null>(null)
  const [items, setItems] = useState<AttemptQuestion[]>([])
  const [index, setIndex] = useState(0)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const lastTick = useRef(Date.now())
  const indexRef = useRef(0)

  useEffect(() => {
    indexRef.current = index
  }, [index])

  const load = useCallback(async () => {
    if (!ready || !guestId) return
    try {
      const data = await fetchJson<{
        attempt: AttemptSummary
        questions: AttemptQuestion[]
      }>(`/api/pyq/attempts/${attemptId}?guestId=${encodeURIComponent(guestId)}`)
      setAttempt(data.attempt)
      setItems(data.questions)
      if (data.attempt.status === 'submitted') {
        router.replace(`/pyq/history/${attemptId}`)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'load_failed')
    }
  }, [ready, guestId, attemptId, fetchJson, router])

  useEffect(() => {
    void load()
  }, [load])

  const persist = useCallback(
    async (qid: string, patch: {
      selectedOption?: string | null
      numericalResponse?: string | null
      status?: PaletteStatus
      deltaSeconds?: number
    }) => {
      if (!guestId) return
      try {
        const data = await fetchJson<{ question: AttemptQuestion }>(
          `/api/pyq/attempts/${attemptId}/questions/${qid}`,
          {
            method: 'PATCH',
            body: JSON.stringify({ guestId, ...patch }),
          },
        )
        setItems((prev) =>
          prev.map((q) =>
            q.questionId === qid ? { ...q, ...data.question } : q,
          ),
        )
      } catch {
        /* keep local state */
      }
    },
    [guestId, attemptId, fetchJson],
  )

  // Accumulate active seconds while on a question
  useEffect(() => {
    if (!attempt || attempt.status !== 'in_progress') return
    lastTick.current = Date.now()
    const id = window.setInterval(() => {
      const q = items[indexRef.current]
      if (!q) return
      const now = Date.now()
      const delta = Math.floor((now - lastTick.current) / 1000)
      if (delta < 1) return
      lastTick.current = now
      void persist(q.questionId, { deltaSeconds: delta })
    }, 5000)
    return () => window.clearInterval(id)
  }, [attempt, items, persist])

  function updateLocal(
    qid: string,
    patch: Partial<AttemptQuestion>,
  ) {
    setItems((prev) =>
      prev.map((q) => (q.questionId === qid ? { ...q, ...patch } : q)),
    )
  }

  function selectOption(label: string) {
    const q = items[index]
    if (!q) return
    const status: PaletteStatus =
      q.status === 'marked_review' || q.status === 'answered_marked_review'
        ? 'answered_marked_review'
        : 'answered'
    updateLocal(q.questionId, { selectedOption: label, status })
    void persist(q.questionId, { selectedOption: label, status })
  }

  function setNumerical(value: string) {
    const q = items[index]
    if (!q) return
    const status: PaletteStatus =
      value.trim() === ''
        ? q.status === 'answered_marked_review' || q.status === 'marked_review'
          ? 'marked_review'
          : 'not_answered'
        : q.status === 'marked_review' || q.status === 'answered_marked_review'
          ? 'answered_marked_review'
          : 'answered'
    updateLocal(q.questionId, { numericalResponse: value, status })
    void persist(q.questionId, { numericalResponse: value, status })
  }

  function markReview() {
    const q = items[index]
    if (!q) return
    const answered =
      (q.selectedOption != null && q.selectedOption !== '') ||
      (q.numericalResponse != null && q.numericalResponse !== '')
    const status: PaletteStatus = answered
      ? 'answered_marked_review'
      : 'marked_review'
    updateLocal(q.questionId, { status })
    void persist(q.questionId, { status })
  }

  function clearResponse() {
    const q = items[index]
    if (!q) return
    updateLocal(q.questionId, {
      selectedOption: null,
      numericalResponse: null,
      status: 'not_answered',
    })
    void persist(q.questionId, {
      selectedOption: '',
      numericalResponse: '',
      status: 'not_answered',
    })
  }

  function goTo(next: number) {
    const q = items[index]
    if (q && q.status === 'not_visited') {
      updateLocal(q.questionId, { status: 'not_answered' })
      void persist(q.questionId, { status: 'not_answered' })
    }
    const clamped = Math.max(0, Math.min(next, items.length - 1))
    setIndex(clamped)
    lastTick.current = Date.now()
  }

  async function submit() {
    if (!guestId || submitting) return
    setSubmitting(true)
    try {
      const q = items[indexRef.current]
      if (q) {
        const delta = Math.floor((Date.now() - lastTick.current) / 1000)
        if (delta > 0) await persist(q.questionId, { deltaSeconds: delta })
      }
      await fetchJson(`/api/pyq/attempts/${attemptId}/submit`, {
        method: 'POST',
        body: JSON.stringify({ guestId }),
      })
      router.push(`/pyq/history/${attemptId}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'submit_failed')
      setSubmitting(false)
    }
  }

  if (error) {
    return (
      <div className="desk-panel p-4 text-wrong">
        Failed to load attempt: {error}
      </div>
    )
  }

  if (!attempt || items.length === 0) {
    return (
      <div className="desk-panel p-6 text-ink-soft">Loading attempt…</div>
    )
  }

  const current = items[index]
  const question = current?.question

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">
            {attempt.title}
          </h1>
          <p className="text-sm text-ink-soft">
            {mode === 'test' ? 'Exam simulator' : 'Practice mode'} ·{' '}
            {index + 1}/{items.length}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Timer
            durationSec={attempt.durationSec}
            startedAt={attempt.startedAt}
            onExpire={() => {
              if (mode === 'test') void submit()
            }}
          />
          <button
            type="button"
            onClick={() => void submit()}
            disabled={submitting}
            className="rounded bg-ink px-4 py-2 text-sm font-semibold text-mist disabled:opacity-60"
          >
            {submitting ? 'Submitting…' : 'Submit'}
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_220px]">
        <div className="space-y-3">
          {question ? (
            <QuestionCard
              question={question}
              index={index}
              selectedOption={current.selectedOption}
              numericalResponse={current.numericalResponse}
              onSelectOption={selectOption}
              onNumerical={setNumerical}
              guestId={guestId}
              disabled={attempt.status !== 'in_progress'}
              showAnswer={
                mode === 'practice' &&
                ((current.selectedOption != null &&
                  current.selectedOption !== '') ||
                  (current.numericalResponse != null &&
                    current.numericalResponse !== '') ||
                  current.isCorrect != null)
              }
            />
          ) : (
            <div className="desk-panel p-4 text-ink-soft">
              Question content unavailable.
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              disabled={index === 0}
              className="rounded border border-edge px-3 py-2 text-sm font-semibold disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              disabled={index >= items.length - 1}
              className="rounded border border-edge px-3 py-2 text-sm font-semibold disabled:opacity-40"
            >
              Next
            </button>
            <button
              type="button"
              onClick={markReview}
              className="rounded border border-amber px-3 py-2 text-sm font-semibold text-amber"
            >
              Mark for review
            </button>
            <button
              type="button"
              onClick={clearResponse}
              className="rounded border border-edge px-3 py-2 text-sm font-semibold text-ink-soft"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="rounded border border-edge px-3 py-2 text-sm font-semibold text-ink-soft"
            >
              Report
            </button>
          </div>
        </div>
        <QuestionPalette
          items={items}
          currentIndex={index}
          onSelect={goTo}
        />
      </div>

      {current ? (
        <ReportQuestionModal
          questionId={current.questionId}
          open={reportOpen}
          onClose={() => setReportOpen(false)}
        />
      ) : null}
    </div>
  )
}
