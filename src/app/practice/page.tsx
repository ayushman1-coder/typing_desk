import { pageMeta } from '../../lib/pageMeta'
import TypingDeskApp from '../../components/TypingDeskApp'

export const metadata = pageMeta(
  '/practice',
  'Typing practice',
  'English typing drills by row, with capitals, punctuation and code, plus 10 chapters that get harder.',
)

export default async function PracticePage({
  searchParams,
}: {
  searchParams: Promise<{ lesson?: string }>
}) {
  const { lesson } = await searchParams
  return <TypingDeskApp initialView="practice" initialLessonId={lesson} />
}
