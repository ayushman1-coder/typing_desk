'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { MathText } from '@/components/pyq/MathText'
import { useGuest } from '@/components/pyq/GuestProvider'
import type { Question } from '@/lib/pyq/types'

export default function SearchPage() {
  const { guestId, fetchJson } = useGuest()
  const router = useRouter()
  const [q, setQ] = useState('')
  const [results, setResults] = useState<Question[]>([])
  const [busy, setBusy] = useState(false)

  async function search(e: React.FormEvent) {
    e.preventDefault()
    if (!q.trim()) return
    setBusy(true)
    try {
      const data = await fetch(
        `/api/pyq/search?q=${encodeURIComponent(q.trim())}`,
      ).then((r) => r.json())
      setResults(data.questions || [])
    } finally {
      setBusy(false)
    }
  }

  async function practiceOne(id: string) {
    if (!guestId) return
    const data = await fetchJson<{ attempt: { id: string } }>(
      '/api/pyq/attempts',
      {
        method: 'POST',
        body: JSON.stringify({
          guestId,
          mode: 'practice',
          sourceType: 'search',
          title: `Search · ${q.slice(0, 40)}`,
          questionIds: [id],
        }),
      },
    )
    router.push(`/pyq/practice/${data.attempt.id}`)
  }

  return (
    <div className="space-y-6 rise-in">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink">Search</h1>
        <p className="mt-1 text-ink-soft">
          Find questions by keywords in the stem.
        </p>
      </div>
      <form onSubmit={(e) => void search(e)} className="flex flex-wrap gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="e.g. magnetic field, integration…"
          className="min-w-[16rem] flex-1 rounded border border-edge bg-mist px-3 py-2"
        />
        <button
          type="submit"
          disabled={busy}
          className="rounded bg-ink px-4 py-2 text-sm font-semibold text-mist disabled:opacity-50"
        >
          {busy ? 'Searching…' : 'Search'}
        </button>
      </form>
      <ul className="space-y-3">
        {results.map((item) => (
          <li key={item.id} className="desk-panel space-y-2 p-4">
            <p className="text-sm text-ink-soft">
              {item.subjectId} · {item.year ?? '—'} · {item.type}
            </p>
            <div className="text-sm text-ink">
              <MathText latex={item.stemLatex.slice(0, 280)} />
            </div>
            <button
              type="button"
              onClick={() => void practiceOne(item.id)}
              className="rounded border border-edge px-3 py-1.5 text-xs font-semibold"
            >
              Practice
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
