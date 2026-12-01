'use client'

import { createContext, useContext } from 'react'
import { t, type UiLang } from './i18n'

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

export function useCopy() {
  const lang = useContext(Ctx)
  return { lang, copy: t(lang) }
}
