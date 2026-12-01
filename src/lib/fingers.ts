/**
 * Standard touch-typing finger map (reference: proper finger placement).
 * Colors match the usual diagram: pinky pink, ring orange, middle lime,
 * index green, thumb sky blue.
 */

export type FingerId =
  | 'thumb'
  | 'left-pinky'
  | 'left-ring'
  | 'left-middle'
  | 'left-index'
  | 'right-index'
  | 'right-middle'
  | 'right-ring'
  | 'right-pinky'

export type FingerInfo = {
  id: FingerId
  name: string
  short: string
  hand: 'left' | 'right' | 'thumb'
  keys: string[]
  color: string
  soft: string
}

export const FINGERS: FingerInfo[] = [
  {
    id: 'left-pinky',
    name: 'Left pinky',
    short: 'L pinky',
    hand: 'left',
    keys: ['`', '1', 'q', 'a', 'z'],
    color: '#ec4899',
    soft: 'rgba(236, 72, 153, 0.16)',
  },
  {
    id: 'left-ring',
    name: 'Left ring',
    short: 'L ring',
    hand: 'left',
    keys: ['2', 'w', 's', 'x'],
    color: '#f59e0b',
    soft: 'rgba(245, 158, 11, 0.16)',
  },
  {
    id: 'left-middle',
    name: 'Left middle',
    short: 'L middle',
    hand: 'left',
    keys: ['3', 'e', 'd', 'c'],
    color: '#a3e635',
    soft: 'rgba(163, 230, 53, 0.18)',
  },
  {
    id: 'left-index',
    name: 'Left index',
    short: 'L index',
    hand: 'left',
    keys: ['4', '5', 'r', 't', 'f', 'g', 'v', 'b'],
    color: '#16a34a',
    soft: 'rgba(22, 163, 74, 0.16)',
  },
  {
    id: 'right-index',
    name: 'Right index',
    short: 'R index',
    hand: 'right',
    keys: ['6', '7', 'y', 'u', 'h', 'j', 'n', 'm'],
    color: '#15803d',
    soft: 'rgba(21, 128, 61, 0.16)',
  },
  {
    id: 'right-middle',
    name: 'Right middle',
    short: 'R middle',
    hand: 'right',
    keys: ['8', 'i', 'k', ','],
    color: '#a3e635',
    soft: 'rgba(163, 230, 53, 0.18)',
  },
  {
    id: 'right-ring',
    name: 'Right ring',
    short: 'R ring',
    hand: 'right',
    keys: ['9', 'o', 'l', '.'],
    color: '#f59e0b',
    soft: 'rgba(245, 158, 11, 0.16)',
  },
  {
    id: 'right-pinky',
    name: 'Right pinky',
    short: 'R pinky',
    hand: 'right',
    keys: ['0', '-', '=', 'p', '[', ']', '\\', ';', "'", '/'],
    color: '#ec4899',
    soft: 'rgba(236, 72, 153, 0.16)',
  },
  {
    id: 'thumb',
    name: 'Thumb',
    short: 'Thumb',
    hand: 'thumb',
    keys: [' '],
    color: '#38bdf8',
    soft: 'rgba(56, 189, 248, 0.18)',
  },
]

const KEY_TO_FINGER = new Map<string, FingerInfo>()
for (const finger of FINGERS) {
  for (const key of finger.keys) KEY_TO_FINGER.set(key, finger)
}

/** Shifted glyphs → the physical key that types them on a US QWERTY board. */
const SHIFT_TO_BASE: Record<string, string> = {
  '~': '`',
  '!': '1',
  '@': '2',
  '#': '3',
  $: '4',
  '%': '5',
  '^': '6',
  '&': '7',
  '*': '8',
  '(': '9',
  ')': '0',
  _: '-',
  '+': '=',
  '{': '[',
  '}': ']',
  '|': '\\',
  ':': ';',
  '"': "'",
  '<': ',',
  '>': '.',
  '?': '/',
}

export function baseKey(char: string): string {
  if (char === ' ' || char === '\n') return ' '
  if (SHIFT_TO_BASE[char]) return SHIFT_TO_BASE[char]
  if (char.length === 1 && char >= 'A' && char <= 'Z') return char.toLowerCase()
  return char.toLowerCase()
}

export function fingerFor(char: string): FingerInfo | null {
  return KEY_TO_FINGER.get(baseKey(char)) ?? null
}

export const FINGER_KEYBOARD: string[][] = [
  ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='],
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']', '\\'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'"],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
  [' '],
]

export function latinNeedsShift(char: string): boolean {
  if (char >= 'A' && char <= 'Z') return true
  return Object.prototype.hasOwnProperty.call(SHIFT_TO_BASE, char)
}

/** Opposite-hand Shift: left-hand letters use the right Shift key. */
export function preferredShiftKey(base: string): 'shift-l' | 'shift-r' {
  return fingerFor(base)?.hand === 'right' ? 'shift-l' : 'shift-r'
}

export function fingerKeyLabel(key: string): string {
  if (key === ' ') return 'space'
  if (key === '`') return '`'
  if (key === "'") return "'"
  if (key === '\\') return '\\'
  return key
}

/** Finger order for the compact legend (left → right). */
export const FINGER_LEGEND_ORDER: FingerId[] = [
  'left-pinky',
  'left-ring',
  'left-middle',
  'left-index',
  'thumb',
  'right-index',
  'right-middle',
  'right-ring',
  'right-pinky',
]
