'use client'

import { displayKey, KEYBOARD_ROWS } from '../lib/keyLayout'

type Props = {
  targetKey: string | null
  pressedKey: string | null
}

export function LiveKeyboard({ targetKey, pressedKey }: Props) {
  const status =
    targetKey != null
      ? `Next key: ${displayKey(targetKey)}${
          pressedKey != null ? `. Just pressed: ${displayKey(pressedKey)}` : ''
        }`
      : 'No target key'

  return (
    <div className="mt-8 w-full min-w-0 overflow-x-auto" role="img" aria-label={status}>
      <p className="mb-3 text-sm font-medium text-ink-soft">Live keyboard</p>
      <div className="sr-only" aria-live="polite">
        {status}
      </div>
      <div
        className="mx-auto flex w-full max-w-full flex-col items-center gap-1 sm:gap-1.5"
        aria-hidden="true"
      >
        {KEYBOARD_ROWS.map((row, ri) => (
          <div
            key={ri}
            className="flex w-full max-w-[36rem] justify-center gap-1 sm:gap-1.5"
            style={{ paddingLeft: ri === 1 ? '3%' : ri === 2 ? '6%' : 0 }}
          >
            {row.map((key) => {
              const isTarget = targetKey === key
              const isPressed = pressedKey === key
              return (
                <div
                  key={key}
                  className={[
                    'flex h-8 min-w-0 flex-1 items-center justify-center rounded-md border font-mono text-[10px] font-semibold uppercase transition-all duration-75 sm:h-10 sm:max-w-10 sm:flex-none sm:rounded-lg sm:text-xs',
                    key === ' '
                      ? 'max-w-none basis-[45%] sm:w-52 sm:flex-none sm:basis-auto'
                      : 'sm:w-9',
                    isPressed
                      ? 'translate-y-[2px] scale-95 border-amber bg-amber text-ink shadow-none'
                      : isTarget
                        ? 'border-brand bg-brand/25 text-ink shadow-[0_0_0_2px_rgba(13,148,136,0.35)]'
                        : 'border-edge bg-panel text-pending',
                  ].join(' ')}
                >
                  {displayKey(key)}
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <p className="mt-2 text-center text-[11px] text-pending">
        Teal = next key · amber press = what you just hit
      </p>
    </div>
  )
}
