import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col items-start justify-center px-6 py-16">
      <p className="font-display text-sm font-semibold uppercase tracking-[0.18em] text-teal">
        404
      </p>
      <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight text-ink">
        This page is not on the map
      </h1>
      <p className="mt-3 text-base text-ink-soft">
        That address does not match a Typing Desk section. Head back to Practice and
        keep typing.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex min-h-11 items-center rounded-xl bg-teal px-5 text-sm font-semibold text-on-strong"
      >
        Back to Practice
      </Link>
    </main>
  )
}
