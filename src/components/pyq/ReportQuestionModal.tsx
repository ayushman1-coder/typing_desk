'use client'

import { useState } from 'react'
import { useGuest } from './GuestProvider'

type Props = {
  questionId: string
  open: boolean
  onClose: () => void
}

const CATEGORIES = [
  'wrong_answer',
  'bad_latex',
  'missing_image',
  'wrong_chapter',
  'other',
]

export function ReportQuestionModal({ questionId, open, onClose }: Props) {
  const { guestId, fetchJson } = useGuest()
  const [category, setCategory] = useState(CATEGORIES[0])
  const [details, setDetails] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  if (!open) return null

  async function submit() {
    setError('')
    try {
      await fetchJson('/api/pyq/reports', {
        method: 'POST',
        body: JSON.stringify({ guestId, questionId, category, details }),
      })
      setSent(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'failed')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
      <div className="desk-panel w-full max-w-md space-y-3 p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-ink">
            Report question
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-sm font-semibold text-ink-soft hover:text-ink"
          >
            Close
          </button>
        </div>
        {sent ? (
          <p className="text-sm text-correct">Thanks — report submitted.</p>
        ) : (
          <>
            <label className="block space-y-1 text-sm">
              <span className="font-semibold text-ink-soft">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded border border-edge bg-mist px-2 py-2"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-semibold text-ink-soft">Details</span>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                rows={4}
                className="w-full rounded border border-edge bg-mist px-2 py-2"
              />
            </label>
            {error ? <p className="text-sm text-wrong">{error}</p> : null}
            <button
              type="button"
              onClick={() => void submit()}
              className="rounded bg-ink px-4 py-2 text-sm font-semibold text-mist"
            >
              Submit report
            </button>
          </>
        )}
      </div>
    </div>
  )
}
