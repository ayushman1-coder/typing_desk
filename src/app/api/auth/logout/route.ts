import { logEvent } from '../../../../lib/cloudflare'
import { readJsonBody } from '../../../../lib/requestGuard'
import { route } from '../../../../lib/route'
import { clearCookie, endSession, readCookie, sessionCookie } from '../../../../lib/session'

export const dynamic = 'force-dynamic'

/** Ends the session in the database too, so a copied cookie stops working. */
export const POST = route('anyone', 'address', async ({ request, db, person }) => {
  const body = await readJsonBody<{ everywhere?: unknown }>(request, 1024)
  if (!body.ok) return body.response
  const everywhere = body.data.everywhere === true
  await endSession(db, readCookie(request, sessionCookie()), everywhere)
  if (person) logEvent('signed_out', { user: person.id, everywhere })
  return Response.json({ ok: true }, { headers: { 'set-cookie': clearCookie(sessionCookie()) } })
})
