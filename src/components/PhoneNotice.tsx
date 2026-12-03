'use client'

import { useEffect, useState } from 'react'
import { ackPhone, detectPhone, phoneAcked } from '../lib/examStorage'
import { t, type UiLang } from '../lib/i18n'

export function PhoneNotice({ uiLang }: { uiLang: UiLang }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (detectPhone() && !phoneAcked()) setShow(true)
  }, [])
  if (!show) return null
  const copy = t(uiLang)
  return (
    <div
      role="status"
      className="mt-4 rounded-2xl border border-amber/40 bg-amber/15 px-4 py-3 text-sm text-ink"
    >
      <p>{copy.phoneNotice}</p>
      <button
        type="button"
        className="mt-2 rounded-lg bg-teal px-3 py-1.5 text-xs font-semibold text-on-strong"
        onClick={() => {
          ackPhone()
          setShow(false)
        }}
      >
        {copy.gotIt}
      </button>
    </div>
  )
}
