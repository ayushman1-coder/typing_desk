import { afterReply } from '../../../lib/cloudflare'
import { parseReport, saveReport } from '../../../lib/feedback'
import { tidy } from '../../../lib/housekeeping'
import { readJsonBody, refuse } from '../../../lib/requestGuard'
import { route } from '../../../lib/route'
import { passedTurnstile } from '../../../lib/turnstile'

export const dynamic = 'force-dynamic'

export const POST = route('anyone', 'feedback', async ({ request, db, person }) => {
  const body = await readJsonBody(request, 16 * 1024)
  if (!body.ok) return body.response
  const data = body.data as Record<string, unknown>

  // People cannot see this field. A program that fills in every field gives itself away.
  if (typeof data.website === 'string' && data.website !== '') {
    return refuse(400, 'bad_report', 'Check the form and try again.')
  }
  const report = parseReport(data)
  if (!report) return refuse(400, 'bad_report', 'Check the form and try again.')
  if (!(await passedTurnstile(data.turnstile))) {
    return refuse(400, 'not_human', 'The check did not finish. Try again.')
  }

  const id = await saveReport(db, report, person?.id ?? null)
  if (!id) return refuse(429, 'day_full', 'Too many reports today. Try again tomorrow.')
  await afterReply(tidy(db))
  return Response.json({ id }, { status: 201 })
})
