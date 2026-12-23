import { localDay } from './dates'
import { readStorage, STORAGE, writeStorage } from './storageKeys'

export type Streak = { count: number; lastDay: string }

function yesterday(now: Date): string {
  const y = new Date(now)
  y.setDate(y.getDate() - 1)
  return localDay(y)
}

function storedStreak(): Streak {
  try {
    const raw = readStorage(STORAGE.streak, STORAGE.streakLegacy)
    const row = raw ? (JSON.parse(raw) as Partial<Streak>) : null
    if (row && typeof row.count === 'number' && typeof row.lastDay === 'string') {
      return { count: row.count, lastDay: row.lastDay }
    }
  } catch {
    /* ignore */
  }
  return { count: 0, lastDay: '' }
}

/** The streak as of today: a missed day shows 0, not the old count. */
export function loadStreak(now = new Date()): Streak {
  const row = storedStreak()
  if (row.lastDay && row.lastDay < yesterday(now)) return { count: 0, lastDay: row.lastDay }
  return row
}

/** Count today. Called after every saved practice run and every mock. */
export function bumpStreak(now = new Date()): Streak {
  const prev = storedStreak()
  const today = localDay(now)
  if (prev.lastDay === today) return prev
  const next: Streak = {
    count: prev.lastDay === yesterday(now) ? prev.count + 1 : 1,
    lastDay: today,
  }
  writeStorage(STORAGE.streak, JSON.stringify(next), STORAGE.streakLegacy)
  return next
}
