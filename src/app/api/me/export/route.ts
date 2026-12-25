import { exportUser } from '../../../../lib/account'
import { route } from '../../../../lib/route'

export const dynamic = 'force-dynamic'

export const GET = route('signedIn', 'address', async ({ db, person }) =>
  Response.json(await exportUser(db, person.id), {
    headers: { 'content-disposition': 'attachment; filename="typing-desk-data.json"' },
  }),
)
