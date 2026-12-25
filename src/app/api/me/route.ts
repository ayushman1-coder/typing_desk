import { accountRoute } from '../../../lib/accountRoute'
import {
  accountSummary,
  cloudCopy,
  deleteUserData,
  getProfile,
} from '../../../lib/account'
import { getAppPerson, requireAppPerson } from '../../../lib/appIdentity'
import {
  clientKey,
  identityKey,
  rateLimit,
  rateLimitResponse,
} from '../../../lib/rateLimit'
import {
  previewIsolationResponse,
  sameOriginOrFail,
  withSecurityHeaders,
} from '../../../lib/requestGuard'

export const dynamic = 'force-dynamic'

async function readAccount(request: Request) {
  const ipLimited = rateLimit(clientKey(request, 'me-get'), 60)
  if (!ipLimited.ok) return rateLimitResponse(ipLimited.retryAfterSec)

  const identity = await getAppPerson(request)
  if (!identity.verified) {
    return withSecurityHeaders(
      Response.json(
        { signedIn: false, reason: identity.reason },
        { headers: { 'cache-control': 'private, no-store' } },
      ),
    )
  }

  const subLimited = rateLimit(identityKey(identity.sub, 'me-get'), 60)
  if (!subLimited.ok) return rateLimitResponse(subLimited.retryAfterSec)

  const preview = previewIsolationResponse(identity.stage)
  if (preview) return withSecurityHeaders(preview)

  const stored = await getProfile(identity.sub)
  if (!stored) {
    return withSecurityHeaders(
      Response.json(
        {
          signedIn: true,
          stage: identity.stage,
          provider: identity.provider,
          viewer: {
            sub: identity.sub,
            email: identity.email,
            emailVerified: identity.emailVerified,
            name: identity.name,
            picture: identity.picture,
          },
          profile: null,
          summary: {
            sessionCount: 0,
            bestNetWpm: 0,
            avgNetWpm: 0,
            avgAccuracy: 0,
          },
          sessions: [],
          keyStats: {},
        },
        { headers: { 'cache-control': 'private, no-store' } },
      ),
    )
  }
  const summary = await accountSummary(identity.sub)
  const cloud = await cloudCopy(identity.sub)
  return withSecurityHeaders(
    Response.json(
      {
        signedIn: true,
        stage: identity.stage,
        provider: identity.provider,
        viewer: {
          sub: identity.sub,
          email: identity.email,
          emailVerified: identity.emailVerified,
          name: identity.name,
          picture: identity.picture,
        },
        profile: {
          name: stored.name || identity.name || '',
          phone: stored.phone,
          createdAt: stored.created_at,
          updatedAt: stored.updated_at,
        },
        summary,
        sessions: cloud.sessions,
        keyStats: cloud.keyStats,
      },
      { headers: { 'cache-control': 'private, no-store' } },
    ),
  )
}

/** Delete this signed-in user's cloud profile, sessions, and key stats. */
async function deleteAccount(request: Request) {
  const originFail = sameOriginOrFail(request)
  if (originFail) return withSecurityHeaders(originFail)

  const identity = await requireAppPerson(request)
  if (identity instanceof Response) return withSecurityHeaders(identity)

  const limited = rateLimit(identityKey(identity.sub, 'me-delete'), 5)
  if (!limited.ok) return rateLimitResponse(limited.retryAfterSec)
  const preview = previewIsolationResponse(identity.stage)
  if (preview) return withSecurityHeaders(preview)

  const result = await deleteUserData(identity.sub)
  return withSecurityHeaders(
    Response.json(
      { ok: true, ...result },
      { headers: { 'cache-control': 'private, no-store' } },
    ),
  )
}

export const GET = accountRoute(readAccount)
export const DELETE = accountRoute(deleteAccount)
