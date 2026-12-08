'use client'

import { useEffect, useState } from 'react'

type Report = {
  id: string
  guestId: string
  questionId: string
  category: string
  details: string
  status: string
  createdAt: string
  adminNote: string | null
}

export default function AdminReportsPage() {
  const [reports, setReports] = useState<Report[]>([])
  const [status, setStatus] = useState('open')

  useEffect(() => {
    void fetch(`/api/pyq/reports?status=${encodeURIComponent(status)}`)
      .then((r) => r.json())
      .then((data: { reports?: Report[] }) => setReports(data.reports || []))
      .catch(() => setReports([]))
  }, [status])

  return (
    <div className="space-y-6 rise-in">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink">
          Question reports
        </h1>
        <p className="mt-1 text-ink-soft">
          Basic moderation list (no auth in V1).
        </p>
      </div>
      <div className="flex gap-2">
        {['open', 'reviewed', 'resolved', 'dismissed', 'all'].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatus(s)}
            className={`rounded border px-3 py-1.5 text-sm font-semibold ${
              status === s
                ? 'border-ink bg-ink text-mist'
                : 'border-edge text-ink-soft'
            }`}
          >
            {s}
          </button>
        ))}
      </div>
      {reports.length === 0 ? (
        <p className="desk-panel p-4 text-sm text-ink-soft">No reports.</p>
      ) : (
        <ul className="space-y-2">
          {reports.map((r) => (
            <li key={r.id} className="desk-panel space-y-1 p-3 text-sm">
              <p className="font-semibold text-ink">
                {r.category} · {r.status}
              </p>
              <p className="text-ink-soft">
                Q: {r.questionId} · Guest: {r.guestId.slice(0, 8)}…
              </p>
              <p>{r.details || '—'}</p>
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
