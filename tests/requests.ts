import { knownHost, readJsonBody, sameOriginOrFail } from '../src/lib/requestGuard'
import { readCookie } from '../src/lib/session'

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

  const at = (host: string) => knownHost(new Request(`${SITE}/api/me`, { headers: { host } }))
  check('the live address is known', at('typing-desk.ayushmany845.workers.dev'))
  check('a developer computer is known', at('localhost:3847'))
  check('a test copy is refused', !at('1a2b3c-typing-desk.ayushmany845.workers.dev'))
  check('a look-alike local name is refused', !at('localhost.evil.example'))

  const jar = new Request(SITE, { headers: { cookie: 'a=1; td_session=x=y; xtd_session=z' } })
  check('a cookie is read by its whole name', readCookie(jar, 'td_session') === 'x=y')
  check('a missing cookie reads as none', readCookie(jar, 'session') === null)

  if (fails.length) {
    console.error(`FAIL\n${fails.join('\n')}`)
    process.exit(1)
  }
  console.log('requests PASS')
}

void main()
