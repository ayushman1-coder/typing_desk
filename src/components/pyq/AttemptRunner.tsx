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

  const answered = items.filter(
    (q) =>
      q.status === 'answered' || q.status === 'answered_marked_review',
  ).length

  return (
    <div className="space-y-4">
      <div className="pyq-exam-frame flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <div>
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.16em] text-teal">
            {mode === 'test' ? 'Exam simulator' : 'Practice mode'}
          </p>
          <h1 className="font-display text-xl font-bold text-ink sm:text-2xl">
            {attempt.title}
          </h1>
          <p className="text-sm text-ink-soft">
            Question {index + 1} of {items.length} · {answered} answered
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
            onClick={() => {
              if (
                mode === 'test' &&
                !window.confirm('Submit this test? Answers lock after submit.')
              ) {
                return
              }
              void submit()
            }}
            disabled={submitting}
            className="pyq-cta pyq-cta-primary disabled:opacity-60"
          >
            {submitting ? 'Submitting…' : mode === 'test' ? 'Submit test' : 'Finish'}
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_240px]">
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
          {mode === 'practice' && current.isCorrect != null ? (
            <p
              className={`rounded-md px-3 py-2 text-sm font-semibold ${
                current.isCorrect
                  ? 'bg-correct/15 text-correct'
                  : 'bg-wrong/10 text-wrong'
              }`}
            >
              {current.isCorrect ? 'Correct' : 'Incorrect'}
              {current.marksAwarded != null
                ? ` · marks ${current.marksAwarded}`
                : ''}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              disabled={index === 0}
              className="pyq-cta pyq-cta-secondary disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              disabled={index >= items.length - 1}
              className="pyq-cta pyq-cta-secondary disabled:opacity-40"
            >
              Next
            </button>
            {mode === 'test' ? (
              <button
                type="button"
                onClick={() => {
                  void persist(current.questionId, {
                    selectedOption: current.selectedOption,
                    numericalResponse: current.numericalResponse,
                    status:
                      current.selectedOption || current.numericalResponse
                        ? 'answered'
                        : current.status,
                  }).then(() => goTo(Math.min(items.length - 1, index + 1)))
                }}
                className="pyq-cta pyq-cta-primary"
              >
                Save & Next
              </button>
            ) : null}
            <button
              type="button"
              onClick={markReview}
              className="pyq-cta pyq-cta-secondary text-amber"
            >
              Mark for review
            </button>
            <button
              type="button"
              onClick={clearResponse}
              className="pyq-cta pyq-cta-secondary"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="pyq-cta pyq-cta-secondary"
            >
              Report
            </button>
          </div>
        </div>
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <QuestionPalette
            items={items}
            currentIndex={index}
            onSelect={goTo}
          />
        </aside>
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
