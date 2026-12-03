import {
  sameOriginOrFail,
  withSecurityHeaders,
} from '../../../../lib/requestGuard'
import { clearSessionCookie } from '../../../../lib/session'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const originFail = sameOriginOrFail(request)
  if (originFail) return withSecurityHeaders(originFail)

  return withSecurityHeaders(
    Response.json(
      { ok: true, signedIn: false },
      {
        headers: {
          'cache-control': 'private, no-store',
          'set-cookie': clearSessionCookie(),
        },
      },
    ),
  )
}
