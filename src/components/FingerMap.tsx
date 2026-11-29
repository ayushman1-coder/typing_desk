'use client'

import {
  baseKey,
  FINGERS,
  fingerFor,
  fingerKeyLabel,
} from '../lib/fingers'

type Props = {
  targetKey: string | null
  pressedKey: string | null
}

/** Compact color legend — one chip per finger, no full keyboard. */
export function FingerMap({ targetKey, pressedKey }: Props) {
  const targetFinger = targetKey ? fingerFor(targetKey) : null
  const pressedFinger = pressedKey ? fingerFor(pressedKey) : null
  const targetBase = targetKey ? baseKey(targetKey) : null
  const symbol = targetKey != null && targetKey !== '\n' && !targetFinger

  const spoken = symbol
    ? `Next character ${targetKey} is a symbol. Type it exactly.`
    : targetFinger
      ? `Next ${fingerKeyLabel(targetBase || '')} with ${targetFinger.name}.`
      : 'Finger colors ready.'

  const order = [
    'left-side',
    'left-middle',
    'left-index',
    'thumb',
    'right-index',
    'right-inner',
    'right-side',
  ] as const

  return (
    <div className="mt-4 w-full min-w-0">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wider text-pending">Finger colors</p>
        <p className="text-xs text-ink-soft" aria-live="polite">
          {spoken}
        </p>
      </div>

      <ul className="flex flex-wrap gap-1.5" aria-label="Finger color legend">
        {order.map((id) => {
          const finger = FINGERS.find((f) => f.id === id)!
          const active = targetFinger?.id === finger.id
          const pressed = pressedFinger?.id === finger.id
          const letterKeys = finger.keys
            .filter((k) => !/[0-9\-=\[\]]/.test(k))
            .map((k) => fingerKeyLabel(k))
            .join(' ')

          return (
            <li key={finger.id}>
              <div
                className={[
                  'inline-flex max-w-full items-center gap-1.5 rounded-lg border px-2 py-1 transition',
                  active || pressed ? 'border-ink/30 shadow-sm' : 'border-edge',
                  pressed ? 'scale-[0.98]' : '',
                ].join(' ')}
                style={{
                  backgroundColor: active || pressed ? finger.soft : 'var(--panel-muted)',
                }}
                title={`${finger.name}: ${letterKeys}`}
              >
                <span
                  className={[
                    'h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10 dark:ring-white/20',
                    active ? 'ring-2 ring-ink' : '',
                  ].join(' ')}
                  style={{ backgroundColor: finger.color }}
                  aria-hidden
                />
                <span className="text-[11px] font-semibold text-ink">{finger.short}</span>
                <span className="hidden font-mono text-[10px] uppercase text-ink-soft sm:inline">
                  {letterKeys}
                </span>
              </div>
            </li>
          )
        })}
      </ul>

      {symbol && (
        <p className="mt-2 text-xs text-amber">
          Next <span className="font-mono font-semibold">{targetKey}</span> — type that symbol
          exactly.
        </p>
      )}
    </div>
  )
}
