/**
 * Remington Gail (Unicode) input method.
 * Key map follows the SIL / typewriter layout used in CPCT and many state exams:
 * most letters are one key; ि is struck before its consonant; ो = ा+े, ौ = ा+ै.
 */

export type RemingtonStroke = {
  key: string
  shift: boolean
}

export type RemingtonState = {
  text: string
  pendingI: boolean
  pendingReph: boolean
}

const CONS = /[\u0915-\u0939\u0958-\u095F]/

type Emit =
  | { kind: 'char'; ch: string }
  | { kind: 'half'; ch: string }
  | { kind: 'matra'; ch: string }
  | { kind: 'before-i' }
  | { kind: 'reph' }
  | { kind: 'rakar' }
  | { kind: 'nukta' }
  | { kind: 'virama' }

const UNSHIFT: Record<string, Emit> = {
  '`': { kind: 'nukta' },
  '1': { kind: 'char', ch: '1' },
  '2': { kind: 'char', ch: '2' },
  '3': { kind: 'char', ch: '3' },
  '4': { kind: 'char', ch: '4' },
  '5': { kind: 'char', ch: '5' },
  '6': { kind: 'char', ch: '6' },
  '7': { kind: 'char', ch: '7' },
  '8': { kind: 'char', ch: '8' },
  '9': { kind: 'char', ch: '9' },
  '0': { kind: 'char', ch: '0' },
  '-': { kind: 'char', ch: ';' },
  '=': { kind: 'matra', ch: 'ृ' },
  q: { kind: 'matra', ch: 'ु' },
  w: { kind: 'matra', ch: 'ू' },
  e: { kind: 'char', ch: 'म' },
  r: { kind: 'char', ch: 'त' },
  t: { kind: 'char', ch: 'ज' },
  y: { kind: 'char', ch: 'ल' },
  u: { kind: 'char', ch: 'न' },
  i: { kind: 'char', ch: 'प' },
  o: { kind: 'char', ch: 'व' },
  p: { kind: 'char', ch: 'च' },
  '[': { kind: 'half', ch: 'ख' },
  ']': { kind: 'char', ch: ',' },
  '\\': { kind: 'char', ch: '(' },
  a: { kind: 'matra', ch: 'ं' },
  s: { kind: 'matra', ch: 'े' },
  d: { kind: 'char', ch: 'क' },
  f: { kind: 'before-i' },
  g: { kind: 'char', ch: 'ह' },
  h: { kind: 'matra', ch: 'ी' },
  j: { kind: 'char', ch: 'र' },
  k: { kind: 'matra', ch: 'ा' },
  l: { kind: 'char', ch: 'स' },
  ';': { kind: 'char', ch: 'य' },
  "'": { kind: 'half', ch: 'श' },
  z: { kind: 'rakar' },
  x: { kind: 'char', ch: 'ग' },
  c: { kind: 'char', ch: 'ब' },
  v: { kind: 'char', ch: 'अ' },
  b: { kind: 'char', ch: 'इ' },
  n: { kind: 'char', ch: 'द' },
  m: { kind: 'char', ch: 'उ' },
  ',': { kind: 'char', ch: 'ए' },
  '.': { kind: 'half', ch: 'ण' },
  '/': { kind: 'half', ch: 'ध' },
  ' ': { kind: 'char', ch: ' ' },
}

const SHIFT: Record<string, Emit> = {
  '~': { kind: 'char', ch: 'द्य' },
  '!': { kind: 'char', ch: '।' },
  '@': { kind: 'char', ch: '/' },
  '#': { kind: 'matra', ch: 'ः' },
  $: { kind: 'char', ch: '*' },
  '%': { kind: 'char', ch: '-' },
  '^': { kind: 'char', ch: '‘' },
  '&': { kind: 'char', ch: '’' },
  '*': { kind: 'char', ch: 'द्ध' },
  '(': { kind: 'char', ch: 'त्र' },
  ')': { kind: 'char', ch: 'ऋ' },
  _: { kind: 'char', ch: '.' },
  '+': { kind: 'virama' },
  Q: { kind: 'char', ch: 'फ' },
  W: { kind: 'matra', ch: 'ॅ' },
  E: { kind: 'half', ch: 'म' },
  R: { kind: 'half', ch: 'त' },
  T: { kind: 'half', ch: 'ज' },
  Y: { kind: 'half', ch: 'ल' },
  U: { kind: 'half', ch: 'न' },
  I: { kind: 'half', ch: 'प' },
  O: { kind: 'half', ch: 'व' },
  P: { kind: 'half', ch: 'च' },
  '{': { kind: 'half', ch: 'क्ष' },
  '}': { kind: 'char', ch: 'द्व' },
  '|': { kind: 'char', ch: ')' },
  A: { kind: 'matra', ch: 'ा' },
  S: { kind: 'matra', ch: 'ै' },
  D: { kind: 'half', ch: 'क' },
  F: { kind: 'half', ch: 'थ' },
  G: { kind: 'char', ch: 'ळ' },
  H: { kind: 'half', ch: 'भ' },
  J: { kind: 'char', ch: 'श्र' },
  K: { kind: 'char', ch: 'ज्ञ' },
  L: { kind: 'half', ch: 'स' },
  ':': { kind: 'char', ch: 'रू' },
  '"': { kind: 'half', ch: 'ष' },
  Z: { kind: 'reph' },
  X: { kind: 'half', ch: 'ग' },
  C: { kind: 'half', ch: 'ब' },
  V: { kind: 'char', ch: 'ट' },
  B: { kind: 'char', ch: 'ठ' },
  N: { kind: 'char', ch: 'छ' },
  M: { kind: 'char', ch: 'ड' },
  '<': { kind: 'char', ch: 'ढ' },
  '>': { kind: 'char', ch: 'झ' },
  '?': { kind: 'half', ch: 'घ' },
}

export const REMINGTON_ROWS: string[][] = [
  ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='],
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']', '\\'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'"],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
  [' '],
]

export function remingtonLabel(key: string, shift: boolean): string {
  const table = shift ? SHIFT : UNSHIFT
  const lookupKey = shift ? (key.length === 1 ? key.toUpperCase() : key) : key
  const emit =
    table[lookupKey] ??
    table[key] ??
    (shift ? SHIFT[shiftPunct(key)] : UNSHIFT[key])
  if (!emit) return key
  if (emit.kind === 'char') return emit.ch
  if (emit.kind === 'half') return emit.ch + '्'
  if (emit.kind === 'matra') return emit.ch
  if (emit.kind === 'before-i') return 'ि'
  if (emit.kind === 'reph') return 'र्'
  if (emit.kind === 'rakar') return '्र'
  if (emit.kind === 'nukta') return '़'
  if (emit.kind === 'virama') return '्'
  return key
}

function shiftPunct(key: string): string {
  const map: Record<string, string> = {
    '`': '~',
    '1': '!',
    '2': '@',
    '3': '#',
    '4': '$',
    '5': '%',
    '6': '^',
    '7': '&',
    '8': '*',
    '9': '(',
    '0': ')',
    '-': '_',
    '=': '+',
    '[': '{',
    ']': '}',
    '\\': '|',
    ';': ':',
    "'": '"',
    ',': '<',
    '.': '>',
    '/': '?',
  }
  return map[key] ?? key.toUpperCase()
}

function emitFor(key: string, shift: boolean): Emit | null {
  if (key === ' ') return { kind: 'char', ch: ' ' }
  if (shift) {
    const k = key.length === 1 && /[a-z]/.test(key) ? key.toUpperCase() : shiftPunct(key)
    return SHIFT[k] ?? SHIFT[key] ?? null
  }
  return UNSHIFT[key] ?? null
}

function lastChar(text: string): string {
  const arr = Array.from(text)
  return arr[arr.length - 1] ?? ''
}

function dropLast(text: string): string {
  const arr = Array.from(text)
  arr.pop()
  return arr.join('')
}

function applyMatra(text: string, matra: string): string {
  const last = lastChar(text)
  if (last === 'ा' && matra === 'े') return dropLast(text) + 'ो'
  if (last === 'ा' && matra === 'ै') return dropLast(text) + 'ौ'
  if (last === '्' && matra === 'ा') {
    // half + ा → full consonant (already has virama)
    return dropLast(text)
  }
  return text + matra
}

function attachPending(text: string, ch: string, state: RemingtonState): string {
  let out = text + ch
  if (state.pendingReph) out = text + 'र्' + ch
  if (state.pendingI) out += 'ि'
  return out
}

export function emptyRemington(): RemingtonState {
  return { text: '', pendingI: false, pendingReph: false }
}

export function remingtonBackspace(state: RemingtonState): RemingtonState {
  if (state.pendingI || state.pendingReph) {
    return { ...state, pendingI: false, pendingReph: false }
  }
  return { text: dropLast(state.text), pendingI: false, pendingReph: false }
}

export function remingtonType(state: RemingtonState, key: string, shift: boolean): RemingtonState {
  if (key === 'Backspace') return remingtonBackspace(state)
  const emit = emitFor(key, shift)
  if (!emit) {
    if (key.length === 1) {
      return { text: state.text + key, pendingI: false, pendingReph: false }
    }
    return state
  }
  if (emit.kind === 'before-i') return { ...state, pendingI: true }
  if (emit.kind === 'reph') return { ...state, pendingReph: true }
  if (emit.kind === 'rakar') {
    return { text: state.text + '्र', pendingI: false, pendingReph: false }
  }
  if (emit.kind === 'nukta') {
    return { text: state.text + '़', pendingI: false, pendingReph: false }
  }
  if (emit.kind === 'virama') {
    return { text: state.text + '्', pendingI: false, pendingReph: false }
  }
  if (emit.kind === 'matra') {
    const last = lastChar(state.text)
    if (last === '्' && emit.ch === 'ा') {
      // ख् + ा = ख
      return { text: dropLast(state.text), pendingI: false, pendingReph: false }
    }
    return {
      text: applyMatra(state.text, emit.ch),
      pendingI: false,
      pendingReph: false,
    }
  }
  if (emit.kind === 'half') {
    const ch = emit.ch + '्'
    const next = attachPending(state.text, ch, state)
    return { text: next, pendingI: false, pendingReph: false }
  }
  // char
  const ch = emit.ch
  if (CONS.test(ch) || ch.length > 1) {
    return {
      text: attachPending(state.text, ch, state),
      pendingI: false,
      pendingReph: false,
    }
  }
  return { text: state.text + ch, pendingI: false, pendingReph: false }
}

export function remingtonTypeText(keys: string): string {
  let state = emptyRemington()
  for (const ch of keys) {
    const shift = ch !== ch.toLowerCase() || '~!@#$%^&*()_+{}|:"<>?'.includes(ch)
    const physical = shift && /[A-Z]/.test(ch) ? ch.toLowerCase() : unshiftPunct(ch)
    state = remingtonType(state, physical, shift)
  }
  return state.text
}

function unshiftPunct(ch: string): string {
  const map: Record<string, string> = {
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
  return map[ch] ?? ch
}

/** Reverse map for next-key hints (common syllables). */
const CHAR_TO_STROKES: Array<{ ch: string; keys: string }> = [
  { ch: 'ो', keys: 'ks' },
  { ch: 'ौ', keys: 'kS' },
  { ch: 'य', keys: ';' },
  { ch: 'ज', keys: 't' },
  { ch: 'न', keys: 'u' },
  { ch: 'ा', keys: 'k' },
  { ch: 'क', keys: 'd' },
  { ch: 'े', keys: 's' },
  { ch: 'ै', keys: 'S' },
  { ch: 'ि', keys: 'f' },
  { ch: 'ी', keys: 'h' },
  { ch: 'ु', keys: 'q' },
  { ch: 'ू', keys: 'w' },
  { ch: 'ं', keys: 'a' },
  { ch: 'र', keys: 'j' },
  { ch: 'स', keys: 'l' },
  { ch: 'त', keys: 'r' },
  { ch: 'म', keys: 'e' },
  { ch: 'प', keys: 'i' },
  { ch: 'व', keys: 'o' },
  { ch: 'ल', keys: 'y' },
  { ch: 'ह', keys: 'g' },
  { ch: 'ग', keys: 'x' },
  { ch: 'ब', keys: 'c' },
  { ch: 'द', keys: 'n' },
  { ch: 'च', keys: 'p' },
  { ch: 'अ', keys: 'v' },
  { ch: 'इ', keys: 'b' },
  { ch: 'उ', keys: 'm' },
  { ch: 'ए', keys: ',' },
  { ch: 'ख', keys: '[k' },
  { ch: 'भ', keys: 'Hk' },
  { ch: 'थ', keys: 'Fk' },
  { ch: 'श', keys: "'k" },
  { ch: 'ष', keys: '"k' },
  { ch: 'फ', keys: 'Q' },
  { ch: 'ट', keys: 'V' },
  { ch: 'ठ', keys: 'B' },
  { ch: 'छ', keys: 'N' },
  { ch: 'ड', keys: 'M' },
  { ch: 'ढ', keys: '<' },
  { ch: 'झ', keys: '>' },
  { ch: 'घ', keys: '?k' },
  { ch: 'ण', keys: '.k' },
  { ch: 'ज्ञ', keys: 'K' },
  { ch: 'श्र', keys: 'J' },
  { ch: 'त्र', keys: '(' },
  { ch: '्', keys: 'D' },
  { ch: ' ', keys: ' ' },
  { ch: '।', keys: '!' },
]

export function remingtonKeysForChar(ch: string): { key: string; shift: boolean }[] {
  const hit = CHAR_TO_STROKES.find((row) => row.ch === ch)
  if (!hit) return []
  return Array.from(hit.keys).map((k) => ({
    key: /[A-Z]/.test(k) || '~!@#$%^&*()_+{}|:"<>?'.includes(k) ? unshiftPunct(k) : k.toLowerCase(),
    shift: /[A-Z]/.test(k) || '~!@#$%^&*()_+{}|:"<>?'.includes(k),
  }))
}

export function remingtonKeysForText(text: string): { key: string; shift: boolean }[] {
  const out: { key: string; shift: boolean }[] = []
  const chars = Array.from(text)
  for (let i = 0; i < chars.length; i++) {
    const two = chars[i] + (chars[i + 1] ?? '')
    if (two === '्र' || two === 'र्') {
      const spec = two === '्र' ? 'z' : 'Z'
      out.push({ key: 'z', shift: spec === 'Z' })
      i += 1
      continue
    }
    const strokes = remingtonKeysForChar(chars[i])
    if (strokes.length) out.push(...strokes)
  }
  return out
}

export function runRemingtonAcceptance(): string[] {
  const fails: string[] = []
  const yojana = remingtonTypeText(';kstuk')
  if (yojana !== 'योजना') fails.push(`योजना: got ${yojana}`)
  const kaun = remingtonTypeText('dkSu')
  if (kaun !== 'कौन') fails.push(`कौन: got ${kaun}`)
  return fails
}
