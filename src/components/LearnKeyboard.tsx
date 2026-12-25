'use client'

import { baseKey } from '../lib/fingers'
import { KEYBOARD_ROWS, displayKey } from '../lib/keyLayout'

type Props = {
  unlocked: Set<string>
  nextLetters: string[]
  targetKey: string | null
  pressedKey: string | null
  onSelectKey?: (key: string) => void
  caption?: string
  /** Shown for a sign made with Shift or missing from the drawing. {char} and {key} are filled in. */
  signHint?: { shift: string; plain: string }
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
  signHint,
  allOpen = false,
}: Props) {
  // A sign such as ? shares a key with /, so that key lights up.
  const sign = targetKey != null && /^[^\sA-Za-z\u0900-\u097F]$/.test(targetKey) ? targetKey : null
  const signKey = sign ? baseKey(sign) : null
  const target = signKey ?? normalizeTarget(targetKey)
  const drawn = KEYBOARD_ROWS.some((row) => (row as readonly string[]).includes(target ?? ''))
  const hint =
    signHint && sign && signKey && (signKey !== sign || !drawn)
      ? (signKey !== sign ? signHint.shift : signHint.plain)
          .replace('{char}', () => sign)
          .replace('{key}', () => signKey)
      : null
  const pressed = normalizeTarget(pressedKey)
  const nextSet = new Set(nextLetters.map((k) => k.toLowerCase()))
  const open = new Set(
    [...unlocked].map((k) => k.toLowerCase()).filter((k) => k === ' ' || /[a-z;,./]/.test(k)),
  )
  open.add(' ')

  const spoken =
    target != null
      ? `Next key: ${displayKey(target)}`
      : 'Keyboard shows unlocked, locked, and next keys'

  return (
    <section className="mt-4 w-full min-w-0" aria-label="Learning keyboard">
      <p className="sr-only" aria-live="polite">
        {spoken}
      </p>
      <div className="mx-auto flex w-full max-w-[46rem] flex-col gap-2 sm:gap-2.5">
        {KEYBOARD_ROWS.map((row, ri) => (
          <div
            key={ri}
            className="flex w-full justify-center gap-1 sm:gap-2"
            style={{ paddingLeft: ri === 1 ? '3%' : ri === 2 ? '9%' : 0 }}
          >
            {row.map((key) => {
              const unlockedKey = open.has(key)
              const isNextUnlock = nextSet.has(key)
              const isTarget = target === key
              const isPressed = pressed === key
              const className = [
                'keycap',
                key === ' ' ? 'mx-auto w-1/2 flex-none' : 'flex-1',
                !unlockedKey ? 'keycap-locked' : '',
                isNextUnlock && !unlockedKey ? 'keycap-soon' : '',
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
                  {key === ' ' ? '' : key}
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <p className="mt-4 text-center text-base text-ink-soft">
        {hint ?? caption ??
          (allOpen
            ? 'All keys are open. The accent key is the next character to type.'
            : 'Raised keys are open. Faded keys are locked. The accent key is the next character to type.')}
      </p>
    </section>
  )
}
