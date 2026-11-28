export const KEYBOARD_ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
  [' '],
] as const

export function normalizeKey(char: string): string {
  if (char === ' ') return ' '
  if (char.length === 1 && /[A-Z]/.test(char)) return char.toLowerCase()
  return char.toLowerCase()
}

export function displayKey(key: string): string {
  if (key === ' ') return 'space'
  return key
}
