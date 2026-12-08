'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LINKS = [
  { href: '/pyq', label: 'Dashboard', exact: true },
  { href: '/pyq/years', label: 'PYQ by Year' },
  { href: '/pyq/chapters', label: 'Chapter Practice' },
  { href: '/pyq/custom', label: 'Custom Test' },
  { href: '/pyq/revision', label: 'Revision' },
  { href: '/pyq/bookmarks', label: 'Bookmarks' },
  { href: '/pyq/analytics', label: 'Analytics' },
  { href: '/pyq/history', label: 'Test History' },
  { href: '/pyq/search', label: 'Search' },
] as const

export function PyqNav() {
  const pathname = usePathname()

  return (
    <header className="border-b border-edge bg-panel/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              JEE Main PYQ
            </p>
            <p className="mt-0.5 text-sm text-ink-soft">
              Practice previous year questions — guest mode
            </p>
          </div>
          <Link
            href="/"
            className="text-sm font-semibold text-teal hover:underline"
          >
            ← Typing Desk
          </Link>
        </div>
        <nav
          aria-label="PYQ sections"
          className="flex flex-wrap gap-1 overflow-x-auto pb-1"
        >
          {LINKS.map((link) => {
            const exact = 'exact' in link && link.exact
            const active = exact
              ? pathname === link.href
              : pathname === link.href || pathname.startsWith(link.href + '/')
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`shrink-0 rounded px-3 py-1.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-ink text-mist'
                    : 'text-ink-soft hover:bg-panel-muted'
                }`}
              >
                {link.label}
              </Link>
            )
          })}
        </nav>
      </div>
    </header>
  )
}
