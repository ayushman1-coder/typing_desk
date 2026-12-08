import { json } from '../../../../lib/http'
import { listSubjectsChapters } from '../../../../lib/queries'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const subjects = await listSubjectsChapters()
    return json({ subjects })
  } catch {
    return json({ subjects: [] })
  }
}
