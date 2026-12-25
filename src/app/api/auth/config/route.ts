import { databaseConfigured } from '../../../../lib/db'
import { googleClientId, googleSignInConfigured } from '../../../../lib/googleToken'
import { sessionConfigured } from '../../../../lib/session'
import { withSecurityHeaders } from '../../../../lib/requestGuard'

export const dynamic = 'force-dynamic'

/** Public Google Sign-In client id for the browser button (not a secret). */
export async function GET() {
  const configured = googleSignInConfigured() && sessionConfigured() && databaseConfigured()
  return withSecurityHeaders(
    Response.json(
      {
        configured,
        clientId: configured ? googleClientId() : '',
        provider: 'google',
      },
      { headers: { 'cache-control': 'private, no-store' } },
    ),
  )
}
