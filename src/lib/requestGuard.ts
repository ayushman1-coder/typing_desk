/**
 * Guards for mutating API routes: same-origin, JSON size, content-type.
 */
import { SECURITY_HEADERS } from './securityHeaders'

const DEFAULT_MAX_BYTES = 64 * 1024 // 64 KiB

/** Preview hosts must not read or write the production account database. */
export function previewIsolationResponse(stage: string | undefined): Response | null {
  if (stage !== 'preview') return null
  return Response.json(
    {
      error: 'preview_isolated',
      message: 'Preview sessions cannot read or change production account data.',
    },
    { status: 403, headers: { 'cache-control': 'no-store' } },
  )
}

export function sameOriginOrFail(request: Request): Response | null {
  const method = request.method.toUpperCase()
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return null

  // Prefer Sec-Fetch-Site when the browser sends it (do not invent Origin≠Host
  // checks that break reverse proxies).
  const fetchSite = request.headers.get('sec-fetch-site')?.toLowerCase()
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
    return Response.json(
      { error: 'forbidden', message: 'Cross-site request blocked.' },
      { status: 403, headers: { 'cache-control': 'no-store' } },
    )
  }

  const host =
    request.headers.get('x-forwarded-host')?.split(',')[0]?.trim() ||
    request.headers.get('host')?.trim()
  if (!host) {
    return Response.json(
      { error: 'bad_request', message: 'Missing Host header.' },
      { status: 400, headers: { 'cache-control': 'no-store' } },
    )
  }

  const origin = request.headers.get('origin')
  if (origin) {
    try {
      const originHost = new URL(origin).host
      if (originHost !== host) {
        return Response.json(
          { error: 'forbidden', message: 'Cross-origin request blocked.' },
          { status: 403, headers: { 'cache-control': 'no-store' } },
        )
      }
      return null
    } catch {
      return Response.json(
        { error: 'forbidden', message: 'Invalid Origin.' },
        { status: 403, headers: { 'cache-control': 'no-store' } },
      )
    }
  }

  // Some same-site fetches omit Origin; fall back to Referer.
  const referer = request.headers.get('referer')
  if (referer) {
    try {
      if (new URL(referer).host !== host) {
        return Response.json(
          { error: 'forbidden', message: 'Cross-site referer blocked.' },
          { status: 403, headers: { 'cache-control': 'no-store' } },
        )
      }
      return null
    } catch {
      return Response.json(
        { error: 'forbidden', message: 'Invalid Referer.' },
        { status: 403, headers: { 'cache-control': 'no-store' } },
      )
    }
  }

  // No Origin/Referer on a mutating request — reject to reduce CSRF risk.
  return Response.json(
    { error: 'forbidden', message: 'Origin required for this request.' },
    { status: 403, headers: { 'cache-control': 'no-store' } },
  )
}

/** Stops reading as soon as the limit is passed. Returns null when the body is too large. */
async function readLimited(request: Request, maxBytes: number): Promise<string | null> {
  if (Number(request.headers.get('content-length')) > maxBytes) return null
  if (!request.body) return ''
  const reader = request.body.getReader()
  const decoder = new TextDecoder()
  let size = 0
  let text = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return text + decoder.decode()
    size += value.byteLength
    if (size > maxBytes) {
      await reader.cancel()
      return null
    }
    text += decoder.decode(value, { stream: true })
  }
}

export async function readJsonBody<T = unknown>(
  request: Request,
  maxBytes = DEFAULT_MAX_BYTES,
): Promise<{ ok: true; data: T } | { ok: false; response: Response }> {
  const contentType = request.headers.get('content-type') || ''
  if (contentType && !contentType.toLowerCase().includes('application/json')) {
    return {
      ok: false,
      response: Response.json(
        { error: 'unsupported_media_type', message: 'Expected application/json.' },
        { status: 415, headers: { 'cache-control': 'no-store' } },
      ),
    }
  }

  const raw = await readLimited(request, maxBytes)
  if (raw == null) {
    return {
      ok: false,
      response: Response.json(
        { error: 'payload_too_large', message: 'Request body is too large.' },
        { status: 413, headers: { 'cache-control': 'no-store' } },
      ),
    }
  }

  if (!raw.trim()) {
    return { ok: true, data: {} as T }
  }

  try {
    const data: unknown = JSON.parse(raw)
    if (typeof data !== 'object' || data === null || Array.isArray(data)) throw new Error('not an object')
    return { ok: true, data: data as T }
  } catch {
    return {
      ok: false,
      response: Response.json(
        { error: 'bad_json', message: 'Body must be a JSON object.' },
        { status: 400, headers: { 'cache-control': 'no-store' } },
      ),
    }
  }
}

export function withSecurityHeaders(
  response: Response,
  extra?: Record<string, string>,
): Response {
  const headers = new Headers(response.headers)
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(key)) headers.set(key, value)
  }
  if (extra) {
    for (const [key, value] of Object.entries(extra)) headers.set(key, value)
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}
