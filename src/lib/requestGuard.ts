/**
 * Checks before a request reaches anyone's data: address, origin, JSON size and type.
 */
import { SECURITY_HEADERS } from './securityHeaders'
import { SITE } from './site'

const DEFAULT_MAX_BYTES = 64 * 1024 // 64 KiB

/** A refusal in the one shape the browser code expects. */
export function refuse(status: number, error: string, message: string): Response {
  return Response.json({ error, message }, { status })
}

const LOCAL = new Set(['localhost', '127.0.0.1', '[::1]'])

/**
 * Accounts work only at the site's own address (SITE_URL) and on a developer's computer.
 * A test copy at another address must not read or change people's data.
 */
export function knownHost(request: Request): boolean {
  const host = request.headers.get('host')?.trim().toLowerCase()
  if (!host) return false
  return host === new URL(SITE.url).host || LOCAL.has(host.replace(/:\d+$/, ''))
}

/** Changes must come from a page of this site. Another site cannot send them for a visitor. */
export function sameOriginOrFail(request: Request): Response | null {
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method.toUpperCase())) return null
  const refused = refuse(403, 'forbidden', 'Request blocked.')

  const fetchSite = request.headers.get('sec-fetch-site')?.toLowerCase()
  if (fetchSite && fetchSite !== 'same-origin') return refused

  // Every browser sends Origin with these methods, so a request without it is refused.
  const origin = request.headers.get('origin')
  const host = request.headers.get('host')?.trim().toLowerCase()
  if (!origin || !host) return refused
  try {
    return new URL(origin).host === host ? null : refused
  } catch {
    return refused
  }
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
