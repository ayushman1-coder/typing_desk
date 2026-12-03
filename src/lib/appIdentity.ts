import {
  getIdentity,
  requireIdentity,
  type IdentityStage,
} from '../../cursor/identity'
import { sessionFromRequest } from './session'

/**
 * Unified signed-in person for API routes.
 * Prefer Google session cookie (public users), then Cursor identity (private/team hosts).
 */
export type AppPerson = {
  verified: true
  kind: 'person'
  sub: string
  email: string
  emailVerified: boolean
  name: string
  picture: string
  provider: 'google' | 'cursor'
  simulated: boolean
  stage: IdentityStage
}

export type AppIdentity =
  | AppPerson
  | { verified: false; reason: string }

export async function getAppPerson(request: Request): Promise<AppIdentity> {
  const google = await sessionFromRequest(request)
  if (google) {
    return {
      verified: true,
      kind: 'person',
      sub: google.sub,
      email: google.email,
      emailVerified: true,
      name: google.name,
      picture: google.picture ?? '',
      provider: 'google',
      simulated: false,
      stage: 'production',
    }
  }

  const cursor = await getIdentity(request)
  if (!cursor.verified) {
    return { verified: false, reason: cursor.reason }
  }
  if (cursor.kind !== 'person') {
    return { verified: false, reason: 'not_a_person' }
  }
  return {
    verified: true,
    kind: 'person',
    sub: cursor.sub,
    email: cursor.email,
    emailVerified: cursor.emailVerified,
    name: cursor.name,
    picture: '',
    provider: 'cursor',
    simulated: cursor.simulated === true,
    stage: cursor.stage,
  }
}

export async function requireAppPerson(
  request: Request,
): Promise<AppPerson | Response> {
  const google = await sessionFromRequest(request)
  if (google) {
    return {
      verified: true,
      kind: 'person',
      sub: google.sub,
      email: google.email,
      emailVerified: true,
      name: google.name,
      picture: google.picture ?? '',
      provider: 'google',
      simulated: false,
      stage: 'production',
    }
  }

  const cursor = await requireIdentity(request)
  if (cursor instanceof Response) return cursor
  if (cursor.kind !== 'person') {
    return Response.json({ error: 'not_a_person' }, { status: 403 })
  }
  return {
    verified: true,
    kind: 'person',
    sub: cursor.sub,
    email: cursor.email,
    emailVerified: cursor.emailVerified,
    name: cursor.name,
    picture: '',
    provider: 'cursor',
    simulated: cursor.simulated === true,
    stage: cursor.stage,
  }
}
