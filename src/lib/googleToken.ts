import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose'

/** Google's public keys. jose downloads them when needed and keeps them for a while. */
const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))

export type GooglePerson = { sub: string; email: string; name: string; expiresAt: number }

export function googleClientId(): string {
  return process.env.GOOGLE_CLIENT_ID?.trim() ?? ''
}

/**
 * Checks a Google ID token: signature, issuer, audience, expiry, age, nonce and verified email.
 * The nonce ties the token to the browser that asked for it.
 */
export async function verifyGoogleIdToken(
  credential: string,
  nonce: string,
  keys: JWTVerifyGetKey = googleKeys,
): Promise<GooglePerson | null> {
  const audience = googleClientId()
  if (!audience || !nonce || !credential || credential.length > 16_000) return null
  try {
    const { payload } = await jwtVerify(credential, keys, {
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience,
      algorithms: ['RS256'],
      requiredClaims: ['sub', 'exp', 'iat', 'nonce'],
      maxTokenAge: '10 minutes',
      clockTolerance: 60,
    })
    const { sub, email, name, azp, exp } = payload
    if (payload.nonce !== nonce || payload.email_verified !== true) return null
    if (azp != null && azp !== audience) return null
    if (typeof sub !== 'string' || sub === '' || typeof email !== 'string') return null
    return {
      sub,
      email: email.slice(0, 254),
      name: typeof name === 'string' ? name.replace(/\p{Cc}/gu, '').trim().slice(0, 80) : '',
      expiresAt: (exp ?? 0) * 1000,
    }
  } catch {
    return null
  }
}
