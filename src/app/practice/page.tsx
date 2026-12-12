import TypingDeskApp from '../../components/TypingDeskApp'

export default async function PracticePage({
  searchParams,
}: {
  searchParams: Promise<{ lesson?: string }>
}) {
  const { lesson } = await searchParams
  return <TypingDeskApp initialView="practice" initialLessonId={lesson} />
}
