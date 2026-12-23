import { pageMeta } from '../../lib/pageMeta'
import TypingDeskApp from '../../components/TypingDeskApp'

export const metadata = pageMeta(
  '/exam',
  'Typing exam mocks',
  'Timed typing mocks for SSC CGL, CHSL, CPCT, High Court, railway, DSSSB, EPFO and other exams, in English and Hindi.',
)

export default function ExamPage() {
  return <TypingDeskApp initialView="exam" />
}
