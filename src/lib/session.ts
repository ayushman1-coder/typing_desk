import type { Database } from './db'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

export const SESSION = {
  /** Signed out after this long, however active the person is. */
  maxAge: 30 * DAY,
  /** Signed out after this long without a visit. */
  maxIdle: 14 * DAY,
  /** The last visit is written at most this often. */
  touchEvery: HOUR,
  /** How new a sign-in must be to delete the account. */
  recentForDelete: 10 * MINUTE,
  /** How new a sign-in must be for the admin page. */
  recentForAdmin: 12 * HOUR,
  /** Signing in on one more device ends the oldest session. */
  maxPerUser: 10,
}

const secure = () => process.env.NODE_ENV === 'production'

/** Browsers accept a `__Host-` cookie only over HTTPS and only from this exact address. */
const cookieName = (name: string) => (secure() ? `__Host-${name}` : name)
export const sessionCookie = () => cookieName('td_session')
export const loginCookie = () => cookieName('td_login')

export type Person = {
  id: string
  name: string
  email: string
  admin: boolean
  /** When this person last went through Google. */
  signedInAt: number
  sessionHash: string
}

/** 256 random bits, written with letters that are safe in a cookie. */
export function randomToken(): string {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url')
}

export const isToken = (value: string | null): value is string =>
  value != null && /^[\w-]{43}$/.test(value)

export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return Buffer.from(digest).toString('base64url')
}

/** Starts a new session after a sign-in. Any session this browser had before is ended. */
export async function createSession(
  db: Database,
  userId: string,
  previous: string | null,
): Promise<string> {
  const token = randomToken()
  const now = Date.now()
  await db.batch([
    db
      .prepare('delete from sessions where token_hash = ?1')
      .bind(isToken(previous) ? await hashToken(previous) : ''),
    db
      .prepare(
        `insert into sessions (token_hash, user_id, created_at, last_seen_at, expires_at)
         values (?1, ?2, ?3, ?3, ?4)`,
      )
      .bind(await hashToken(token), userId, now, now + SESSION.maxAge),
    db
      .prepare(
        `delete from sessions where user_id = ?1 and token_hash in (
           select token_hash from sessions where user_id = ?1
           order by created_at desc, rowid desc limit -1 offset ?2)`,
      )
      .bind(userId, SESSION.maxPerUser),
  ])
  return token
}

type SessionRow = {
  user_id: string
  created_at: number
  last_seen_at: number
  display_name: string
  email: string
  role: string
}

/** The signed-in person, or null. The role is read each time, so removing it works at once. */
export async function personFromToken(db: Database, token: string | null): Promise<Person | null> {
  if (!isToken(token)) return null
  const now = Date.now()
  const sessionHash = await hashToken(token)
  const row = await db
    .prepare(
      `select s.user_id, s.created_at, s.last_seen_at, u.display_name, u.email, u.role
       from sessions s join users u on u.id = s.user_id
       where s.token_hash = ?1 and s.expires_at > ?2 and s.last_seen_at > ?3
         and u.status = 'active'`,
    )
    .bind(sessionHash, now, now - SESSION.maxIdle)
    .first<SessionRow>()
  if (!row) return null
  if (now - row.last_seen_at > SESSION.touchEvery) {
    await db.batch([
      db.prepare('update sessions set last_seen_at = ?2 where token_hash = ?1').bind(sessionHash, now),
      db.prepare('update users set last_active_at = ?2 where id = ?1').bind(row.user_id, now),
    ])
  }
  return {
    id: row.user_id,
    name: row.display_name,
    email: row.email,
    admin: row.role === 'admin',
    signedInAt: row.created_at,
    sessionHash,
  }
}

export async function endSession(db: Database, token: string | null, everywhere: boolean) {
  if (!isToken(token)) return
  const hash = await hashToken(token)
  const sql = everywhere
    ? 'delete from sessions where user_id = (select user_id from sessions where token_hash = ?1)'
    : 'delete from sessions where token_hash = ?1'
  await db.prepare(sql).bind(hash).run()
}

export function readCookie(request: Request, name: string): string | null {
  for (const part of (request.headers.get('cookie') ?? '').split(';')) {
    const at = part.indexOf('=')
    if (at > 0 && part.slice(0, at).trim() === name) return part.slice(at + 1).trim()
  }
  return null
}

/** Hidden from scripts, and sent only by this site's own pages and links to them. */
export function setCookie(name: string, value: string, maxAgeMs: number): string {
  const age = Math.floor(maxAgeMs / 1000)
  return `${name}=${value}; Path=/; Max-Age=${age}; SameSite=Lax; HttpOnly${secure() ? '; Secure' : ''}`
}

export const clearCookie = (name: string) => setCookie(name, '', 0)
