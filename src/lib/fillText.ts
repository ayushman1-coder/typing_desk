import { getChapterFormat, getLevel } from '../data/chapters'
import { buildExamText, examCount, type ExamLang } from '../data/exams'
import {
  COMMON_WORDS,
  getLesson,
  REAL_WORDS,
  type TextMode,
} from '../data/texts'
import { buildAdaptiveText } from './adaptiveLesson'

const PRACTICE_MARKS = ['.', ',', '!', '?', ';', ':'] as const

/** Level slightly boosts chapter formatting (L1 = base, L3 = denser). */
function levelBoost(levelId: number): number {
  if (levelId <= 1) return 0
  if (levelId === 2) return 0.06
  return 0.12
}

function formatPracticeWord(
  stem: string,
  capitalChance: number,
  punctChance: number,
  random: boolean,
  salt: number,
): string {
  const clean = stem.replace(/[^a-zA-Z]/g, '').toLowerCase()
  if (!clean) return stem
  const roll = (offset: number) =>
    random ? Math.random() : ((salt * 17 + offset * 31) % 1000) / 1000
  let out = clean
  if (capitalChance > 0 && roll(1) < capitalChance) {
    out = out.charAt(0).toUpperCase() + out.slice(1)
  }
  if (punctChance > 0 && roll(2) < punctChance) {
    const mark = PRACTICE_MARKS[Math.floor(roll(3) * PRACTICE_MARKS.length)]
    out += mark
  }
  return out
}

function formatPracticeWords(
  stems: string[],
  chapterId: number,
  levelId: number,
  random: boolean,
): string[] {
  const fmt = getChapterFormat(chapterId)
  const boost = levelBoost(levelId)
  const capitalChance = Math.min(0.85, fmt.capitalChance + boost * 0.5)
  const punctChance = Math.min(0.7, fmt.punctChance + boost)
  return stems.map((w, i) =>
    formatPracticeWord(w, capitalChance, punctChance, random, i + chapterId * 97),
  )
}

export type FillConfig = {
  textMode: TextMode
  lessonId: string
  punctuation: boolean
  /** Measured typing-box width in CSS pixels. */
  boxWidth: number
  /** Target visual lines to fill (soft). */
  targetLines?: number
  examLang?: ExamLang
  passageIndex?: number
  /** Exam: how many words to stitch into the paragraph. */
  examWords?: number
  chapterId?: number
  levelId?: number
  /** adaptive = Learn unlock path; chapters/lessons = Practice mixes. */
  practiceStyle?: 'chapters' | 'adaptive' | 'lessons'
}

function maybePunctuate(text: string, on: boolean): string {
  if (!on) return text.toLowerCase()
  const words = text.split(' ')
  return words
    .map((w, i) => {
      let out = w
      if (i === 0 || words[i - 1]?.endsWith('.')) {
        out = out.charAt(0).toUpperCase() + out.slice(1)
      }
      if ((i + 1) % 9 === 0 && i < words.length - 1) out += ','
      if ((i + 1) % 18 === 0 && i < words.length - 1) out = out.replace(/,?$/, '') + '.'
      return out
    })
    .join(' ')
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

/** Mono font char width ≈ 0.7 × font-size for JetBrains Mono + tracking. */
export function estimateCharsPerLine(boxWidth: number, fontSizePx = 22): number {
  const usable = Math.max(160, boxWidth - 16)
  const charW = fontSizePx * 0.7
  return Math.max(16, Math.floor(usable / charW))
}

/**
 * How many words to put in the box so text fills ~targetLines without
 * locking to a fixed count like 4.
 */
export function estimateWordCountForBox(
  boxWidth: number,
  targetLines = 3,
  fontSizePx = 22,
): number {
  const charsPerLine = estimateCharsPerLine(boxWidth, fontSizePx)
  const targetChars = Math.floor(charsPerLine * targetLines)
  // Real-English words run longer than common words — use 7 chars/word average.
  const count = Math.floor(targetChars / 7)
  return Math.max(10, Math.min(80, count))
}

function takeWords(pool: string[], count: number, uniqueFirst = false): string[] {
  if (pool.length === 0) return []
  const shuffled = shuffle(pool)
  if (uniqueFirst) {
    if (count <= shuffled.length) return shuffled.slice(0, count)
    const words = [...shuffled]
    while (words.length < count) words.push(...shuffle(pool))
    return words.slice(0, count)
  }
  const words: string[] = []
  while (words.length < count) {
    words.push(...shuffle(pool))
  }
  return words.slice(0, count)
}

/** A code line is about three words long. */
const lessonCount = (id: string, words: number) => (id === 'code' ? Math.max(4, Math.round(words / 3)) : words)

function cycleWords(pool: string[], count: number): string[] {
  if (pool.length === 0) return []
  const words: string[] = []
  let i = 0
  while (words.length < count) {
    words.push(pool[i % pool.length])
    i += 1
  }
  return words
}

function examFill(lang: ExamLang, index: number, targetWords: number) {
  return buildExamText(lang, index, targetWords)
}

function practiceFill(
  chapterId: number,
  levelId: number,
  count: number,
  random: boolean,
): { text: string; source: string; wordCount: number } {
  const level = getLevel(chapterId, levelId)
  const stems = random
    ? takeWords(level.words, count, true)
    : cycleWords(level.words, Math.min(count, level.words.length))
  const words = formatPracticeWords(stems, chapterId, levelId, random)
  return {
    text: words.join(' '),
    source: `Ch ${chapterId} · ${level.title}`,
    wordCount: words.length,
  }
}

/**
 * Build practice/learn text that fills the typing box.
 * Exam mode stitches passages to the requested word count.
 */
export function buildFillText(config: FillConfig): {
  text: string
  source?: string
  wordCount: number
  focusKeys?: string[]
} {
  if (config.textMode === 'exam') {
    const lang = config.examLang ?? 'english'
    const index =
      config.passageIndex ?? Math.floor(Math.random() * examCount(lang))
    const words = config.examWords && config.examWords > 0 ? config.examWords : 200
    return examFill(lang, index, words)
  }

  const width = config.boxWidth > 0 ? config.boxWidth : 640
  const targetLines = config.targetLines ?? (config.textMode === 'practice' ? 6 : 3.5)
  const isPractice = config.textMode === 'practice'
  const fontSize = isPractice
    ? width < 480
      ? 22
      : width < 720
        ? 26
        : 30
    : width < 480
      ? 18.4
      : width < 720
        ? 21.6
        : 24

  const count = estimateWordCountForBox(width, targetLines, fontSize)

  if (config.textMode === 'practice') {
    if (config.practiceStyle === 'adaptive') {
      const adaptive = buildAdaptiveText(count, undefined, true)
      return {
        text: adaptive.text,
        source: adaptive.source,
        wordCount: adaptive.wordCount,
        focusKeys: adaptive.focusKeys,
      }
    }
    if (config.practiceStyle === 'lessons') {
      const lesson = getLesson(config.lessonId)
      const words = takeWords(lesson.words, lessonCount(lesson.id, count), lesson.id === 'code')
      return {
        text: words.join(' '),
        source: `Practice · ${lesson.title}`,
        wordCount: words.length,
      }
    }
    return practiceFill(config.chapterId ?? 1, config.levelId ?? 1, count, true)
  }

  if (config.textMode === 'learn') {
    const lesson = getLesson(config.lessonId)
    const words = takeWords(lesson.words, count)
    return {
      text: words.join(' '),
      source: lesson.title,
      wordCount: words.length,
    }
  }

  const pool = config.textMode === 'common' ? COMMON_WORDS : REAL_WORDS
  const base = takeWords(pool, count).join(' ')
  const punctuate = config.punctuation || config.textMode === 'real'
  const text = maybePunctuate(base, punctuate)
  return { text, wordCount: text.split(/\s+/).filter(Boolean).length }
}

/** Deterministic SSR/first-paint fill (no Math.random) so hydration stays stable. */
export function buildStarterFill(config: {
  textMode: TextMode
  lessonId: string
  punctuation: boolean
  boxWidth?: number
  targetLines?: number
  examLang?: ExamLang
  passageIndex?: number
  examWords?: number
  chapterId?: number
  levelId?: number
  practiceStyle?: 'chapters' | 'adaptive' | 'lessons'
}): { text: string; source?: string; wordCount: number; focusKeys?: string[] } {
  if (config.textMode === 'exam') {
    return examFill(
      config.examLang ?? 'english',
      config.passageIndex ?? 0,
      config.examWords && config.examWords > 0 ? config.examWords : 200,
    )
  }

  const width = config.boxWidth && config.boxWidth > 0 ? config.boxWidth : 640
  const isPractice = config.textMode === 'practice'
  const fontSize = isPractice ? 28 : 22
  const count = estimateWordCountForBox(
    width,
    config.targetLines ?? (isPractice ? 4 : 3.5),
    fontSize,
  )

  if (config.textMode === 'practice') {
    if (config.practiceStyle === 'adaptive') {
      // Deterministic first paint for hydration; live runs randomize after mount.
      const adaptive = buildAdaptiveText(Math.min(count, 24), undefined, false)
      return {
        text: adaptive.text,
        source: adaptive.source,
        wordCount: adaptive.wordCount,
        focusKeys: adaptive.focusKeys,
      }
    }
    if (config.practiceStyle === 'lessons') {
      const lesson = getLesson(config.lessonId)
      const slice = cycleWords(lesson.words, lessonCount(lesson.id, Math.min(count, 24)))
      return {
        text: slice.join(' '),
        source: `Practice · ${lesson.title}`,
        wordCount: slice.length,
      }
    }
    return practiceFill(config.chapterId ?? 1, config.levelId ?? 1, count, false)
  }

  if (config.textMode === 'learn') {
    const lesson = getLesson(config.lessonId)
    const slice = cycleWords(lesson.words, count)
    return { text: slice.join(' '), source: lesson.title, wordCount: slice.length }
  }

  const pool = config.textMode === 'common' ? COMMON_WORDS : REAL_WORDS
  const joined = cycleWords(pool, count).join(' ')
  const text = maybePunctuate(
    joined,
    config.punctuation || config.textMode === 'real',
  )
  return { text, wordCount: count }
}
