import { errorName, logEvent } from './cloudflare'
import { SITE } from './site'

const CHECK_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'
export const TURNSTILE_ACTION = 'feedback'

const secret = () => process.env.TURNSTILE_SECRET_KEY?.trim() ?? ''

/** The public key for the form. Empty until both keys are set, and then no check is shown. */
export function turnstileSiteKey(): string {
  return secret() ? (process.env.TURNSTILE_SITE_KEY?.trim() ?? '') : ''
}

/** Asks Cloudflare whether the visitor passed. The widget in the page proves nothing by itself. */
export async function passedTurnstile(token: unknown): Promise<boolean> {
  if (!turnstileSiteKey()) return true
  if (typeof token !== 'string' || token === '' || token.length > 2048) return false
  try {
    const reply = await fetch(CHECK_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ secret: secret(), response: token }),
      signal: AbortSignal.timeout(8000),
    })
    const result = (await reply.json()) as { success?: boolean; hostname?: string; action?: string }
    if (result.success !== true) return false
    // Cloudflare's test keys answer with an example address, so this check is for the live site.
    if (secret().startsWith('1x0000')) return true
    return result.hostname === new URL(SITE.url).hostname && result.action === TURNSTILE_ACTION
  } catch (error) {
    logEvent('turnstile_failed', { error: errorName(error) })
    return false
  }
}
