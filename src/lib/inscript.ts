/**
 * Hindi InScript labels on a US QWERTY physical keyboard.
 * Each entry: unshifted Devanagari (or digit), shifted Devanagari.
 */

export type InscriptLabel = {
  primary: string
  shift: string
}

/** Physical base key → InScript glyphs. Digits stay 0-9, as printed in the papers. */
export const INSCRIPT_BY_KEY: Record<string, InscriptLabel> = {
  '`': { primary: 'ॊ', shift: 'ऒ' },
  '1': { primary: '1', shift: 'ऍ' },
  '2': { primary: '2', shift: 'ॅ' },
  '3': { primary: '3', shift: '्र' },
  '4': { primary: '4', shift: 'र्' },
  '5': { primary: '5', shift: 'ज्ञ' },
  '6': { primary: '6', shift: 'त्र' },
  '7': { primary: '7', shift: 'क्ष' },
  '8': { primary: '8', shift: 'श्र' },
  '9': { primary: '9', shift: '(' },
  '0': { primary: '0', shift: ')' },
  '-': { primary: '-', shift: 'ः' },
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
  x: { primary: 'ं', shift: 'ँ' },
  c: { primary: 'म', shift: 'ण' },
  v: { primary: 'न', shift: 'ऩ' },
  b: { primary: 'व', shift: 'ऴ' },
  n: { primary: 'ल', shift: 'ळ' },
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
