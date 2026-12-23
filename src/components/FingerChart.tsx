import { FINGER_KEYBOARD, FINGER_LEGEND_ORDER, FINGERS, fingerFor } from '../lib/fingers'
import { INSCRIPT_BY_KEY } from '../lib/inscript'
import { remingtonLabel } from '../lib/remington'
import type { UiLang } from '../lib/i18n'

const HI: Record<string, string> = {
  'left-pinky': 'बाईं कनिष्ठा',
  'left-ring': 'बाईं अनामिका',
  'left-middle': 'बाईं मध्यमा',
  'left-index': 'बाईं तर्जनी',
  thumb: 'अँगूठा',
  'right-index': 'दाईं तर्जनी',
  'right-middle': 'दाईं मध्यमा',
  'right-ring': 'दाईं अनामिका',
  'right-pinky': 'दाईं कनिष्ठा',
}
const EN: Record<string, string> = {
  'left-pinky': 'Left little finger',
  'left-ring': 'Left ring finger',
  'left-middle': 'Left middle finger',
  'left-index': 'Left first finger',
  thumb: 'Thumb',
  'right-index': 'Right first finger',
  'right-middle': 'Right middle finger',
  'right-ring': 'Right ring finger',
  'right-pinky': 'Right little finger',
}

type Props = { uiLang: UiLang; layout: 'english' | 'inscript' | 'remington' }

/** A combining sign needs a carrier to be readable on its own. */
const shown = (glyph: string) => (/^[\u0900-\u0903\u093C\u093E-\u094F]/.test(glyph) ? `◌${glyph}` : glyph)

/** Which finger presses which key. Hindi layouts show the plain and Shift letters. */
export function FingerChart({ uiLang, layout }: Props) {
  const names = uiLang === 'hi' ? HI : EN
  // The number row is a later step for a beginner, so the chart starts at the letters.
  const rows = [...FINGER_KEYBOARD.slice(layout === 'english' ? 1 : 0, 4), [' ']]
  return (
    <div>
      <div className="flex flex-col gap-1" aria-hidden="true">
        {rows.map((row, ri) => (
          <div key={ri} className="flex justify-center gap-0.5 sm:gap-1">
            {row.map((key) => {
              const finger = fingerFor(key)
              const labels =
                key === ' '
                  ? [uiLang === 'hi' ? 'स्पेस' : 'space']
                  : layout === 'inscript'
                    ? [INSCRIPT_BY_KEY[key]?.shift ?? '', INSCRIPT_BY_KEY[key]?.primary ?? key]
                    : layout === 'remington'
                      ? [remingtonLabel(key, true), remingtonLabel(key, false)]
                      : [key]
              const home = key === 'f' || key === 'j'
              return (
                <span
                  key={key}
                  className={`flex min-w-0 flex-col items-center justify-center rounded-[0.6rem] border-b-4 text-ink ${
                    key === ' ' ? 'h-9 w-1/2' : 'max-w-11 flex-1'
                  } ${layout === 'english' ? 'h-9 text-base font-bold uppercase sm:h-12 sm:text-lg' : 'h-12 text-xs sm:h-14 sm:text-sm'}`}
                  style={{ backgroundColor: finger?.soft, borderColor: finger?.color }}
                >
                  {labels.map((label, i) => (
                    <span key={i} className={`leading-tight ${labels.length > 1 && i === 0 ? 'opacity-70' : 'font-semibold'}`}>
                      {layout === 'english' ? label : shown(label)}
                    </span>
                  ))}
                  {home && <span className="mt-0.5 h-0.5 w-3 rounded bg-ink" />}
                </span>
              )
            })}
          </div>
        ))}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-base text-ink-soft sm:grid-cols-3">
        {FINGER_LEGEND_ORDER.map((id) => {
          const finger = FINGERS.find((f) => f.id === id)!
          const letters = finger.keys.filter((k) => /[a-z;,./]/.test(k)).join(' ').toUpperCase()
          return (
            <li key={id} className="flex items-start gap-2">
              <span
                className="mt-1 h-4 w-4 shrink-0 rounded-md"
                style={{ backgroundColor: finger.color }}
                aria-hidden="true"
              />
              <span>
                <span className="font-semibold text-ink">{names[id]}</span>
                {letters && <span className="block text-base">{letters}</span>}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
