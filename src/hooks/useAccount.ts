'use client'

import { useCallback, useEffect, useState } from 'react'
import { loadKeyStats } from '../lib/keyStats'
import { loadHistory } from '../lib/storage'

export type AccountViewer = {
  sub: string
  email: string
  emailVerified: boolean
  name: string
  picture?: string
}

export type AccountState = {
  loading: boolean
  configured: boolean
  clientId: string
  signedIn: boolean
  provider: 'google' | 'cursor' | null
  viewer: AccountViewer | null
  profileName: string
  syncing: boolean
  lastSync: string | null
  error: string | null
}

const INITIAL: AccountState = {
  loading: true,
  configured: false,
  clientId: '',
  signedIn: false,
  provider: null,
  viewer: null,
  profileName: '',
  syncing: false,
  lastSync: null,
  error: null,
}

async function readJson(res: Response) {
  return (await res.json().catch(() => ({}))) as Record<string, unknown>
}

export function useAccount() {
  const [state, setState] = useState<AccountState>(INITIAL)

  const refresh = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const [configRes, meRes] = await Promise.all([
        fetch('/api/auth/config', { credentials: 'same-origin' }),
        fetch('/api/me', { credentials: 'same-origin' }),
      ])
      const config = await readJson(configRes)
      const me = await readJson(meRes)
      const configured = config.configured === true
      const clientId = typeof config.clientId === 'string' ? config.clientId : ''
      const signedIn = me.signedIn === true
      const viewer =
        signedIn && me.viewer && typeof me.viewer === 'object'
          ? (me.viewer as AccountViewer)
          : null
      const profile =
        me.profile && typeof me.profile === 'object'
          ? (me.profile as { name?: string })
          : null
      const provider =
        me.provider === 'google' || me.provider === 'cursor'
          ? me.provider
          : signedIn
            ? 'cursor'
            : null
      setState((s) => ({
        ...s,
        loading: false,
        configured,
        clientId,
        signedIn,
        provider,
        viewer,
        profileName: profile?.name || viewer?.name || '',
        error: null,
      }))
      return { signedIn, viewer }
    } catch {
      setState((s) => ({
        ...s,
        loading: false,
        error: 'Could not load account status.',
      }))
      return { signedIn: false, viewer: null }
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const syncLocalProgress = useCallback(async () => {
    setState((s) => ({ ...s, syncing: true, error: null }))
    try {
      const history = loadHistory()
        .filter((h) => h.counted !== false)
        .slice(0, 50)
        .map((h) => ({
          id: h.id,
          at: h.at,
          mode: h.mode,
          durationSec: h.durationSec,
          rawWpm: h.rawWpm,
          netWpm: h.netWpm,
          accuracy: h.accuracy,
          correctChars: h.correctChars,
          incorrectChars: h.incorrectChars,
          totalChars: h.totalChars,
          consistency: h.consistency,
          tip: h.tip,
          weakKeys: h.weakKeys,
        }))
      const keyMap = loadKeyStats()
      const keyStats = Object.entries(keyMap)
        .slice(0, 80)
        .map(([key, perf]) => ({
          key,
          correct: perf.correct,
          incorrect: perf.incorrect,
          correctMs: perf.correctMs,
          samples: perf.samples,
          outcomes: perf.outcomes,
        }))

      const res = await fetch('/api/me/sync', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sessions: history, keyStats }),
      })
      const body = await readJson(res)
      if (!res.ok) {
        setState((s) => ({
          ...s,
          syncing: false,
          error:
            (typeof body.message === 'string' && body.message) ||
            'Cloud sync failed. Try again.',
        }))
        return false
      }
      setState((s) => ({
        ...s,
        syncing: false,
        lastSync: new Date().toISOString(),
        error: null,
      }))
      return true
    } catch {
      setState((s) => ({
        ...s,
        syncing: false,
        error: 'Network error while syncing.',
      }))
      return false
    }
  }, [])

  const completeGoogleSignIn = useCallback(
    async (credential: string) => {
      setState((s) => ({ ...s, loading: true, error: null }))
      try {
        const res = await fetch('/api/auth/google', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ credential }),
        })
        const body = await readJson(res)
        if (!res.ok) {
          setState((s) => ({
            ...s,
            loading: false,
            error:
              (typeof body.message === 'string' && body.message) ||
              'Google sign-in failed.',
          }))
          return false
        }
        await refresh()
        await syncLocalProgress()
        return true
      } catch {
        setState((s) => ({
          ...s,
          loading: false,
          error: 'Network error during Google sign-in.',
        }))
        return false
      }
    },
    [refresh, syncLocalProgress],
  )

  const signOut = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }))
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      })
    } catch {
      /* still clear local UI */
    }
    setState({
      ...INITIAL,
      loading: false,
      configured: state.configured,
      clientId: state.clientId,
    })
  }, [state.clientId, state.configured])

  return {
    ...state,
    refresh,
    completeGoogleSignIn,
    syncLocalProgress,
    signOut,
  }
}
