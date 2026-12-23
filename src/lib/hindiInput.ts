import { INSCRIPT_BY_KEY } from './inscript'
import { remingtonType, unshiftPunct, type RemingtonState } from './remington'

export type HindiLayoutId = 'inscript' | 'remington'

/** Marks no layout key gives. Shown as buttons beside the Hindi typing box. */
export const EXTRA_MARKS: Record<HindiLayoutId, string[]> = {
  inscript: [':', '?', '"', '/', ';', '!', '%'],
  remington: [':', '?', '"', '!', '%', 'ऊ', 'ँ', 'ञ', '़'],
}

/** A plain Latin key press, which the site turns into Hindi itself. */
export function isLatinKey(key: string): boolean {
  return key.length === 1 && key >= ' ' && key <= '~'
}

/**
 * Apply one key of the chosen layout to the text before the caret.
 * Works from an ordinary English keyboard, so no system Hindi keyboard is needed.
 */
export function typeHindiKey(
  layout: HindiLayoutId,
  state: RemingtonState,
  key: string,
  shift: boolean,
): RemingtonState {
  // Caps Lock changes the letter but not the physical key, so only Shift counts.
  const base = unshiftPunct(key).toLowerCase()
  const shifted = shift || base !== key.toLowerCase()
  if (layout === 'remington') return remingtonType(state, base, shifted)
  const label = INSCRIPT_BY_KEY[base]
  const ch = label ? (shifted ? label.shift : label.primary) : key
  return { text: state.text + ch, pendingI: false, pendingReph: false }
}
