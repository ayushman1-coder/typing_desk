'use client'

import Link from 'next/link'
import { AccountBar } from '../../components/AccountBar'
import { AccountProvider } from '../../lib/accountContext'
import { loadUiLang } from '../../lib/examStorage'
import { useEffect, useState } from 'react'
import { t, type UiLang } from '../../lib/i18n'

export default function AccountPage() {
  const [uiLang, setUiLang] = useState<UiLang>('en')
  useEffect(() => {
    setUiLang(loadUiLang())
  }, [])
  const copy = t(uiLang)

  return (
    <AccountProvider>
    <main className="mx-auto min-h-dvh max-w-2xl px-4 py-10 sm:px-6">
      <p className="font-display text-3xl font-extrabold tracking-tight text-ink">
        {copy.brand}
      </p>
      <p className="mt-2 text-ink-soft">
        Sign in with Google to save practice sessions and key stats to your cloud
        account. Typing still works without signing in — progress stays on this
        device until you sync.
      </p>

      <div className="mt-8">
        <AccountBar uiLang={uiLang} />
      </div>

      <section className="mt-8 space-y-3 text-sm leading-relaxed text-ink-soft">
        <h2 className="font-display text-lg font-bold text-ink">What syncs</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Practice and exam session scores (WPM, accuracy, tips)</li>
          <li>Per-key strength stats used by Guide and Analysis</li>
          <li>Your display name and optional phone on the profile</li>
        </ul>
        <p>
          Delete cloud data anytime from{' '}
          <Link href="/privacy" className="font-semibold text-teal hover:underline">
            Privacy
          </Link>
          . Contribute or reach the maintainer from{' '}
          <Link href="/contact" className="font-semibold text-teal hover:underline">
            Contact
          </Link>
          .
        </p>
      </section>

      <p className="mt-10 text-sm text-pending">
        <Link href="/" className="font-semibold text-teal hover:underline">
          ← Back to Practice
        </Link>
      </p>
    </main>
    </AccountProvider>
  )
}
