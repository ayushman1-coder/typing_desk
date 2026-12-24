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
  'inline-flex h-11 w-11 items-center justify-center rounded-[0.9rem] text-ink transition hover:bg-panel'

export function TopBar({ uiLang, sound, onLang, account }: Props) {
  const copy = t(uiLang)
  const pathname = usePathname()
  const { theme, toggle } = useTheme()
  const here = pathname === '/learn' ? '/' : pathname
  const current = (href: string) =>
    here === href ? 'page' : href === '/exam' && here.includes('/exam/') ? 'true' : undefined

  return (
    <>
      <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 sm:px-6">
        <Link href="/" className="min-h-11 flex items-center gap-2.5 text-ink">
          <Logo />
          <span className="title whitespace-nowrap text-xl">{copy.brand}</span>
        </Link>
        <nav aria-label={copy.sections} className="hidden flex-1 justify-center gap-1 md:flex">
          {SECTIONS.map(([id, href]) => (
            <Link
              key={id}
              href={href}
              aria-current={current(href)}
              className="inline-flex min-h-11 items-center whitespace-nowrap rounded-[0.9rem] px-3.5 font-semibold text-ink transition hover:bg-panel aria-[current]:bg-night aria-[current]:text-white dark:aria-[current]:bg-white dark:aria-[current]:text-night"
            >
              {copy.nav[id]}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-0.5 md:ml-0">
          {onLang && (
            <button
              type="button"
              lang={uiLang === 'hi' ? 'en' : 'hi'}
              onClick={() => onLang(uiLang === 'hi' ? 'en' : 'hi')}
              className="inline-flex h-11 items-center rounded-[0.9rem] px-3 font-semibold text-ink transition hover:bg-panel"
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
        className="fixed inset-x-0 bottom-0 z-50 flex border-t-2 border-edge bg-desk pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {SECTIONS.map(([id, href]) => (
          <Link
            key={id}
            href={href}
            aria-current={current(href)}
            className="group flex min-h-[3.75rem] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[13px] font-semibold text-ink-soft aria-[current]:text-ink"
          >
            <span className="flex h-7 w-12 items-center justify-center rounded-full group-aria-[current]:bg-sun group-aria-[current]:text-night">
              <Icon name={id} />
            </span>
            <span className="max-w-full truncate px-0.5">{copy.nav[id]}</span>
          </Link>
        ))}
      </nav>
    </>
  )
}
