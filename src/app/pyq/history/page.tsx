'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useGuest } from '@/components/pyq/GuestProvider'
import type { AttemptSummary } from '@/lib/pyq/types'

export default function HistoryPage() {
  const { guestId, ready, fetchJson } = useGuest()
  const [attempts, setAttempts] = useState<AttemptSummary[]>([])

  useEffect(() => {
    if (!ready || !guestId) return
    void fetchJson<{ attempts: AttemptSummary[] }>(
      `/api/pyq/attempts?guestId=${encodeURIComponent(guestId)}`,
    )
      .then((data) => setAttempts(data.attempts || []))
      .catch(() => setAttempts([]))
  }, [ready, guestId, fetchJson])

  return (
    <div className="space-y-6 rise-in">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink">
          Test History
        </h1>
        <p className="mt-1 text-ink-soft">Past practice and exam attempts.</p>
      </div>
      {attempts.length === 0 ? (
        <p className="desk-panel p-4 text-sm text-ink-soft">No attempts yet.</p>
      ) : (
        <ul className="space-y-2">
          {attempts.map((a) => (
            <li key={a.id}>
              <Link
                href={
                  a.status === 'submitted'
                    ? `/pyq/history/${a.id}`
                    : a.mode === 'test'
                      ? `/pyq/test/${a.id}`
                      : `/pyq/practice/${a.id}`
                }
                className="desk-panel flex flex-wrap items-center justify-between gap-2 p-4 transition hover:border-teal"
              >
                <div>
                  <p className="font-semibold text-ink">{a.title}</p>
                  <p className="text-sm text-ink-soft">
                    {a.mode} · {a.status} ·{' '}
                    {new Date(a.startedAt).toLocaleString()}
                  </p>
                </div>
                {a.status === 'submitted' ? (
                  <p className="font-mono text-sm font-semibold text-ink">
                    {a.marksObtained}/{a.maxMarks}
                  </p>
                ) : (
                  <span className="text-sm font-semibold text-amber">
                    Resume
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
