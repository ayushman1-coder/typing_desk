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
    text: 'The only way to do great work is to love what you do. If you have not found it yet, keep looking. Do not settle.',
    source: 'Steve Jobs',
  },
  {
    text: 'It is not the strongest of the species that survives, nor the most intelligent, but the one most responsive to change.',
    source: 'Charles Darwin',
  },
  {
    text: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit that forms through careful practice each day.',
    source: 'Aristotle (adapted)',
  },
  {
    text: 'Clarity and simplicity are often the hardest things to achieve because they require you to understand the problem completely.',
    source: 'Engineering proverb',
  },
  {
    text: 'Type as if every sentence must earn its place. Speed without accuracy is noise; accuracy with rhythm becomes fluency.',
    source: 'Meridian',
  },
  {
    text: 'The difference between ordinary and extraordinary is that little extra attention you give to the keys you keep missing.',
    source: 'Meridian',
  },
  {
    text: 'Do not wait for perfect conditions to begin. Begin, and the conditions will slowly rearrange themselves around your effort.',
    source: 'Practice note',
  },
  {
    text: 'Reading aloud while typing teaches your fingers the music of language: commas pause, periods land, questions lift.',
    source: 'Meridian',
  },
  {
    text: 'A calm mind types faster than a hurried one. Panic creates errors; steady breathing restores the home-row map.',
    source: 'Meridian',
  },
  {
    text: 'Real writing includes capitals, commas, and strange words. Practice the messy stuff if you want scores that transfer.',
    source: 'Meridian',
  },
]

export const LEARN_LESSONS = [
  {
    id: 'home-row',
    title: 'Home row',
    tip: 'Rest fingers on A S D F and J K L ; with thumbs on space. Return here after every stretch.',
    text: 'asdf jkl; asdf jkl; aaa sss ddd fff jjj kkk lll ;;; asdf jkl; fdsa ;lkj',
  },
  {
    id: 'left-hand',
    title: 'Left hand reach',
    tip: 'Keep the left pinky light on A. Reach up for Q W E R and down for Z X C V without lifting your wrist.',
    text: 'aqaz swsx dedc frfv aqaz swsx dedc frfv were were rade rade safe safe',
  },
  {
    id: 'right-hand',
    title: 'Right hand reach',
    tip: 'Right pinky owns the semicolon and shift for capitals. Reach up for U I O P and down for M , . /',
    text: 'ujm ik, ol. p;/ ujm ik, ol. p;/ jump jump look look pool pool milk milk',
  },
  {
    id: 'capitals',
    title: 'Capitals & shift',
    tip: 'Opposite hand shifts. Left shift for right-side letters; right shift for left-side letters.',
    text: 'The Quick Brown Fox. Please Type Carefully. Accuracy Comes First.',
  },
  {
    id: 'punctuation',
    title: 'Punctuation',
    tip: 'Treat commas and periods as part of the word rhythm — do not pause awkwardly before them.',
    text: 'Wait, then continue. Ready? Yes: practice, rest, and review. Done!',
  },
]

export type TextMode = 'common' | 'real' | 'quotes' | 'learn'
export type DurationMode = 30 | 60 | 120 | 'words' | 'lesson'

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
