'use client'

import Link from 'next/link'
import { useStored } from '../hooks/useStored'
import { loadUiLang } from '../lib/examStorage'
import { t, type UiLang } from '../lib/i18n'
import { SITE } from '../lib/site'
import { SiteLinks } from './SiteLinks'

const TEXT = {
  en: {
    title: 'Contact',
    lead: 'Questions, ideas or fixes for Typing Desk? Reach out here, or go straight to the open-source repo.',
    source: 'Open source',
    sourceBody:
      'Typing Desk is open for contributions. Browse the code, open an issue for a bug or idea, or send a pull request to improve lessons, exams, Hindi support or the design.',
    view: 'View on GitHub',
    report: 'Report an issue',
    email: 'Email',
    emailBody: 'For private feedback, partnerships or account questions, write to this address.',
    noEmail: 'A public contact email will be listed here soon. Until then, use GitHub Issues for bugs and requests.',
    how: 'How to contribute',
    steps: [
      'Open the repo and read the README for the steps to run it.',
      'For larger changes, file an issue first so the direction is clear.',
      'Fork, make a focused change, and open a pull request with a short note on what you tested.',
    ],
  },
  hi: {
    title: 'संपर्क',
    lead: 'टाइपिंग डेस्क के लिए कोई सवाल, सुझाव या सुधार है? यहाँ संपर्क करें, या सीधे ओपन-सोर्स रिपॉज़िटरी देखें।',
    source: 'ओपन सोर्स',
    sourceBody:
      'टाइपिंग डेस्क में कोई भी योगदान दे सकता है। कोड देखें, किसी गड़बड़ी या सुझाव के लिए इश्यू खोलें, या पाठ, परीक्षा, हिंदी या डिज़ाइन सुधारने के लिए पुल रिक्वेस्ट भेजें।',
    view: 'GitHub पर देखें',
    report: 'समस्या बताएँ',
    email: 'ईमेल',
    emailBody: 'निजी सुझाव, साझेदारी या खाते से जुड़े सवालों के लिए इस पते पर लिखें।',
    noEmail: 'सार्वजनिक ईमेल पता जल्द यहाँ दिखेगा। तब तक गड़बड़ी और सुझाव के लिए GitHub Issues का उपयोग करें।',
    how: 'योगदान कैसे करें',
    steps: [
      'रिपॉज़िटरी खोलें और चलाने के चरणों के लिए README पढ़ें।',
      'बड़े बदलाव से पहले इश्यू खोलें, ताकि दिशा साफ़ रहे।',
      'फ़ोर्क करें, एक सीमित बदलाव करें, और क्या जाँचा यह लिखकर पुल रिक्वेस्ट भेजें।',
    ],
  },
} satisfies Record<UiLang, unknown>

export function ContactBody() {
  const uiLang = useStored<UiLang>(loadUiLang, 'en')
  const c = TEXT[uiLang]
  const email = SITE.contactEmail.trim()
  const heading = 'font-display text-lg font-bold text-ink'
  const body = 'text-sm leading-relaxed text-ink-soft'
  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-4 py-10 sm:px-6" lang={uiLang}>
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink">{c.title}</h1>
      <p className="mt-2 text-ink-soft">{c.lead}</p>

      <section className="mt-10 space-y-3">
        <h2 className={heading}>{c.source}</h2>
        <p className={body}>{c.sourceBody}</p>
        <div className="flex flex-wrap gap-3 pt-1">
          <a
            href={SITE.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center rounded-xl bg-teal px-4 text-sm font-semibold text-on-strong hover:opacity-95"
          >
            {c.view}
          </a>
          <a
            href={SITE.issuesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center rounded-xl border border-edge bg-panel px-4 text-sm font-semibold text-ink hover:bg-panel-muted"
          >
            {c.report}
          </a>
        </div>
      </section>

      <section className="mt-10 space-y-3">
        <h2 className={heading}>{c.email}</h2>
        <p className={body}>{email ? c.emailBody : c.noEmail}</p>
        {email && (
          <a
            href={`mailto:${email}`}
            className="inline-flex min-h-11 items-center rounded-xl border border-edge bg-panel px-4 text-sm font-semibold text-teal hover:bg-panel-muted"
          >
            {email}
          </a>
        )}
      </section>

      <section className="mt-10 space-y-3">
        <h2 className={heading}>{c.how}</h2>
        <ol className={`list-decimal space-y-2 pl-5 ${body}`}>
          {c.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      <SiteLinks uiLang={uiLang} />
      <p className="mt-6 text-sm">
        <Link href="/privacy" className="font-semibold text-teal hover:underline">
          {t(uiLang).privacy}
        </Link>
      </p>
    </main>
  )
}
