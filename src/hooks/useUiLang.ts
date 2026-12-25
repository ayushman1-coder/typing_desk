'use client'

import { useState } from 'react'
import { loadUiLang, saveUiLang } from '../lib/examStorage'
import type { UiLang } from '../lib/i18n'
import { useStored } from './useStored'

/** The chosen language, and a way to change it. */
export function useUiLang(): [UiLang, (lang: UiLang) => void] {
  const stored = useStored<UiLang>(loadUiLang, 'en')
  const [picked, setPicked] = useState<UiLang | null>(null)
  return [
    picked ?? stored,
    (lang) => {
      saveUiLang(lang)
      setPicked(lang)
    },
  ]
}
