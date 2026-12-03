import { upsertProfile } from '../../../../lib/account'
import {
  googleSignInConfigured,
  googleUserSub,
  verifyGoogleIdToken,
} from '../../../../lib/googleToken'
import {
  clientKey,
  identityKey,
  rateLimit,
  rateLimitResponse,
} from '../../../../lib/rateLimit'
import {
  readJsonBody,
  sameOriginOrFail,
  withSecurityHeaders,
} from '../../../../lib/requestGuard'
import {
  createSessionToken,
  serializeSessionCookie,
  sessionConfigured,
} from '../../../../lib/session'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const originFail = sameOriginOrFail(request)
  if (originFail) return withSecurityHeaders(originFail)

  if (!googleSignInConfigured() || !sessionConfigured()) {
    return withSecurityHeaders(
      Response.json(
        {
          error: 'not_configured',
          message:
            'Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID and AUTH_SECRET.',
        },
        { status: 503 },
      ),
    )
  }

  const ipLimited = rateLimit(clientKey(request, 'auth-google'), 20)
  if (!ipLimited.ok) return rateLimitResponse(ipLimited.retryAfterSec)

  const parsed = await readJsonBody<{ credential?: unknown }>(request, 20 * 1024)
  if (!parsed.ok) return withSecurityHeaders(parsed.response)

  const credential =
    typeof parsed.data.credential === 'string' ? parsed.data.credential : ''
  const google = await verifyGoogleIdToken(credential)
  if (!google) {
    return withSecurityHeaders(
      Response.json(
        { error: 'invalid_token', message: 'Google sign-in could not be verified.' },
        { status: 401 },
      ),
    )
  }

  const sub = googleUserSub(google.sub)
  const subLimited = rateLimit(identityKey(sub, 'auth-google'), 10)
  if (!subLimited.ok) return rateLimitResponse(subLimited.retryAfterSec)

  const profile = await upsertProfile({
    sub,
    email: google.email,
    name: google.name,
  })

  const token = await createSessionToken({
    sub,
    email: google.email,
    name: google.name || profile.name,
    picture: google.picture,
    provider: 'google',
  })
  if (!token) {
    return withSecurityHeaders(
      Response.json(
        { error: 'session_failed', message: 'Could not create a signed session.' },
        { status: 500 },
      ),
    )
  }

  return withSecurityHeaders(
    Response.json(
      {
        ok: true,
        signedIn: true,
        provider: 'google',
        viewer: {
          sub,
          email: google.email,
          emailVerified: true,
          name: google.name || profile.name,
          picture: google.picture,
        },
        profile: {
          name: profile.name,
          phone: profile.phone,
          email: profile.email,
        },
      },
      {
        headers: {
          'cache-control': 'private, no-store',
          'set-cookie': serializeSessionCookie(token),
        },
      },
    ),
  )
}
