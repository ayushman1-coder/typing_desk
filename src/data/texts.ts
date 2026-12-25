import { CODE_LINES } from './codeLines'
import {
  assertBothHands,
  usesBothHands,
  usesLower,
  usesUpper,
} from '../lib/learnHands'

/** Common-word drills (useful for speed, not a real-world benchmark). */
export const COMMON_WORDS = [
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'I',
  'it', 'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at',
  'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she',
  'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what',
  'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me',
  'when', 'make', 'can', 'like', 'time', 'no', 'just', 'him', 'know', 'take',
  'people', 'into', 'year', 'your', 'good', 'some', 'could', 'them', 'see', 'other',
  'than', 'then', 'now', 'look', 'only', 'come', 'its', 'over', 'think', 'also',
  'back', 'after', 'use', 'two', 'how', 'our', 'work', 'first', 'well', 'way',
  'even', 'new', 'want', 'because', 'any', 'these', 'give', 'day', 'most', 'us',
  'write', 'type', 'fast', 'slow', 'focus', 'hands', 'home', 'row', 'keys', 'shift',
  'space', 'word', 'line', 'text', 'skill', 'practice', 'rhythm', 'steady', 'clear', 'calm',
]

/** Broader vocabulary — closer to everyday writing. */
export const REAL_WORDS = [
  'because', 'through', 'between', 'without', 'another', 'important', 'different',
  'something', 'everything', 'anything', 'nothing', 'probably', 'actually',
  'however', 'although', 'therefore', 'especially', 'necessary', 'available',
  'experience', 'development', 'information', 'understanding', 'opportunity',
  'community', 'environment', 'technology', 'communication', 'responsibility',
  'performance', 'consistency', 'accuracy', 'practice', 'improvement',
  'keyboard', 'position', 'posture', 'relaxation', 'concentration',
  'sentence', 'paragraph', 'punctuation', 'capital', 'quotation',
  'schedule', 'deadline', 'project', 'meeting', 'feedback',
  'curious', 'careful', 'precise', 'patient', 'deliberate',
  'measure', 'progress', 'habit', 'routine', 'discipline',
  'letter', 'finger', 'thumb', 'wrist', 'shoulder',
  'morning', 'evening', 'quiet', 'focus', 'breath',
  'honest', 'honestly', 'realistic', 'benchmark', 'metric',
]

/**
 * Learn lessons never train one hand alone.
 * Left-only / right-only / pure home-row pools let a student cheat with one hand
 * on the wrong side. Every word here crosses left + right; upper/lower mix the rows.
 */
const BOTH_UPPER = assertBothHands(
  [
    'they', 'your', 'power', 'quote', 'sight', 'light', 'other', 'their', 'right', 'story',
    'type', 'upper', 'speak', 'quiet', 'wrote', 'people', 'theory', 'height', 'weight', 'thought',
    'through', 'require', 'pretty', 'worry', 'youth', 'world', 'policy', 'report', 'query', 'poem',
    'tower', 'write', 'proud', 'quite', 'solid', 'tire', 'true', 'pair', 'trip', 'white',
    'while', 'where', 'those', 'these', 'three', 'eight', 'forty', 'fruit', 'group', 'guide',
  ].filter((w) => usesBothHands(w) && usesUpper(w)),
  'both-up',
)

const BOTH_LOWER = assertBothHands(
  [
    'back', 'calm', 'name', 'zone', 'exam', 'bank', 'hand', 'many', 'next', 'black',
    'move', 'dance', 'camel', 'snack', 'blend', 'magic', 'value', 'bench', 'number', 'column',
    'bronze', 'vacuum', 'example', 'combine', 'symbol', 'noble', 'amber', 'cabin', 'volume',
    'expand', 'mix', 'index', 'complex', 'bounce', 'balance', 'manual', 'mental', 'candle',
    'bundle', 'myself', 'matrix', 'vitamin', 'zinc', 'banjo', 'jamb', 'navel', 'novel',
  ].filter((w) => usesBothHands(w) && usesLower(w)),
  'both-down',
)

const BOTH_MIX = assertBothHands(
  [
    'example', 'complex', 'brown', 'quick', 'jumps', 'strong', 'bright', 'practice', 'keyboard',
    'maximum', 'necessary', 'conscience', 'phenomenon', 'vocabulary', 'strength', 'problem',
    'network', 'symbol', 'expand', 'mixture', 'bounce', 'bronze', 'vacuum', 'project',
    'journey', 'explore', 'combine', 'product', 'volume', 'next', 'zone', 'quiz', 'proxy',
    'worry', 'youth', 'thought', 'through', 'weight', 'height', 'wrote', 'power',
  ].filter((w) => usesBothHands(w) && usesUpper(w) && usesLower(w)),
  'both-mix',
)

const BOTH_CAPS = assertBothHands(
  [
    'Both', 'Hands', 'Upper', 'Lower', 'Quick', 'Brown', 'People', 'Story', 'Light',
    'Power', 'Quote', 'Value', 'Number', 'Magic', 'Example', 'Practice', 'Necessary', 'Thought',
    'Strength', 'Keyboard', 'Forward', 'Quiet', 'Youth', 'Zone', 'Theory', 'Report', 'Policy',
    'World', 'Write', 'Proud', 'Solid', 'White', 'Three', 'Group', 'Guide', 'Expand',
  ].filter((w) => usesBothHands(w)),
  'capitals',
)

const BOTH_PUNCT = assertBothHands(
  [
    'yes,', 'ready?', 'light.', 'power,', 'next!', 'both:', 'type;', 'hands,', 'upper.', 'lower?',
    'value!', 'magic,', 'story.', 'quiet?', 'youth.', 'number,', 'world!', 'sight;', 'quick,',
    'brown.', 'zone?', 'write!', 'people;', 'thought,', 'through.', 'example?', 'strength!',
  ].filter((w) => usesBothHands(w)),
  'punctuation',
)

export const LEARN_LESSONS = [
  {
    id: 'both-up',
    title: 'Small letters, upper row',
    tip: 'Home row plus keys above it — and every word needs left and right. No left-hand-only or right-hand-only pool, so one hand cannot cover the drill.',
    words: BOTH_UPPER,
  },
  {
    id: 'both-down',
    title: 'Small letters, lower row',
    tip: 'Home row plus keys below it, shared across both hands. Reaches down while left and right stay busy together.',
    words: BOTH_LOWER,
  },
  {
    id: 'both-mix',
    title: 'Both rows',
    tip: 'Upper and lower reaches in the same word, both hands working. This is the shape of real exam text — not one-sided drills.',
    words: BOTH_MIX,
  },
  {
    id: 'capitals',
    title: 'Capitals',
    tip: 'Opposite hand holds Shift. Every word still crosses the middle so both hands stay in the drill.',
    words: BOTH_CAPS,
  },
  {
    id: 'punctuation',
    title: 'Punctuation',
    tip: 'Commas, stops, and question marks stay in the rhythm. Both hands still share each word — never a single-hand lesson.',
    words: BOTH_PUNCT,
  },
  {
    id: 'code',
    title: 'Coding',
    tip: 'Brackets, quotes and signs from real programs. Hold Shift with the hand that is not pressing the key.',
    words: CODE_LINES,
  },
]

export type TextMode = 'practice' | 'common' | 'real' | 'learn' | 'exam'

export function getLesson(id: string) {
  return LEARN_LESSONS.find((l) => l.id === id) ?? LEARN_LESSONS[0]
}
