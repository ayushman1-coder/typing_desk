/**
 * Simple in-memory sliding-window rate limiter for API routes.
 * Good enough for a single Node process (Cursor / Vercel-style one instance).
 */

type Bucket = { hits: number[] }

const buckets = new Map<string, Bucket>()

const MAX_KEYS = 5_000

function prune(now: number) {
  if (buckets.size < MAX_KEYS) return
  for (const [key, bucket] of buckets) {
    bucket.hits = bucket.hits.filter((t) => now - t < 60_000)
    if (bucket.hits.length === 0) buckets.delete(key)
  }
  if (buckets.size >= MAX_KEYS) {
    const oldest = buckets.keys().next().value
    if (oldest != null) buckets.delete(oldest)
  }
}

export type RateLimitResult = {
  ok: boolean
  remaining: number
  retryAfterSec: number
}

export function rateLimit(
  key: string,
  limit: number,
  windowMs = 60_000,
): RateLimitResult {
  const now = Date.now()
  prune(now)
  const bucket = buckets.get(key) ?? { hits: [] }
  bucket.hits = bucket.hits.filter((t) => now - t < windowMs)
  if (bucket.hits.length >= limit) {
    buckets.set(key, bucket)
    const oldest = bucket.hits[0] ?? now
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000))
    return { ok: false, remaining: 0, retryAfterSec }
  }
  bucket.hits.push(now)
  buckets.set(key, bucket)
  return {
    ok: true,
    remaining: Math.max(0, limit - bucket.hits.length),
    retryAfterSec: 0,
  }
}

/**
 * Platform-set client IP only. Do not prefer spoofable client headers such as
 * a lone X-Real-IP or the leftmost X-Forwarded-For hop — browsers can set those.
 * Prefer edge-injected headers, then the rightmost XFF hop (added by the proxy).
 */
export function clientKey(request: Request, suffix = ''): string {
  const platformIp =
    request.headers.get('cf-connecting-ip')?.trim() ||
    request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() ||
    ''
  const hops = (request.headers.get('x-forwarded-for') || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
  const edgeIp = hops.length > 0 ? hops[hops.length - 1] : ''
  const ip = platformIp || edgeIp || 'unknown'
  return `${ip}${suffix ? `:${suffix}` : ''}`
}

/** Rate-limit key for a signed-in account (preferred over IP alone). */
export function identityKey(sub: string, suffix = ''): string {
  return `sub:${sub}${suffix ? `:${suffix}` : ''}`
}

export function rateLimitResponse(retryAfterSec: number): Response {
  return Response.json(
    { error: 'rate_limited', message: 'Too many requests. Try again shortly.' },
    {
      status: 429,
      headers: {
        'cache-control': 'no-store',
        'retry-after': String(retryAfterSec),
      },
    },
  )
}
