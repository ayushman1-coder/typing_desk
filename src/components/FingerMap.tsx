'use client'

import {
  baseKey,
  FINGER_KEYBOARD,
  FINGERS,
  fingerFor,
  fingerKeyLabel,
} from '../lib/fingers'

type Props = {
  targetKey: string | null
  pressedKey: string | null
}

/**
 * Finger color legend + live keyboard.
 * Each key is tinted by its finger; the next key and the key you press light up.
 */
export function FingerMap({ targetKey, pressedKey }: Props) {
  const targetFinger = targetKey ? fingerFor(targetKey) : null
  const pressedFinger = pressedKey ? fingerFor(pressedKey) : null
  const targetBase = targetKey ? baseKey(targetKey) : null
  const pressedBase = pressedKey ? baseKey(pressedKey) : null
  const symbol = targetKey != null && targetKey !== '\n' && !targetFinger

  const spoken = symbol
    ? `Next character ${targetKey} is a symbol. Type it exactly.`
    : targetFinger
      ? `Next ${fingerKeyLabel(targetBase || '')} with ${targetFinger.name}${
          pressedBase ? `. Pressed ${fingerKeyLabel(pressedBase)}` : ''
        }.`
      : pressedBase
        ? `Pressed ${fingerKeyLabel(pressedBase)}.`
        : 'Finger keyboard ready.'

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
        <p className="text-xs font-medium uppercase tracking-wider text-pending">
          Finger keyboard
        </p>
        <p className="text-xs text-ink-soft" aria-live="polite">
          {spoken}
        </p>
      </div>

      <ul className="mb-3 flex flex-wrap gap-1.5" aria-label="Finger color legend">
        {order.map((id) => {
          const finger = FINGERS.find((f) => f.id === id)!
          const active = targetFinger?.id === finger.id
          const pressed = pressedFinger?.id === finger.id
          return (
            <li key={finger.id}>
              <div
                className={[
                  'inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5',
                  active || pressed ? 'border-ink/30' : 'border-edge',
                ].join(' ')}
                style={{
                  backgroundColor: active || pressed ? finger.soft : 'var(--panel-muted)',
                }}
                title={finger.name}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: finger.color }}
                  aria-hidden
                />
                <span className="text-[10px] font-semibold text-ink">{finger.short}</span>
              </div>
            </li>
          )
        })}
      </ul>

      <div
        className="w-full min-w-0 max-w-full overflow-x-auto"
        role="img"
        aria-label={spoken}
      >
        <div className="mx-auto flex w-full max-w-[40rem] flex-col items-center gap-1">
          {FINGER_KEYBOARD.map((row, ri) => (
            <div
              key={ri}
              className="flex w-full justify-center gap-0.5 sm:gap-1"
              style={{
                paddingLeft: ri === 1 ? '1.5%' : ri === 2 ? '3%' : ri === 3 ? '6%' : 0,
              }}
            >
              {row.map((key) => {
                const info = fingerFor(key)
                const isTarget = targetBase === key
                const isPressed = pressedBase === key
                return (
                  <div
                    key={`${ri}-${key}`}
                    className={[
                      'flex h-7 min-w-0 flex-1 items-center justify-center rounded-md border font-mono text-[9px] font-semibold uppercase transition-all duration-75 sm:h-9 sm:text-xs',
                      key === ' '
                        ? 'basis-[42%] sm:w-48 sm:flex-none sm:basis-auto'
                        : 'sm:w-8 sm:flex-none sm:basis-auto',
                      isPressed ? 'translate-y-[1px] scale-95 brightness-125' : '',
                      isTarget
                        ? 'ring-2 ring-ink ring-offset-1 ring-offset-[var(--panel)]'
                        : '',
                    ].join(' ')}
                    style={{
                      backgroundColor: info?.color ?? '#64748b',
                      borderColor: isPressed
                        ? 'var(--ink)'
                        : 'color-mix(in srgb, var(--ink) 16%, transparent)',
                      color: '#fff',
                      textShadow: '0 1px 1px rgba(0,0,0,0.35)',
                      opacity: isTarget || isPressed ? 1 : 0.88,
                    }}
                  >
                    {fingerKeyLabel(key)}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>

      {symbol && (
        <p className="mt-2 text-xs text-amber">
          Next <span className="font-mono font-semibold">{targetKey}</span> — type that symbol
          exactly.
        </p>
      )}
      <p className="mt-2 text-center text-[11px] text-pending">
        Key color = finger. Ring = next key. Bright press = what you just hit.
      </p>
    </div>
  )
}
