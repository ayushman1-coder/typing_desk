import TypingDeskApp from '../../components/TypingDeskApp'
import { pageMeta } from '../../lib/pageMeta'

export const metadata = pageMeta(
  '/plan',
  'My typing plan',
  'Choose a speed goal or your typing exam, and get three small tasks a day.',
)

export default function PlanPage() {
  return <TypingDeskApp initialView="plan" />
}
