'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Dashboard } from '../lib/account'
import { api, type ApiError } from '../lib/api'
import { mergeCloud, newKeyStats, newSessions, parseBaseline, type CloudCopy } from '../lib/cloudSync'
import { loadKeyStats, saveKeyStats } from '../lib/keyStats'
import { clearAllProgress, loadHistory, replaceHistory } from '../lib/storage'
import { readStorage, removeStorage, STORAGE, subscribeRuns, writeStorage } from '../lib/storageKeys'

type Me = { signedIn: boolean; name?: string; email?: string; admin?: boolean; dashboard?: Dashboard }
type Config = { configured: boolean; clientId: string }

type State = {
  loading: boolean
  configured: boolean
  clientId: string
  signedIn: boolean
  name: string
  email: string
  admin: boolean
  dashboard: Dashboard | null
  syncing: boolean
  lastSync: number | null
  error: ApiError | null
}

const SIGNED_OUT = { signedIn: false, name: '', email: '', admin: false, dashboard: null }
const START: State = {
  loading: true,
  configured: false,
  clientId: '',
  ...SIGNED_OUT,
  syncing: false,
  lastSync: null,
  error: null,
}

/** A run is saved a moment after it ends, so that quick runs travel together. */
const SAVE_AFTER_MS = 2500

/** The cookie is hidden from scripts. This note only saves guests a request on every page. */
const maybeSignedIn = () => readStorage(STORAGE.signedIn) === '1'

function fromMe(me: Me): Partial<State> {
  if (!me.signedIn) return SIGNED_OUT
  return {
    signedIn: true,
    name: me.name || me.email || '',
    email: me.email ?? '',
    admin: me.admin === true,
    dashboard: me.dashboard ?? null,
  }
}

async function loadAccount(always: boolean): Promise<Partial<State>> {
  const [config, me] = await Promise.all([
    api<Config>('/api/auth/config'),
    always || maybeSignedIn() ? api<Me>('/api/me') : null,
  ])
  const base = config.ok
    ? { configured: config.data.configured, clientId: config.data.clientId }
    : {}
  if (!me) return base
  // An error is no proof of being signed out, so the note stays.
  if (!me.ok) return base
  if (me.data.signedIn) writeStorage(STORAGE.signedIn, '1')
  else removeStorage(STORAGE.signedIn)
  return { ...base, ...fromMe(me.data) }
}

/** `always` asks the server who is signed in even when this browser has no note of it. */
export function useAccount(always = false) {
  const [state, setState] = useState<State>(START)
  const set = useCallback((next: Partial<State>) => setState((s) => ({ ...s, ...next })), [])
  const running = useRef(false)

  useEffect(() => {
    void loadAccount(always).then((next) => set({ ...next, loading: false }))
  }, [always, set])

  const sync = useCallback(async () => {
    if (running.current) return
    running.current = true
    set({ syncing: true, error: null })
    const saved = parseBaseline(readStorage(STORAGE.syncBaseline))
    const sentFrom = loadKeyStats()
    const reply = await api<{ sub: string } & CloudCopy>('/api/me/sync', 'POST', {
      sessions: newSessions(loadHistory(), saved)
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
        })),
      keyStats: Object.entries(newKeyStats(sentFrom, saved))
        .slice(0, 80)
        .map(([key, perf]) => ({ key, ...perf })),
    })
    if (reply.ok) {
      const merged = mergeCloud({
        sub: reply.data.sub,
        baseline: saved,
        sentFrom,
        localKeys: loadKeyStats(),
        localHistory: loadHistory(),
        cloud: { sessions: reply.data.sessions, keyStats: reply.data.keyStats },
      })
      // Saved first: writing the history below tells the listener that runs changed.
      writeStorage(STORAGE.syncBaseline, JSON.stringify(merged.baseline))
      saveKeyStats(merged.keys)
      replaceHistory(merged.history)
      const me = await api<Me>('/api/me')
      set({ syncing: false, lastSync: Date.now(), ...(me.ok ? fromMe(me.data) : {}) })
    } else {
      if (reply.error === 'sign_in') removeStorage(STORAGE.signedIn)
      set({
        syncing: false,
        error: reply.error,
        ...(reply.error === 'sign_in' ? SIGNED_OUT : {}),
      })
    }
    running.current = false
  }, [set])

  // Results of a signed-in person are saved by themselves, now and after each run.
  useEffect(() => {
    if (!state.signedIn) return
    let timer = 0
    const later = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        const saved = parseBaseline(readStorage(STORAGE.syncBaseline))
        if (newSessions(loadHistory(), saved).length > 0) void sync()
      }, SAVE_AFTER_MS)
    }
    later()
    const stop = subscribeRuns(later)
    return () => {
      window.clearTimeout(timer)
      stop()
    }
  }, [state.signedIn, sync])

  const signIn = useCallback(
    async (credential: string) => {
      set({ loading: true, error: null })
      const reply = await api('/api/auth/google', 'POST', { credential, agreed: true })
      if (!reply.ok) {
        set({ loading: false, error: reply.error })
        return
      }
      set({ ...(await loadAccount(true)), loading: false })
      await sync()
    },
    [set, sync],
  )

  /** `clear` also empties this browser, for a computer that other people use. */
  const signOut = useCallback(
    async ({ everywhere = false, clear = false } = {}) => {
      const reply = await api('/api/auth/logout', 'POST', { everywhere })
      if (!reply.ok) {
        // Still signed in on the server, so the page must not say otherwise.
        set({ error: reply.error })
        return
      }
      removeStorage(STORAGE.signedIn)
      if (clear) {
        clearAllProgress()
        removeStorage(STORAGE.syncBaseline)
      }
      set({ ...SIGNED_OUT, lastSync: null, error: null })
    },
    [set],
  )

  const rename = useCallback(
    async (name: string) => {
      const reply = await api<{ name: string }>('/api/me/profile', 'PATCH', { name })
      set(reply.ok ? { name: reply.data.name, error: null } : { error: reply.error })
      return reply.ok
    },
    [set],
  )

  const deleteAccount = useCallback(async () => {
    const reply = await api('/api/me', 'DELETE')
    if (!reply.ok) {
      set({ error: reply.error })
      return false
    }
    // The next account in this browser starts fresh instead of comparing with the deleted copy.
    removeStorage(STORAGE.syncBaseline, STORAGE.signedIn)
    set({ ...SIGNED_OUT, lastSync: null, error: null })
    return true
  }, [set])

  return { ...state, sync, signIn, signOut, rename, deleteAccount }
}
