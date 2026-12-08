import { ensureGuest } from './queries'

export function json(data: unknown, status = 200, extraHeaders?: HeadersInit) {
  return Response.json(data, {
    status,
    headers: {
      'cache-control': 'private, no-store',
      ...extraHeaders,
    },
  })
}

export function badRequest(message: string) {
  return json({ error: message }, 400)
}

export function notFound(message = 'not_found') {
  return json({ error: message }, 404)
}

export function guestIdFrom(request: Request, bodyGuestId?: unknown): string {
  const header = request.headers.get('x-guest-id')?.trim()
  if (header) return header
  if (typeof bodyGuestId === 'string' && bodyGuestId.trim()) return bodyGuestId.trim()
  const url = new URL(request.url)
  const q = url.searchParams.get('guestId')?.trim()
  return q || ''
}

export async function requireGuest(
  request: Request,
  bodyGuestId?: unknown,
): Promise<string | Response> {
  const id = guestIdFrom(request, bodyGuestId)
  if (!id) return badRequest('guest_id_required')
  await ensureGuest(id)
  return id
}
