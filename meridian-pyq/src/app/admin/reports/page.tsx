'use client'

import { useEffect, useState } from 'react'
import { useGuest } from '@/components/GuestProvider'

type Report = {
  id: string
  questionId: string
  category: string
  details: string
  status: string
  createdAt: string
  adminNote: string | null
}

export default function MyReportsPage() {
  const { guestId, ready, fetchJson } = useGuest()
  const [reports, setReports] = useState<Report[]>([])

  useEffect(() => {
    if (!ready || !guestId) return
    void fetchJson<{ reports?: Report[] }>('/api/reports')
      .then((data) => setReports(data.reports || []))
      .catch(() => setReports([]))
  }, [ready, guestId, fetchJson])

  return (
    <div className="space-y-6 rise-in">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink">
          Your question reports
        </h1>
        <p className="mt-1 text-ink-soft">
          Reports you submitted from practice or tests.
        </p>
      </div>
      {reports.length === 0 ? (
        <p className="desk-panel p-4 text-sm text-ink-soft">No reports yet.</p>
      ) : (
        <ul className="space-y-2">
          {reports.map((r) => (
            <li key={r.id} className="desk-panel space-y-1 p-4 text-sm">
              <p className="font-semibold text-ink">
                {r.category} · {r.status}
              </p>
              <p className="text-ink-soft">{r.questionId}</p>
              {r.details ? <p>{r.details}</p> : null}
              <p className="text-xs text-ink-soft">
                {new Date(r.createdAt).toLocaleString()}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
