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
 * Prefer platform-set client IP headers. Never trust the first X-Forwarded-For
 * hop alone — browsers can set that. Use the rightmost hop (added by the edge)
 * or dedicated proxy headers when present.
 */
export function clientKey(request: Request, suffix = ''): string {
  const realIp = request.headers.get('x-real-ip')?.trim()
  const vercel =
    request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('cf-connecting-ip')?.trim()
  const hops = (request.headers.get('x-forwarded-for') || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
  const edgeIp = hops.length > 0 ? hops[hops.length - 1] : ''
  const ip = realIp || vercel || edgeIp || 'unknown'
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
