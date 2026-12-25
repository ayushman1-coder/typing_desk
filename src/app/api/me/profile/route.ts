import { renameUser } from '../../../../lib/account'
import { readJsonBody, refuse } from '../../../../lib/requestGuard'
import { route } from '../../../../lib/route'

export const dynamic = 'force-dynamic'

export const PATCH = route('signedIn', 'address', async ({ request, db, person }) => {
  const body = await readJsonBody<{ name?: unknown }>(request, 4 * 1024)
  if (!body.ok) return body.response
  const name =
    typeof body.data.name === 'string' ? body.data.name.replace(/\p{Cc}/gu, '').trim() : ''
  if (name === '' || name.length > 80) return refuse(400, 'bad_name', 'Write a name of 1 to 80 letters.')
  await renameUser(db, person.id, name)
  return Response.json({ name })
})
