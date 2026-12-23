import { pageMeta } from '../../lib/pageMeta'
import TypingDeskApp from '../../components/TypingDeskApp'

export const metadata = pageMeta(
  '/guide',
  'Your typing guide',
  'Set your target exam and get a daily plan from your own weak keys and mock mistakes.',
)

export default function GuidePage() {
  return <TypingDeskApp initialView="guide" />
}
