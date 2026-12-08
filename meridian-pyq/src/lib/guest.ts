'use client'

import { nanoid } from 'nanoid'

export const GUEST_STORAGE_KEY = 'jee-pyq-guest-id'

export function getOrCreateGuestId(): string {
  if (typeof window === 'undefined') return ''
  let id = window.localStorage.getItem(GUEST_STORAGE_KEY)
  if (!id) {
    id = `guest_${nanoid(16)}`
    window.localStorage.setItem(GUEST_STORAGE_KEY, id)
  }
  return id
}

export function guestHeaders(guestId?: string): HeadersInit {
  const id = guestId || getOrCreateGuestId()
  return id ? { 'X-Guest-Id': id } : {}
}
