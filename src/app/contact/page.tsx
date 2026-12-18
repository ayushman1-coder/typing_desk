import Link from 'next/link'
import type { Metadata } from 'next'
import { SITE } from '../../lib/site'

export const metadata: Metadata = {
  title: 'Contact · Typing Desk',
  description:
    'Contact Typing Desk, open the source on GitHub, or contribute improvements.',
}

export default function ContactPage() {
  const email = SITE.contactEmail.trim()

  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-4 py-10 sm:px-6">
      <p className="font-display text-3xl font-extrabold tracking-tight text-ink">
        Contact
      </p>
      <p className="mt-2 text-ink-soft">
        Questions, ideas, or fixes for {SITE.brand} — reach out here, or jump
        straight into the open-source repo.
      </p>

      <section className="mt-10 space-y-3">
        <h2 className="font-display text-lg font-bold text-ink">
          Open source
        </h2>
        <p className="text-sm leading-relaxed text-ink-soft">
          Typing Desk is open for contributions. Browse the code, open an issue
          for a bug or idea, or send a pull request if you want to improve
          lessons, exams, Hindi support, or the UI.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <a
            href={SITE.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center rounded-xl bg-teal px-4 text-sm font-semibold text-on-strong hover:opacity-95"
          >
            View on GitHub
          </a>
          <a
            href={SITE.issuesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center rounded-xl border border-edge bg-panel px-4 text-sm font-semibold text-ink hover:bg-panel-muted"
          >
            Report an issue
          </a>
        </div>
        <p className="break-all text-xs text-pending">{SITE.repoUrl}</p>
      </section>

      <section className="mt-10 space-y-3">
        <h2 className="font-display text-lg font-bold text-ink">Email</h2>
        {email ? (
          <>
            <p className="text-sm leading-relaxed text-ink-soft">
              Prefer email for private feedback, partnerships, or account
              questions? Write to the address below.
            </p>
            <a
              href={`mailto:${email}`}
              className="inline-flex min-h-11 items-center rounded-xl border border-edge bg-panel px-4 text-sm font-semibold text-teal hover:bg-panel-muted"
            >
              {email}
            </a>
          </>
        ) : (
          <p className="text-sm leading-relaxed text-ink-soft">
            A public contact email will be listed here soon. Until then, use{' '}
            <a
              href={SITE.issuesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-teal hover:underline"
            >
              GitHub Issues
            </a>{' '}
            for bugs and feature requests.
          </p>
        )}
      </section>

      <section className="mt-10 space-y-3">
        <h2 className="font-display text-lg font-bold text-ink">
          How to contribute
        </h2>
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink-soft">
          <li>
            Open the repo and skim the README for local run steps.
          </li>
          <li>
            File an issue first for larger changes so the direction stays clear.
          </li>
          <li>
            Fork, make a focused change, and open a pull request with a short
            note on what you tested.
          </li>
        </ol>
      </section>

      <p className="mt-10 text-sm text-pending">
        <Link href="/" className="font-semibold text-teal hover:underline">
          ← Back to Learn
        </Link>
        {' · '}
        <Link href="/privacy" className="font-semibold text-teal hover:underline">
          Privacy
        </Link>
      </p>
    </main>
  )
}
