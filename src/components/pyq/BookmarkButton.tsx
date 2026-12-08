'use client'

import { useEffect, useState } from 'react'
import { useGuest } from './GuestProvider'

type Props = {
  guestId?: string
  questionId: string
}

export function BookmarkButton({ questionId }: Props) {
  const { guestId, fetchJson, ready } = useGuest()
  const [bookmarked, setBookmarked] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!ready || !guestId) return
    void fetchJson<{ bookmarks: { questionId: string }[] }>(
      `/api/pyq/bookmarks?guestId=${encodeURIComponent(guestId)}`,
    )
      .then((data) => {
        setBookmarked(
          (data.bookmarks || []).some((b) => b.questionId === questionId),
        )
      })
      .catch(() => {})
  }, [ready, guestId, questionId, fetchJson])

  async function toggle() {
    if (!guestId || busy) return
    setBusy(true)
    try {
      if (bookmarked) {
        await fetchJson('/api/pyq/bookmarks', {
          method: 'DELETE',
          body: JSON.stringify({ guestId, questionId }),
        })
        setBookmarked(false)
      } else {
        await fetchJson('/api/pyq/bookmarks', {
          method: 'POST',
          body: JSON.stringify({ guestId, questionId }),
        })
        setBookmarked(true)
      }
    } catch {
      /* ignore */
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      disabled={!ready || busy}
      className={`rounded border px-2.5 py-1 text-xs font-semibold transition ${
        bookmarked
          ? 'border-amber bg-amber/15 text-amber'
          : 'border-edge text-ink-soft hover:bg-panel-muted'
      }`}
    >
      {bookmarked ? 'Bookmarked' : 'Bookmark'}
    </button>
  )
}
