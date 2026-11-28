'use client'

import { useEffect, useState } from 'react'
import { useAccount } from '../hooks/useAccount'

export function AccountPanel() {
  const { data, loading, error, syncing, saveProfile, syncLocal, refresh } = useAccount()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!data?.profile) return
    setName(data.profile.name)
    setPhone(data.profile.phone)
  }, [data?.profile])

  if (loading) {
    return (
      <div className="rise-in mt-8 rounded-2xl border border-edge bg-panel p-6 text-pending">
        Loading account…
      </div>
    )
  }

  if (error) {
    return (
      <div className="rise-in mt-8 rounded-2xl border border-coral/40 bg-panel p-6">
        <p className="font-display text-lg font-bold text-ink">Account unavailable</p>
        <p className="mt-2 text-sm text-pending">{error}</p>
        <button
          type="button"
          onClick={() => void refresh()}
          className="mt-4 rounded-lg bg-teal px-3 py-1.5 text-sm font-semibold text-on-strong"
        >
          Retry
        </button>
      </div>
    )
  }

  if (!data?.signedIn) {
    return (
      <div className="rise-in mt-8 space-y-4">
        <section className="rounded-2xl border border-edge bg-panel p-6">
          <h2 className="font-display text-2xl font-bold text-ink">Sign in</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Meridian uses your <strong className="font-semibold text-ink">Cursor account</strong> when
            the app is published as <strong className="font-semibold text-ink">private</strong> or{' '}
            <strong className="font-semibold text-ink">team</strong>. That gives us your email and
            display name securely — no passwords stored in Meridian, and no SMS OTP provider needed
            for the gate.
          </p>
          <ul className="mt-4 space-y-2 text-sm text-pending">
            <li>Email comes from your Cursor profile (verified by Cursor).</li>
            <li>Name is loaded from the same identity token.</li>
            <li>
              Mobile OTP is not used here: real SMS OTP needs a paid SMS provider. You can still save
              an optional phone number on your profile after sign-in.
            </li>
          </ul>
          <p className="mt-4 rounded-xl bg-panel-muted px-4 py-3 text-sm text-ink-soft">
            Status: not signed in ({data?.reason ?? 'unknown'}). On this machine the viewer is
            simulated only when Cursor identity is available for local preview — open Account again
            after publishing as private/team.
          </p>
        </section>
      </div>
    )
  }

  const onSave = async () => {
    setSaving(true)
    setMessage(null)
    try {
      await saveProfile({ name, phone })
      setMessage('Profile saved.')
    } catch {
      setMessage('Could not save profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="rise-in mt-8 space-y-6">
      {data.simulated && (
        <p className="rounded-xl border border-amber/40 bg-amber/15 px-4 py-3 text-sm text-ink">
          Local preview uses a <strong>simulated</strong> viewer ({data.viewer?.email}). On the live
          private/team app this becomes your real Cursor identity.
        </p>
      )}

      <section className="rounded-2xl border border-edge bg-panel p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pending">Account</p>
        <h2 className="mt-1 font-display text-3xl font-bold text-ink">
          {data.profile?.name || data.viewer?.name || 'Typist'}
        </h2>
        <p className="mt-1 text-sm text-pending">
          {data.profile?.email || data.viewer?.email || 'No email on file'}
          {data.viewer?.emailVerified ? ' · verified' : ''}
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-4">
          <Metric label="Sessions" value={String(data.summary?.sessionCount ?? 0)} />
          <Metric label="Best net" value={String(data.summary?.bestNetWpm ?? 0)} />
          <Metric label="Avg net" value={String(data.summary?.avgNetWpm ?? 0)} />
          <Metric
            label="Avg accuracy"
            value={data.summary?.avgAccuracy ? `${data.summary.avgAccuracy}%` : '—'}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-edge bg-panel p-6">
        <h3 className="font-display text-lg font-bold text-ink">Profile</h3>
        <p className="mt-1 text-sm text-pending">
          Name is seeded from your email identity. Phone is optional contact info (not used for OTP).
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="text-pending">Display name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-edge bg-panel-muted px-3 py-2 text-ink outline-none focus:ring-2 focus:ring-teal/40"
            />
          </label>
          <label className="block text-sm">
            <span className="text-pending">Email</span>
            <input
              value={data.profile?.email || data.viewer?.email || ''}
              readOnly
              className="mt-1 w-full rounded-xl border border-edge bg-panel-muted/60 px-3 py-2 text-pending"
            />
          </label>
          <label className="block text-sm sm:col-span-2">
            <span className="text-pending">Mobile (optional)</span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 …"
              className="mt-1 w-full rounded-xl border border-edge bg-panel-muted px-3 py-2 text-ink outline-none focus:ring-2 focus:ring-teal/40"
            />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSave()}
            className="rounded-xl bg-teal px-4 py-2 text-sm font-semibold text-on-strong disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save profile'}
          </button>
          <button
            type="button"
            disabled={syncing}
            onClick={() => void syncLocal()}
            className="rounded-xl border border-edge px-4 py-2 text-sm font-semibold text-ink-soft hover:bg-panel-muted disabled:opacity-60"
          >
            {syncing ? 'Syncing…' : 'Sync local practice to account'}
          </button>
          {message && <span className="text-sm text-pending">{message}</span>}
        </div>
      </section>

      <section className="rounded-2xl border border-edge bg-panel p-6">
        <h3 className="font-display text-lg font-bold text-ink">Cloud sessions</h3>
        {!data.sessions?.length ? (
          <p className="mt-3 text-sm text-pending">
            No synced sessions yet. Finish a run locally, then tap “Sync local practice to account”.
          </p>
        ) : (
          <ul className="mt-3 max-h-72 space-y-2 overflow-auto">
            {data.sessions.slice(0, 12).map((s) => (
              <li
                key={String(s.id)}
                className="grid grid-cols-[auto_auto_1fr_auto] items-center gap-3 rounded-xl bg-panel-muted px-3 py-2 text-sm"
              >
                <span className="font-semibold text-ink">{s.netWpm} wpm</span>
                <span className="text-pending">{s.accuracy}%</span>
                <span className="truncate text-xs text-pending">{s.mode}</span>
                <span className="text-xs text-pending">{s.durationSec}s</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-panel-muted px-3 py-2">
      <p className="text-[11px] uppercase tracking-wider text-pending">{label}</p>
      <p className="mt-1 font-display text-xl font-bold text-ink">{value}</p>
    </div>
  )
}
