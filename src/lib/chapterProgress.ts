const KEY = 'typing-desk-chapter-progress-v1'

export type ChapterProgress = Record<string, true>

function slot(chapterId: number, levelId: number) {
  return `${chapterId}:${levelId}`
}

export function loadChapterProgress(): ChapterProgress {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object') return {}
    return parsed as ChapterProgress
  } catch {
    return {}
  }
}

export function markChapterLevelDone(chapterId: number, levelId: number) {
  const next = { ...loadChapterProgress(), [slot(chapterId, levelId)]: true as const }
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* ignore */
  }
  return next
}

export function clearChapterProgress(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}

export function isChapterLevelDone(
  progress: ChapterProgress,
  chapterId: number,
  levelId: number,
) {
  return progress[slot(chapterId, levelId)] === true
}

/** L1 is always open. Later levels need the previous level finished. */
export function isChapterLevelOpen(
  progress: ChapterProgress,
  chapterId: number,
  levelId: number,
) {
  if (levelId <= 1) {
    if (chapterId <= 1) return true
    return isChapterLevelDone(progress, chapterId - 1, 3)
  }
  return isChapterLevelDone(progress, chapterId, levelId - 1)
}
