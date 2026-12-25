import { addReportNote, deleteReport, reportNotes, setReportStatus } from '../../../../../lib/adminReports'
import { isReference, STATUSES } from '../../../../../lib/feedback'
import { readJsonBody, refuse } from '../../../../../lib/requestGuard'
import { route } from '../../../../../lib/route'

export const dynamic = 'force-dynamic'

const MAX_NOTE = 2000
const missing = () => refuse(404, 'not_found', 'No report with this id.')

/** The private notes of one report. */
export const GET = route('admin', 'address', async ({ db, params }) => {
  if (!isReference(params.id)) return missing()
  return Response.json({ notes: await reportNotes(db, params.id) })
})

/** Changes the status or adds a note. */
export const PATCH = route('admin', 'address', async ({ request, db, person, params }) => {
  if (!isReference(params.id)) return missing()
  const body = await readJsonBody<{ status?: unknown; note?: unknown }>(request, 16 * 1024)
  if (!body.ok) return body.response

  const status = STATUSES.find((s) => s === body.data.status)
  if (status) {
    return (await setReportStatus(db, person.id, params.id, status)) ? Response.json({ status }) : missing()
  }
  const note = typeof body.data.note === 'string' ? body.data.note.trim() : ''
  if (note === '' || note.length > MAX_NOTE) return refuse(400, 'bad_change', 'Nothing to change.')
  return (await addReportNote(db, person.id, params.id, note)) ? Response.json({ ok: true }) : missing()
})

export const DELETE = route('admin', 'address', async ({ db, person, params }) => {
  if (!isReference(params.id)) return missing()
  return (await deleteReport(db, person.id, params.id)) ? Response.json({ ok: true }) : missing()
})
