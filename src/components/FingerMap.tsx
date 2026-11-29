'use client'

import {
  baseKey,
  FINGER_KEYBOARD,
  FINGERS,
  fingerFor,
  fingerKeyLabel,
  type FingerInfo,
} from '../lib/fingers'

type Props = {
  targetKey: string | null
  pressedKey: string | null
}

export function FingerMap({ targetKey, pressedKey }: Props) {
  const targetFinger = targetKey ? fingerFor(targetKey) : null
  const pressedFinger = pressedKey ? fingerFor(pressedKey) : null
  const targetBase = targetKey ? baseKey(targetKey) : null
  const pressedBase = pressedKey ? baseKey(pressedKey) : null
  const symbol = targetKey != null && targetKey !== '\n' && !targetFinger

  const spoken = symbol
    ? `Next character ${targetKey} is a symbol. Type it exactly.`
    : targetFinger
      ? `Next ${fingerKeyLabel(targetBase || '')} with ${targetFinger.name}.`
      : 'Finger map ready.'

  return (
    <div className="mt-6 w-full min-w-0 max-w-full">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <p className="text-sm font-medium text-ink-soft">Finger map</p>
        <p className="text-xs text-pending" aria-live="polite">
          {spoken}
        </p>
      </div>

      <div className="mb-4 flex items-end justify-center gap-6 sm:gap-10" aria-hidden="true">
        <HandDiagram
          side="left"
          active={targetFinger?.hand === 'left' ? targetFinger.id : null}
          pressed={pressedFinger?.hand === 'left' ? pressedFinger.id : null}
        />
        <HandDiagram
          side="right"
          active={targetFinger?.hand === 'right' ? targetFinger.id : null}
          pressed={pressedFinger?.hand === 'right' ? pressedFinger.id : null}
        />
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {FINGERS.filter((f) => f.id !== 'thumb').map((finger) => (
          <FingerCard
            key={finger.id}
            finger={finger}
            active={targetFinger?.id === finger.id}
            pressed={pressedFinger?.id === finger.id}
          />
        ))}
        <FingerCard
          finger={FINGERS.find((f) => f.id === 'thumb')!}
          active={targetFinger?.id === 'thumb'}
          pressed={pressedFinger?.id === 'thumb'}
        />
      </div>

      <div className="mt-4 w-full min-w-0 max-w-full" aria-hidden="true">
        <div className="mx-auto flex w-full max-w-[40rem] flex-col items-center gap-1">
          {FINGER_KEYBOARD.map((row, ri) => (
            <div key={ri} className="flex w-full justify-center gap-0.5 sm:gap-1">
              {row.map((key) => {
                const info = fingerFor(key)
                const isTarget = targetBase === key
                const isPressed = pressedBase === key
                return (
                  <div
                    key={`${ri}-${key}`}
                    className={[
                      'flex h-8 min-w-0 flex-1 items-center justify-center rounded-md border font-mono text-[10px] font-semibold uppercase transition-transform sm:h-9 sm:text-xs',
                      key === ' '
                        ? 'basis-[42%] sm:w-48 sm:flex-none sm:basis-auto'
                        : 'sm:w-9 sm:flex-none sm:basis-auto',
                      isPressed ? 'scale-95 brightness-110' : '',
                      isTarget
                        ? 'ring-2 ring-ink ring-offset-2 ring-offset-[var(--panel)] dark:ring-offset-[var(--panel)]'
                        : '',
                    ].join(' ')}
                    style={{
                      backgroundColor: info?.color ?? '#64748b',
                      borderColor: 'color-mix(in srgb, var(--ink) 18%, transparent)',
                      color: '#fff',
                      textShadow: '0 1px 1px rgba(0,0,0,0.35)',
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
        <p className="mt-3 rounded-xl border border-amber/40 bg-amber/15 px-3 py-2 text-sm text-ink">
          Next character <span className="font-mono font-semibold">{targetKey}</span> is not a
          single QWERTY legend key. Type that exact symbol.
        </p>
      )}
      <p className="mt-2 text-center text-[11px] text-pending">
        Color is the finger. The lit key is the one to press now. Capitals use Shift on the opposite
        hand. Same map in light and dark.
      </p>
    </div>
  )
}

function HandDiagram({
  side,
  active,
  pressed,
}: {
  side: 'left' | 'right'
  active: FingerInfo['id'] | null
  pressed: FingerInfo['id'] | null
}) {
  const order =
    side === 'left'
      ? (['left-side', 'left-middle', 'left-index'] as const)
      : (['right-index', 'right-inner', 'right-side'] as const)
  const fingers = order.map((id) => FINGERS.find((f) => f.id === id)!)
  const heights = side === 'left' ? ['h-16', 'h-20', 'h-24'] : ['h-24', 'h-20', 'h-14']

  return (
    <div className="flex flex-col items-center gap-1">
      <div className={`flex items-end gap-1 ${side === 'right' ? 'flex-row' : ''}`}>
        {fingers.map((finger, i) => {
          const on = active === finger.id || pressed === finger.id
          return (
            <div key={finger.id} className="flex w-8 flex-col items-center gap-1 sm:w-10">
              <div
                className={`w-7 rounded-t-full border sm:w-8 ${heights[i]} ${
                  on ? 'scale-105 border-ink/40' : 'border-edge opacity-90'
                }`}
                style={{ backgroundColor: finger.color }}
              />
            </div>
          )
        })}
      </div>
      <div
        className="h-8 w-full rounded-b-2xl border border-edge"
        style={{
          background:
            side === 'left'
              ? 'linear-gradient(90deg,#7c3aed,#0284c7,#0f766e)'
              : 'linear-gradient(90deg,#059669,#e11d48,#ea580c)',
        }}
      />
      <p className="text-[10px] font-semibold uppercase tracking-wider text-pending">
        {side === 'left' ? 'Left hand' : 'Right hand'}
      </p>
    </div>
  )
}

function FingerCard({
  finger,
  active,
  pressed,
}: {
  finger: FingerInfo
  active: boolean
  pressed: boolean
}) {
  return (
    <div
      className={`rounded-xl border px-3 py-2 transition ${
        active ? 'border-ink/25' : 'border-edge'
      } ${pressed ? 'scale-[0.99]' : ''}`}
      style={{
        backgroundColor: active ? finger.soft : 'var(--panel)',
      }}
    >
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-edge"
          style={{ backgroundColor: finger.color }}
        />
        <p className="text-xs font-semibold text-ink">{finger.name}</p>
      </div>
      <p className="mt-1 font-mono text-[11px] uppercase leading-relaxed text-ink-soft">
        {finger.keys
          .filter((k) => !/[0-9\-=\[\]]/.test(k))
          .map((k) => fingerKeyLabel(k))
          .join(' ')}
      </p>
    </div>
  )
}
