import { FeedbackBody } from '../../components/FeedbackBody'
import { pageMeta } from '../../lib/pageMeta'

export const metadata = pageMeta(
  '/feedback',
  'Feedback',
  'Report a problem with a typing test or send an idea. No account needed.',
)

export default function FeedbackPage() {
  return <FeedbackBody />
}
