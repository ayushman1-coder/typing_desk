'use client'

import Link from 'next/link'
import { t, type UiLang } from '../lib/i18n'

export function SiteLinks({ uiLang = 'en' }: { uiLang?: UiLang }) {
  const copy = t(uiLang)
  const links = [
    ['/', copy.nav.learn],
    ['/practice', copy.nav.practice],
    ['/exam', copy.nav.exam],
    ['/guide', copy.nav.guide],
    ['/analysis', copy.nav.analysis],
  ] as const
  return (
    <nav aria-label="Sections" className="mt-8 flex flex-wrap gap-2">
      {links.map(([href, label]) => (
        <Link
          key={href}
          href={href}
          className="inline-flex min-h-11 items-center rounded-lg border border-edge bg-panel px-3 text-sm font-semibold text-ink hover:bg-panel-muted"
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}
