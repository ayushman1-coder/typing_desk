'use client'

import { useCallback, useEffect, useState } from 'react'
import type { KeyPerfMap } from '../lib/keyStats'
import { loadKeyStats } from '../lib/keyStats'
import type { TestResult } from '../lib/stats'
import { loadHistory } from '../lib/storage'

export type AccountPayload = {
  signedIn: boolean
  simulated?: boolean
  reason?: string
  viewer?: {
    sub: string
    email: string
    emailVerified: boolean
    name: string
    appVisibility: string
  }
  profile?: {
    email: string
    name: string
    phone: string
    createdAt: string
    updatedAt: string
  }
  summary?: {
    sessionCount: number
    bestNetWpm: number
    avgNetWpm: number
    avgAccuracy: number
  }
  sessions?: TestResult[]
  keyStats?: KeyPerfMap
}

export function useAccount() {
  const [data, setData] = useState<AccountPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/me', { cache: 'no-store' })
      if (!res.ok) throw new Error(`Could not load account (${res.status})`)
      const json = (await res.json()) as AccountPayload
      setData(json)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Account load failed')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const saveProfile = useCallback(
    async (patch: { name?: string; phone?: string }) => {
      const res = await fetch('/api/me/profile', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(patch),
      })
      if (!res.ok) throw new Error('Could not save profile')
      await refresh()
    },
    [refresh],
  )

  const syncLocal = useCallback(async () => {
    if (!data?.signedIn) return
    setSyncing(true)
    try {
      const history = loadHistory()
      const keyMap = loadKeyStats()
      const keyStats = Object.entries(keyMap).map(([key, perf]) => ({
        key,
        correct: perf.correct,
        incorrect: perf.incorrect,
        correctMs: perf.correctMs,
        samples: perf.samples ?? [],
        outcomes: perf.outcomes ?? [],
      }))
      const res = await fetch('/api/me/sync', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sessions: history, keyStats }),
      })
      if (!res.ok) throw new Error('Sync failed')
      await refresh()
    } finally {
      setSyncing(false)
    }
  }, [data?.signedIn, refresh])

  return {
    data,
    loading,
    error,
    syncing,
    refresh,
    saveProfile,
    syncLocal,
  }
}
