'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useUiLang } from '../hooks/useUiLang'
import { api, errorText, type ApiError } from '../lib/api'
import type { Category } from '../lib/feedback'
import { t, type UiLang } from '../lib/i18n'
import { SITE } from '../lib/site'
import { InfoPage } from './InfoPage'

const MAX = 2000
const MIN = 10

const TEXT = {
  en: {
    lead: 'Something not working, or an idea for the site? Tell us here. You do not need an account.',
    kind: 'What is it about?',
    kinds: {
      bug: 'Something is broken',
      typing_test: 'A typing test or its marks',
      login: 'Signing in',
      performance: 'Slow or stuck',
      feature: 'An idea',
      general: 'Something else',
    },
    message: 'Your message',
    hint: 'Say what you did and what happened. For a test, name the exam and the language.',
    left: '{n} letters left',
    short: 'Write at least 10 letters.',
    email: 'Your email (optional)',
    emailHint: 'Only so that we can answer you. We remove it 90 days after the report is closed.',
    send: 'Send',
    sending: 'Sending…',
    thanks: 'Thank you. We have your message.',
    reference: 'Your report number:',
    keep: 'Keep this number if you want to ask about it later.',
    another: 'Send another message',
    closed: 'This form is not open yet. Until then, please use GitHub.',
    github: 'Report on GitHub',
    privacy: 'What we do with your message:',
  },
  hi: {
    lead: 'कुछ ठीक से नहीं चल रहा, या साइट के लिए कोई सुझाव है? यहाँ बताएँ। खाते की ज़रूरत नहीं है।',
    kind: 'किस बारे में है?',
    kinds: {
      bug: 'कुछ ठीक से नहीं चल रहा',
      typing_test: 'टाइपिंग टेस्ट या उसके अंक',
      login: 'साइन इन',
      performance: 'धीमा चलना या अटकना',
      feature: 'कोई सुझाव',
      general: 'कुछ और',
    },
    message: 'आपका संदेश',
    hint: 'आपने क्या किया और क्या हुआ, यह लिखें। टेस्ट के बारे में है तो परीक्षा और भाषा का नाम भी लिखें।',
    left: '{n} अक्षर और लिख सकते हैं',
    short: 'कम से कम 10 अक्षर लिखें।',
    email: 'आपका ईमेल (ज़रूरी नहीं)',
    emailHint: 'सिर्फ़ इसलिए कि हम आपको जवाब दे सकें। मामला बंद होने के 90 दिन बाद हम इसे हटा देते हैं।',
    send: 'भेजें',
    sending: 'भेजा जा रहा है…',
    thanks: 'धन्यवाद। आपका संदेश मिल गया।',
    reference: 'आपका संदेश नंबर:',
    keep: 'बाद में इसके बारे में पूछना हो तो यह नंबर संभालकर रखें।',
    another: 'एक और संदेश भेजें',
    closed: 'यह फ़ॉर्म अभी शुरू नहीं हुआ है। तब तक GitHub पर लिखें।',
    github: 'GitHub पर बताएँ',
    privacy: 'आपके संदेश का हम क्या करते हैं:',
  },
} satisfies Record<UiLang, unknown>

type Config = { feedback: boolean; turnstileKey: string }

export function FeedbackBody() {
  const [uiLang, setUiLang] = useUiLang()
  const c = TEXT[uiLang]
  const [config, setConfig] = useState<Config | null>(null)
  const [id, setId] = useState('')

  useEffect(() => {
    void api<Config>('/api/auth/config').then((reply) =>
      setConfig(reply.ok ? reply.data : { feedback: false, turnstileKey: '' }),
    )
  }, [])

  return (
    <InfoPage uiLang={uiLang} onLang={setUiLang} title={t(uiLang).feedback} lead={c.lead}>
      {id ? (
        <section className="desk-panel mt-8 max-w-2xl p-5 sm:p-6" role="status">
          <h2 className="title text-xl text-ink">{c.thanks}</h2>
          <p className="mt-3 text-ink-soft">
            {c.reference} <strong className="font-mono font-medium text-ink">{id}</strong>
          </p>
          <p className="mt-1 text-ink-soft">{c.keep}</p>
          <button type="button" className="btn btn-plain mt-5" onClick={() => setId('')}>
            {c.another}
          </button>
        </section>
      ) : config?.feedback ? (
        <ReportForm uiLang={uiLang} turnstileKey={config.turnstileKey} onSent={setId} />
      ) : (
        config && (
          <section className="desk-panel mt-8 max-w-2xl p-5 sm:p-6">
            <p className="text-ink-soft">{c.closed}</p>
            <a
              href={SITE.issuesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-main mt-4"
            >
              {c.github}
            </a>
          </section>
        )
      )}
      <p className="mt-6 text-ink-soft">
        {c.privacy}{' '}
        <Link href="/privacy" className="link">
          {t(uiLang).privacy}
        </Link>
      </p>
    </InfoPage>
  )
}

function ReportForm({
  uiLang,
  turnstileKey,
  onSent,
}: {
  uiLang: UiLang
  turnstileKey: string
  onSent: (id: string) => void
}) {
  const c = TEXT[uiLang]
  const [category, setCategory] = useState<Category>('bug')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<ApiError | 'short' | null>(null)
  const [turnstile, setTurnstile] = useState('')
  const [attempt, setAttempt] = useState(0)

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (message.trim().length < MIN) {
      setError('short')
      return
    }
    const form = new FormData(event.currentTarget)
    setSending(true)
    setError(null)
    const reply = await api<{ id: string }>('/api/feedback', 'POST', {
      category,
      description: message,
      email: form.get('email'),
      website: form.get('website'),
      turnstile,
    })
    setSending(false)
    if (reply.ok) {
      onSent(reply.data.id)
      return
    }
    setError(reply.error)
    // A security check can be used once, so a new try needs a new one.
    setTurnstile('')
    setAttempt((n) => n + 1)
  }

  return (
    <form onSubmit={(e) => void send(e)} className="mt-8 max-w-2xl space-y-6">
      <fieldset>
        <legend className="font-medium text-ink">{c.kind}</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {(Object.keys(c.kinds) as Category[]).map((kind) => (
            <button
              key={kind}
              type="button"
              className="chip"
              aria-pressed={category === kind}
              onClick={() => setCategory(kind)}
            >
              {c.kinds[kind]}
            </button>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="message" className="font-medium text-ink">
          {c.message}
        </label>
        <p id="message-hint" className="mt-1 text-ink-soft">
          {c.hint}
        </p>
        <textarea
          id="message"
          className="field mt-2 min-h-40 w-full py-2.5"
          required
          maxLength={MAX}
          aria-describedby="message-hint"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <p className="text-right text-sm text-ink-soft">
          {c.left.replace('{n}', String(MAX - message.length))}
        </p>
      </div>
      <div>
        <label htmlFor="email" className="font-medium text-ink">
          {c.email}
        </label>
        <p id="email-hint" className="mt-1 text-ink-soft">
          {c.emailHint}
        </p>
        <input
          id="email"
          name="email"
          type="email"
          maxLength={254}
          autoComplete="email"
          aria-describedby="email-hint"
          className="field mt-2 w-full"
        />
      </div>
      {/* Hidden from people. Programs that fill in every field are caught by it. */}
      <div className="hidden" aria-hidden="true">
        <input name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>
      {turnstileKey && (
        <Turnstile key={attempt} siteKey={turnstileKey} uiLang={uiLang} onToken={setTurnstile} />
      )}
      <div>
        <button
          type="submit"
          className="btn btn-main"
          disabled={sending || (turnstileKey !== '' && turnstile === '')}
        >
          {sending ? c.sending : c.send}
        </button>
        {error && (
          <p className="mt-3 font-medium text-coral" role="alert">
            {error === 'short' ? c.short : errorText(error, uiLang)}
          </p>
        )}
      </div>
    </form>
  )
}

type TurnstileApi = {
  render: (host: HTMLElement, options: Record<string, unknown>) => string
  remove: (id: string) => void
}

const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

/** Cloudflare's check that a person is sending the form. The server asks Cloudflare again. */
function Turnstile({
  siteKey,
  uiLang,
  onToken,
}: {
  siteKey: string
  uiLang: UiLang
  onToken: (token: string) => void
}) {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let widget = ''
    const get = () => (window as unknown as { turnstile?: TurnstileApi }).turnstile
    const draw = () => {
      const turnstile = get()
      if (!turnstile || !host.current || widget) return
      widget = turnstile.render(host.current, {
        sitekey: siteKey,
        action: 'feedback',
        language: uiLang,
        callback: onToken,
        'expired-callback': () => onToken(''),
        'error-callback': () => onToken(''),
      })
    }
    let script = document.querySelector<HTMLScriptElement>(`script[src="${TURNSTILE_SCRIPT}"]`)
    if (!script) {
      script = document.createElement('script')
      script.src = TURNSTILE_SCRIPT
      script.async = true
      document.head.append(script)
    }
    script.addEventListener('load', draw)
    draw()
    return () => {
      script.removeEventListener('load', draw)
      if (widget) get()?.remove(widget)
    }
  }, [onToken, siteKey, uiLang])

  return <div ref={host} className="min-h-16" />
}
