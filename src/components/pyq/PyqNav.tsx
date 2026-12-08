'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from '@/hooks/useTheme'

const PRIMARY = [
  { href: '/pyq', label: 'Home', exact: true },
  { href: '/pyq/years', label: 'By Year' },
  { href: '/pyq/chapters', label: 'Chapters' },
  { href: '/pyq/custom', label: 'Custom Test' },
] as const

const SECONDARY = [
  { href: '/pyq/revision', label: 'Revision' },
  { href: '/pyq/bookmarks', label: 'Bookmarks' },
  { href: '/pyq/analytics', label: 'Analytics' },
  { href: '/pyq/history', label: 'History' },
  { href: '/pyq/search', label: 'Search' },
] as const

function isActive(
  pathname: string | null,
  href: string,
  exact?: boolean,
): boolean {
  if (!pathname) return false
  if (exact) return pathname === href
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function PyqNav() {
  const pathname = usePathname()
  const { theme, toggle } = useTheme()
  const hideChrome =
    pathname?.startsWith('/pyq/practice/') ||
    pathname?.startsWith('/pyq/test/')

  if (hideChrome) {
    return (
      <header className="pyq-nav">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/pyq" className="flex items-center gap-2">
            <span className="pyq-brand-mark">MP</span>
            <span className="pyq-brand text-lg text-ink">Meridian PYQ</span>
          </Link>
          <Link href="/pyq" className="text-sm font-semibold text-teal">
            Exit to dashboard
          </Link>
        </div>
      </header>
    )
  }

  return (
    <header className="pyq-nav">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/pyq" className="flex items-center gap-3">
            <span className="pyq-brand-mark">MP</span>
            <div>
              <p className="pyq-brand text-xl text-ink sm:text-2xl">
                Meridian PYQ
              </p>
              <p className="text-xs font-medium tracking-wide text-ink-soft">
                JEE Main · guest practice
              </p>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggle}
              className="rounded-md border border-edge px-2.5 py-1.5 text-xs font-semibold text-ink-soft hover:bg-panel-muted"
            >
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
            <Link
              href="/"
              className="rounded-md border border-edge px-2.5 py-1.5 text-xs font-semibold text-ink-soft hover:bg-panel-muted"
            >
              Typing Desk
            </Link>
          </div>
        </div>

        <nav
          aria-label="Main"
          className="flex gap-1 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {PRIMARY.map((link) => {
            const active = isActive(
              pathname,
              link.href,
              'exact' in link ? link.exact : false,
            )
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className="pyq-nav-link"
              >
                {link.label}
              </Link>
            )
          })}
          <span className="mx-1 hidden h-8 w-px self-center bg-edge sm:block" />
          {SECONDARY.map((link) => {
            const active = isActive(pathname, link.href)
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className="pyq-nav-link"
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
