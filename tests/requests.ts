import { readJsonBody, sameOriginOrFail } from '../src/lib/requestGuard'
import { createSessionToken, parseCookieHeader, readSessionToken } from '../src/lib/session'

/** What the server must refuse before a request reaches anyone's account. */
const fails: string[] = []
const check = (name: string, ok: boolean) => {
  if (!ok) fails.push(name)
}

const SITE = 'https://typing.example'
const post = (body: string, headers: Record<string, string> = {}) =>
  new Request(`${SITE}/api/me/sync`, {
    method: 'POST',
    body,
    headers: { host: 'typing.example', 'content-type': 'application/json', ...headers },
  })
const originStatus = (headers: Record<string, string>) =>
  sameOriginOrFail(post('{}', headers))?.status ?? 200
async function bodyStatus(body: string, headers?: Record<string, string>) {
  const result = await readJsonBody(post(body, headers), 100)
  return result.ok ? 200 : result.response.status
}

async function main() {
  check('own site is allowed', originStatus({ origin: SITE }) === 200)
  check('another site is refused', originStatus({ origin: 'https://evil.example' }) === 403)
  check('a missing origin is refused', originStatus({}) === 403)
  check(
    'a cross-site fetch is refused',
    originStatus({ origin: SITE, 'sec-fetch-site': 'cross-site' }) === 403,
  )

  check('an object is read', (await bodyStatus('{"a":1}')) === 200)
  check('a large body is refused', (await bodyStatus(`{"a":"${'x'.repeat(200)}"}`)) === 413)
  check('broken JSON is refused', (await bodyStatus('{')) === 400)
  check('null is refused', (await bodyStatus('null')) === 400)
  check('a list is refused', (await bodyStatus('[]')) === 400)
  check('a form is refused', (await bodyStatus('a=1', { 'content-type': 'text/plain' })) === 415)

  check('a broken cookie reads as none', parseCookieHeader('td_session=%E0%A4%A', 'td_session') === null)

  process.env.AUTH_SECRET = 'a'.repeat(32)
  const claims = { sub: 'google:1', email: 'a@example.com', name: 'A', provider: 'google' as const }
  const token = (await createSessionToken(claims)) ?? ''
  check('a signed session is read', (await readSessionToken(token))?.sub === 'google:1')
  process.env.AUTH_SECRET = 'b'.repeat(32)
  check('a session signed elsewhere is refused', (await readSessionToken(token)) === null)
  process.env.AUTH_SECRET = 'short'
  check('a short secret turns sign-in off', (await createSessionToken(claims)) === null)

  if (fails.length) {
    console.error(`FAIL\n${fails.join('\n')}`)
    process.exit(1)
  }
  console.log('requests PASS')
}

void main()
