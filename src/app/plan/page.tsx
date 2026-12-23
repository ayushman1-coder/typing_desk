import TypingDeskApp from '../../components/TypingDeskApp'
import { pageMeta } from '../../lib/pageMeta'

export const metadata = pageMeta(
  '/plan',
  'My typing plan',
  'Choose your typing exam and get three small tasks a day, a countdown and your gap to qualifying.',
)

export default function PlanPage() {
  return <TypingDeskApp initialView="plan" />
}
