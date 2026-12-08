import { json } from '../../../../../lib/pyq/http'
import { listSubjectsChapters } from '../../../../../lib/pyq/queries'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const subjects = await listSubjectsChapters()
    return json({ subjects })
  } catch {
    return json({ subjects: [] })
  }
}
