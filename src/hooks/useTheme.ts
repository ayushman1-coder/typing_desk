import { useEffect, useState } from 'react'
import { readStorage, STORAGE, writeStorage } from '../lib/storageKeys'
import { useStored } from './useStored'

export type Theme = 'light' | 'dark'

function readTheme(): Theme {
  return readStorage(STORAGE.theme, STORAGE.themeLegacy) === 'light' ? 'light' : 'dark'
}

/** src/lib/bootScript.ts sets the first theme, before paint. This hook handles changes. */
export function useTheme() {
  const stored = useStored<Theme>(readTheme, 'dark')
  const [picked, setPicked] = useState<Theme | null>(null)
  const theme = picked ?? stored

  useEffect(() => {
    if (!picked) return
    document.documentElement.classList.toggle('dark', picked === 'dark')
    writeStorage(STORAGE.theme, picked, STORAGE.themeLegacy)
  }, [picked])

  return { theme, toggle: () => setPicked(theme === 'dark' ? 'light' : 'dark') }
}
