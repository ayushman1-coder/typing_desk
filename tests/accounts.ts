import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import { getPlatformProxy } from 'wrangler'
import { readFileSync } from 'node:fs'
import type { D1Database } from '@cloudflare/workers-types'

/**
 * Accounts, results, feedback and the admin page, run against a throwaway local copy of
 * Cloudflare's database. Google and the email service are replaced, so nothing leaves the computer.
 */
const fails: string[] = []
let checks = 0
function check(name: string, ok: boolean, seen?: unknown) {
  checks += 1
  if (!ok) fails.push(seen === undefined ? name : `${name}: ${JSON.stringify(seen)}`)
}

const HOST = 'localhost:3847'
const SITE = `http://${HOST}`
const CLIENT = 'test-client.apps.googleusercontent.com'
const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

type Handler = (request: Request, next: { params: Promise<Record<string, string>> }) => Promise<Response>
type Mail = { to: string; from: string; subject: string; text: string }

/** One browser: it keeps its cookies. */
class Browser {
  cookies = new Map<string, string>()
  constructor(readonly ip = `10.0.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`) {}

  async send(
    handler: Handler,
    method: string,
    body?: unknown,
    extra: { headers?: Record<string, string>; params?: Record<string, string>; query?: string } = {},
  ) {
    const headers = new Headers({
      host: HOST,
      'cf-connecting-ip': this.ip,
      cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; '),
    })
    if (method !== 'GET') {
      headers.set('origin', SITE)
      headers.set('content-type', 'application/json')
    }
    for (const [k, v] of Object.entries(extra.headers ?? {})) {
      if (v === '') headers.delete(k)
      else headers.set(k, v)
    }
    const raw = typeof body === 'string' ? body : body === undefined ? undefined : JSON.stringify(body)
    const request = new Request(`${SITE}/api/x${extra.query ?? ''}`, { method, headers, body: raw })
    const response = await handler(request, { params: Promise.resolve(extra.params ?? {}) })
    for (const line of response.headers.getSetCookie()) {
      const [, name, value] = /^([^=]+)=([^;]*)/.exec(line) ?? []
      if (value) this.cookies.set(name, value)
      else this.cookies.delete(name)
    }
    const text = await response.text()
    let json: Record<string, unknown> = {}
    try {
      json = JSON.parse(text) as Record<string, unknown>
    } catch {
      /* not JSON */
    }
    return { status: response.status, json, text, headers: response.headers }
  }
}

async function main() {
  process.env.GOOGLE_CLIENT_ID = CLIENT
  const proxy = await getPlatformProxy<CloudflareEnv>({ persist: false })
  const db = proxy.env.DB as D1Database
  const mails: Mail[] = []
  let mailWorks = true
  const background: Promise<unknown>[] = []
  const env: Record<string, unknown> = {
    DB: db,
    EMAIL: {
      send: async (mail: Mail) => {
        if (!mailWorks) throw Object.assign(new Error('secret address'), { code: 'E_SENDER_DOMAIN_NOT_AVAILABLE' })
        mails.push(mail)
        return { messageId: '1' }
      },
    },
  }
  const holder = globalThis as unknown as Record<symbol, unknown>
  holder[Symbol.for('__cloudflare-context__')] = {
    env,
    cf: {},
    ctx: { waitUntil: (work: Promise<unknown>) => background.push(work) },
  }
  const settle = async () => {
    while (background.length > 0) await background.pop()
  }
  const logged: string[] = []
  console.log = (line: string) => logged.push(line)

  const sql = readFileSync('migrations/0001_accounts.sql', 'utf8').replace(/--.*$/gm, '')
  await db.batch(sql.split(';').filter((s) => s.trim()).map((s) => db.prepare(s)))
  const count = async (table: string, where = '1') =>
    (await db.prepare(`select count(*) as n from ${table} where ${where}`).first<{ n: number }>())?.n ?? -1

  // A stand-in for Google's signing keys.
  const google = await generateKeyPair('RS256')
  const stranger = await generateKeyPair('RS256')
  const jwk = { ...(await exportJWK(google.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' }
  const realFetch = globalThis.fetch
  globalThis.fetch = async (input, init) => {
    const url = String(input instanceof Request ? input.url : input)
    if (url.startsWith('https://www.googleapis.com/')) return Response.json({ keys: [jwk] })
    if (url.includes('turnstile')) {
      const token = (JSON.parse(String(init?.body)) as { response: string }).response
      return Response.json({
        success: token !== 'bad',
        hostname: token === 'elsewhere' ? 'evil.example' : 'typing-desk.ayushmany845.workers.dev',
        action: 'feedback',
      })
    }
    throw new Error(`unexpected request to ${url}`)
  }

  const nonce = (await import('../src/app/api/auth/nonce/route')).POST as Handler
  const signIn = (await import('../src/app/api/auth/google/route')).POST as Handler
  const logout = (await import('../src/app/api/auth/logout/route')).POST as Handler
  const config = (await import('../src/app/api/auth/config/route')).GET as unknown as Handler
  const me = await import('../src/app/api/me/route')
  const profile = (await import('../src/app/api/me/profile/route')).PATCH as Handler
  const sync = (await import('../src/app/api/me/sync/route')).POST as Handler
  const download = (await import('../src/app/api/me/export/route')).GET as Handler
  const feedback = (await import('../src/app/api/feedback/route')).POST as Handler
  const reports = (await import('../src/app/api/admin/reports/route')).GET as Handler
  const report = await import('../src/app/api/admin/reports/[id]/route')
  const { tidy, KEEP } = await import('../src/lib/housekeeping')

  type Claims = Record<string, unknown>
  const tokenFor = (claims: Claims, key = google.privateKey, times: { iat?: number; exp?: number } = {}) => {
    const now = Math.floor(Date.now() / 1000)
    return new SignJWT({
      iss: 'https://accounts.google.com',
      aud: CLIENT,
      azp: CLIENT,
      email: 'a@example.com',
      email_verified: true,
      name: 'A',
      jti: crypto.randomUUID(),
      iat: times.iat ?? now,
      exp: times.exp ?? now + 3600,
      ...claims,
    })
      .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
      .sign(key)
  }
  const enter = async (b: Browser, sub: string, claims: Claims = {}) => {
    const { json } = await b.send(nonce, 'POST', {})
    return b.send(signIn, 'POST', { agreed: true, credential: await tokenFor({ sub, nonce: json.nonce, ...claims }) })
  }

  // ---- signing in
  const asha = new Browser()
  check('a guest is not signed in', (await asha.send(me.GET as Handler, 'GET')).json.signedIn === false)
  check('config offers sign-in', (await asha.send(config, 'GET')).json.configured === true)
  const first = await enter(asha, 'asha', { name: 'Asha', email: 'asha@example.com' })
  check('a good token signs in', first.status === 200, first.json)
  const cookieLine = first.headers.getSetCookie().find((c) => c.startsWith('td_session')) ?? ''
  check('the cookie is hidden from scripts', /HttpOnly/.test(cookieLine) && /SameSite=Lax/.test(cookieLine) && /Path=\//.test(cookieLine), cookieLine)
  check('the nonce is used up', !asha.cookies.has('td_login'))
  check('replies are never cached', first.headers.get('cache-control') === 'private, no-store')
  const ashaToken = asha.cookies.get('td_session') ?? ''
  check('the database holds no usable cookie', (await count('sessions', `token_hash = '${ashaToken}'`)) === 0 && (await count('sessions')) === 1)

  const bad: [string, () => Promise<string>][] = [
    ['another signer', () => tokenFor({ sub: 'x', nonce: 'N' }, stranger.privateKey)],
    ['another audience', () => tokenFor({ sub: 'x', nonce: 'N', aud: 'other-app' })],
    ['another issuer', () => tokenFor({ sub: 'x', nonce: 'N', iss: 'https://evil.example' })],
    ['another app as azp', () => tokenFor({ sub: 'x', nonce: 'N', azp: 'other-app' })],
    ['an unverified email', () => tokenFor({ sub: 'x', nonce: 'N', email_verified: false })],
    ['no person', () => tokenFor({ nonce: 'N' })],
    ['a wrong nonce', () => tokenFor({ sub: 'x', nonce: 'wrong' })],
    ['no nonce', () => tokenFor({ sub: 'x' })],
    ['an expired token', () => tokenFor({ sub: 'x', nonce: 'N' }, google.privateKey, { iat: 1_700_000_000, exp: 1_700_003_600 })],
    ['an old token', () => tokenFor({ sub: 'x', nonce: 'N' }, google.privateKey, { iat: Math.floor(Date.now() / 1000) - 1800 })],
    ['no token', async () => ''],
    ['an unsigned token', async () => {
      const part = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url')
      return `${part({ alg: 'none' })}.${part({ iss: 'https://accounts.google.com', aud: CLIENT, sub: 'x', nonce: 'N', email: 'a@b.c', email_verified: true })}.`
    }],
  ]
  for (const [name, make] of bad) {
    const b = new Browser()
    const value = String((await b.send(nonce, 'POST', {})).json.nonce)
    let credential = await make()
    if (!['a wrong nonce', 'no nonce', 'no token', 'an unsigned token'].includes(name)) {
      // Signed again with the real nonce, so that only the named fault is left.
      const claims = JSON.parse(Buffer.from(credential.split('.')[1], 'base64url').toString()) as Claims
      credential = await tokenFor({ sub: undefined, ...claims, nonce: value }, name === 'another signer' ? stranger.privateKey : google.privateKey, { iat: claims.iat as number, exp: claims.exp as number })
    }
    const answer = await b.send(signIn, 'POST', { agreed: true, credential })
    check(`${name} is refused`, answer.status === 401 && !b.cookies.has('td_session'), answer)
  }
  const replay = new Browser()
  const value = (await replay.send(nonce, 'POST', {})).json.nonce as string
  const once = await tokenFor({ sub: 'replay', nonce: value })
  check('a token works once', (await replay.send(signIn, 'POST', { agreed: true, credential: once })).status === 200)
  replay.cookies.set('td_login', value)
  check('the same token does not work twice', (await replay.send(signIn, 'POST', { agreed: true, credential: once })).status === 401)

  const again = new Browser()
  await enter(again, 'asha', { name: 'Someone', email: 'new@example.com' })
  const back = (await again.send(me.GET as Handler, 'GET')).json
  check('a returning person gets the same account', (await count('users')) === 2 && back.name === 'Asha' && back.email === 'new@example.com', back)
  const twin = new Browser()
  await enter(twin, 'twin', { email: 'new@example.com' })
  check('the same email with another Google id is another account', (await count('users')) === 3)
  const before = again.cookies.get('td_session')
  await enter(again, 'asha')
  const stale = new Browser()
  stale.cookies.set('td_session', before ?? '')
  check('signing in again ends the old session', (await stale.send(me.GET as Handler, 'GET')).json.signedIn === false)
  const planted = new Browser()
  planted.cookies.set('td_session', 'A'.repeat(43))
  await enter(planted, 'planted')
  check('a planted cookie is replaced', planted.cookies.get('td_session') !== 'A'.repeat(43))
  await Promise.all([1, 2, 3, 4].map(() => enter(new Browser(), 'race')))
  check('four first sign-ins at once make one account', (await count('oauth_accounts', "provider_sub = 'race'")) === 1 && (await count('users', "id not in (select user_id from oauth_accounts)")) === 0)

  // ---- signed in or not
  const guest = new Browser()
  const locked: [string, Handler, string][] = [
    ['sync', sync, 'POST'],
    ['profile', profile, 'PATCH'],
    ['download', download, 'GET'],
    ['delete account', me.DELETE as Handler, 'DELETE'],
    ['admin list', reports, 'GET'],
    ['admin report', report.GET as Handler, 'GET'],
    ['admin change', report.PATCH as Handler, 'PATCH'],
    ['admin delete', report.DELETE as Handler, 'DELETE'],
  ]
  for (const [name, handler, method] of locked) {
    const none = await guest.send(handler, method, method === 'GET' ? undefined : {})
    check(`${name} needs sign-in`, none.status === 401, none.status)
    const forged = new Browser()
    forged.cookies.set('td_session', 'B'.repeat(43))
    check(`${name} refuses a made-up cookie`, (await forged.send(handler, method, method === 'GET' ? undefined : {})).status === 401)
    const away = await asha.send(handler, method, method === 'GET' ? undefined : {}, { headers: { host: 'copy-typing-desk.example' } })
    check(`${name} refuses another address`, away.status === 403)
    if (method !== 'GET') {
      check(`${name} refuses another site`, (await asha.send(handler, method, {}, { headers: { origin: 'https://evil.example' } })).status === 403)
      check(`${name} refuses a missing origin`, (await asha.send(handler, method, {}, { headers: { origin: '' } })).status === 403)
    }
  }

  // ---- results
  const result = (id: string, netWpm: number, at = Date.now()) => ({
    id, at, mode: 'practice', durationSec: 60, rawWpm: netWpm + 2, netWpm, accuracy: 95.5,
    correctChars: 100, incorrectChars: 5, totalChars: 105, consistency: 80, tip: "it's fine", weakKeys: [{ key: 'a', misses: 2 }],
  })
  const key = (correct: number, samples: number[]) => ({ key: 'a', correct, incorrect: 1, correctMs: 500, samples, outcomes: samples.map(() => 1) })
  const range = (from: number, n: number) => Array.from({ length: n }, (_, i) => from + i)
  const s1 = await asha.send(sync, 'POST', { sessions: [result('r1', 30), result('r2', 50)], keyStats: [key(5, range(0, 60))] })
  check('results are saved', s1.status === 200 && (s1.json.sessions as unknown[]).length === 2, s1.json)
  const s2 = await asha.send(sync, 'POST', { sessions: [result('r1', 99)], keyStats: [key(2, range(60, 60))] })
  const a = (s2.json.keyStats as Record<string, { correct: number; samples: number[] }>).a
  check('the same result is not counted twice', (await count('typing_results')) === 2 && (await count('typing_results', 'net_wpm = 99')) === 0)
  check('key counts add up', a.correct === 7, a.correct)
  check('the newest 80 timings stay, in order', JSON.stringify(a.samples) === JSON.stringify(range(40, 80)), a.samples)
  const home = (await asha.send(me.GET as Handler, 'GET')).json.dashboard as Record<string, unknown>
  check('the dashboard adds up', home.tests === 2 && home.bestWpm === 50 && home.averageWpm === 40 && home.averageAccuracy === 95.5, home)
  check('a sync with nothing in it is fine', (await asha.send(sync, 'POST', {})).status === 200)
  const odd = await asha.send(sync, 'POST', {
    user_id: 'x', userId: 'x', sub: 'x',
    sessions: [null, 5, {}, { ...result("x'; drop table users; --", 10) }, { ...result('bad', 10), netWpm: 'NaN' }, { ...result('big', 1e9) }],
    keyStats: [null, { key: "'); drop table users; --", correct: 1, incorrect: 0, correctMs: 1 }],
  })
  check('bad rows are left out and limits hold', odd.status === 200 && (await count('typing_results')) === 3 && (await count('typing_results', 'net_wpm = 500')) === 1 && (await count('users')) > 0)
  check('a huge sync is refused', (await asha.send(sync, 'POST', { sessions: 'x'.repeat(200_000) })).status === 413)
  check('broken JSON is refused', (await asha.send(sync, 'POST', '{')).status === 400)
  for (let start = 0; start < 1050; start += 50) {
    const reply = await new Browser().send(sync, 'POST', { sessions: range(start, 50).map((i) => result(`c${i}`, 20, 1_700_000_000_000 + i)) }, { headers: { cookie: `td_session=${replay.cookies.get('td_session')}` } })
    if (reply.status !== 200) check('a long history saves', false, reply)
  }
  check('an account keeps its newest 1000 results', (await count('typing_results', "id like 'c%'")) === 1000 && (await count('typing_results', "id = 'c0'")) === 0 && (await count('typing_results', "id = 'c1049'")) === 1)

  // ---- nobody sees anyone else's data
  const ravi = new Browser()
  await enter(ravi, 'ravi', { name: 'Ravi', email: 'ravi@example.com' })
  const ashaId = String(s1.json.sub)
  const tries = [`?user=${ashaId}`, `?id=${ashaId}&userId=${ashaId}`]
  for (const query of tries) {
    const seen = await ravi.send(download, 'GET', undefined, { query, headers: { 'x-user-id': ashaId } })
    check('one person cannot ask for another', !seen.text.includes('asha') && !seen.text.includes('"r1"') && !seen.text.includes(ashaId))
  }
  await ravi.send(sync, 'POST', { sub: ashaId, sessions: [result('r1', 77)] })
  check('the same result id belongs to each person', (await count('typing_results', `id = 'r1' and user_id = '${ashaId}' and net_wpm = 30`)) === 1)
  await ravi.send(profile, 'PATCH', { name: 'Hacked', id: ashaId, role: 'admin', admin: true })
  check('nobody can rename another person', (await asha.send(me.GET as Handler, 'GET')).json.name === 'Asha')
  check('nobody can make themselves admin', (await count('users', "role = 'admin'")) === 0 && (await ravi.send(reports, 'GET')).status === 403)
  check('an empty name is refused', (await ravi.send(profile, 'PATCH', { name: ' \u0000 ' })).status === 400)
  const file = await asha.send(download, 'GET')
  check('a download holds the person and their results', file.text.includes('a@example.com') && file.text.includes('"r1"') && /attachment/.test(file.headers.get('content-disposition') ?? ''))
  check('a download holds no session secrets', !/token/i.test(file.text))

  // ---- signing out
  const copy = new Browser()
  copy.cookies.set('td_session', ravi.cookies.get('td_session') ?? '')
  await ravi.send(logout, 'POST', {})
  check('a copied cookie stops working after sign-out', (await copy.send(me.GET as Handler, 'GET')).json.signedIn === false)
  check('sign-out clears the cookie', !ravi.cookies.has('td_session'))
  const phone = new Browser()
  const laptop = new Browser()
  await enter(phone, 'ravi')
  await enter(laptop, 'ravi')
  await phone.send(logout, 'POST', { everywhere: true })
  check('signing out everywhere ends the other device', (await laptop.send(me.GET as Handler, 'GET')).json.signedIn === false)
  await enter(laptop, 'ravi')
  const age = (column: string, ms: number) => db.prepare(`update sessions set ${column} = ${column} - ?1 where user_id = (select user_id from oauth_accounts where provider_sub = 'ravi')`).bind(ms).run()
  await age('last_seen_at', 15 * DAY)
  check('an unused session ends', (await laptop.send(me.GET as Handler, 'GET')).json.signedIn === false)
  await enter(laptop, 'ravi')
  await age('expires_at', 31 * DAY)
  check('a session ends after 30 days', (await laptop.send(me.GET as Handler, 'GET')).json.signedIn === false)
  for (let i = 0; i < 12; i++) await enter(new Browser(), 'many')
  check('at most 10 devices stay signed in', (await count('sessions', "user_id = (select user_id from oauth_accounts where provider_sub = 'many')")) === 10)

  // ---- feedback
  process.env.ADMIN_EMAIL = 'owner@example.com'
  process.env.EMAIL_FROM = 'alerts@example.com'
  const text = 'The timer <script>alert(1)</script>\nstops early.\r\nBcc: all@example.com'
  const sent = await new Browser().send(feedback, 'POST', { category: 'bug', description: text, email: 'v@example.com' })
  await settle()
  const id = String(sent.json.id)
  check('a visitor can send a report', sent.status === 201 && /^TD-[2-9A-Z]{10}$/.test(id), sent.json)
  const row = await db.prepare('select * from feedback_reports where id = ?1').bind(id).first<Record<string, unknown>>()
  check('the report is saved as written', row?.description === text.replaceAll('\r\n', '\n') && row?.status === 'new' && row?.user_id === null && row?.email_status === 'sent', row)
  check('one email goes to the owner only', mails.length === 1 && mails[0].to === 'owner@example.com' && mails[0].subject === `[Typing Desk] Bug report ${id}`, mails)
  check('the email leaves out the visitor address', !mails[0].text.includes('v@example.com'))
  mailWorks = false
  const quiet = await asha.send(feedback, 'POST', { category: 'feature', description: 'Please add more words.', to: 'x@evil.example' })
  await settle()
  check('a failed email keeps the report', quiet.status === 201 && (await count('feedback_reports', `id = '${quiet.json.id}' and email_status = 'failed' and user_id is not null`)) === 1)
  mailWorks = true
  delete process.env.ADMIN_EMAIL
  const off = await new Browser().send(feedback, 'POST', { category: 'general', description: 'No email is set up yet.' })
  await settle()
  check('it works with no email set up', off.status === 201 && (await count('feedback_reports', "email_status = 'off'")) === 1)
  const wrong: [string, unknown][] = [
    ['an unknown type', { category: 'other', description: 'long enough text' }],
    ['a short text', { category: 'bug', description: 'hi' }],
    ['a long text', { category: 'bug', description: 'x'.repeat(2001) }],
    ['a bad address', { category: 'bug', description: 'long enough text', email: 'not an address' }],
    ['a line break in the address', { category: 'bug', description: 'long enough text', email: 'a@b.co\nBcc: c@d.co' }],
    ['a filled hidden field', { category: 'bug', description: 'long enough text', website: 'http://x' }],
    ['a list as text', { category: 'bug', description: ['long enough text'] }],
  ]
  for (const [name, body] of wrong) check(`${name} is refused`, (await new Browser().send(feedback, 'POST', body)).status === 400)
  check('an oversized report is refused', (await new Browser().send(feedback, 'POST', { category: 'bug', description: 'x'.repeat(20_000) })).status === 413)
  const spammer = new Browser()
  const flood = []
  for (let i = 0; i < 7; i++) flood.push((await spammer.send(feedback, 'POST', { category: 'bug', description: `spam number ${i} here` })).status)
  check('repeated reports are slowed down', flood.filter((s) => s === 201).length === 5 && flood.at(-1) === 429, flood)
  process.env.TURNSTILE_SITE_KEY = 'site'
  process.env.TURNSTILE_SECRET_KEY = 'secret'
  const human = async (turnstile?: string) => (await new Browser().send(feedback, 'POST', { category: 'bug', description: 'long enough text', turnstile })).status
  check('the robot check is made on the server', (await human()) === 400 && (await human('bad')) === 400 && (await human('elsewhere')) === 400 && (await human('good')) === 201)
  delete process.env.TURNSTILE_SECRET_KEY
  const guesser = new Browser()
  const guesses = []
  for (let i = 0; i < 65; i++) guesses.push((await guesser.send(signIn, 'POST', { agreed: true, credential: 'x' })).status)
  check('repeated sign-ins are slowed down', guesses[0] === 401 && guesses.at(-1) === 429, guesses)
  check('sign-in needs a yes to the terms', (await new Browser().send(signIn, 'POST', { credential: 'x' })).json.error === 'agree_first')
  let last = 200
  for (let i = 0; i < 65; i++) last = (await new Browser().send(download, 'GET', undefined, { headers: { cookie: `td_session=${replay.cookies.get('td_session')}` } })).status
  check('one account is slowed down from any address', last === 429, last)
  await settle()

  // ---- admin
  const admin = new Browser()
  await enter(admin, 'owner', { name: 'Owner' })
  const target = { params: { id } }
  check('a normal person cannot read reports', (await admin.send(reports, 'GET')).status === 403)
  check('a normal person cannot change a report', (await admin.send(report.PATCH as Handler, 'PATCH', { status: 'closed' }, target)).status === 403 && (await admin.send(report.DELETE as Handler, 'DELETE', undefined, target)).status === 403)
  await db.prepare("update users set role = 'admin' where id = (select user_id from oauth_accounts where provider_sub = 'owner')").run()
  const listed = await admin.send(reports, 'GET')
  const all = listed.json.reports as Record<string, unknown>[]
  check('an administrator sees the reports', listed.status === 200 && all.some((r) => r.id === id), listed.status)
  check('the list does not say who sent a report', !listed.text.includes('asha') && !listed.text.includes(ashaId) && !listed.text.includes('a@example.com'))
  const only = await admin.send(reports, 'GET', undefined, { query: "?category=feature&status=new' or 1=1" })
  check('the filter works', (only.json.reports as unknown[]).length === 1)
  check('a status can be changed', (await admin.send(report.PATCH as Handler, 'PATCH', { status: 'in_progress' }, target)).status === 200 && (await count('feedback_reports', `id = '${id}' and status = 'in_progress' and closed_at is null`)) === 1)
  check('an unknown status is refused', (await admin.send(report.PATCH as Handler, 'PATCH', { status: 'gone' }, target)).status === 400)
  await admin.send(report.PATCH as Handler, 'PATCH', { note: 'Checked <b>it</b>' }, target)
  const notes = (await admin.send(report.GET as Handler, 'GET', undefined, target)).json.notes as { body: string; author: string }[]
  check('a private note is kept', notes.length === 1 && notes[0].body === 'Checked <b>it</b>' && notes[0].author === 'Owner')
  const ghost = { params: { id: 'TD-2222222222' } }
  check('an unknown report is not found', (await admin.send(report.PATCH as Handler, 'PATCH', { status: 'closed' }, ghost)).status === 404 && (await admin.send(report.GET as Handler, 'GET', undefined, { params: { id: "' or 1=1" } })).status === 404)
  check('every admin action is recorded, without the text', (await count('admin_audit')) === 2 && (await count('admin_audit', "detail like '%Checked%'")) === 0)
  await db.prepare('update sessions set created_at = created_at - ?1').bind(13 * 60 * MINUTE).run()
  check('an old sign-in cannot use the admin page', (await admin.send(reports, 'GET')).json.error === 'sign_in_again')
  await enter(admin, 'owner')
  check('a new sign-in can', (await admin.send(reports, 'GET')).status === 200)
  await db.prepare("update users set role = 'user' where role = 'admin'").run()
  check('taking the role away works at once', (await admin.send(reports, 'GET')).status === 403)

  // ---- deleting the account
  check('deleting needs a new sign-in', (await asha.send(me.DELETE as Handler, 'DELETE')).json.error === 'sign_in_again')
  await enter(asha, 'asha')
  const others = await count('typing_results', `user_id <> '${ashaId}'`)
  check('the account can be deleted', (await asha.send(me.DELETE as Handler, 'DELETE')).status === 200)
  for (const table of ['users', 'oauth_accounts', 'sessions', 'typing_results', 'key_stats', 'feedback_reports']) {
    check(`nothing is left in ${table}`, (await count(table, `${table === 'users' ? 'id' : 'user_id'} = '${ashaId}'`)) === 0)
  }
  check('the report stays without the person', (await count('feedback_reports', `id = '${quiet.json.id}'`)) === 1)
  check("other people's results stay", (await count('typing_results')) === others)
  await db.prepare("update users set status = 'suspended' where id = (select user_id from oauth_accounts where provider_sub = 'twin')").run()
  check('a suspended account is locked out', (await twin.send(me.GET as Handler, 'GET')).json.signedIn === false && (await enter(new Browser(), 'twin')).status === 403)

  // ---- old data
  await db.prepare("update feedback_reports set status = 'closed', closed_at = ?2 where id = ?1").bind(id, Date.now() - KEEP.contactEmail - DAY).run()
  await tidy(db)
  check('the address goes 90 days after closing', (await count('feedback_reports', `id = '${id}' and contact_email is null`)) === 1)
  await db.prepare('update feedback_reports set closed_at = ?2 where id = ?1').bind(id, Date.now() - KEEP.report - DAY).run()
  await tidy(db)
  check('the report goes a year after closing', (await count('feedback_reports', `id = '${id}'`)) === 0 && (await count('report_notes')) === 0)

  // ---- nothing works by accident
  const broken = env.DB
  env.DB = { prepare: () => { throw new Error('D1_ERROR: no such table: users near "asha@example.com"') } }
  const down = await replay.send(me.GET as Handler, 'GET')
  check('a broken database gives a plain message', down.status === 503 && !down.text.includes('D1_ERROR') && !down.text.includes('users'), down.text)
  delete env.DB
  check('with no database everything is off', (await guest.send(config, 'GET')).json.configured === false && (await guest.send(feedback, 'POST', {})).status === 503)
  env.DB = broken
  delete process.env.GOOGLE_CLIENT_ID
  check('with no client id sign-in is off', (await guest.send(config, 'GET')).json.configured === false && (await enter(new Browser(), 'x')).status === 503)
  const log = logged.join('\n')
  check('the log holds no personal data', logged.length > 5 && !/@|eyJ|secret address|TD-.*stops/.test(log) && ![...asha.cookies.values(), ashaToken].some((v) => v && log.includes(v)), logged.filter((l) => /@|eyJ/.test(l)))

  globalThis.fetch = realFetch
  await proxy.dispose()
  if (fails.length > 0) {
    console.error(`FAIL\n${fails.join('\n')}`)
    process.exit(1)
  }
  process.stdout.write(`accounts PASS (${checks} checks)\n`)
}

main().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
