'use client'

import type { ReactNode } from 'react'
import type { UiLang } from '../lib/i18n'
import { SiteFooter } from './SiteFooter'
import { TopBar } from './TopBar'

type Props = {
  uiLang: UiLang
  onLang?: (lang: UiLang) => void
  title: string
  lead?: string
  children: ReactNode
}

/** The frame for pages that are mostly text: account, feedback, contact, privacy and terms. */
export function InfoPage({ uiLang, onLang, title, lead, children }: Props) {
  return (
    <div className="flex min-h-dvh flex-col pb-24 lg:pb-0">
      <TopBar uiLang={uiLang} onLang={onLang} />
      <main
        className="mx-auto w-full max-w-6xl px-4 pt-4 text-[1.0625rem] sm:px-8 sm:pt-8"
        lang={uiLang}
      >
        <h1 className="title text-2xl text-ink sm:text-4xl">{title}</h1>
        {lead && <p className="mt-3 max-w-2xl text-lg text-ink-soft">{lead}</p>}
        <div className="max-w-2xl">{children}</div>
      </main>
      <SiteFooter lang={uiLang} />
    </div>
  )
}
