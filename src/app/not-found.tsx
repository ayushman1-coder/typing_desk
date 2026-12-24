import Link from 'next/link'
import { Logo } from '../components/Icons'

export default function NotFound() {
  return (
    <main className="mx-auto max-w-5xl px-4 pt-16 sm:px-8 sm:pt-24">
      <Logo className="h-10 w-10" />
      <h1 className="title mt-8 text-3xl text-ink sm:text-4xl">This page does not exist</h1>
      <p className="mt-3 max-w-md text-ink-soft">The address may be old or mistyped.</p>
      <Link href="/" className="btn btn-main mt-7">
        Go to Typing Desk
      </Link>
    </main>
  )
}
