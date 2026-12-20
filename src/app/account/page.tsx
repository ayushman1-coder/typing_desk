'use client'

import Link from 'next/link'
import { AccountBar } from '../../components/AccountBar'
import { SiteLinks } from '../../components/SiteLinks'
import { AccountProvider, useAccountContext } from '../../lib/accountContext'
import { loadUiLang } from '../../lib/examStorage'
import { useEffect, useState } from 'react'
import { t, type UiLang } from '../../lib/i18n'

export default function AccountPage() {
  return (
    <AccountProvider>
      <AccountPageInner />
    </AccountProvider>
  )
}

function AccountPageInner() {
  const [uiLang, setUiLang] = useState<UiLang>('en')
  const account = useAccountContext()
  useEffect(() => {
    setUiLang(loadUiLang())
  }, [])
  const copy = t(uiLang)
  const signInReady = account.configured && !account.loading

  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-4 py-10 sm:px-6">
      <p className="font-display text-3xl font-extrabold tracking-tight text-ink">
        {copy.accountTitle}
      </p>
      <p className="mt-2 text-ink-soft">
        {signInReady
          ? uiLang === 'hi'
            ? 'अभ्यास सत्र और कुंजी आँकड़े सहेजने के लिए साइन इन करें। बिना साइन इन के भी टाइपिंग चलती है — प्रगति इसी उपकरण पर रहती है।'
            : 'Sign in to save practice sessions and key stats. Typing still works without signing in — progress stays on this device until you sync.'
          : copy.accountNotConfigured}
      </p>

      <div className="mt-8">
        <AccountBar uiLang={uiLang} hideNote />
      </div>

      {signInReady && (
        <section className="mt-8 space-y-3 text-sm leading-relaxed text-ink-soft">
          <h2 className="font-display text-lg font-bold text-ink">
            {uiLang === 'hi' ? 'क्या सिंक होता है' : 'What syncs'}
          </h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>Practice and exam session scores (WPM, accuracy, tips)</li>
            <li>Per-key strength stats used by Guide and Analysis</li>
            <li>Your display name and optional phone on the profile</li>
          </ul>
        </section>
      )}

      <p className="mt-6 text-sm text-ink-soft">
        <Link href="/privacy" className="font-semibold text-teal hover:underline">
          {copy.privacy}
        </Link>
        {' · '}
        <Link href="/contact" className="font-semibold text-teal hover:underline">
          {copy.contact}
        </Link>
      </p>

      <SiteLinks uiLang={uiLang} />
    </main>
  )
}
