import { errorName, logEvent } from './cloudflare'
import { database, type Database } from './db'
import { overLimit, visitorKey } from './rateLimit'
import { knownHost, refuse, sameOriginOrFail, withSecurityHeaders } from './requestGuard'
import { personFromToken, readCookie, SESSION, sessionCookie, type Person } from './session'

type Access = 'anyone' | 'signedIn' | 'admin'
type Context<A extends Access> = {
  request: Request
  db: Database
  person: A extends 'anyone' ? Person | null : Person
  params: Record<string, string>
}
type NextContext = { params: Promise<Record<string, string>> }

/**
 * Every route that touches the database goes through here, so none can skip a check:
 * address, origin, request limit, sign-in, role. The person comes from the session cookie
 * and never from anything the browser writes in the request.
 */
export function route<A extends Access>(
  access: A,
  limit: 'address' | 'signIn' | 'feedback',
  handler: (context: Context<A>) => Promise<Response>,
) {
  async function check(request: Request, next: NextContext): Promise<Response> {
    if (!knownHost(request)) return refuse(403, 'wrong_address', 'Open the site at its main address.')
    const crossSite = sameOriginOrFail(request)
    if (crossSite) return crossSite
    if (await overLimit(limit, visitorKey(request))) {
      logEvent('limited', { limit })
      return refuse(429, 'too_many', 'Too many requests. Try again in a minute.')
    }

    const db = database()
    if (!db) return refuse(503, 'unavailable', 'This is not available right now.')
    const person = await personFromToken(db, readCookie(request, sessionCookie()))

    if (access !== 'anyone') {
      if (!person) return refuse(401, 'sign_in', 'Sign in first.')
      if (await overLimit('person', person.id)) {
        return refuse(429, 'too_many', 'Too many requests. Try again in a minute.')
      }
    }
    if (access === 'admin' && person) {
      if (!person.admin) {
        logEvent('admin_refused', { user: person.id })
        return refuse(403, 'forbidden', 'Not allowed.')
      }
      if (!signedInWithin(person, SESSION.recentForAdmin)) {
        return refuse(403, 'sign_in_again', 'Sign in again to continue.')
      }
    }
    const params = await next.params
    return handler({ request, db, person: person as Context<A>['person'], params })
  }

  return async (request: Request, next: NextContext): Promise<Response> => {
    let response: Response
    try {
      response = await check(request, next)
    } catch (error) {
      logEvent('request_failed', { error: errorName(error) })
      response = refuse(503, 'unavailable', 'Something went wrong. Try again in a moment.')
    }
    return withSecurityHeaders(response, { 'cache-control': 'private, no-store' })
  }
}

export const signedInWithin = (person: Person, ms: number) => Date.now() - person.signedInAt < ms
