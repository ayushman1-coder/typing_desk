'use client'

import { useEffect } from 'react'
import { createPortal } from 'react-dom'

type Props = {
  open: boolean
  title: string
  closeLabel: string
  children: React.ReactNode
  onClose: () => void
}

export function HowItWorks({ open, title, closeLabel, children, onClose }: Props) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopImmediatePropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open, onClose])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/40 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-it-works-title"
      onClick={onClose}
    >
      <div
        className="desk-panel max-h-[90dvh] w-full max-w-lg overflow-auto p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="how-it-works-title" className="text-xl font-semibold text-ink">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[var(--radius-control)] border border-edge px-3 py-1.5 text-sm font-medium text-ink-soft hover:bg-panel-muted"
          >
            {closeLabel}
          </button>
        </div>
        <div className="mt-4 space-y-3 text-sm leading-relaxed text-ink-soft">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
