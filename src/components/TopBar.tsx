'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { useTheme } from '../hooks/useTheme'
import { t, type UiLang } from '../lib/i18n'
import { Icon, Logo, type IconName } from './Icons'

const SECTIONS: [IconName & keyof ReturnType<typeof t>['nav'], string][] = [
  ['learn', '/'],
  ['practice', '/practice'],
  ['exam', '/exam'],
  ['plan', '/plan'],
  ['analysis', '/analysis'],
]

type Props = {
  uiLang: UiLang
  /** Missing on pages that have no typing. */
  sound?: { on: boolean; toggle: () => void }
  onLang?: (lang: UiLang) => void
  account?: ReactNode
}

const round =
  'inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink-soft transition-colors hover:bg-panel hover:text-ink'

/** A bar at the top on phones. From 1024px the same bar stands on the left as the menu. */
export function TopBar({ uiLang, sound, onLang, account }: Props) {
  const copy = t(uiLang)
  const pathname = usePathname()
  const { theme, toggle } = useTheme()
  const here = pathname === '/learn' ? '/' : pathname
  const current = (href: string) =>
    here === href ? 'page' : href === '/exam' && here.includes('/exam/') ? 'true' : undefined

  return (
    <>
      <header className="side steps-back flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 sm:px-6 lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:w-60 lg:flex-col lg:flex-nowrap lg:items-stretch lg:border-r lg:border-edge lg:bg-side lg:px-3 lg:py-4">
        <Link href="/" className="flex min-h-11 items-center gap-2.5 text-ink lg:px-3">
          <Logo />
          <span className="whitespace-nowrap text-[1.0625rem] font-medium">{copy.brand}</span>
        </Link>
        <nav aria-label={copy.sections} className="hidden lg:mt-5 lg:flex lg:flex-col lg:gap-1">
          {SECTIONS.map(([id, href]) => (
            <Link key={id} href={href} aria-current={current(href)} className="side-link">
              <Icon name={id} />
              {copy.nav[id]}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-0.5 lg:ml-0 lg:mt-auto">
          {onLang && (
            <button
              type="button"
              lang={uiLang === 'hi' ? 'en' : 'hi'}
              onClick={() => onLang(uiLang === 'hi' ? 'en' : 'hi')}
              className="inline-flex h-11 items-center rounded-lg px-3 text-ink-soft transition-colors hover:bg-panel hover:text-ink lg:mr-auto"
              // The phone's own Hindi font, so English visitors do not download ours for one word.
              style={{ fontFamily: uiLang === 'hi' ? undefined : 'system-ui, sans-serif' }}
            >
              {uiLang === 'hi' ? 'English' : 'हिन्दी'}
            </button>
          )}
          {sound && (
            <button
              type="button"
              aria-pressed={sound.on}
              aria-label={copy.keySound}
              title={copy.keySound}
              onClick={sound.toggle}
              className={round}
            >
              <Icon name={sound.on ? 'soundOn' : 'soundOff'} />
            </button>
          )}
          <button
            type="button"
            onClick={toggle}
            aria-label={theme === 'dark' ? copy.toLight : copy.toDark}
            title={theme === 'dark' ? copy.toLight : copy.toDark}
            className={round}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
        </div>
        {account}
      </header>
      <nav
        aria-label={copy.sections}
        className="fixed inset-x-0 bottom-0 z-50 flex border-t border-edge bg-side pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {SECTIONS.map(([id, href]) => (
          <Link
            key={id}
            href={href}
            aria-current={current(href)}
            className="steps-back flex min-h-[3.75rem] min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[13px] text-ink-soft aria-[current]:text-ink"
          >
            <Icon name={id} />
            <span className="max-w-full truncate px-0.5">{copy.nav[id]}</span>
          </Link>
        ))}
      </nav>
    </>
  )
}
