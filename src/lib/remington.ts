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

const VOWEL_JOIN: Record<string, string> = {
  'अा': 'आ',
  'आे': 'ओ',
  'आै': 'औ',
  'आॅ': 'ऑ',
  'एे': 'ऐ',
  'उू': 'ऊ',
  'ाॅ': 'ॉ',
  'ॅं': 'ँ',
}

function applyMatra(text: string, matra: string): string {
  const last = lastChar(text)
  // Independent vowels are struck in two parts: अ + ा = आ, then े = ओ or ै = औ.
  const joined = VOWEL_JOIN[last + matra]
  if (joined) return dropLast(text) + joined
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
  if (emit.kind === 'reph') {
    // इ + reph key is how ई is struck.
    if (lastChar(state.text) === 'इ') {
      return { text: dropLast(state.text) + 'ई', pendingI: false, pendingReph: false }
    }
    return { ...state, pendingReph: true }
  }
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

export function unshiftPunct(ch: string): string {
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

const SHIFT_CHARS = '~!@#$%^&*()_+{}|:"<>?'

function keysToStrokes(keys: string): RemingtonStroke[] {
  return Array.from(keys).map((k) => ({
    key: /[A-Z]/.test(k) || SHIFT_CHARS.includes(k) ? unshiftPunct(k) : k.toLowerCase(),
    shift: /[A-Z]/.test(k) || SHIFT_CHARS.includes(k),
  }))
}

const CONS_SET = new Set(
  'कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहळ'.split(''),
)

const FULL_CONS: Record<string, string> = {
  क: 'd',
  ख: '[k',
  ग: 'x',
  घ: '?k',
  च: 'p',
  छ: 'N',
  ज: 't',
  झ: '>',
  ट: 'V',
  ठ: 'B',
  ड: 'M',
  ढ: '<',
  ण: '.k',
  त: 'r',
  थ: 'Fk',
  द: 'n',
  ध: '/k',
  न: 'u',
  प: 'i',
  फ: 'Q',
  ब: 'c',
  भ: 'Hk',
  म: 'e',
  य: ';',
  र: 'j',
  ल: 'y',
  व: 'o',
  श: "'k",
  ष: '"k',
  स: 'l',
  ह: 'g',
  ळ: 'G',
}

const HALF_CONS: Record<string, string> = {
  क: 'D',
  ख: '[',
  ग: 'X',
  घ: '?',
  च: 'P',
  ज: 'T',
  ण: '.',
  त: 'R',
  थ: 'F',
  ध: '/',
  न: 'U',
  प: 'I',
  ब: 'C',
  भ: 'H',
  म: 'E',
  ल: 'Y',
  व: 'O',
  श: "'",
  ष: '"',
  स: 'L',
}

const MATRA_KEYS: Record<string, string> = {
  '\u093e': 'k',
  '\u0940': 'h',
  '\u0941': 'q',
  '\u0942': 'w',
  '\u0943': '=',
  '\u0947': 's',
  '\u0948': 'S',
  '\u094b': 'ks',
  '\u094c': 'kS',
  '\u0945': 'W',
  '\u0902': 'a',
  '\u0903': '#',
}

const INDEP: Record<string, string> = {
  अ: 'v',
  इ: 'b',
  उ: 'm',
  ए: ',',
  ऋ: ')',
  ' ': ' ',
  '।': '!',
  ',': ']',
  '.': '_',
}

const CONJUNCTS: Array<{ uni: string; keys: string }> = [
  { uni: 'क्ष', keys: '{k' },
  { uni: 'ज्ञ', keys: 'K' },
  { uni: 'श्र', keys: 'J' },
  { uni: 'त्र', keys: '(' },
  { uni: 'द्य', keys: '~' },
  { uni: 'द्व', keys: '}' },
  { uni: 'द्ध', keys: '*' },
]

export function remainingAfterTyped(passage: string, typed: string): string {
  const p = Array.from(passage)
  const t = Array.from(typed)
  let i = 0
  while (i < p.length && i < t.length && p[i] === t[i]) i += 1
  return p.slice(i).join('')
}

function takeCluster(chars: string[]): { cluster: string; rest: string[] } {
  if (chars.length === 0) return { cluster: '', rest: chars }
  if (!CONS_SET.has(chars[0]) && chars[0] !== 'र') {
    return { cluster: chars[0], rest: chars.slice(1) }
  }
  let i = 0
  if (chars[0] === 'र' && chars[1] === '्' && CONS_SET.has(chars[2] ?? '')) {
    i = 2
  }
  const conj = CONJUNCTS.find((c) => chars.slice(i).join('').startsWith(c.uni))
  if (conj) {
    i += Array.from(conj.uni).length
  } else {
    while (i < chars.length && CONS_SET.has(chars[i])) {
      i += 1
      if (chars[i] === '़') i += 1
      if (chars[i] === '्' && CONS_SET.has(chars[i + 1] ?? '')) {
        i += 1
        continue
      }
      break
    }
  }
  if (chars[i] === '़') i += 1
  if (chars[i] === '्' && chars[i + 1] === 'र') i += 2
  if (chars[i] && 'ािीुूृेैोौॅ'.includes(chars[i])) i += 1
  if (chars[i] && 'ंःँ'.includes(chars[i])) i += 1
  return { cluster: chars.slice(0, i).join(''), rest: chars.slice(i) }
}

function strokesForCluster(cluster: string): RemingtonStroke[] {
  if (!cluster) return []
  if (INDEP[cluster]) return keysToStrokes(INDEP[cluster])
  const chars = Array.from(cluster)
  const strokes: RemingtonStroke[] = []
  let i = 0
  let reph = false
  if (chars[0] === 'र' && chars[1] === '्' && CONS_SET.has(chars[2] ?? '')) {
    reph = true
    i = 2
  }
  let matra = ''
  let nasal = ''
  let rakar = false
  if (chars.length && 'ंःँ'.includes(chars[chars.length - 1] ?? '')) {
    nasal = chars.pop() ?? ''
  }
  if (chars.length && 'ािीुूृेैोौॅ'.includes(chars[chars.length - 1] ?? '')) {
    matra = chars.pop() ?? ''
  }
  if (chars[chars.length - 2] === '्' && chars[chars.length - 1] === 'र' && i < chars.length - 2) {
    rakar = true
    chars.pop()
    chars.pop()
  }
  const body = chars.slice(i).join('')
  const conj = CONJUNCTS.find((c) => body === c.uni || body.startsWith(c.uni))
  if (matra === 'ि') strokes.push(...keysToStrokes('f'))
  if (reph) strokes.push(...keysToStrokes('Z'))
  if (conj && body.startsWith(conj.uni)) {
    strokes.push(...keysToStrokes(conj.keys))
  } else {
    const consOnly = body.split('्').filter((c) => c && CONS_SET.has(c[0]!))
    consOnly.forEach((c, idx) => {
      const letter = c[0]!
      const half = idx < consOnly.length - 1
      const keys = half ? (HALF_CONS[letter] ?? FULL_CONS[letter]) : FULL_CONS[letter]
      if (keys) strokes.push(...keysToStrokes(keys))
    })
    if (consOnly.length === 0 && INDEP[body]) {
      strokes.push(...keysToStrokes(INDEP[body]))
    }
  }
  if (rakar) strokes.push(...keysToStrokes('z'))
  if (matra && matra !== 'ि') strokes.push(...keysToStrokes(MATRA_KEYS[matra] ?? ''))
  if (nasal) strokes.push(...keysToStrokes(MATRA_KEYS[nasal] ?? ''))
  return strokes
}

export function remingtonSequenceForRemaining(remaining: string): {
  strokes: RemingtonStroke[]
  spoken: string
  cluster: string
} {
  if (!remaining) return { strokes: [], spoken: '', cluster: '' }
  const chars = Array.from(remaining)
  if (chars[0] === ' ') {
    return {
      strokes: [{ key: ' ', shift: false }],
      spoken: 'Next space.',
      cluster: ' ',
    }
  }
  const { cluster } = takeCluster(chars)
  const strokes = strokesForCluster(cluster)
  const spoken = strokes.length
    ? `Remington order: ${strokes
        .map((s) => (s.shift ? `Shift+${s.key}` : s.key))
        .join(' then ')} for ${cluster}`
    : `Next ${cluster}`
  return { strokes, spoken, cluster }
}

export function remingtonKeysForChar(ch: string): RemingtonStroke[] {
  return remingtonSequenceForRemaining(ch).strokes
}

export function remingtonKeysForText(text: string): RemingtonStroke[] {
  return remingtonSequenceForRemaining(text).strokes
}

export function runRemingtonAcceptance(): string[] {
  const fails: string[] = []
  const yojana = remingtonTypeText(';kstuk')
  if (yojana !== 'योजना') fails.push(`योजना: got ${yojana}`)
  const kaun = remingtonTypeText('dkSu')
  if (kaun !== 'कौन') fails.push(`कौन: got ${kaun}`)
  const ki = remingtonTypeText('fd')
  if (ki !== 'कि') fails.push(`कि: got ${ki}`)
  const ko = remingtonTypeText('dks')
  if (ko !== 'को') fails.push(`को: got ${ko}`)
  const ksha = remingtonTypeText('{k')
  if (ksha !== 'क्ष') fails.push(`क्ष: got ${ksha}`)
  const vowels: Array<[string, string]> = [
    ['vk', 'आ'],
    ['vks', 'ओ'],
    ['vkS', 'औ'],
    [',s', 'ऐ'],
    ['bZ', 'ई'],
    ['gSa', 'हैं'],
  ]
  for (const [keys, want] of vowels) {
    const got = remingtonTypeText(keys)
    if (got !== want) fails.push(`${want}: got ${got}`)
  }
  const kiSeq = remingtonSequenceForRemaining('कि').strokes
  if (kiSeq[0]?.key !== 'f' || kiSeq[1]?.key !== 'd') {
    fails.push(`कि sequence: ${JSON.stringify(kiSeq)}`)
  }
  const koSeq = remingtonSequenceForRemaining('को').strokes
  const koKeys = koSeq.map((s) => (s.shift ? s.key.toUpperCase() : s.key)).join('')
  if (koKeys !== 'dks') fails.push(`को sequence: ${koKeys}`)
  const kshaSeq = remingtonSequenceForRemaining('क्ष').strokes
  if (kshaSeq[0]?.key !== '[' || !kshaSeq[0]?.shift) {
    fails.push(`क्ष sequence: ${JSON.stringify(kshaSeq)}`)
  }
  return fails
}
