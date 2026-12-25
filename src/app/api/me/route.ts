import { dashboard, deleteUser } from '../../../lib/account'
import { logEvent } from '../../../lib/cloudflare'
import { refuse } from '../../../lib/requestGuard'
import { route, signedInWithin } from '../../../lib/route'
import { clearCookie, SESSION, sessionCookie } from '../../../lib/session'

export const dynamic = 'force-dynamic'

export const GET = route('anyone', 'address', async ({ db, person }) => {
  if (!person) return Response.json({ signedIn: false })
  return Response.json({
    signedIn: true,
    name: person.name,
    email: person.email,
    admin: person.admin,
    dashboard: await dashboard(db, person.id),
  })
})

/** Deletes the account for good. A new Google sign-in must come first. */
export const DELETE = route('signedIn', 'address', async ({ db, person }) => {
  if (!signedInWithin(person, SESSION.recentForDelete)) {
    return refuse(403, 'sign_in_again', 'Sign in again, then delete the account.')
  }
  await deleteUser(db, person.id)
  logEvent('account_deleted', { user: person.id })
  return Response.json({ ok: true }, { headers: { 'set-cookie': clearCookie(sessionCookie()) } })
})
