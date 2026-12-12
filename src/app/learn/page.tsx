import TypingDeskApp from '../../components/TypingDeskApp'

export default async function LearnPage({
  searchParams,
}: {
  searchParams: Promise<{ lesson?: string }>
}) {
  const { lesson } = await searchParams
  return <TypingDeskApp initialView="learn" initialLessonId={lesson} />
}
