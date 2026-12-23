import { EXAM_PRESETS } from '../../data/examPresets'
import { pageMeta } from '../../lib/pageMeta'
import TypingDeskApp from '../../components/TypingDeskApp'

export const metadata = pageMeta(
  '/exam',
  'Typing exam mocks',
  'Timed typing mocks for SSC CGL, CHSL, CPCT, High Court, railway, DSSSB, EPFO and other exams, in English and Hindi.',
)

type Query = { live?: string; preset?: string; lang?: string }

export default async function ExamPage({ searchParams }: { searchParams: Promise<Query> }) {
  const { live, preset, lang } = await searchParams
  const known = EXAM_PRESETS.find((p) => p.id === preset)
  return (
    <TypingDeskApp
      initialView="exam"
      initialLive={live === 'hindi' || live === 'english' ? live : undefined}
      initialExam={
        known && { presetId: known.id, language: lang === 'hindi' ? 'hindi' : 'english' }
      }
    />
  )
}
