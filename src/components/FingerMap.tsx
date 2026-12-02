'use client'

import {
  baseKey,
  FINGER_KEYBOARD,
  FINGER_LEGEND_ORDER,
  FINGERS,
  fingerFor,
  fingerKeyLabel,
  latinNeedsShift,
  preferredShiftKey,
} from '../lib/fingers'
import {
  INSCRIPT_BY_KEY,
  inscriptUsesShift,
  isDevanagari,
  physicalKeyForChar,
} from '../lib/inscript'
import { remingtonLabel } from '../lib/remington'
import { t, type UiLang } from '../lib/i18n'

export type KeyboardLayout = 'english' | 'hindi' | 'remington'

type Props = {
  targetKey: string | null
  pressedKey: string | null
  /** English QWERTY, Hindi InScript, or Remington Gail labels. */
  layout?: KeyboardLayout
  remingtonHint?: { key: string; shift: boolean }[]
  remingtonSpoken?: string
  uiLang?: UiLang
}

function resolvePhysical(char: string | null): string | null {
  if (char == null) return null
  if (char === '\n') return null
  const fromInscript = physicalKeyForChar(char)
  if (fromInscript) return fromInscript
  return baseKey(char)
}

/**
 * Finger-colored live keyboard (English diagram colors).
 * Hindi/Mixed exam uses the InScript glyph overlay on the same keys.
 */
export function FingerMap({
  targetKey,
  pressedKey,
  layout = 'english',
  remingtonHint = [],
  remingtonSpoken,
  uiLang = 'en',
}: Props) {
  const copy = t(uiLang)
  const hindi = layout === 'hindi' || layout === 'remington'
  const remington = layout === 'remington'
  const remTargets = new Set(remingtonHint.map((s) => s.key))
  const remNeedsShift = remington && Boolean(remingtonHint[0]?.shift)
  const targetBase = remington
    ? remingtonHint[0]?.key ?? resolvePhysical(targetKey)
    : resolvePhysical(targetKey)
  const pressedBase = resolvePhysical(pressedKey)
  const targetFinger = targetBase ? fingerFor(targetBase) : null
  const pressedFinger = pressedBase ? fingerFor(pressedBase) : null
  const symbol =
    targetKey != null &&
    targetKey !== '\n' &&
    !targetFinger &&
    !(hindi && isDevanagari(targetKey) && physicalKeyForChar(targetKey))
  const shiftOn =
    remNeedsShift ||
    (targetKey != null &&
      (inscriptUsesShift(targetKey) ||
        (!isDevanagari(targetKey) && latinNeedsShift(targetKey))))
  /** Opposite-hand Shift only — never highlight both Shift keys. */
  const shiftKey = shiftOn && targetBase ? preferredShiftKey(targetBase) : null
  const rows = [...FINGER_KEYBOARD.slice(0, 4), ['shift-l', ' ', 'shift-r']]
  const shiftLabel = (key: string) => (key === 'shift-l' ? '⇧ L' : '⇧ R')

  const shiftSide =
    shiftKey === 'shift-l' ? 'left Shift (⇧ L)' : shiftKey === 'shift-r' ? 'right Shift (⇧ R)' : 'Shift'
  const remingtonOrder =
    remingtonSpoken ||
    (remington && remingtonHint.length
      ? `Remington order: ${remingtonHint
          .map((s) => (s.shift ? `Shift+${s.key}` : s.key))
          .join(' then ')}`
      : '')
  const spoken = remington && remingtonOrder
    ? remingtonOrder
    : symbol
      ? `Next character ${targetKey} is a symbol. Type it exactly.`
      : targetFinger
        ? `Next ${
            shiftOn
              ? `${shiftSide} + ${fingerKeyLabel(targetBase!)}`
              : fingerKeyLabel(targetBase!)
          } with ${targetFinger.name}${
            pressedBase ? `. Pressed ${fingerKeyLabel(pressedBase)}` : ''
          }.`
        : pressedBase
          ? `Pressed ${fingerKeyLabel(pressedBase)}.`
          : hindi
            ? copy.kbInscript
            : copy.kbEnglish

  return (
    <div className="mt-4 w-full min-w-0">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wider text-pending">
          {remington ? copy.kbRemington : hindi ? copy.kbInscript : copy.kbEnglish}
        </p>
        <p className="text-xs text-ink-soft" aria-live="polite">
          {spoken}
        </p>
      </div>

      <ul className="mb-3 flex flex-wrap gap-1.5" aria-label="Finger color legend">
        {FINGER_LEGEND_ORDER.map((id) => {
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
        className="w-full min-w-0 max-w-full overflow-x-auto pb-1"
        role="img"
        aria-label={spoken}
      >
        {/* Cap width so keys stay compact — stretch to fill on phones, not ultra-wide desktops. */}
        <div className="mx-auto flex w-full max-w-[22.5rem] flex-col items-center gap-1 sm:max-w-[32rem] md:max-w-[36rem]">
          {rows.map((row, ri) => (
            <div
              key={ri}
              className="flex w-full justify-center gap-0.5 sm:gap-1"
              style={{
                paddingLeft: ri === 1 ? '1.5%' : ri === 2 ? '4%' : ri === 3 ? '6%' : 0,
              }}
            >
              {row.map((key) => {
                const isShift = key === 'shift-l' || key === 'shift-r'
                const info = isShift
                  ? FINGERS.find(
                      (f) => f.id === (key === 'shift-l' ? 'left-pinky' : 'right-pinky'),
                    )
                  : fingerFor(key)
                const isTarget =
                  (remington &&
                    (remTargets.has(key) || (isShift && shiftKey === key))) ||
                  (!remington && (targetBase === key || shiftKey === key))
                const pressedNeedsShift =
                  pressedKey != null &&
                  !isDevanagari(pressedKey) &&
                  latinNeedsShift(pressedKey)
                const pressedShiftKey =
                  pressedNeedsShift && pressedBase
                    ? preferredShiftKey(pressedBase)
                    : null
                const isPressed =
                  pressedBase === key ||
                  (isShift &&
                    (pressedShiftKey === key ||
                      ((pressedKey === 'shift' ||
                        pressedKey === 'Shift' ||
                        pressedKey === 'ShiftLeft' ||
                        pressedKey === 'ShiftRight') &&
                        shiftKey === key)))
                const inscript = INSCRIPT_BY_KEY[key]
                return (
                  <div
                    key={`${ri}-${key}`}
                    className={[
                      'relative flex min-w-0 flex-col items-center justify-center rounded-md border transition-all duration-75',
                      hindi ? 'h-9 sm:h-11' : 'h-7 sm:h-8',
                      key === ' '
                        ? 'min-w-0 flex-[4.2] basis-0'
                        : isShift
                          ? 'min-w-0 flex-[1.85] basis-0'
                          : 'min-w-0 flex-1 basis-0',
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
                      opacity: isTarget || isPressed ? 1 : 0.9,
                    }}
                  >
                    {isShift ? (
                      <span className="font-mono text-[10px] font-bold tracking-tight sm:text-xs">
                        {shiftLabel(key)}
                      </span>
                    ) : remington && key !== ' ' ? (
                      <>
                        <span className="absolute left-0.5 top-0.5 font-mono text-[8px] uppercase opacity-80 sm:text-[9px]">
                          {fingerKeyLabel(key)}
                        </span>
                        <span className="absolute right-0.5 top-0.5 font-['Noto_Sans_Devanagari',sans-serif] text-[9px] leading-none opacity-90 sm:text-[10px]">
                          {remingtonLabel(key, true)}
                        </span>
                        <span className="mt-1 font-['Noto_Sans_Devanagari',sans-serif] text-[13px] font-semibold leading-none sm:text-[15px]">
                          {remingtonLabel(key, false)}
                        </span>
                      </>
                    ) : hindi && inscript && key !== ' ' ? (
                      <>
                        <span className="absolute left-0.5 top-0.5 font-mono text-[8px] uppercase opacity-80 sm:text-[9px]">
                          {fingerKeyLabel(key)}
                        </span>
                        <span className="absolute right-0.5 top-0.5 font-['Noto_Sans_Devanagari',sans-serif] text-[9px] leading-none opacity-90 sm:text-[10px]">
                          {inscript.shift}
                        </span>
                        <span className="mt-1 font-['Noto_Sans_Devanagari',sans-serif] text-[13px] font-semibold leading-none sm:text-[15px]">
                          {inscript.primary}
                        </span>
                      </>
                    ) : (
                      <span className="font-mono text-[9px] font-semibold uppercase sm:text-xs">
                        {fingerKeyLabel(key)}
                      </span>
                    )}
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
        {remington ? copy.kbFootRe : hindi ? copy.kbFootIn : copy.kbFootEn}
      </p>
    </div>
  )
}
