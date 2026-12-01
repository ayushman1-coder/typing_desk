/**
 * Hindi InScript labels on a US QWERTY physical keyboard.
 * Each entry: unshifted Devanagari (or digit), shifted Devanagari.
 */

export type InscriptLabel = {
  primary: string
  shift: string
}

/** Physical base key → InScript glyphs (as on the reference layout). */
export const INSCRIPT_BY_KEY: Record<string, InscriptLabel> = {
  '`': { primary: 'ॉ', shift: 'ो' },
  '1': { primary: '१', shift: 'ऍ' },
  '2': { primary: '२', shift: 'ॅ' },
  '3': { primary: '३', shift: '्र' },
  '4': { primary: '४', shift: 'र्' },
  '5': { primary: '५', shift: 'ज्ञ' },
  '6': { primary: '६', shift: 'त्र' },
  '7': { primary: '७', shift: 'क्ष' },
  '8': { primary: '८', shift: 'श्र' },
  '9': { primary: '९', shift: '(' },
  '0': { primary: '०', shift: ')' },
  '-': { primary: '़', shift: 'ः' },
  '=': { primary: 'ृ', shift: 'ऋ' },
  q: { primary: 'ौ', shift: 'औ' },
  w: { primary: 'ै', shift: 'ऐ' },
  e: { primary: 'ा', shift: 'आ' },
  r: { primary: 'ी', shift: 'ई' },
  t: { primary: 'ू', shift: 'ऊ' },
  y: { primary: 'ब', shift: 'भ' },
  u: { primary: 'ह', shift: 'ङ' },
  i: { primary: 'ग', shift: 'घ' },
  o: { primary: 'द', shift: 'ध' },
  p: { primary: 'ज', shift: 'झ' },
  '[': { primary: 'ड', shift: 'ढ' },
  ']': { primary: '़', shift: 'ञ' },
  '\\': { primary: 'ॉ', shift: 'ऑ' },
  a: { primary: 'ो', shift: 'ओ' },
  s: { primary: 'े', shift: 'ए' },
  d: { primary: '्', shift: 'अ' },
  f: { primary: 'ि', shift: 'इ' },
  g: { primary: 'ु', shift: 'उ' },
  h: { primary: 'प', shift: 'फ' },
  j: { primary: 'र', shift: 'ऱ' },
  k: { primary: 'क', shift: 'ख' },
  l: { primary: 'त', shift: 'थ' },
  ';': { primary: 'च', shift: 'छ' },
  "'": { primary: 'ट', shift: 'ठ' },
  z: { primary: 'ॆ', shift: 'ऎ' },
  x: { primary: 'ॉ', shift: 'ऍ' },
  c: { primary: 'म', shift: 'ण' },
  v: { primary: 'न', shift: 'ऩ' },
  b: { primary: 'व', shift: 'ळ' },
  n: { primary: 'ल', shift: 'ऴ' },
  m: { primary: 'स', shift: 'श' },
  ',': { primary: ',', shift: 'ष' },
  '.': { primary: '.', shift: '।' },
  '/': { primary: 'य', shift: 'य़' },
  ' ': { primary: ' ', shift: ' ' },
}

const CHAR_TO_KEY = new Map<string, string>()
for (const [key, label] of Object.entries(INSCRIPT_BY_KEY)) {
  if (label.primary.trim()) CHAR_TO_KEY.set(label.primary, key)
  if (label.shift.trim() && label.shift !== label.primary) {
    CHAR_TO_KEY.set(label.shift, key)
  }
}

/** Map a typed/target character to the physical key (Latin or InScript). */
/** True when this InScript character is the shifted glyph on its key (for example अ). */
export function inscriptUsesShift(char: string): boolean {
  const key = physicalKeyForChar(char)
  if (!key) return false
  const label = INSCRIPT_BY_KEY[key]
  return !!label && label.shift === char && label.primary !== char
}

export function physicalKeyForChar(char: string): string | null {
  if (!char) return null
  if (char === ' ' || char === '\n') return ' '
  const fromInscript = CHAR_TO_KEY.get(char)
  if (fromInscript) return fromInscript
  // Latin / punctuation fall through to baseKey in fingers.ts
  return null
}

export function isDevanagari(char: string): boolean {
  return /[\u0900-\u097F]/.test(char)
}
