'use client'

import { useState } from 'react'
import { useStored } from '../hooks/useStored'
import { ackPhone, detectPhone, phoneAcked } from '../lib/examStorage'
import { t, type UiLang } from '../lib/i18n'

const phoneNeedsNotice = () => detectPhone() && !phoneAcked()

export function PhoneNotice({ uiLang }: { uiLang: UiLang }) {
  const needed = useStored(phoneNeedsNotice, false)
  const [closed, setClosed] = useState(false)
  if (!needed || closed) return null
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
          setClosed(true)
        }}
      >
        {copy.gotIt}
      </button>
    </div>
  )
}
