'use client'

import { FINGER_NAMES } from '../lib/fingerNames'
import { baseKey, fingerFor, type FingerId } from '../lib/fingers'
import type { UiLang } from '../lib/i18n'
import { KEYBOARD_ROWS } from '../lib/keyLayout'

type Props = {
  unlocked: Set<string>
  nextLetters: string[]
  targetKey: string | null
  pressedKey: string | null
  onSelectKey?: (key: string) => void
  /** Shown while there is no key to press. */
  caption: string
  /** What to do for a character made with Shift, and the name of the space bar. */
  signHint: { shift: string; space: string }
  allOpen?: boolean
  /** The number row, for lessons that use it. */
  numbers?: boolean
  uiLang: UiLang
}

/** Widths are in keys, as on a real board: a letter is 1, Tab is 1.5. */
type Cap = [key: string, width?: number]
const wide = (key: string) => key.length > 1

const NUMBER_ROW: Cap[] = [...'`1234567890-='].map((k): Cap => [k]).concat([['back', 2]])
const ROWS: Cap[][] = [
  [['tab', 1.5], ...KEYBOARD_ROWS[0].map((k): Cap => [k]), ['['], [']'], ['\\', 1.5]],
  [['caps', 1.75], ...KEYBOARD_ROWS[1].map((k): Cap => [k]), ["'"], ['enter', 2.25]],
  [['shift-left', 2.25], ...KEYBOARD_ROWS[2].map((k): Cap => [k]), ['shift-right', 2.75]],
]
const LETTER_KEYS = new Set<string>(KEYBOARD_ROWS.flat())
const CAP_NAMES: Record<string, string> = {
  tab: 'tab',
  caps: 'caps',
  enter: 'enter',
  back: 'back',
  'shift-left': 'shift',
  'shift-right': 'shift',
}

const HANDS: FingerId[][] = [
  ['left-pinky', 'left-ring', 'left-middle', 'left-index'],
  ['right-index', 'right-middle', 'right-ring', 'right-pinky'],
]

export function LearnKeyboard({
  unlocked,
  nextLetters,
  targetKey,
  pressedKey,
  onSelectKey,
  caption,
  signHint,
  allOpen = false,
  numbers = false,
  uiLang,
}: Props) {
  // Hindi letters are not on this drawing.
  const char = targetKey && targetKey !== '\n' && !/[\u0900-\u097F]/.test(targetKey) ? targetKey : null
  const target = char ? baseKey(char) : null
  const finger = char ? fingerFor(char) : null
  const shifted = char != null && char !== ' ' && (/[A-Z]/.test(char) || target !== char)
  // Shift is held with the hand that is not pressing the letter.
  const shiftKey = !shifted ? null : finger?.hand === 'left' ? 'shift-right' : 'shift-left'
  const holding: FingerId | null = !shifted
    ? null
    : finger?.hand === 'left'
      ? 'right-pinky'
      : 'left-pinky'
  const pressed = pressedKey ? baseKey(pressedKey) : null
  const next = new Set(nextLetters.map((k) => k.toLowerCase()))
  const isOpen = (key: string) => allOpen || key === ' ' || unlocked.has(key)

  const drawCap = ([key, width = 1]: Cap) => {
    const open = isOpen(key)
    const isTarget = target === key
    const style = { '--w': width * 4 } as React.CSSProperties
    if (wide(key)) {
      return (
        <span
          key={key}
          className={`keycap keycap-side ${shiftKey === key ? 'keycap-hold' : ''}`}
          style={style}
          aria-hidden="true"
        >
          {CAP_NAMES[key]}
        </span>
      )
    }
    const className = [
      'keycap',
      LETTER_KEYS.has(key) ? '' : 'keycap-extra',
      open ? '' : 'keycap-locked',
      !open && next.has(key) ? 'keycap-soon' : '',
      isTarget ? 'keycap-next' : '',
      pressed === key ? 'keycap-pressed' : '',
      key === 'f' || key === 'j' ? 'keycap-home' : '',
    ]
      .filter(Boolean)
      .join(' ')
    if (open && onSelectKey && /[a-z]/.test(key)) {
      return (
        <button
          key={key}
          type="button"
          className={className}
          style={style}
          aria-label={`${key}${isTarget ? ', next key' : ', unlocked'}`}
          onClick={() => onSelectKey(key)}
        >
          {key}
        </button>
      )
    }
    return (
      <span key={key} className={className} style={style} aria-hidden="true">
        {key}
      </span>
    )
  }

  const drawHand = (hand: FingerId[]) => (
    <span className="hand" aria-hidden="true">
      {hand.map((id) => (
        <span
          key={id}
          data-finger={id}
          data-on={finger?.id === id ? 'press' : holding === id ? 'hold' : undefined}
        />
      ))}
    </span>
  )

  const names = FINGER_NAMES[uiLang]
  return (
    <section className="mt-6 w-full min-w-0" aria-label="Learning keyboard">
      <p className="sr-only" aria-live="polite">
        {target ? `Next key: ${target === ' ' ? 'space' : target}` : ''}
      </p>
      <div className="mx-auto w-full max-w-[54rem]">
        {(numbers ? [NUMBER_ROW, ...ROWS] : ROWS).map((row, i) => (
          <div
            key={row[0][0]}
            className={`key-row ${numbers && i === 0 ? 'max-sm:hidden' : ''}`}
            data-row={numbers ? i - 1 : i}
          >
            {row.map(drawCap)}
          </div>
        ))}
        <div className="key-row key-row-space">
          {drawHand(HANDS[0])}
          <span
            className={`keycap key-space ${target === ' ' ? 'keycap-next' : ''} ${pressed === ' ' ? 'keycap-pressed' : ''}`}
            aria-hidden="true"
          />
          {drawHand(HANDS[1])}
        </div>
      </div>
      <p className="mt-3 text-center text-ink-soft">
        {!char || !finger ? (
          caption
        ) : (
          <>
            <span className={`mr-2 text-ink ${shifted ? 'font-mono font-medium' : 'font-medium uppercase'}`}>
              {char === ' ' ? signHint.space : char}
            </span>{' '}
            {shifted
              ? signHint.shift.replace('{key}', () => target!.toUpperCase())
              : names[finger.id]}
          </>
        )}
      </p>
    </section>
  )
}
