import { bindings } from './cloudflare'

/**
 * A whole coaching centre can share one internet address, so the limits by address are wide
 * and the tight one counts the signed-in person. The same numbers are in wrangler.jsonc.
 */
export type LimitName = 'address' | 'person' | 'signIn' | 'feedback'

const PER_MINUTE: Record<LimitName, number> = { address: 600, person: 60, signIn: 60, feedback: 5 }
const BINDING = {
  address: 'LIMIT_ADDRESS',
  person: 'LIMIT_PERSON',
  signIn: 'LIMIT_SIGN_IN',
  feedback: 'LIMIT_FEEDBACK',
} as const

/** Used only where Cloudflare's own counter is missing. It counts per server instance. */
const recent = new Map<string, number[]>()

function overLocalLimit(key: string, limit: number): boolean {
  const now = Date.now()
  if (recent.size > 5_000) recent.clear()
  const hits = (recent.get(key) ?? []).filter((t) => now - t < 60_000)
  if (hits.length < limit) hits.push(now)
  else return true
  recent.set(key, hits)
  return false
}

/** True when this visitor or account has asked too often in the last minute. */
export async function overLimit(name: LimitName, who: string): Promise<boolean> {
  const counter = bindings()[BINDING[name]]
  const key = `${name}:${who}`
  if (!counter) return overLocalLimit(key, PER_MINUTE[name])
  return !(await counter.limit({ key })).success
}

/**
 * The visitor's address as Cloudflare saw it. A browser can invent other headers.
 * It is used only for counting, and is never saved.
 */
export function visitorKey(request: Request): string {
  return request.headers.get('cf-connecting-ip')?.trim() || 'unknown'
}
