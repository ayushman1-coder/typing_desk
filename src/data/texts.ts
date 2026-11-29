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

export const LEARN_LESSONS = [
  {
    id: 'both-up',
    title: 'Both hands · up',
    tip: 'Home row plus the row above, and every word uses both hands. You cannot park one hand on the wrong side.',
    words: [
      'they', 'your', 'power', 'quote', 'sight', 'light', 'other', 'their', 'right', 'story',
      'type', 'upper', 'speak', 'quiet', 'wrote', 'people', 'theory', 'height', 'weight', 'thought',
      'through', 'require', 'pretty', 'worry', 'youth', 'world',
    ],
  },
  {
    id: 'both-down',
    title: 'Both hands · down',
    tip: 'Home row plus the row below, shared across both hands. A left-only or right-only reach is not this drill.',
    words: [
      'back', 'calm', 'name', 'zone', 'exam', 'bank', 'hand', 'many', 'next', 'black',
      'move', 'dance', 'camel', 'snack', 'blend', 'magic', 'value', 'bench', 'number', 'column',
      'bronze', 'vacuum', 'example',
    ],
  },
  {
    id: 'both-mix',
    title: 'Both hands · mix',
    tip: 'Upper and lower reaches in the same word, both hands working. This is the shape of real exam text.',
    words: [
      'example', 'complex', 'brown', 'quick', 'jumps', 'strong', 'bright', 'practice', 'keyboard',
      'maximum', 'necessary', 'conscience', 'phenomenon', 'vocabulary', 'strength',
    ],
  },
  {
    id: 'capitals',
    title: 'Capitals',
    tip: 'Opposite hand holds Shift. Every word still crosses the middle so both hands stay in the drill.',
    words: [
      'Both', 'Hands', 'Upper', 'Lower', 'Quick', 'Brown', 'Adjust', 'People', 'Story', 'Light',
      'Power', 'Quote', 'Value', 'Number', 'Magic', 'Example', 'Practice', 'Necessary', 'Thought',
      'Strength', 'Keyboard', 'Forward', 'Quiet', 'Youth', 'Zone',
    ],
  },
  {
    id: 'punctuation',
    title: 'Punctuation',
    tip: 'Commas, stops, and question marks stay in the rhythm. Both hands still share each word.',
    words: [
      'yes,', 'ready?', 'light.', 'power,', 'next!', 'both:', 'type;', 'hands,', 'upper.', 'lower?',
      'value!', 'magic,', 'story.', 'quiet?', 'youth.', 'number,', 'world!', 'sight;',
    ],
  },
]

export type TextMode = 'common' | 'real' | 'learn' | 'exam'

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function generateWordText(mode: 'common' | 'real', count = 80): string {
  const pool = mode === 'common' ? COMMON_WORDS : REAL_WORDS
  const words: string[] = []
  while (words.length < count) {
    words.push(...shuffle(pool))
  }
  return words.slice(0, count).join(' ')
}

export function getLesson(id: string) {
  return LEARN_LESSONS.find((l) => l.id === id) ?? LEARN_LESSONS[0]
}

/** Short burst for Learn — few words, then auto-refresh. */
export function generateLearnBurst(lessonId: string, count = 4): string {
  const lesson = getLesson(lessonId)
  const picks = shuffle(lesson.words)
  const words: string[] = []
  while (words.length < count) {
    words.push(...shuffle(picks))
  }
  return words.slice(0, count).join(' ')
}
