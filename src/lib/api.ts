import type { UiLang } from './i18n'

/** What can go wrong when a page asks the server, in words for the visitor. */
const ERRORS = {
  en: {
    network: 'No connection. Check your internet and try again.',
    unavailable: 'This is not working right now. Try again in a moment.',
    too_many: 'Too many tries. Wait a minute, then try again.',
    day_full: 'We have received too many reports today. Please try again tomorrow.',
    sign_in: 'Sign in first.',
    sign_in_again: 'Sign in again first. This keeps your account safe.',
    google_failed: 'Google sign-in did not finish. Try again.',
    agree_first: 'Tick the box first.',
    suspended: 'This account is suspended. Send us a message from the Feedback page.',
    bad_name: 'Write a name of 1 to 80 letters.',
    bad_report: 'Check the form and try again.',
    not_human: 'The security check did not finish. Try again.',
  },
  hi: {
    network: 'इंटरनेट नहीं चल रहा। कनेक्शन देखकर फिर कोशिश करें।',
    unavailable: 'यह अभी काम नहीं कर रहा। थोड़ी देर में फिर कोशिश करें।',
    too_many: 'बहुत बार कोशिश हुई। एक मिनट रुककर फिर कोशिश करें।',
    day_full: 'आज बहुत सारे संदेश आ चुके हैं। कृपया कल फिर कोशिश करें।',
    sign_in: 'पहले साइन इन करें।',
    sign_in_again: 'पहले दोबारा साइन इन करें। इससे आपका खाता सुरक्षित रहता है।',
    google_failed: 'Google साइन-इन पूरा नहीं हुआ। फिर कोशिश करें।',
    agree_first: 'पहले बॉक्स पर निशान लगाएँ।',
    suspended: 'यह खाता रोका गया है। सुझाव पेज से हमें संदेश भेजें।',
    bad_name: '1 से 80 अक्षरों का नाम लिखें।',
    bad_report: 'फ़ॉर्म देखकर फिर कोशिश करें।',
    not_human: 'सुरक्षा जाँच पूरी नहीं हुई। फिर कोशिश करें।',
  },
} satisfies Record<UiLang, Record<string, string>>

export type ApiError = keyof (typeof ERRORS)['en']

export const errorText = (error: ApiError, lang: UiLang) => ERRORS[lang][error]

export type Reply<T> = { ok: true; data: T } | { ok: false; error: ApiError }

/** Asks this site's own server. Never throws. */
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<Reply<T>> {
  try {
    const response = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: method === 'GET' ? undefined : { 'content-type': 'application/json' },
      body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
    })
    const data = (await response.json().catch(() => ({}))) as T & { error?: string }
    if (response.ok) return { ok: true, data }
    const code = data.error ?? ''
    return { ok: false, error: code in ERRORS.en ? (code as ApiError) : 'unavailable' }
  } catch {
    return { ok: false, error: 'network' }
  }
}
