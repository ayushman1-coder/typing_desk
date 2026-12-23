import { pageMeta } from '../../lib/pageMeta'
import TypingDeskApp from '../../components/TypingDeskApp'

export const metadata = pageMeta(
  '/analysis',
  'Typing analysis',
  'See your key strength map, weak keys, recent runs and mock history.',
)

export default function AnalysisPage() {
  return <TypingDeskApp initialView="analysis" />
}
