export const KEYBOARD_ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
  [' '],
] as const

export function normalizeKey(char: string): string {
  if (char === ' ') return ' '
  // Keep Devanagari / other scripts intact for Hindi InScript highlighting.
  if (/[\u0900-\u097F]/.test(char)) return char
  if (char.length === 1 && /[A-Z]/.test(char)) return char.toLowerCase()
  return char.toLowerCase()
}

export function displayKey(key: string, lang: 'en' | 'hi' = 'en'): string {
  if (key === ' ') return lang === 'hi' ? 'स्पेस' : 'space'
  return key
}
