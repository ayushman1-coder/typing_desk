import { googleClientId, googleSignInConfigured } from '../../../../lib/googleToken'
import { sessionConfigured } from '../../../../lib/session'
import { withSecurityHeaders } from '../../../../lib/requestGuard'

export const dynamic = 'force-dynamic'

/**
 * Public config for the Google button.
 * Client ID is designed to be public (like a publishable key); the secret is never sent.
 */
export async function GET() {
  const configured = googleSignInConfigured() && sessionConfigured()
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
