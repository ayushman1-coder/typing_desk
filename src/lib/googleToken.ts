import { createRemoteJWKSet, jwtVerify } from 'jose'

const GOOGLE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/oauth2/v3/certs'),
)

export type GoogleIdClaims = {
  sub: string
  email: string
  emailVerified: boolean
  name: string
  picture: string
}

export function googleClientId(): string {
  return process.env.GOOGLE_CLIENT_ID?.trim() ?? ''
}

export function googleSignInConfigured(): boolean {
  return Boolean(googleClientId())
}

/**
 * Verify a Google Identity Services ID token (credential JWT).
 * Checks signature, issuer, audience, expiry, and email_verified.
 */
export async function verifyGoogleIdToken(
  credential: string,
): Promise<GoogleIdClaims | null> {
  const audience = googleClientId()
  if (!audience) return null
  if (!credential || credential.length > 16_000) return null

  try {
    const { payload } = await jwtVerify(credential, GOOGLE_JWKS, {
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience,
      algorithms: ['RS256'],
      clockTolerance: 60,
    })

    const sub = typeof payload.sub === 'string' ? payload.sub : ''
    const email = typeof payload.email === 'string' ? payload.email : ''
    if (!sub || !email) return null
    if (payload.email_verified !== true) return null

    return {
      sub,
      email,
      emailVerified: true,
      name: typeof payload.name === 'string' ? payload.name : '',
      picture: typeof payload.picture === 'string' ? payload.picture : '',
    }
  } catch {
    return null
  }
}

/** Stable DB key for a Google account. */
export function googleUserSub(googleSub: string): string {
  return `google:${googleSub}`
}
