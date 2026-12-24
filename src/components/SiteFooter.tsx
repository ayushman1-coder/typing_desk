import Link from 'next/link'
import { t, type UiLang } from '../lib/i18n'

export function SiteFooter({ lang }: { lang: UiLang }) {
  const copy = t(lang)
  return (
    <footer className="mx-auto mt-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 pb-6 pt-14 text-base text-ink-soft sm:px-6">
      <p>{copy.yourProgress}</p>
      <p className="flex flex-wrap gap-x-6">
        {(
          [
            ['/account', copy.accountTitle],
            ['/contact', copy.contact],
            ['/privacy', copy.privacy],
          ] as const
        ).map(([href, label]) => (
          <Link
            key={href}
            href={href}
            className="inline-flex min-h-11 items-center font-semibold hover:text-ink hover:underline"
          >
            {label}
          </Link>
        ))}
      </p>
    </footer>
  )
}
