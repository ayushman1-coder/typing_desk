/** Finger groups for the typing legend. Matches the Exam Practice finger map. */

export type FingerId =
  | 'thumb'
  | 'left-side'
  | 'left-middle'
  | 'left-index'
  | 'right-index'
  | 'right-inner'
  | 'right-side'

export type FingerInfo = {
  id: FingerId
  name: string
  short: string
  hand: 'left' | 'right' | 'thumb'
  keys: string[]
  /** Solid fill used on keys and hand tips — readable on light and dark. */
  color: string
  /** Softer surface for cards in light mode */
  soft: string
}

export const FINGERS: FingerInfo[] = [
  {
    id: 'left-side',
    name: 'Left ring (side)',
    short: 'L ring',
    hand: 'left',
    // User map: A Q Z X C V (+ digits that sit under that reach)
    keys: ['1', 'q', 'a', 'z', 'x', 'c', 'v'],
    color: '#7c3aed',
    soft: 'rgba(124, 58, 237, 0.14)',
  },
  {
    id: 'left-middle',
    name: 'Left middle',
    short: 'L middle',
    hand: 'left',
    keys: ['s', 'd', 'f', 'b'],
    color: '#0284c7',
    soft: 'rgba(2, 132, 199, 0.14)',
  },
  {
    id: 'left-index',
    name: 'Left index',
    short: 'L index',
    hand: 'left',
    keys: ['2', '3', '4', '5', 'w', 'e', 'r', 't', 'g', 'h'],
    color: '#0f766e',
    soft: 'rgba(15, 118, 110, 0.14)',
  },
  {
    id: 'right-index',
    name: 'Right index',
    short: 'R index',
    hand: 'right',
    keys: ['6', '7', '8', 'y', 'u', 'i', 'j', 'k', 'l'],
    color: '#059669',
    soft: 'rgba(5, 150, 105, 0.14)',
  },
  {
    id: 'right-inner',
    name: 'Right index (inner)',
    short: 'R inner',
    hand: 'right',
    keys: ['n', 'm', ',', ';', "'"],
    color: '#e11d48',
    soft: 'rgba(225, 29, 72, 0.14)',
  },
  {
    id: 'right-side',
    name: 'Right side',
    short: 'R side',
    hand: 'right',
    // User map: O P ] ' / . — apostrophe stays on inner; side keeps punctuation cluster
    keys: ['9', '0', 'o', 'p', '[', ']', '-', '=', '/', '.'],
    color: '#ea580c',
    soft: 'rgba(234, 88, 12, 0.14)',
  },
  {
    id: 'thumb',
    name: 'Thumb',
    short: 'Thumb',
    hand: 'thumb',
    keys: [' '],
    color: '#d97706',
    soft: 'rgba(217, 119, 6, 0.14)',
  },
]

const KEY_TO_FINGER = new Map<string, FingerInfo>()
for (const finger of FINGERS) {
  for (const key of finger.keys) KEY_TO_FINGER.set(key, finger)
}

/** Shifted glyphs → the physical key that types them on a US/UK QWERTY board. */
const SHIFT_TO_BASE: Record<string, string> = {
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
  '~': '`',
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
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='],
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'"],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
  [' '],
]

export function fingerKeyLabel(key: string): string {
  if (key === ' ') return 'space'
  if (key === "'") return "'"
  return key
}
