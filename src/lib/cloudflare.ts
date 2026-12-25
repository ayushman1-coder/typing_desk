import { getCloudflareContext } from '@opennextjs/cloudflare'

function context() {
  try {
    return getCloudflareContext()
  } catch {
    // Outside Cloudflare, for example under `next start`.
    return null
  }
}

/** The database, limits and email that wrangler.jsonc connects. Empty outside Cloudflare. */
export function bindings(): Partial<CloudflareEnv> {
  return context()?.env ?? {}
}

/** Finishes work after the reply is sent, so that the visitor does not wait for it. */
export async function afterReply(work: Promise<unknown>): Promise<void> {
  const safe = work.catch((error: unknown) => logEvent('background_failed', { error: errorName(error) }))
  const ctx = context()?.ctx
  if (ctx) ctx.waitUntil(safe)
  else await safe
}

/** One line of JSON for the Cloudflare log. Pass codes and ids, never personal data or tokens. */
export function logEvent(event: string, fields: Record<string, string | number | boolean> = {}): void {
  console.log(JSON.stringify({ event, ...fields }))
}

/** A short reason for the log. Database errors can quote values, so only the code is kept. */
export function errorName(error: unknown): string {
  if (!(error instanceof Error)) return 'unknown'
  const code = (error as { code?: unknown }).code
  if (typeof code === 'string') return code.slice(0, 60)
  return /^(D1_[A-Z_]+|[A-Z_]{4,})\b/.exec(error.message)?.[0] ?? error.name
}
