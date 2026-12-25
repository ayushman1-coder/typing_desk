import { route } from '../../../../lib/route'
import { isToken, loginCookie, randomToken, readCookie, setCookie } from '../../../../lib/session'

export const dynamic = 'force-dynamic'

/**
 * A random value that goes to Google and comes back inside the sign-in token. The cookie
 * ties it to this browser. Two open tabs share it, so that both can finish.
 */
export const POST = route('anyone', 'signIn', async ({ request }) => {
  const old = readCookie(request, loginCookie())
  const nonce = isToken(old) ? old : randomToken()
  return Response.json(
    { nonce },
    { headers: { 'set-cookie': setCookie(loginCookie(), nonce, 60 * 60 * 1000) } },
  )
})
