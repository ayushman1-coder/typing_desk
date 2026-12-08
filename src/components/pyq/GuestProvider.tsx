'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { getOrCreateGuestId } from '@/lib/pyq/guest'

type GuestContextValue = {
  guestId: string
  ready: boolean
  headers: () => HeadersInit
  fetchJson: <T = unknown>(
    input: string,
    init?: RequestInit,
  ) => Promise<T>
}

const GuestContext = createContext<GuestContextValue | null>(null)

export function GuestProvider({ children }: { children: ReactNode }) {
  const [guestId, setGuestId] = useState('')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const id = getOrCreateGuestId()
    setGuestId(id)
    void fetch('/api/pyq/guest', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-guest-id': id,
      },
      body: JSON.stringify({ guestId: id }),
    })
      .then((r) => r.json())
      .then((data: { guestId?: string }) => {
        if (data.guestId) setGuestId(data.guestId)
      })
      .catch(() => {})
      .finally(() => setReady(true))
  }, [])

  const headers = useCallback((): HeadersInit => {
    return {
      'content-type': 'application/json',
      'x-guest-id': guestId,
    }
  }, [guestId])

  const fetchJson = useCallback(
    async <T = unknown,>(input: string, init?: RequestInit): Promise<T> => {
      const res = await fetch(input, {
        ...init,
        headers: {
          ...headers(),
          ...(init?.headers || {}),
        },
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: res.statusText }))
        throw new Error(
          typeof err === 'object' && err && 'error' in err
            ? String((err as { error: string }).error)
            : 'request_failed',
        )
      }
      return (await res.json()) as T
    },
    [headers],
  )

  const value = useMemo(
    () => ({ guestId, ready, headers, fetchJson }),
    [guestId, ready, headers, fetchJson],
  )

  return <GuestContext.Provider value={value}>{children}</GuestContext.Provider>
}

export function useGuest() {
  const ctx = useContext(GuestContext)
  if (!ctx) throw new Error('useGuest must be used within GuestProvider')
  return ctx
}
