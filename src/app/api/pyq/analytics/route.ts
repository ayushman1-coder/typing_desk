import { json, requireGuest } from '../../../../lib/pyq/http'
import {
  chapterStats,
  dailyActivity,
  subjectStats,
} from '../../../../lib/pyq/queries'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const guest = await requireGuest(request)
  if (guest instanceof Response) return guest
  const range = new URL(request.url).searchParams.get('range') || '30d'
  const days =
    range === '7d' ? 7 : range === '90d' ? 90 : range === 'all' ? 3650 : 30
  try {
    const [subjects, chapters, activity] = await Promise.all([
      subjectStats(guest),
      chapterStats(guest),
      dailyActivity(guest, days),
    ])
    return json({ subjects, chapters, activity, range })
  } catch {
    return json({ subjects: [], chapters: [], activity: [], range })
  }
}
