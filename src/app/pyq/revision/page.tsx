'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useGuest } from '@/components/pyq/GuestProvider'
import type { Question } from '@/lib/pyq/types'

const KINDS = [
  { id: 'wrong', label: 'Wrong answers' },
  { id: 'bookmark', label: 'Bookmarks' },
  { id: 'attempted', label: 'Attempted' },
  { id: 'unattempted', label: 'Unattempted' },
  { id: 'weak', label: 'Weak chapters' },
  { id: 'slow', label: 'Slow questions' },
] as const

export default function RevisionPage() {
  const { guestId, ready, fetchJson } = useGuest()
  const router = useRouter()
  const [kind, setKind] = useState<(typeof KINDS)[number]['id']>('wrong')
  const [questions, setQuestions] = useState<Question[]>([])
  const [ids, setIds] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!ready || !guestId) return
    void fetchJson<{ questions: Question[]; ids: string[] }>(
      `/api/pyq/revision?guestId=${encodeURIComponent(guestId)}&kind=${kind}`,
    )
      .then((data) => {
        setQuestions(data.questions || [])
        setIds(data.ids || [])
      })
      .catch(() => {
        setQuestions([])
        setIds([])
      })
  }, [ready, guestId, kind, fetchJson])

  async function start() {
    if (!guestId || busy || ids.length === 0) return
    setBusy(true)
    try {
      const data = await fetchJson<{ attempt: { id: string } }>(
        '/api/pyq/attempts',
        {
          method: 'POST',
          body: JSON.stringify({
            guestId,
            mode: 'practice',
            sourceType: kind === 'bookmark' ? 'bookmark' : 'revision',
            title: `Revision · ${kind}`,
            questionIds: ids,
          }),
        },
      )
      router.push(`/pyq/practice/${data.attempt.id}`)
    } catch {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6 rise-in">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink">Revision</h1>
        <p className="mt-1 text-ink-soft">
          Revisit mistakes, bookmarks, and weak areas.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {KINDS.map((k) => (
          <button
            key={k.id}
            type="button"
            onClick={() => setKind(k.id)}
            className={`rounded border px-3 py-1.5 text-sm font-semibold ${
              kind === k.id
                ? 'border-teal bg-teal text-on-strong'
                : 'border-edge text-ink-soft hover:bg-panel-muted'
            }`}
          >
            {k.label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <p className="text-sm text-ink-soft">{ids.length} questions</p>
        <button
          type="button"
          disabled={busy || ids.length === 0}
          onClick={() => void start()}
          className="rounded bg-ink px-4 py-2 text-sm font-semibold text-mist disabled:opacity-50"
        >
          Start practice
        </button>
      </div>
      <ul className="space-y-2 text-sm">
        {questions.map((q, i) => (
          <li key={q.id} className="desk-panel px-3 py-2">
            <span className="font-semibold">#{i + 1}</span>
            <span className="text-ink-soft">
              {' '}
              · {q.subjectId} · {q.year ?? '—'} · {q.type}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
