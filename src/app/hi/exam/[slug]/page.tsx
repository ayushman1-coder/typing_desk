import { notFound } from 'next/navigation'
import { ExamPageBody } from '../../../../components/ExamPageBody'
import { examPage } from '../../../../data/examPages'
import { examPageMeta } from '../../../../lib/pageMeta'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props) {
  return examPageMeta((await params).slug, 'hi')
}

export default async function Page({ params }: Props) {
  const page = examPage((await params).slug)
  if (!page) notFound()
  return <ExamPageBody page={page} lang="hi" />
}
