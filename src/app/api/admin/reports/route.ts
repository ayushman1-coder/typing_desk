import { listReports } from '../../../../lib/adminReports'
import { CATEGORIES, STATUSES } from '../../../../lib/feedback'
import { route } from '../../../../lib/route'

export const dynamic = 'force-dynamic'

export const GET = route('admin', 'address', async ({ request, db }) => {
  const query = new URL(request.url).searchParams
  const before = Number(query.get('before'))
  return Response.json(
    await listReports(db, {
      category: CATEGORIES.find((c) => c === query.get('category')) ?? null,
      status: STATUSES.find((s) => s === query.get('status')) ?? null,
      before: Number.isSafeInteger(before) && before > 0 ? before : null,
    }),
  )
})
