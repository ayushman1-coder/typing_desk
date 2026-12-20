'use client'

import { KEYBOARD_ROWS, displayKey } from '../lib/keyLayout'

type Props = {
  unlocked: Set<string>
  nextLetters: string[]
  targetKey: string | null
  pressedKey: string | null
  onSelectKey?: (key: string) => void
  caption?: string
  allOpen?: boolean
}

function normalizeTarget(key: string | null): string | null {
  if (key == null || key === '\n') return null
  if (key === ' ') return ' '
  if (key.length === 1 && /[A-Za-z;]/.test(key)) return key.toLowerCase()
  return key.toLowerCase()
}

export function LearnKeyboard({
  unlocked,
  nextLetters,
  targetKey,
  pressedKey,
  onSelectKey,
  caption,
  allOpen = false,
}: Props) {
  const target = normalizeTarget(targetKey)
  const pressed = normalizeTarget(pressedKey)
  const nextSet = new Set(nextLetters.map((k) => k.toLowerCase()))
  const open = new Set(
    [...unlocked].map((k) => k.toLowerCase()).filter((k) => k === ' ' || /[a-z;]/.test(k)),
  )
  open.add(' ')

  const spoken =
    target != null
      ? `Next key: ${displayKey(target)}`
      : 'Keyboard shows unlocked, locked, and next keys'

  return (
    <section className="mt-5 w-full min-w-0" aria-label="Learning keyboard">
      <p className="sr-only" aria-live="polite">
        {spoken}
      </p>
      <div className="mx-auto flex w-full max-w-[40rem] flex-col gap-1 sm:gap-1.5">
        {KEYBOARD_ROWS.map((row, ri) => (
          <div
            key={ri}
            className="flex w-full justify-center gap-1 sm:gap-1.5"
            style={{ paddingLeft: ri === 1 ? '4%' : ri === 2 ? '8%' : 0 }}
          >
            {row.map((key) => {
              const unlockedKey = open.has(key)
              const isNextUnlock = nextSet.has(key)
              const isTarget = target === key
              const isPressed = pressed === key
              const className = [
                'keycap',
                key === ' ' ? 'min-w-[42%] flex-1 sm:min-w-[14rem]' : 'flex-1 sm:w-10 sm:flex-none',
                !unlockedKey && !isNextUnlock ? 'keycap-locked' : '',
                isNextUnlock && !unlockedKey ? 'border-amber/70 text-ink' : '',
                isTarget ? 'keycap-next' : '',
                isPressed ? 'keycap-pressed' : '',
              ]
                .filter(Boolean)
                .join(' ')

              if (unlockedKey && onSelectKey && key !== ' ') {
                return (
                  <button
                    key={key}
                    type="button"
                    className={className}
                    aria-label={`${displayKey(key)}${isTarget ? ', next key' : ', unlocked'}`}
                    onClick={() => onSelectKey(key)}
                  >
                    {key}
                  </button>
                )
              }

              return (
                <div
                  key={key}
                  className={className}
                  aria-hidden="true"
                  title={
                    isTarget
                      ? 'Next key'
                      : unlockedKey
                        ? 'Unlocked'
                        : isNextUnlock
                          ? 'Next to unlock'
                          : 'Locked'
                  }
                >
                  {key === ' ' ? 'space' : key}
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <p className="mt-3 text-center text-xs text-ink-soft">
        {caption ??
          (allOpen
            ? 'All keys are open. The accent key is the next character to type.'
            : 'Raised keys are open. Faded keys are locked. The accent key is the next character to type.')}
      </p>
    </section>
  )
}
