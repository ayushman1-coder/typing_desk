import { SignJWT, jwtVerify } from 'jose'

export const SESSION_COOKIE = 'td_session'
const SESSION_DAYS = 30

export type SessionClaims = {
  sub: string
  email: string
  name: string
  picture?: string
  provider: 'google'
}

function secretKey(): Uint8Array | null {
  const raw = process.env.AUTH_SECRET?.trim()
  if (!raw || raw.length < 32) return null
  return new TextEncoder().encode(raw)
}

export function sessionConfigured(): boolean {
  return Boolean(secretKey())
}

export async function createSessionToken(
  claims: SessionClaims,
): Promise<string | null> {
  const key = secretKey()
  if (!key) return null
  return new SignJWT({
    email: claims.email,
    name: claims.name,
    picture: claims.picture ?? '',
    provider: claims.provider,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(key)
}

export async function readSessionToken(
  token: string,
): Promise<SessionClaims | null> {
  const key = secretKey()
  if (!key) return null
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ['HS256'],
    })
    const sub = typeof payload.sub === 'string' ? payload.sub : ''
    if (!sub.startsWith('google:')) return null
    if (payload.provider !== 'google') return null
    return {
      sub,
      email: typeof payload.email === 'string' ? payload.email : '',
      name: typeof payload.name === 'string' ? payload.name : '',
      picture: typeof payload.picture === 'string' ? payload.picture : '',
      provider: 'google',
    }
  } catch {
    return null
  }
}

export function sessionCookieOptions(maxAgeSec = SESSION_DAYS * 24 * 60 * 60) {
  const secure = process.env.NODE_ENV === 'production'
  return {
    httpOnly: true,
    secure,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: maxAgeSec,
  }
}

export function parseCookieHeader(
  header: string | null,
  name: string,
): string | null {
  if (!header) return null
  for (const part of header.split(';')) {
    const [rawKey, ...rest] = part.trim().split('=')
    if (rawKey !== name) continue
    try {
      return decodeURIComponent(rest.join('='))
    } catch {
      return null
    }
  }
  return null
}

export async function sessionFromRequest(
  request: Request,
): Promise<SessionClaims | null> {
  const token = parseCookieHeader(
    request.headers.get('cookie'),
    SESSION_COOKIE,
  )
  if (!token) return null
  return readSessionToken(token)
}

export function serializeSessionCookie(token: string): string {
  const opts = sessionCookieOptions()
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    `Path=${opts.path}`,
    `Max-Age=${opts.maxAge}`,
    `SameSite=${opts.sameSite}`,
    'HttpOnly',
  ]
  if (opts.secure) parts.push('Secure')
  return parts.join('; ')
}

export function clearSessionCookie(): string {
  const opts = sessionCookieOptions(0)
  const parts = [
    `${SESSION_COOKIE}=`,
    `Path=${opts.path}`,
    'Max-Age=0',
    `SameSite=${opts.sameSite}`,
    'HttpOnly',
  ]
  if (opts.secure) parts.push('Secure')
  return parts.join('; ')
}
