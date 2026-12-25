'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import type { ReportNote, ReportRow } from '../lib/adminReports'
import { api, errorText, type ApiError } from '../lib/api'
import type { Category, ReportStatus } from '../lib/feedback'
import { InfoPage } from './InfoPage'

const KINDS: Record<Category, string> = {
  bug: 'Broken',
  typing_test: 'Typing test',
  login: 'Sign-in',
  performance: 'Slow',
  feature: 'Idea',
  general: 'Other',
}
const STATUS: Record<ReportStatus, string> = {
  new: 'New',
  under_review: 'Under review',
  in_progress: 'In progress',
  resolved: 'Resolved',
  closed: 'Closed',
}
const EMAIL_NOTE: Record<string, string> = {
  failed: 'The email alert for this report failed.',
  skipped: 'No email alert: too many in one hour.',
}

type Page = { reports: ReportRow[]; more: boolean; counts: Partial<Record<ReportStatus, number>> }

const when = (ms: number) =>
  new Date(ms).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })

/** For administrators only, in English. The server checks the role on every request. */
export function AdminReports() {
  const [category, setCategory] = useState<Category | ''>('')
  const [status, setStatus] = useState<ReportStatus | ''>('')
  const [page, setPage] = useState<Page | null>(null)
  const [error, setError] = useState<ApiError | null>(null)
  const [version, setVersion] = useState(0)
  const query = new URLSearchParams({ category, status }).toString()

  useEffect(() => {
    let gone = false
    void api<Page>(`/api/admin/reports?${query}`).then((reply) => {
      if (gone) return
      if (reply.ok) setPage(reply.data)
      setError(reply.ok ? null : reply.error)
    })
    return () => {
      gone = true
    }
  }, [query, version])

  const older = async () => {
    const last = page?.reports.at(-1)
    if (!page || !last) return
    const reply = await api<Page>(`/api/admin/reports?${query}&before=${last.createdAt}`)
    if (reply.ok) setPage({ ...reply.data, reports: [...page.reports, ...reply.data.reports] })
    else setError(reply.error)
  }

  return (
    <InfoPage uiLang="en" title="Reports" lead="Messages that visitors sent from the Feedback page.">
      <div className="mt-6 flex flex-wrap gap-3">
        <label className="text-ink-soft">
          <span className="block">Status</span>
          <select
            className="field mt-1"
            value={status}
            onChange={(e) => setStatus(e.target.value as ReportStatus | '')}
          >
            <option value="">All</option>
            {Object.entries(STATUS).map(([id, label]) => (
              <option key={id} value={id}>
                {label} ({page?.counts[id as ReportStatus] ?? 0})
              </option>
            ))}
          </select>
        </label>
        <label className="text-ink-soft">
          <span className="block">Type</span>
          <select
            className="field mt-1"
            value={category}
            onChange={(e) => setCategory(e.target.value as Category | '')}
          >
            <option value="">All</option>
            {Object.entries(KINDS).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {error && (
        <p className="mt-4 font-medium text-coral" role="alert">
          {errorText(error, 'en')}{' '}
          {(error === 'sign_in' || error === 'sign_in_again') && (
            <Link href="/account" className="link">
              Account
            </Link>
          )}
        </p>
      )}
      {page?.reports.length === 0 && <p className="mt-6 text-ink-soft">No reports here.</p>}
      <ul className="mt-6 space-y-4">
        {page?.reports.map((report) => (
          <Report
            key={report.id}
            report={report}
            onError={setError}
            onChange={() => setVersion((n) => n + 1)}
          />
        ))}
      </ul>
      {page?.more && (
        <button type="button" className="btn btn-plain mt-5" onClick={() => void older()}>
          Show older
        </button>
      )}
    </InfoPage>
  )
}

function Report({
  report,
  onError,
  onChange,
}: {
  report: ReportRow
  onError: (error: ApiError | null) => void
  onChange: () => void
}) {
  const [notes, setNotes] = useState<ReportNote[] | null>(null)
  const [note, setNote] = useState('')
  const path = `/api/admin/reports/${report.id}`

  const change = async (method: 'PATCH' | 'DELETE', body?: unknown) => {
    const reply = await api(path, method, body)
    onError(reply.ok ? null : reply.error)
    if (reply.ok) onChange()
    return reply.ok
  }
  const loadNotes = async () => {
    const reply = await api<{ notes: ReportNote[] }>(path)
    if (reply.ok) setNotes(reply.data.notes)
    else onError(reply.error)
  }
  const addNote = async () => {
    if (note.trim() === '') return
    if (await change('PATCH', { note })) {
      setNote('')
      await loadNotes()
    }
  }

  return (
    <li className="desk-panel p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="fine">
          {report.id} · {when(report.createdAt)}
        </p>
        <select
          className="field"
          aria-label={`Status of ${report.id}`}
          value={report.status}
          onChange={(e) => void change('PATCH', { status: e.target.value })}
        >
          {Object.entries(STATUS).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <h2 className="title mt-3 text-xl text-ink">{KINDS[report.category]}</h2>
      <p className="mt-2 whitespace-pre-wrap break-words text-ink">{report.description}</p>
      <p className="mt-3 break-words text-ink-soft">
        {report.contactEmail ? `Answer to: ${report.contactEmail}` : 'No email given.'}{' '}
        {report.signedIn ? 'Sent by a signed-in person.' : 'Sent by a visitor.'}{' '}
        {EMAIL_NOTE[report.emailStatus] ?? ''}
      </p>
      <details
        className="mt-3"
        onToggle={(e) => {
          if (e.currentTarget.open && !notes) void loadNotes()
        }}
      >
        <summary className="min-h-11 py-2 text-ink">Private notes and delete</summary>
        <ul className="space-y-2">
          {notes?.map((n) => (
            <li key={n.id} className="rounded-[0.625rem] bg-panel-muted p-3">
              <p className="whitespace-pre-wrap break-words text-ink">{n.body}</p>
              <p className="mt-1 text-sm text-ink-soft">
                {n.author}, {when(n.createdAt)}
              </p>
            </li>
          ))}
        </ul>
        <textarea
          className="field mt-3 min-h-20 w-full py-2.5"
          aria-label={`New note for ${report.id}`}
          placeholder="Visitors never see notes."
          maxLength={2000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <div className="mt-2 flex flex-wrap justify-between gap-3">
          <button type="button" className="btn btn-plain" onClick={() => void addNote()}>
            Add note
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              if (window.confirm(`Delete ${report.id} and its notes? This cannot be undone.`)) {
                void change('DELETE')
              }
            }}
          >
            Delete report
          </button>
        </div>
      </details>
    </li>
  )
}
