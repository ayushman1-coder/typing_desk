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

export const QUOTES = [
  {
    text: 'The only way to do great work is to love what you do.\nIf you have not found it yet, keep looking.\nDo not settle.',
    source: 'Steve Jobs',
  },
  {
    text: 'It is not the strongest of the species that survives,\nnor the most intelligent,\nbut the one most responsive to change.',
    source: 'Charles Darwin',
  },
  {
    text: 'We are what we repeatedly do.\nExcellence, then, is not an act,\nbut a habit that forms through careful practice each day.',
    source: 'Aristotle (adapted)',
  },
  {
    text: 'Clarity and simplicity are often the hardest things to achieve\nbecause they require you to understand the problem completely.',
    source: 'Engineering proverb',
  },
  {
    text: 'Type as if every sentence must earn its place.\nSpeed without accuracy is noise;\naccuracy with rhythm becomes fluency.',
    source: 'Meridian',
  },
  {
    text: 'The difference between ordinary and extraordinary\nis that little extra attention you give\nto the keys you keep missing.',
    source: 'Meridian',
  },
  {
    text: 'Do not wait for perfect conditions to begin.\nBegin, and the conditions will slowly rearrange themselves around your effort.',
    source: 'Practice note',
  },
  {
    text: 'Reading aloud while typing teaches your fingers the music of language:\ncommas pause, periods land, questions lift.',
    source: 'Meridian',
  },
  {
    text: 'A calm mind types faster than a hurried one.\nPanic creates errors;\nsteady breathing restores the home-row map.',
    source: 'Meridian',
  },
  {
    text: 'Real writing includes capitals, commas, and strange words.\nPractice the messy stuff if you want scores that transfer.',
    source: 'Meridian',
  },
]

export const LEARN_LESSONS = [
  {
    id: 'home-row',
    title: 'Home row',
    tip: 'Few words at a time. Stats keep rolling when the line refreshes.',
    words: [
      'asdf', 'jkl', 'sad', 'fad', 'lad', 'ask', 'fall', 'all', 'salad', 'flask',
      'dad', 'add', 'lass', 'falls', 'jak', 'ska', 'alfalfa', 'glass', 'hall', 'dash',
    ],
  },
  {
    id: 'left-hand',
    title: 'Left hand',
    tip: 'Reach up and down without lifting your wrist off the desk.',
    words: [
      'was', 'saw', 'raw', 'fear', 'dear', 'care', 'race', 'face', 'wave', 'cave',
      'safe', 'case', 'draw', 'ward', 'crew', 'few', 'dew', 'red', 'wed', 'axe',
    ],
  },
  {
    id: 'right-hand',
    title: 'Right hand',
    tip: 'Pinky owns punctuation. Keep thumbs light on space.',
    words: [
      'jump', 'milk', 'look', 'pool', 'oil', 'lip', 'kin', 'monk', 'join', 'lion',
      'pink', 'plum', 'moon', 'loom', 'kiln', 'pump', 'lump', 'mink', 'poll', 'nil',
    ],
  },
  {
    id: 'capitals',
    title: 'Capitals',
    tip: 'Opposite hand shifts. Left shift for right-side letters.',
    words: [
      'The', 'Quick', 'Brown', 'Fox', 'Please', 'Type', 'Carefully', 'Accuracy',
      'First', 'Home', 'Row', 'Shift', 'Left', 'Right', 'Calm', 'Steady',
    ],
  },
  {
    id: 'punctuation',
    title: 'Punctuation',
    tip: 'Commas and periods belong in the rhythm — do not freeze before them.',
    words: [
      'yes,', 'no,', 'wait.', 'go.', 'ready?', 'set;', 'go:', 'ok!', 'next,', 'then.',
      'stop.', 'run,', 'focus.', 'again?', 'done!', 'now,', 'later.', 'sure;', 'type:', 'well!',
    ],
  },
]

export type TextMode = 'common' | 'real' | 'quotes' | 'learn'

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

export function generateQuoteText(): { text: string; source: string } {
  const quote = QUOTES[Math.floor(Math.random() * QUOTES.length)]
  return { ...quote }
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
