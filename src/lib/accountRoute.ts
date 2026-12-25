import { withDatabase } from './db'
import { withSecurityHeaders } from './requestGuard'

/** Gives an account route its own database connection, and a clear reply if the database fails. */
export function accountRoute(handler: (request: Request) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    try {
      return await withDatabase(() => handler(request))
    } catch (error) {
      console.error('Account request failed:', error instanceof Error ? error.message : 'unknown error')
      return withSecurityHeaders(
        Response.json(
          { error: 'unavailable', message: 'Accounts are not available right now. Try again shortly.' },
          { status: 503, headers: { 'cache-control': 'no-store' } },
        ),
      )
    }
  }
}
