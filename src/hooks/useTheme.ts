import { useEffect, useState } from 'react'
import { readStorage, STORAGE, writeStorage } from '../lib/storageKeys'

export type Theme = 'light' | 'dark'

function readTheme(): Theme {
  try {
    const saved = readStorage(STORAGE.theme, STORAGE.themeLegacy)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {
    /* ignore */
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() =>
    typeof window === 'undefined' ? 'light' : readTheme(),
  )

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    writeStorage(STORAGE.theme, theme, STORAGE.themeLegacy)
  }, [theme])

  const toggle = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))

  return { theme, toggle, setTheme }
}
