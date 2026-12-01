'use client'

import Link from 'next/link'
import { useState } from 'react'

export default function PrivacyPage() {
  const [status, setStatus] = useState<'idle' | 'working' | 'done' | 'error'>(
    'idle',
  )
  const [detail, setDetail] = useState('')

  const deleteCloudData = async () => {
    if (
      !window.confirm(
        'Delete all Meridian cloud data for your signed-in account? This cannot be undone. Local browser progress is separate — clear it from Your lane if you want that gone too.',
      )
    ) {
      return
    }
    setStatus('working')
    setDetail('')
    try {
      const res = await fetch('/api/me', {
        method: 'DELETE',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
      })
      const body = (await res.json().catch(() => ({}))) as {
        error?: string
        message?: string
        deletedSessions?: number
        deletedKeys?: number
      }
      if (!res.ok) {
        setStatus('error')
        setDetail(
          body.message ||
            body.error ||
            (res.status === 401
              ? 'Sign in to the published app first, then try again.'
              : `Request failed (${res.status}).`),
        )
        return
      }
      setStatus('done')
      setDetail(
        `Removed ${body.deletedSessions ?? 0} sessions and ${body.deletedKeys ?? 0} key-stat rows from the cloud database.`,
      )
    } catch {
      setStatus('error')
      setDetail('Network error — try again in a moment.')
    }
  }

  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-4 py-10 sm:px-6">
      <p className="font-display text-3xl font-extrabold tracking-tight text-ink">
        Privacy
      </p>
      <p className="mt-2 text-ink-soft">
        How Meridian handles typing data on this website — no ads, no trackers,
        no sale of personal information.
      </p>

      <section className="mt-8 space-y-4 text-sm leading-relaxed text-ink-soft">
        <h2 className="font-display text-lg font-bold text-ink">What we store</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <span className="font-semibold text-ink">On this device:</span> your
            practice history and key stats in browser storage. You can export,
            import, or clear them from Your lane anytime.
          </li>
          <li>
            <span className="font-semibold text-ink">In the cloud (signed-in):</span>{' '}
            profile fields (name, email from sign-in, optional phone) plus synced
            sessions and key stats, scoped only to your account id.
          </li>
        </ul>

        <h2 className="font-display text-lg font-bold text-ink">What we do not do</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>No third-party analytics scripts or ad networks.</li>
          <li>No selling or renting of personal data.</li>
          <li>No reading of what you type beyond scoring the practice text you see.</li>
        </ul>

        <h2 className="font-display text-lg font-bold text-ink">Security controls</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>HTTPS in production with HSTS.</li>
          <li>Content Security Policy, frame denial, and locked-down browser permissions.</li>
          <li>API writes require a verified same-origin session and are rate-limited.</li>
          <li>Database queries use parameters; payloads are size-capped and sanitized.</li>
        </ul>

        <h2 className="font-display text-lg font-bold text-ink">Your controls</h2>
        <p>
          Clear local progress from Your lane (Export first if you want a backup).
          To erase cloud copies tied to your signed-in Cursor identity, use the
          button below on the published site while signed in.
        </p>
      </section>

      <div className="mt-8 rounded-2xl border border-edge bg-panel p-5">
        <p className="font-display text-base font-bold text-ink">
          Delete my cloud data
        </p>
        <p className="mt-1 text-sm text-pending">
          Removes your profile, synced sessions, and key stats from Meridian’s
          database. Does not clear this browser’s localStorage.
        </p>
        <button
          type="button"
          disabled={status === 'working'}
          onClick={() => void deleteCloudData()}
          className="mt-4 rounded-xl border border-coral/50 px-4 py-2 text-sm font-semibold text-coral hover:bg-coral/10 disabled:opacity-50"
        >
          {status === 'working' ? 'Deleting…' : 'Delete cloud data'}
        </button>
        {detail && (
          <p
            className={`mt-3 text-sm ${
              status === 'error' ? 'text-coral' : 'text-teal'
            }`}
            role="status"
          >
            {detail}
          </p>
        )}
      </div>

      <p className="mt-10 text-sm text-pending">
        <Link href="/" className="font-semibold text-teal hover:underline">
          ← Back to Practice
        </Link>
      </p>
    </main>
  )
}
