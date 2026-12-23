import { PrivacyBody } from '../../components/PrivacyBody'
import { pageMeta } from '../../lib/pageMeta'

export const metadata = pageMeta(
  '/privacy',
  'Privacy',
  'What Typing Desk stores, what it does not do, and how to delete your data.',
)

export default function PrivacyPage() {
  return <PrivacyBody />
}
