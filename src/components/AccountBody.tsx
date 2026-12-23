'use client'

import Link from 'next/link'
import { AccountBar } from './AccountBar'
import { TopBar } from './TopBar'
import { AccountProvider, useAccountContext } from '../lib/accountContext'
import { loadUiLang } from '../lib/examStorage'
import { useStored } from '../hooks/useStored'
import { t, type UiLang } from '../lib/i18n'

export function AccountBody() {
  return (
    <AccountProvider>
      <AccountPageInner />
    </AccountProvider>
  )
}

function AccountPageInner() {
  const uiLang = useStored<UiLang>(loadUiLang, 'en')
  const account = useAccountContext()
  const copy = t(uiLang)
  const signInReady = account.configured && !account.loading

  return (
    <div className="pb-24 md:pb-10">
      <TopBar uiLang={uiLang} />
      <main className="mx-auto max-w-3xl px-4 pt-6 text-[1.0625rem] sm:px-6 sm:pt-10">
      <h1 className="title text-4xl text-ink sm:text-5xl">
        {copy.accountTitle}
      </h1>
      <p className="mt-4 max-w-2xl text-xl text-ink-soft">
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
        <section className="mt-8 space-y-3 leading-relaxed text-ink-soft">
          <h2 className="title text-2xl text-ink">
            {uiLang === 'hi' ? 'क्या सिंक होता है' : 'What syncs'}
          </h2>
          <ul className="list-disc space-y-2 pl-5">
            {(uiLang === 'hi'
              ? [
                  'अभ्यास सत्रों के अंक (गति, शुद्धता, सुझाव)',
                  'हर कुंजी के आँकड़े, जो मेरी योजना और विश्लेषण में दिखते हैं',
                  'दूसरे उपकरण पर साइन इन करने पर ये वहाँ भी आ जाते हैं',
                  'मॉक, खुली कुंजियाँ और अध्याय प्रगति इसी उपकरण पर रहती हैं',
                ]
              : [
                  'Practice session scores (WPM, accuracy, tips)',
                  'Per-key stats used by My Plan and Analysis',
                  'Both appear on your other devices after you sign in there',
                  'Mocks, unlocked keys and chapter progress stay on this device',
                ]
            ).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      )}

      <p className="mt-8 text-ink-soft">
        <Link href="/privacy" className="link">
          {copy.privacy}
        </Link>
        {', '}
        <Link href="/contact" className="link">
          {copy.contact}
        </Link>
      </p>
      </main>
    </div>
  )
}
