import { takeLogin, userForGoogle } from '../../../../lib/account'
import { afterReply, logEvent } from '../../../../lib/cloudflare'
import { googleClientId, verifyGoogleIdToken } from '../../../../lib/googleToken'
import { tidy } from '../../../../lib/housekeeping'
import { readJsonBody, refuse } from '../../../../lib/requestGuard'
import { route } from '../../../../lib/route'
import {
  clearCookie,
  createSession,
  loginCookie,
  readCookie,
  SESSION,
  sessionCookie,
  setCookie,
} from '../../../../lib/session'

export const dynamic = 'force-dynamic'

export const POST = route('anyone', 'signIn', async ({ request, db }) => {
  if (!googleClientId()) return refuse(503, 'unavailable', 'Sign-in is not open yet.')
  const body = await readJsonBody<{ credential?: unknown; agreed?: unknown }>(request, 20 * 1024)
  if (!body.ok) return body.response
  if (body.data.agreed !== true) return refuse(400, 'agree_first', 'Agree to the terms first.')

  const credential = typeof body.data.credential === 'string' ? body.data.credential : ''
  const google = await verifyGoogleIdToken(credential, readCookie(request, loginCookie()) ?? '')
  if (!google || !(await takeLogin(db, credential, google.expiresAt))) {
    logEvent('sign_in_refused')
    return refuse(401, 'google_failed', 'Google sign-in could not be checked. Try again.')
  }

  const user = await userForGoogle(db, google)
  if (!user.active) {
    logEvent('sign_in_suspended', { user: user.id })
    return refuse(403, 'suspended', 'This account is suspended.')
  }
  const token = await createSession(db, user.id, readCookie(request, sessionCookie()))
  logEvent('signed_in', { user: user.id })
  await afterReply(tidy(db))

  const headers = new Headers()
  headers.append('set-cookie', setCookie(sessionCookie(), token, SESSION.maxAge))
  headers.append('set-cookie', clearCookie(loginCookie()))
  return Response.json({ ok: true }, { headers })
})
