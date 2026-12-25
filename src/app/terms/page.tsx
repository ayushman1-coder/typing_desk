import { TermsBody } from '../../components/TermsBody'
import { pageMeta } from '../../lib/pageMeta'

export const metadata = pageMeta(
  '/terms',
  'Terms',
  'The rules for using Typing Desk, in plain words.',
)

export default function TermsPage() {
  return <TermsBody />
}
