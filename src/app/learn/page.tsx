import MeridianApp from '../../components/MeridianApp'

export default async function LearnPage({
  searchParams,
}: {
  searchParams: Promise<{ lesson?: string }>
}) {
  const { lesson } = await searchParams
  return <MeridianApp initialView="learn" initialLessonId={lesson} />
}
