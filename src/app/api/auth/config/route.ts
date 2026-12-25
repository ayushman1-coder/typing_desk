import { database } from '../../../../lib/db'
import { googleClientId } from '../../../../lib/googleToken'
import { knownHost, withSecurityHeaders } from '../../../../lib/requestGuard'
import { turnstileSiteKey } from '../../../../lib/turnstile'

export const dynamic = 'force-dynamic'

/** What the pages may offer. The Google client id and the Turnstile site key are public values. */
export async function GET(request: Request) {
  const ready = knownHost(request) && database() != null
  const clientId = ready ? googleClientId() : ''
  return withSecurityHeaders(
    Response.json(
      {
        configured: clientId !== '',
        clientId,
        feedback: ready,
        turnstileKey: ready ? turnstileSiteKey() : '',
      },
      { headers: { 'cache-control': 'private, no-store' } },
    ),
  )
}
