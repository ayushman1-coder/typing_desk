'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useStored } from '../hooks/useStored'
import { loadUiLang } from '../lib/examStorage'
import { t, type UiLang } from '../lib/i18n'
import { removeStorage, STORAGE } from '../lib/storageKeys'
import { SiteLinks } from './SiteLinks'

const TEXT = {
  en: {
    title: 'Privacy',
    lead: 'How Typing Desk handles your typing data: no ads, no trackers, no sale of personal information.',
    store: 'What we store',
    device: 'On this device:',
    deviceBody:
      'your practice history, mocks and key stats stay in this browser. Without an account, nothing is uploaded.',
    cloud: 'In your cloud account:',
    cloudBody:
      'created only when you sign in with Google. We store your Google account id, email, name, optional phone, session scores and key stats in our Postgres database.',
    not: 'What we do not do',
    nots: [
      'No third-party analytics scripts or ad networks.',
      'No selling or renting of personal data.',
      'No reading of what you type beyond scoring the passage you see.',
    ],
    security: 'Security',
    securities: [
      'HTTPS in production with HSTS.',
      'Content Security Policy, frame denial and locked-down browser permissions.',
      'Changes to your account need a signed-in request from this site, and are rate-limited.',
      'Database queries use parameters. Uploads are checked and size-capped.',
    ],
    controls: 'Your controls',
    controlsBody:
      'To clear this device, use Analysis → Clear all data. To delete your cloud profile, sign in and use the button below. One does not clear the other.',
    del: 'Delete my cloud data',
    delBody:
      'Deletes your cloud profile, sessions and key stats, if any exist. Practice saved in this browser stays.',
    button: 'Delete cloud data',
    working: 'Deleting…',
    confirm:
      'Delete all Typing Desk cloud data for your signed-in account? This cannot be undone. Progress in this browser stays.',
    signIn: 'Sign in first, then try again.',
    failed: 'The request failed. Try again in a moment.',
    network: 'Network error. Try again in a moment.',
    done: 'Removed {s} sessions and {k} key stats from the cloud.',
  },
  hi: {
    title: 'गोपनीयता',
    lead: 'टाइपिंग डेस्क आपका डेटा कैसे रखता है: कोई विज्ञापन नहीं, कोई ट्रैकर नहीं, निजी जानकारी की बिक्री नहीं।',
    store: 'हम क्या रखते हैं',
    device: 'इस उपकरण पर:',
    deviceBody:
      'आपका अभ्यास इतिहास, मॉक और कुंजी आँकड़े इसी ब्राउज़र में रहते हैं। बिना खाते के कुछ भी अपलोड नहीं होता।',
    cloud: 'आपके क्लाउड खाते में:',
    cloudBody:
      'खाता तभी बनता है जब आप Google से साइन इन करते हैं। हम आपकी Google खाता आईडी, ईमेल, नाम, वैकल्पिक फ़ोन, सत्र अंक और कुंजी आँकड़े अपने Postgres डेटाबेस में रखते हैं।',
    not: 'हम क्या नहीं करते',
    nots: [
      'कोई बाहरी एनालिटिक्स स्क्रिप्ट या विज्ञापन नेटवर्क नहीं।',
      'निजी डेटा बेचना या किराए पर देना नहीं।',
      'दिखाए गए अनुच्छेद के अंक निकालने के अलावा आपका टाइप किया नहीं पढ़ते।',
    ],
    security: 'सुरक्षा',
    securities: [
      'लाइव साइट पर HSTS के साथ HTTPS।',
      'Content Security Policy, फ़्रेम पर रोक और सीमित ब्राउज़र अनुमतियाँ।',
      'खाते में बदलाव के लिए इसी साइट से साइन-इन अनुरोध चाहिए, और उनकी संख्या सीमित है।',
      'डेटाबेस क्वेरी में पैरामीटर लगते हैं। अपलोड की जाँच और आकार सीमा होती है।',
    ],
    controls: 'आपके नियंत्रण',
    controlsBody:
      'इस उपकरण का डेटा हटाने के लिए विश्लेषण → सभी डेटा साफ़ करें। क्लाउड प्रोफ़ाइल हटाने के लिए साइन इन करके नीचे का बटन दबाएँ। एक से दूसरा नहीं हटता।',
    del: 'मेरा क्लाउड डेटा हटाएँ',
    delBody:
      'आपकी क्लाउड प्रोफ़ाइल, सत्र और कुंजी आँकड़े हटाता है, यदि हों। इस ब्राउज़र में सहेजा अभ्यास रहता है।',
    button: 'क्लाउड डेटा हटाएँ',
    working: 'हटाया जा रहा है…',
    confirm:
      'अपने साइन-इन खाते का सारा क्लाउड डेटा हटाएँ? यह वापस नहीं होगा। इस ब्राउज़र की प्रगति रहेगी।',
    signIn: 'पहले साइन इन करें, फिर कोशिश करें।',
    failed: 'अनुरोध पूरा नहीं हुआ। थोड़ी देर में फिर कोशिश करें।',
    network: 'नेटवर्क त्रुटि। थोड़ी देर में फिर कोशिश करें।',
    done: 'क्लाउड से {s} सत्र और {k} कुंजी आँकड़े हटाए गए।',
  },
} satisfies Record<UiLang, unknown>

export function PrivacyBody() {
  const uiLang = useStored<UiLang>(loadUiLang, 'en')
  const c = TEXT[uiLang]
  const [status, setStatus] = useState<'idle' | 'working' | 'done' | 'error'>('idle')
  const [detail, setDetail] = useState('')

  const deleteCloudData = async () => {
    if (!window.confirm(c.confirm)) return
    setStatus('working')
    setDetail('')
    try {
      const res = await fetch('/api/me', {
        method: 'DELETE',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
      })
      const body = (await res.json().catch(() => ({}))) as {
        deletedSessions?: number
        deletedKeys?: number
      }
      if (!res.ok) {
        setStatus('error')
        setDetail(res.status === 401 ? c.signIn : c.failed)
        return
      }
      // The next sync starts fresh instead of comparing with the deleted copy.
      removeStorage(STORAGE.syncBaseline)
      setStatus('done')
      setDetail(
        c.done
          .replace('{s}', String(body.deletedSessions ?? 0))
          .replace('{k}', String(body.deletedKeys ?? 0)),
      )
    } catch {
      setStatus('error')
      setDetail(c.network)
    }
  }

  const heading = 'font-display text-lg font-bold text-ink'
  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-4 py-10 sm:px-6" lang={uiLang}>
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink">{c.title}</h1>
      <p className="mt-2 text-ink-soft">{c.lead}</p>

      <section className="mt-8 space-y-4 text-sm leading-relaxed text-ink-soft">
        <h2 className={heading}>{c.store}</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <span className="font-semibold text-ink">{c.device}</span> {c.deviceBody}
          </li>
          <li>
            <span className="font-semibold text-ink">{c.cloud}</span> {c.cloudBody}
          </li>
        </ul>
        <h2 className={heading}>{c.not}</h2>
        <ul className="list-disc space-y-2 pl-5">
          {c.nots.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <h2 className={heading}>{c.security}</h2>
        <ul className="list-disc space-y-2 pl-5">
          {c.securities.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <h2 className={heading}>{c.controls}</h2>
        <p>{c.controlsBody}</p>
        <p>
          <Link href="/account" className="font-semibold text-teal hover:underline">
            {t(uiLang).accountTitle}
          </Link>
        </p>
      </section>

      <div className="mt-8 rounded-2xl border border-edge bg-panel p-5">
        <h2 className="font-display text-base font-bold text-ink">{c.del}</h2>
        <p className="mt-1 text-sm text-pending">{c.delBody}</p>
        <button
          type="button"
          disabled={status === 'working'}
          onClick={() => void deleteCloudData()}
          className="mt-4 min-h-11 rounded-xl border border-coral/50 px-4 py-2 text-sm font-semibold text-coral hover:bg-coral/10 disabled:opacity-50"
        >
          {status === 'working' ? c.working : c.button}
        </button>
        {detail && (
          <p
            className={`mt-3 text-sm ${status === 'error' ? 'text-coral' : 'text-teal'}`}
            role="status"
          >
            {detail}
          </p>
        )}
      </div>

      <SiteLinks uiLang={uiLang} />
    </main>
  )
}
