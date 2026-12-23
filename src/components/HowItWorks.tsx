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
      className="fixed inset-0 z-[80] flex items-end justify-center bg-night/60 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-it-works-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90dvh] w-full max-w-xl overflow-auto rounded-[2rem] bg-desk p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="how-it-works-title" className="title text-3xl text-ink">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-plain"
          >
            {closeLabel}
          </button>
        </div>
        <div className="mt-5 space-y-3.5 leading-relaxed text-ink">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
