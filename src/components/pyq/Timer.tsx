'use client'

import { useEffect, useState } from 'react'

type Props = {
  durationSec: number | null
  startedAt?: string | null
  running?: boolean
  onExpire?: () => void
  className?: string
}

export function Timer({
  durationSec,
  startedAt,
  running = true,
  onExpire,
  className,
}: Props) {
  const [now, setNow] = useState(() => Date.now())
  const hasCountdown = durationSec != null && durationSec > 0
  const startMs = startedAt ? new Date(startedAt).getTime() : now
  const elapsed = Math.max(0, Math.floor((now - startMs) / 1000))
  const remaining = hasCountdown
    ? Math.max(0, (durationSec as number) - elapsed)
    : elapsed

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [running])

  useEffect(() => {
    if (hasCountdown && remaining === 0 && running) onExpire?.()
  }, [hasCountdown, remaining, running, onExpire])

  return (
    <div className={className}>
      <span
        className={`font-mono text-lg font-semibold tabular-nums ${
          hasCountdown && remaining <= 60 ? 'text-wrong' : 'text-ink'
        }`}
      >
        {formatTime(hasCountdown ? remaining : elapsed)}
      </span>
    </div>
  )
}

function formatTime(total: number): string {
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
