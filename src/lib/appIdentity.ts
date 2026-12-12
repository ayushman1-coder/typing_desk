import { sessionFromRequest } from './session'

export type IdentityStage = 'production' | 'preview'

/**
 * Signed-in person for API routes (Google session cookie).
 */
export type AppPerson = {
  verified: true
  kind: 'person'
  sub: string
  email: string
  emailVerified: boolean
  name: string
  picture: string
  provider: 'google'
  simulated: boolean
  stage: IdentityStage
}

export type AppIdentity =
  | AppPerson
  | { verified: false; reason: string }

function hostStage(request: Request): IdentityStage {
  const host =
    request.headers.get('x-forwarded-host')?.split(',')[0]?.trim() ||
    request.headers.get('host')?.trim() ||
    ''
  if (/preview/i.test(host) || process.env.VERCEL_ENV === 'preview') {
    return 'preview'
  }
  return 'production'
}

function unauthorized(message = 'Sign in required.'): Response {
  return Response.json(
    { error: 'unauthorized', message },
    { status: 401, headers: { 'cache-control': 'private, no-store' } },
  )
}

export async function getAppPerson(request: Request): Promise<AppIdentity> {
  const google = await sessionFromRequest(request)
  if (!google) {
    return { verified: false, reason: 'missing_session' }
  }
  return {
    verified: true,
    kind: 'person',
    sub: google.sub,
    email: google.email,
    emailVerified: true,
    name: google.name,
    picture: google.picture ?? '',
    provider: 'google',
    simulated: false,
    stage: hostStage(request),
  }
}

export async function requireAppPerson(
  request: Request,
): Promise<AppPerson | Response> {
  const identity = await getAppPerson(request)
  if (!identity.verified) return unauthorized()
  return identity
}
