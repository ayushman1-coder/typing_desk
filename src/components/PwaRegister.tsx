'use client'

import { useEffect } from 'react'

export function PwaRegister() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    const url = '/sw.js'
    navigator.serviceWorker.register(url).catch(() => {
      /* offline cache is best-effort */
    })
  }, [])
  return null
}
