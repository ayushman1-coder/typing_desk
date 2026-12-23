import { ContactBody } from '../../components/ContactBody'
import { pageMeta } from '../../lib/pageMeta'

export const metadata = pageMeta(
  '/contact',
  'Contact',
  'Contact Typing Desk, open the source on GitHub, or contribute improvements.',
)

export default function ContactPage() {
  return <ContactBody />
}
