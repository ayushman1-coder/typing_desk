'use client'

import Link from 'next/link'
import { useCallback, useState, type FormEvent } from 'react'
import { useUiLang } from '../hooks/useUiLang'
import { AccountProvider, useAccountContext } from '../lib/accountContext'
import { errorText } from '../lib/api'
import { formatDayMonth, formatDuration } from '../lib/dates'
import { t, type UiLang } from '../lib/i18n'
import { formatModeLabel } from '../lib/storage'
import type { Dashboard } from '../lib/account'
import { GoogleButton } from './GoogleButton'
import { InfoPage } from './InfoPage'

const TEXT = {
  en: {
    lead: 'Sign in to keep your results and see them on any computer. Everything on this site also works without an account.',
    noticeTitle: 'Before you sign in',
    notice: [
      'Google gives us your name, email address and account number. We never see your password.',
      'We keep these with your practice results and key counts, only to show you your own progress.',
      'You can download or delete everything on this page at any time.',
    ],
    agree: 'I am 18 or older, and I agree to the',
    and: 'and',
    pages: 'pages.',
    noGoogle: 'The Google button did not load. An ad blocker or your network may be stopping it.',
    loading: 'Loading your account…',
    tests: 'Tests',
    best: 'Best speed',
    average: 'Average speed',
    accuracy: 'Average accuracy',
    wpm: 'words/min',
    time: '{t} of typing saved in all',
    progress: 'Your last {n} tests',
    history: 'Recent tests',
    date: 'Date',
    test: 'Test',
    speed: 'Speed',
    right: 'Accuracy',
    empty: 'No saved tests yet. Type for at least 15 seconds in Learn or Practice and it appears here.',
    start: 'Start practising',
    local: 'Exam mocks, opened keys and your plan stay in this browser.',
    saved: 'All results are saved.',
    saving: 'Saving…',
    save: 'Save now',
    profile: 'Your details',
    name: 'Name',
    email: 'Email from Google',
    saveName: 'Save name',
    nameSaved: 'Name saved.',
    admin: 'Open the reports page',
    out: 'Sign out',
    outBody: 'On a shared computer, clear the browser too. Your saved results stay in your account.',
    outHere: 'Sign out',
    outClear: 'Sign out and clear this browser',
    outAll: 'Sign out on all devices',
    outClearSure: 'Sign out and remove all practice, mocks and plans from this browser? Results saved in your account stay.',
    data: 'Your data',
    dataBody: 'Download everything we keep about you as one file.',
    download: 'Download my data',
    del: 'Delete account',
    delBody:
      'Deletes your account, saved results and key counts for good. Practice in this browser stays. Feedback you sent stays without your name and email.',
    delButton: 'Delete my account',
    delSure: 'Delete your account and all saved results? This cannot be undone.',
    delAgain: 'Sign in with Google once more, then press Delete my account again.',
    deleted: 'Your account is deleted.',
  },
  hi: {
    lead: 'अपने परिणाम सहेजने और किसी भी कंप्यूटर पर देखने के लिए साइन इन करें। बिना खाते के भी इस साइट पर सब कुछ चलता है।',
    noticeTitle: 'साइन इन करने से पहले',
    notice: [
      'Google हमें आपका नाम, ईमेल पता और खाता नंबर देता है। आपका पासवर्ड हम कभी नहीं देखते।',
      'हम इन्हें आपके अभ्यास के परिणामों और कुंजी आँकड़ों के साथ रखते हैं, सिर्फ़ आपको आपकी प्रगति दिखाने के लिए।',
      'आप इसी पेज से कभी भी सब कुछ डाउनलोड कर सकते हैं या हटा सकते हैं।',
    ],
    agree: 'मेरी उम्र 18 साल या उससे ज़्यादा है, और मुझे ये मंज़ूर हैं:',
    and: 'और',
    pages: '।',
    noGoogle: 'Google का बटन नहीं खुला। हो सकता है कि कोई ऐड ब्लॉकर या आपका नेटवर्क इसे रोक रहा हो।',
    loading: 'आपका खाता खुल रहा है…',
    tests: 'टेस्ट',
    best: 'सबसे तेज़ गति',
    average: 'औसत गति',
    accuracy: 'औसत शुद्धता',
    wpm: 'शब्द/मिनट',
    time: 'कुल {t} की टाइपिंग सहेजी गई',
    progress: 'आपके पिछले {n} टेस्ट',
    history: 'हाल के टेस्ट',
    date: 'तारीख',
    test: 'टेस्ट',
    speed: 'गति',
    right: 'शुद्धता',
    empty: 'अभी कोई टेस्ट सहेजा नहीं गया है। "सीखें" या "अभ्यास" में कम से कम 15 सेकंड टाइप करें, फिर वह यहाँ दिखेगा।',
    start: 'अभ्यास शुरू करें',
    local: 'परीक्षा के मॉक, खुली कुंजियाँ और आपकी योजना इसी ब्राउज़र में रहती हैं।',
    saved: 'सभी परिणाम सहेजे जा चुके हैं।',
    saving: 'सहेजा जा रहा है…',
    save: 'अभी सहेजें',
    profile: 'आपकी जानकारी',
    name: 'नाम',
    email: 'Google से मिला ईमेल',
    saveName: 'नाम सहेजें',
    nameSaved: 'नाम सहेज लिया गया।',
    admin: 'संदेशों का पेज खोलें',
    out: 'साइन आउट',
    outBody: 'कंप्यूटर दूसरे लोग भी चलाते हैं तो ब्राउज़र भी साफ़ करें। आपके सहेजे परिणाम खाते में रहेंगे।',
    outHere: 'साइन आउट करें',
    outClear: 'साइन आउट करें और यह ब्राउज़र साफ़ करें',
    outAll: 'सभी उपकरणों से साइन आउट करें',
    outClearSure: 'साइन आउट करके इस ब्राउज़र से सारा अभ्यास, मॉक और योजना हटाएँ? खाते में सहेजे परिणाम रहेंगे।',
    data: 'आपका डेटा',
    dataBody: 'आपके बारे में हम जो कुछ रखते हैं, वह सब एक फ़ाइल में डाउनलोड करें।',
    download: 'मेरा डेटा डाउनलोड करें',
    del: 'खाता हटाएँ',
    delBody:
      'आपका खाता, सहेजे परिणाम और कुंजी आँकड़े हमेशा के लिए हट जाते हैं। इस ब्राउज़र का अभ्यास रहता है। आपके भेजे सुझाव आपके नाम और ईमेल के बिना रहते हैं।',
    delButton: 'मेरा खाता हटाएँ',
    delSure: 'अपना खाता और सारे सहेजे परिणाम हटाएँ? यह वापस नहीं हो सकता।',
    delAgain: 'एक बार फिर Google से साइन इन करें, फिर "मेरा खाता हटाएँ" दोबारा दबाएँ।',
    deleted: 'आपका खाता हटा दिया गया है।',
  },
} satisfies Record<UiLang, unknown>

export function AccountBody() {
  return (
    <AccountProvider always>
      <AccountPage />
    </AccountProvider>
  )
}

function AccountPage() {
  const [uiLang, setUiLang] = useUiLang()
  const account = useAccountContext()
  const [deleted, setDeleted] = useState(false)
  const c = TEXT[uiLang]
  const waiting = account.loading && !account.signedIn

  return (
    <InfoPage
      uiLang={uiLang}
      onLang={setUiLang}
      title={t(uiLang).accountTitle}
      lead={
        account.signedIn || waiting
          ? undefined
          : account.configured
            ? c.lead
            : t(uiLang).accountNotConfigured
      }
    >
      {waiting && <p className="mt-6 text-ink-soft">{c.loading}</p>}
      {deleted && !account.signedIn && (
        <p className="mt-6 font-medium text-correct" role="status">
          {c.deleted}
        </p>
      )}
      {account.signedIn ? (
        <SignedIn uiLang={uiLang} onDeleted={() => setDeleted(true)} />
      ) : (
        !waiting && account.configured && <SignIn uiLang={uiLang} />
      )}
    </InfoPage>
  )
}

function SignIn({ uiLang }: { uiLang: UiLang }) {
  const c = TEXT[uiLang]
  const { error } = useAccountContext()
  const [agreed, setAgreed] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const onFail = useCallback(() => setBlocked(true), [])

  return (
    <section className="desk-panel mt-8 max-w-2xl p-5 sm:p-6">
      <h2 className="title text-xl text-ink">{c.noticeTitle}</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-ink-soft">
        {c.notice.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <label className="mt-5 flex cursor-pointer items-start gap-3 text-ink">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-1 h-5 w-5 shrink-0 accent-[var(--ink)]"
        />
        <span>
          {c.agree}{' '}
          <Link href="/terms" className="link">
            {t(uiLang).terms}
          </Link>{' '}
          {c.and}{' '}
          <Link href="/privacy" className="link">
            {t(uiLang).privacy}
          </Link>
          {uiLang === 'hi' ? '' : ' '}
          {c.pages}
        </span>
      </label>
      {agreed && (
        <div className="mt-5">
          <GoogleButton uiLang={uiLang} onFail={onFail} />
        </div>
      )}
      {(blocked || error) && (
        <p className="mt-3 font-medium text-coral" role="status">
          {blocked ? c.noGoogle : errorText(error!, uiLang)}
        </p>
      )}
    </section>
  )
}

function SignedIn({ uiLang, onDeleted }: { uiLang: UiLang; onDeleted: () => void }) {
  const c = TEXT[uiLang]
  const account = useAccountContext()
  const { dashboard } = account
  const [name, setName] = useState(account.name)
  const [nameSaved, setNameSaved] = useState(false)
  const [again, setAgain] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const onFail = useCallback(() => setBlocked(true), [])
  const heading = 'title text-xl text-ink'
  const card = 'desk-panel mt-6 p-5 sm:p-6'

  const saveName = async (event: FormEvent) => {
    event.preventDefault()
    setNameSaved(await account.rename(name))
  }
  const remove = async () => {
    if (!window.confirm(c.delSure)) return
    if (await account.deleteAccount()) onDeleted()
    else setAgain(true)
  }

  return (
    <>
      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-ink-soft">
        <span className="break-words text-ink">{account.name}</span>
        <span role="status">
          {account.error && !again ? (
            <span className="font-medium text-coral">{errorText(account.error, uiLang)}</span>
          ) : account.syncing ? (
            c.saving
          ) : (
            c.saved
          )}
        </span>
        <button
          type="button"
          className="link min-h-11"
          disabled={account.syncing}
          onClick={() => void account.sync()}
        >
          {c.save}
        </button>
      </p>
      {dashboard && <Progress dashboard={dashboard} uiLang={uiLang} />}
      <p className="mt-4 text-ink-soft">{c.local}</p>

      <section className={card}>
        <h2 className={heading}>{c.profile}</h2>
        <form onSubmit={(e) => void saveName(e)} className="mt-4 flex flex-wrap items-end gap-3">
          <label className="min-w-0 flex-1 basis-56">
            <span className="block text-ink-soft">{c.name}</span>
            <input
              className="field mt-1 w-full"
              value={name}
              maxLength={80}
              required
              autoComplete="name"
              onChange={(e) => {
                setName(e.target.value)
                setNameSaved(false)
              }}
            />
          </label>
          <button type="submit" className="btn btn-plain">
            {c.saveName}
          </button>
        </form>
        {nameSaved && (
          <p className="mt-2 font-medium text-correct" role="status">
            {c.nameSaved}
          </p>
        )}
        <p className="mt-4 text-ink-soft">
          {c.email}: <span className="break-all text-ink">{account.email}</span>
        </p>
        {account.admin && (
          <Link href="/admin" className="btn btn-plain mt-4">
            {c.admin}
          </Link>
        )}
      </section>

      <section className={card}>
        <h2 className={heading}>{c.out}</h2>
        <p className="mt-2 text-ink-soft">{c.outBody}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" className="btn btn-main" onClick={() => void account.signOut()}>
            {c.outHere}
          </button>
          <button
            type="button"
            className="btn btn-plain"
            onClick={() => {
              if (window.confirm(c.outClearSure)) void account.signOut({ clear: true })
            }}
          >
            {c.outClear}
          </button>
          <button
            type="button"
            className="btn btn-plain"
            onClick={() => void account.signOut({ everywhere: true })}
          >
            {c.outAll}
          </button>
        </div>
      </section>

      <section className={card}>
        <h2 className={heading}>{c.data}</h2>
        <p className="mt-2 text-ink-soft">{c.dataBody}</p>
        <a href="/api/me/export" download className="btn btn-plain mt-4">
          {c.download}
        </a>
        <h2 className={`${heading} mt-8`}>{c.del}</h2>
        <p className="mt-2 text-ink-soft">{c.delBody}</p>
        <button type="button" className="btn btn-danger mt-4" onClick={() => void remove()}>
          {c.delButton}
        </button>
        {again && account.error && (
          <div className="mt-4" role="status">
            <p className="font-medium text-coral">
              {account.error === 'sign_in_again' ? c.delAgain : errorText(account.error, uiLang)}
            </p>
            {account.error === 'sign_in_again' && (
              <div className="mt-3">
                <GoogleButton uiLang={uiLang} onFail={onFail} />
                {blocked && <p className="mt-2 text-coral">{c.noGoogle}</p>}
              </div>
            )}
          </div>
        )}
      </section>
    </>
  )
}

function Progress({ dashboard, uiLang }: { dashboard: Dashboard; uiLang: UiLang }) {
  const c = TEXT[uiLang]
  const { recent } = dashboard
  if (dashboard.tests === 0) {
    return (
      <section className="desk-panel mt-6 p-5 sm:p-6">
        <p className="text-ink-soft">{c.empty}</p>
        <Link href="/practice" className="btn btn-main mt-4">
          {c.start}
        </Link>
      </section>
    )
  }
  const facts: [string, number, string][] = [
    [c.tests, dashboard.tests, ''],
    [c.best, dashboard.bestWpm, c.wpm],
    [c.average, dashboard.averageWpm, c.wpm],
    [c.accuracy, dashboard.averageAccuracy, '%'],
  ]
  return (
    <>
      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[0.875rem] border border-edge bg-edge sm:grid-cols-4">
        {facts.map(([label, value, unit]) => (
          <div key={label} className="bg-panel p-4">
            <dt className="text-ink-soft">{label}</dt>
            <dd className="mt-2 flex flex-wrap items-baseline gap-x-1.5 text-ink">
              <span className="big-number text-3xl">{value}</span>
              {unit && <span className="text-sm text-ink-soft">{unit}</span>}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-ink-soft">
        {c.time.replace('{t}', formatDuration(dashboard.seconds, uiLang))}
      </p>
      {recent.length > 2 && <SpeedLine recent={recent} uiLang={uiLang} />}
      <section className="desk-panel mt-6 p-5 sm:p-6">
        <h2 className="title text-xl text-ink">{c.history}</h2>
        <table className="mt-3 w-full text-left">
          <thead className="text-ink-soft">
            <tr>
              <th className="py-2 pr-3 font-normal">{c.date}</th>
              <th className="py-2 pr-3 font-normal">{c.test}</th>
              <th className="py-2 pr-3 text-right font-normal">{c.speed}</th>
              <th className="py-2 text-right font-normal">{c.right}</th>
            </tr>
          </thead>
          <tbody>
            {recent.slice(0, 10).map((r) => (
              <tr key={r.id} className="border-t border-edge">
                <td className="whitespace-nowrap py-2.5 pr-3 text-ink-soft">
                  {formatDayMonth(r.at, uiLang)}
                </td>
                <td className="py-2.5 pr-3 text-ink">{formatModeLabel(r.mode, uiLang)}</td>
                <td className="py-2.5 pr-3 text-right text-ink">{r.wpm}</td>
                <td className="py-2.5 text-right text-ink">{r.accuracy}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  )
}

/** Speed of each recent test, oldest on the left. */
function SpeedLine({ recent, uiLang }: { recent: Dashboard['recent']; uiLang: UiLang }) {
  const c = TEXT[uiLang]
  const runs = [...recent].reverse()
  const title = `${c.progress.replace('{n}', String(runs.length))}, ${c.wpm}`
  const w = 640
  const h = 170
  const left = 34
  const top = Math.max(20, Math.ceil(Math.max(...runs.map((r) => r.wpm)) / 20) * 20)
  const x = (i: number) => left + 10 + (i * (w - left - 24)) / (runs.length - 1)
  const y = (v: number) => h - 14 - (v / top) * (h - 28)
  return (
    <section className="desk-panel mt-6 p-5 sm:p-6">
      <h2 className="title text-xl text-ink">{title}</h2>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="mt-3 w-full text-ink-soft"
        role="img"
        aria-label={`${title}: ${runs.map((r) => r.wpm).join(', ')}`}
      >
        {[0, top / 2, top].map((v) => (
          <g key={v}>
            <line x1={left} x2={w - 8} y1={y(v)} y2={y(v)} stroke="var(--edge)" />
            <text x={left - 6} y={y(v) + 4} textAnchor="end" fontSize="13" fill="currentColor">
              {v}
            </text>
          </g>
        ))}
        <polyline
          points={runs.map((r, i) => `${x(i)},${y(r.wpm)}`).join(' ')}
          fill="none"
          stroke="var(--brand)"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        {runs.map((r, i) => (
          <circle key={r.id} cx={x(i)} cy={y(r.wpm)} r="3" fill="var(--ink)">
            <title>{`${formatDayMonth(r.at, uiLang)}: ${r.wpm}`}</title>
          </circle>
        ))}
      </svg>
    </section>
  )
}
