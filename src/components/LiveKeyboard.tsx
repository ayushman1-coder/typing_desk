import { displayKey, KEYBOARD_ROWS } from '../lib/keyLayout'

type Props = {
  targetKey: string | null
  pressedKey: string | null
}

export function LiveKeyboard({ targetKey, pressedKey }: Props) {
  return (
    <div className="mt-8">
      <p className="mb-3 text-sm font-medium text-ink-soft">Live keyboard</p>
      <div className="flex flex-col items-center gap-1.5">
        {KEYBOARD_ROWS.map((row, ri) => (
          <div
            key={ri}
            className="flex gap-1.5"
            style={{ marginLeft: ri === 1 ? 14 : ri === 2 ? 28 : 0 }}
          >
            {row.map((key) => {
              const isTarget = targetKey === key
              const isPressed = pressedKey === key
              return (
                <div
                  key={key}
                  className={[
                    'flex h-9 items-center justify-center rounded-lg border font-mono text-[11px] font-semibold uppercase transition-all duration-75 sm:h-10 sm:text-xs',
                    key === ' ' ? 'w-40 sm:w-52' : 'w-8 sm:w-9',
                    isPressed
                      ? 'translate-y-[2px] scale-95 border-amber bg-amber text-ink shadow-none'
                      : isTarget
                        ? 'border-teal bg-teal/25 text-ink shadow-[0_0_0_2px_rgba(13,148,136,0.35)]'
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
