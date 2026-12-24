'use client'

import { createContext } from 'react'
import { type UiLang } from './i18n'

const Ctx = createContext<UiLang>('en')

export function UiLangProvider({
  lang,
  children,
}: {
  lang: UiLang
  children: React.ReactNode
}) {
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>
}
