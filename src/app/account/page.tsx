import { AccountBody } from '../../components/AccountBody'
import { pageMeta } from '../../lib/pageMeta'

export const metadata = {
  ...pageMeta('/account', 'Account', 'Sign in to sync your practice scores and key stats.'),
  robots: { index: false },
}

export default function AccountPage() {
  return <AccountBody />
}
