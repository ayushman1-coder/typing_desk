import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { AdminReports } from '../../components/AdminReports'
import { database } from '../../lib/db'
import { personFromToken, sessionCookie } from '../../lib/session'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Reports', robots: { index: false, follow: false } }

/** Everyone else gets the usual "not found" page. The routes under /api/admin check again. */
export default async function AdminPage() {
  const db = database()
  const token = (await cookies()).get(sessionCookie())?.value ?? null
  const person = db ? await personFromToken(db, token).catch(() => null) : null
  if (!person?.admin) notFound()
  return <AdminReports />
}
