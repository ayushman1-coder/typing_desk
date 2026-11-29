import { redirect } from 'next/navigation'

/** Account/login removed — send anyone who bookmarks /account to Practice. */
export default function AccountPage() {
  redirect('/')
}
