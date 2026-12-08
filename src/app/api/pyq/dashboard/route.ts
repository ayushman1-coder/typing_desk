import { json, requireGuest } from '../../../../lib/pyq/http'
import {
  dashboardStats,
  recentAttempts,
  recommendations,
  subjectStats,
} from '../../../../lib/pyq/queries'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const guest = await requireGuest(request)
  if (guest instanceof Response) return guest
  try {
    const [stats, subjects, recent, recs] = await Promise.all([
      dashboardStats(guest),
      subjectStats(guest),
      recentAttempts(guest, 8),
      recommendations(guest),
    ])
    return json({ stats, subjects, recent, recommendations: recs })
  } catch {
    return json({
      stats: {
        totalAttempted: 0,
        totalCorrect: 0,
        totalIncorrect: 0,
        accuracy: 0,
        testsCompleted: 0,
        practiceSeconds: 0,
        testSeconds: 0,
        streak: 0,
        bookmarks: 0,
      },
      subjects: [],
      recent: [],
      recommendations: { weakChapters: [], suggestedIds: [] },
    })
  }
}
