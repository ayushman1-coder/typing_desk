'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useGuest } from '@/components/pyq/GuestProvider'

type BookmarkRow = {
  questionId: string
  createdAt: string
  stemLatex: string
  subjectId: string
  year: number | null
  type: string
}

export default function BookmarksPage() {
  const { guestId, ready, fetchJson } = useGuest()
  const router = useRouter()
  const [rows, setRows] = useState<BookmarkRow[]>([])
  const [busy, setBusy] = useState(false)

  async function load() {
    if (!guestId) return
    const data = await fetchJson<{ bookmarks: BookmarkRow[] }>(
      `/api/pyq/bookmarks?guestId=${encodeURIComponent(guestId)}`,
    )
    setRows(data.bookmarks || [])
  }

  useEffect(() => {
    if (!ready || !guestId) return
    void load().catch(() => setRows([]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, guestId])

  async function remove(questionId: string) {
    await fetchJson('/api/pyq/bookmarks', {
      method: 'DELETE',
      body: JSON.stringify({ guestId, questionId }),
    })
    setRows((prev) => prev.filter((r) => r.questionId !== questionId))
  }

  async function practiceAll() {
    if (!guestId || rows.length === 0 || busy) return
    setBusy(true)
    try {
      const data = await fetchJson<{ attempt: { id: string } }>(
        '/api/pyq/attempts',
        {
          method: 'POST',
          body: JSON.stringify({
            guestId,
            mode: 'practice',
            sourceType: 'bookmark',
            title: 'Bookmarked questions',
            questionIds: rows.map((r) => r.questionId),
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
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">
            Bookmarks
          </h1>
          <p className="mt-1 text-ink-soft">
            Saved questions for later review.
          </p>
        </div>
        <button
          type="button"
          disabled={busy || rows.length === 0}
          onClick={() => void practiceAll()}
          className="rounded bg-ink px-4 py-2 text-sm font-semibold text-mist disabled:opacity-50"
        >
          Practice all
        </button>
      </div>
      {rows.length === 0 ? (
        <p className="desk-panel p-4 text-sm text-ink-soft">
          No bookmarks yet.
        </p>
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li
              key={r.questionId}
              className="desk-panel flex flex-wrap items-center justify-between gap-2 p-3 text-sm"
            >
              <div>
                <p className="font-semibold text-ink">
                  {r.subjectId} · {r.year ?? '—'} · {r.type}
                </p>
                <p className="text-ink-soft">{r.questionId}</p>
              </div>
              <button
                type="button"
                onClick={() => void remove(r.questionId)}
                className="rounded border border-edge px-2 py-1 text-xs font-semibold text-wrong"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
