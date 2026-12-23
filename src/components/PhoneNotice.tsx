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
      className="sun-block mb-6 mt-2 rounded-3xl px-5 py-4 font-medium"
    >
      <p>{copy.phoneNotice}</p>
      <button
        type="button"
        className="btn btn-main mt-3"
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
