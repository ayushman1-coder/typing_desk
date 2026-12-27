'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { getChapter, PRACTICE_CHAPTERS } from '../data/chapters'
import type { ExamLangCode, ExamPresetId } from '../data/examPresets'
import { suggestedExamWords, type ExamLang } from '../data/exams'
import { LEARN_LESSONS } from '../data/texts'
import { AccountBar } from './AccountBar'
import { AnalysisPanel } from './AnalysisPanel'
import { PlanPanel } from './PlanPanel'
import { HowItWorks } from './HowItWorks'
import { Icon } from './Icons'
import { KeyPath } from './KeyPath'
import { KeyDetail } from './KeyDetail'
import { LearnKeyboard } from './LearnKeyboard'
import { PhoneNotice } from './PhoneNotice'
import { RealExam } from './RealExam'
import { Results } from './Results'
import { SiteFooter } from './SiteFooter'
import { TopBar } from './TopBar'
import { TypingArea } from './TypingArea'

import {
  isChapterLevelOpen,
  loadChapterProgress,
  markChapterLevelDone,
  type ChapterProgress,
} from '../lib/chapterProgress'
import { useLocalData, useStored } from '../hooks/useStored'
import { useTypingTest } from '../hooks/useTypingTest'
import {
  loadHindiLayout,
  loadUiLang,
  saveHindiLayout,
  saveUiLang,
  type HindiLayout,
} from '../lib/examStorage'
import { AccountProvider, useAccountContext } from '../lib/accountContext'
import { t, type UiLang } from '../lib/i18n'
import {
  getKeyProgress,
  starterKeyProgress,
  unlockReadiness,
  MIN_ACC_TO_UNLOCK,
  MIN_WPM_TO_UNLOCK,
  MIN_HITS_PER_NEW,
} from '../lib/keyProgress'
import { playCheer, playKey } from '../lib/keySound'
import { emptyPerf, loadKeyStats, type KeyPerfMap } from '../lib/keyStats'
import { UiLangProvider } from '../lib/uiLang'
import {
  averageWpm,
  loadHistory,
  personalBestExcluding,
} from '../lib/storage'
import type { TestResult } from '../lib/stats'
import { readStorage, STORAGE, writeStorage } from '../lib/storageKeys'

const PRACTICE_STYLE_KEY = 'typing-desk-practice-style-v1'
type PracticeStyle = 'lessons' | 'chapters'

function loadPracticeStyle(): PracticeStyle {
  try {
    const raw = localStorage.getItem(PRACTICE_STYLE_KEY)
    if (raw === 'chapters' || raw === 'lessons') return raw
    // Old adaptive preference now lives under Learn.
    if (raw === 'adaptive') return 'lessons'
  } catch {
    /* ignore */
  }
  return 'lessons'
}

function savePracticeStyle(style: PracticeStyle) {
  try {
    localStorage.setItem(PRACTICE_STYLE_KEY, style)
  } catch {
    /* ignore */
  }
}

type View = 'practice' | 'learn' | 'exam' | 'analysis' | 'plan'

function viewFromPath(pathname: string | null): View {
  if (pathname === '/analysis') return 'analysis'
  if (pathname === '/plan') return 'plan'
  if (pathname === '/practice') return 'practice'
  if (pathname === '/exam') return 'exam'
  // `/` and legacy `/learn` open Learn (adaptive unlock).
  return 'learn'
}

const loadKeySound = () => readStorage(STORAGE.keySound) === 'on'

const STARTER_PROGRESS = starterKeyProgress()
const NO_KEYS: KeyPerfMap = {}
const NO_CHAPTERS: ChapterProgress = {}
const NO_RUNS: TestResult[] = []

function formatClock(total: number) {
  const s = Math.max(0, Math.floor(total))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${m}:${r.toString().padStart(2, '0')}`
}

type Props = {
  initialView?: View
  initialLessonId?: string
  /** From My Plan: open Live practice, or this exam, straight away. */
  initialLive?: ExamLang
  initialExam?: { presetId: ExamPresetId; language: ExamLangCode }
}

export default function TypingDeskApp(props: Props) {
  return (
    <AccountProvider>
      <TypingDeskAppInner {...props} />
    </AccountProvider>
  )
}

function TypingDeskAppInner({
  initialView = 'learn',
  initialLessonId,
  initialLive,
  initialExam,
}: Props) {
  const pathname = usePathname()
  const [chapterId, setChapterId] = useState(1)
  const [levelId, setLevelId] = useState(1)
  const [lessonId, setLessonId] = useState(() =>
    LEARN_LESSONS.some((l) => l.id === initialLessonId)
      ? (initialLessonId as string)
      : LEARN_LESSONS[0].id,
  )
  const [punctuation] = useState(true)
  const storedLang = useStored<UiLang>(loadUiLang, 'en')
  const [pickedLang, setUiLang] = useState<UiLang | null>(null)
  const uiLang = pickedLang ?? storedLang
  const storedLayout = useStored<HindiLayout>(loadHindiLayout, 'inscript')
  const [pickedLayout, setHindiLayout] = useState<HindiLayout | null>(null)
  const hindiLayout = pickedLayout ?? storedLayout
  const [examKind, setExamKind] = useState<'live' | 'real'>(initialLive ? 'live' : 'real')
  const [examLang, setExamLang] = useState<ExamLang>(initialLive ?? 'english')
  const [examMinutes, setExamMinutes] = useState(5)
  const [examMinutesInput, setExamMinutesInput] = useState('5')
  const [examWords, setExamWords] = useState(() => suggestedExamWords(5))
  const [examWordsInput, setExamWordsInput] = useState(() =>
    String(suggestedExamWords(5)),
  )
  /** When true, changing minutes also updates the word target. */
  const [wordsFollowMinutes, setWordsFollowMinutes] = useState(true)
  const storedStyle = useStored<PracticeStyle>(loadPracticeStyle, 'lessons')
  const [pickedStyle, setPracticeStyle] = useState<PracticeStyle | null>(
    // A link to one drill must open that drill, not the chapters used last time.
    initialLessonId ? 'lessons' : null,
  )
  const practiceStyle = pickedStyle ?? storedStyle
  const [selectedLearnKey, setSelectedLearnKey] = useState<string | null>(null)
  const [howOpen, setHowOpen] = useState(false)
  const [examPhase, setExamPhase] = useState<'setup' | 'brief' | 'running' | 'done'>('setup')
  /** Bumped when stored progress changes outside a typing run. */
  const [dataVersion, setDataVersion] = useState(0)
  const { lastSync } = useAccountContext()
  const [forceText, setForceText] = useState<string | null>(null)
  const view = pathname ? viewFromPath(pathname) : initialView
  const typingView = view === 'learn' || view === 'practice' || (view === 'exam' && examKind === 'live')
  const [focusMode, setFocusMode] = useState(false)
  const storedSound = useStored(loadKeySound, false)
  const [pickedSound, setPickedSound] = useState<boolean | null>(null)
  const soundOn = pickedSound ?? storedSound
  const [boxWidth, setBoxWidth] = useState(0)
  const focusRef = useRef<HTMLDivElement>(null)

  const chapter = getChapter(chapterId)
  const safeLevelId = chapter.levels.some((l) => l.id === levelId)
    ? levelId
    : 1

  const config = useMemo(
    () => ({
      // Learn = adaptive unlock path; Practice = mixed lessons / chapters.
      // Both use practice scoring (advance on miss) so Learn is not strict-key.
      textMode: view === 'exam' ? ('exam' as const) : ('practice' as const),
      // Learn + Practice: no countdown — type until you End session / unlock.
      duration: forceText ? 30 : view === 'exam' ? examMinutes * 60 : 0,
      lessonId,
      punctuation,
      boxWidth,
      examLang,
      examWords: view === 'exam' ? examWords : 0,
      chapterId,
      levelId: safeLevelId,
      captureKeys:
        (view === 'practice' || view === 'learn' || (view === 'exam' && examKind === 'live')) &&
        !selectedLearnKey &&
        !howOpen,
      uiLang,
      forceText,
      practiceStyle:
        view === 'learn'
          ? ('adaptive' as const)
          : view === 'practice'
            ? practiceStyle
            : undefined,
      noBackspace: view === 'learn',
      hindiLayout,
      // Practice chapters: a strong counted finish unlocks the next level.
      onFinish: (result: TestResult) => {
        if (view !== 'practice' || practiceStyle !== 'chapters' || forceText) return
        if (result.counted === false) return
        if (result.accuracy < MIN_ACC_TO_UNLOCK || result.netWpm < MIN_WPM_TO_UNLOCK) return
        markChapterLevelDone(chapterId, safeLevelId)
      },
    }),
    [
      view,
      lessonId,
      punctuation,
      boxWidth,
      examLang,
      examMinutes,
      examWords,
      chapterId,
      safeLevelId,
      uiLang,
      forceText,
      practiceStyle,
      selectedLearnKey,
      howOpen,
      examKind,
      hindiLayout,
    ],
  )

  const test = useTypingTest(config)

  // Re-read stored progress after a completed text box, a session end or a cloud sync — not mid-typing.
  const stamp = [
    test.status,
    test.result?.id,
    test.burstCount,
    test.unlockNotice?.unlocked,
    dataVersion,
    lastSync,
  ].join('|')
  const keyProgress = useLocalData(getKeyProgress, STARTER_PROGRESS, stamp)
  const keySnap = useLocalData(loadKeyStats, NO_KEYS, stamp)
  const chapterProgress = useLocalData(loadChapterProgress, NO_CHAPTERS, stamp)
  const history = useLocalData(loadHistory, NO_RUNS, stamp)

  useEffect(() => {
    document.documentElement.lang = uiLang === 'hi' ? 'hi' : 'en'
  }, [uiLang])

  // Keeps the short Learn header in step with src/lib/bootScript.ts.
  const hasRuns = history.length > 0
  const seenRuns = useRef(false)
  useEffect(() => {
    if (!hasRuns && !seenRuns.current) return
    seenRuns.current = true
    document.documentElement.classList.toggle('returning', hasRuns)
  }, [hasRuns])

  const heard = useRef({ box: 0, length: 0 })
  useEffect(() => {
    const { box, length } = heard.current
    heard.current = { box: test.burstCount, length: test.typed.length }
    if (!soundOn || test.status !== 'running') return
    if (test.burstCount !== box) playKey(true)
    else if (test.typed.length > length) {
      const i = test.typed.length - 1
      playKey(test.typed[i] === test.text[i])
    }
  }, [soundOn, test.burstCount, test.status, test.text, test.typed])

  const newKey =
    view === 'learn' && test.unlockNotice?.unlocked && test.unlockNotice.box === test.burstCount
      ? test.unlockNotice.unlocked.replace(/[^a-z;]/gi, '').split('').join(' ')
      : null
  const cheer = useCallback(() => {
    if (soundOn) playCheer()
  }, [soundOn])
  useEffect(() => {
    if (newKey) cheer()
  }, [newKey, cheer])

  const toggleSound = () => {
    const next = !soundOn
    setPickedSound(next)
    writeStorage(STORAGE.keySound, next ? 'on' : 'off')
    if (next) playKey(true)
    if (typingView) test.armBox()
  }

  // While someone types, everything but the text and the keys steps back. A mouse move brings it all back.
  const [mouseMoved, setMouseMoved] = useState(false)
  const typingNow = typingView && test.status === 'running'
  useEffect(() => {
    if (!typingNow) return
    const onMove = (e: PointerEvent) => {
      if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) setMouseMoved(true)
    }
    const onKey = () => setMouseMoved(false)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('keydown', onKey)
    }
  }, [typingNow])
  const quiet = typingNow && !mouseMoved

  const copy = t(uiLang)

  const chapterNextAction = () => {
    if (!test.result || test.result.counted === false) return null
    const passed =
      test.result.accuracy >= MIN_ACC_TO_UNLOCK &&
      test.result.netWpm >= MIN_WPM_TO_UNLOCK
    if (!passed) {
      return {
        label: copy.practiceAgain,
        note: copy.levelNeedMore
          .replace('{acc}', String(MIN_ACC_TO_UNLOCK))
          .replace('{wpm}', String(MIN_WPM_TO_UNLOCK)),
        go: () => {
          test.reset()
          refreshHistory()
        },
      }
    }
    const levels = chapter.levels
    const idx = levels.findIndex((l) => l.id === safeLevelId)
    if (idx >= 0 && idx < levels.length - 1) {
      const next = levels[idx + 1]!
      return {
        label: copy.nextLevel,
        note: copy.levelPassed,
        go: () => {
          setLevelId(next.id)
          test.reset()
          refreshHistory()
        },
      }
    }
    const chIdx = PRACTICE_CHAPTERS.findIndex((c) => c.id === chapterId)
    if (chIdx >= 0 && chIdx < PRACTICE_CHAPTERS.length - 1) {
      const nextCh = PRACTICE_CHAPTERS[chIdx + 1]!
      return {
        label: copy.nextChapter,
        note: copy.levelPassed,
        go: () => {
          selectChapter(nextCh.id)
          test.reset()
          refreshHistory()
        },
      }
    }
    return null
  }

  const clearForceText = () => setForceText(null)
  const replayMistakes = (words: string[]) => {
    // In code the signs are the point, so they stay.
    const code = view === 'practice' && practiceStyle === 'lessons' && lessonId === 'code'
    const unique = [
      ...new Set(words.map((w) => (code ? w : w.replace(/[^a-zA-Z']/g, ''))).filter(Boolean)),
    ]
    if (!unique.length) return
    const drill = Array.from({ length: 4 }, () => unique.join(' ')).join(' ')
    setForceText(drill)
  }
  const controlsLocked = test.status === 'running' || test.status === 'paused'
  const refreshHistory = () => setDataVersion((v) => v + 1)

  const displayHistory =
    test.result &&
    test.result.counted !== false &&
    !history.some((h) => h.id === test.result?.id)
      ? [test.result, ...history]
      : history

  const priorBest =
    test.result && test.result.counted !== false
      ? personalBestExcluding(displayHistory, test.result.id)
      : personalBestExcluding(displayHistory, '')
  const avgNet = averageWpm(
    displayHistory.filter((h) => h.id !== test.result?.id),
  )

  const exitFocus = async () => {
    setFocusMode(false)
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen()
      } catch {
        /* ignore */
      }
    }
  }

  useEffect(() => {
    if (!focusMode) return
    const node = focusRef.current
    if (node && !document.fullscreenElement) {
      void node.requestFullscreen?.().catch(() => {
        /* CSS focus still works if Fullscreen API is blocked */
      })
    }
  }, [focusMode])

  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement) setFocusMode(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFocusMode(false)
    }
    document.addEventListener('fullscreenchange', onFs)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('fullscreenchange', onFs)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  const enterFocus = () => setFocusMode(true)

  const clampMinutes = (raw: string, max = 60) => {
    const n = Number.parseInt(raw, 10)
    if (!Number.isFinite(n)) return null
    return Math.min(max, Math.max(1, n))
  }

  const clampExamWords = (raw: string) => {
    const n = Number.parseInt(raw, 10)
    if (!Number.isFinite(n)) return null
    return Math.min(2500, Math.max(20, n))
  }

  const commitExamMinutes = (raw: string) => {
    const n = clampMinutes(raw)
    if (n == null) {
      setExamMinutesInput(String(examMinutes))
      return
    }
    setExamMinutes(n)
    setExamMinutesInput(String(n))
    if (wordsFollowMinutes) {
      const w = suggestedExamWords(n)
      setExamWords(w)
      setExamWordsInput(String(w))
    }
  }

  const commitExamWords = (raw: string) => {
    const n = clampExamWords(raw)
    if (n == null) {
      setExamWordsInput(String(examWords))
      return
    }
    setExamWords(n)
    setExamWordsInput(String(n))
    setWordsFollowMinutes(false)
  }

  const selectChapter = (id: number) => {
    setChapterId(id)
    setLevelId(1)
  }

  const timedView = view === 'exam'
  const timerMinutes = examMinutes

  const liveStatus =
    test.status === 'idle'
      ? copy.ready
      : test.status === 'paused'
        ? copy.paused
        : test.status === 'running'
          ? `${copy.liveNetAria} ${test.liveNet}, ${copy.accuracy} ${test.liveAcc}%${
              test.idleSecLeft != null
                ? `, ${copy.pauseInAria} ${test.idleSecLeft} ${copy.seconds}`
                : ''
            }`
          : test.result
            ? `${copy.sessionEnded} ${test.result.netWpm} ${copy.practiceNetLabel}`
            : copy.sessionEnded

  const examKindChips = (
    <div className="seg">
      <ModeChip
        active={examKind === 'real'}
        disabled={controlsLocked}
        onClick={() => setExamKind('real')}
        label={copy.realExam}
      />
      <ModeChip
        active={examKind === 'live'}
        disabled={controlsLocked}
        onClick={() => setExamKind('live')}
        label={copy.livePractice}
      />
    </div>
  )

  const controls = (
    <>
          {view === 'exam' && (
            <div className="mt-3 flex flex-wrap items-center gap-2 sm:mt-4">
              {examKindChips}
            {view === 'exam' && examKind === 'live' && (
              <>
                <div className="seg">
                <ModeChip
                  active={examLang === 'english'}
                  disabled={controlsLocked}
                  onClick={() => setExamLang('english')}
                  label={copy.english}
                />
                <ModeChip
                  active={examLang === 'hindi'}
                  disabled={controlsLocked}
                  onClick={() => setExamLang('hindi')}
                  label={copy.hindi}
                />
                <ModeChip
                  active={examLang === 'mixed'}
                  disabled={controlsLocked}
                  onClick={() => setExamLang('mixed')}
                  label={copy.mixed}
                />
                </div>
                <label className="flex min-h-11 items-center gap-2 rounded-[0.85rem] bg-panel px-4 font-medium text-ink">
                  <span>{copy.minutes}</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={60}
                    step={1}
                    value={examMinutesInput}
                    disabled={
                      test.status === 'running' || test.status === 'paused'
                    }
                    aria-label="Exam length in minutes, from 1 to 60"
                    onChange={(e) => setExamMinutesInput(e.target.value)}
                    onBlur={(e) => commitExamMinutes(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        commitExamMinutes(examMinutesInput)
                        ;(e.target as HTMLInputElement).blur()
                      }
                      e.stopPropagation()
                    }}
                    className="w-14 rounded-lg bg-panel-muted px-2 py-1 text-center font-medium tabular-nums text-ink"
                  />
                </label>
                <label className="flex min-h-11 items-center gap-2 rounded-[0.85rem] bg-panel px-4 font-medium text-ink">
                  <span>{copy.words}</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={20}
                    max={2500}
                    step={10}
                    value={examWordsInput}
                    disabled={
                      test.status === 'running' || test.status === 'paused'
                    }
                    aria-label="How many words in the exam paragraph, 20 to 2500"
                    onChange={(e) => setExamWordsInput(e.target.value)}
                    onBlur={(e) => commitExamWords(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        commitExamWords(examWordsInput)
                        ;(e.target as HTMLInputElement).blur()
                      }
                      e.stopPropagation()
                    }}
                    className="w-20 rounded-lg bg-panel-muted px-2 py-1 text-center font-medium tabular-nums text-ink"
                  />
                </label>
                {!wordsFollowMinutes && (
                  <button
                    type="button"
                    disabled={
                      test.status === 'running' || test.status === 'paused'
                    }
                    onClick={() => {
                      const w = suggestedExamWords(examMinutes)
                      setExamWords(w)
                      setExamWordsInput(String(w))
                      setWordsFollowMinutes(true)
                    }}
                    className="chip"
                  >
                    {copy.matchMinutes}
                  </button>
                )}
              </>
            )}
            {view === 'exam' &&
              examKind === 'live' &&
              (examLang === 'hindi' || examLang === 'mixed') && (
              <>
                <ModeChip
                  active={hindiLayout === 'inscript'}
                  disabled={controlsLocked}
                  onClick={() => {
                    setHindiLayout('inscript')
                    saveHindiLayout('inscript')
                  }}
                  label={copy.inscript}
                />
                <ModeChip
                  active={hindiLayout === 'remington'}
                  disabled={controlsLocked}
                  onClick={() => {
                    setHindiLayout('remington')
                    saveHindiLayout('remington')
                  }}
                  label={copy.remington}
                />
                <p className="basis-full text-ink-soft">{copy.hindiKeyboardHint}</p>
              </>
            )}
            </div>
          )}
          {view === 'practice' && (
            <div className="mt-3 sm:mt-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                  <div className="seg">
                  <ModeChip
                    active={!forceText && practiceStyle === 'lessons'}
                    disabled={controlsLocked}
                    onClick={() => {
                      clearForceText()
                      setPracticeStyle('lessons')
                      savePracticeStyle('lessons')
                    }}
                    label={copy.mixedWords}
                  />
                  <ModeChip
                    active={!forceText && practiceStyle === 'chapters'}
                    disabled={controlsLocked}
                    onClick={() => {
                      clearForceText()
                      setPracticeStyle('chapters')
                      savePracticeStyle('chapters')
                    }}
                    label={copy.chaptersMode}
                  />
                  </div>
                  {practiceStyle === 'lessons' && !forceText && (
                    // One row that scrolls sideways on phones, so the text to type stays near the top.
                    <div
                      ref={showActiveChip}
                      className="tabs max-sm:-mx-4 max-sm:w-[calc(100%+2rem)] max-sm:overflow-x-auto max-sm:px-4 max-sm:[scrollbar-width:none]"
                    >
                      {LEARN_LESSONS.map((lesson) => (
                        <ModeChip
                          key={lesson.id}
                          active={lessonId === lesson.id}
                          disabled={controlsLocked}
                          onClick={() => setLessonId(lesson.id)}
                          label={lessonChipLabel(lesson.id, lesson.title, uiLang)}
                        />
                      ))}
                    </div>
                  )}
                </div>
                {practiceStyle === 'chapters' && !forceText && (
                  <div className="space-y-3">
                    <div className="tabs flex-wrap">
                      {PRACTICE_CHAPTERS.map((ch) => (
                        <ModeChip
                          key={ch.id}
                          active={chapterId === ch.id}
                          disabled={
                            controlsLocked || !isChapterLevelOpen(chapterProgress, ch.id, 1)
                          }
                          onClick={() => selectChapter(ch.id)}
                          label={`${copy.ch} ${ch.id}`}
                        />
                      ))}
                    </div>
                    <div className="tabs flex-wrap">
                      {chapter.levels.map((lv) => {
                        const open = isChapterLevelOpen(chapterProgress, chapterId, lv.id)
                        return (
                          <ModeChip
                            key={lv.id}
                            active={safeLevelId === lv.id}
                            disabled={controlsLocked || !open}
                            onClick={() => {
                              if (!open) return
                              setLevelId(lv.id)
                            }}
                            label={lv.title}
                          />
                        )
                      })}
                    </div>
                    {(() => {
                      const locked = chapter.levels.find(
                        (lv) => !isChapterLevelOpen(chapterProgress, chapterId, lv.id),
                      )
                      if (!locked) {
                        const next = PRACTICE_CHAPTERS.find(
                          (ch) => !isChapterLevelOpen(chapterProgress, ch.id, 1),
                        )
                        if (!next) return null
                        return (
                          <p className="text-ink-soft">
                            {copy.chapterLocked
                              .replace('{n}', String(next.id))
                              .replace('{prev}', String(next.id - 1))
                              .replace('{acc}', String(MIN_ACC_TO_UNLOCK))
                              .replace('{wpm}', String(MIN_WPM_TO_UNLOCK))}
                          </p>
                        )
                      }
                      const prev =
                        chapter.levels.find((lv) => lv.id === locked.id - 1) ??
                        chapter.levels[0]!
                      return (
                        <p className="text-ink-soft">
                          {copy.levelLocked
                            .replace('{level}', locked.title)
                            .replace('{prev}', prev.title)
                            .replace('{acc}', String(MIN_ACC_TO_UNLOCK))
                            .replace('{wpm}', String(MIN_WPM_TO_UNLOCK))}
                        </p>
                      )
                    })()}
                  </div>
                )}
              </div>
              {forceText && (
                <p className="mt-3 text-ink-soft">
                  <span className="font-medium text-ink">{copy.replayMistakes}</span>
                  {': '}
                  {copy.mistypedThisRun}
                </p>
              )}
            </div>
          )}

          {view === 'learn' && (
            <>
              <HowItWorks
                open={howOpen}
                title={copy.howItWorksTitle}
                closeLabel={copy.close}
                onClose={() => {
                  setHowOpen(false)
                  test.armBox()
                }}
              >
                <p>{copy.adaptiveHint}</p>
                <p>
                  {copy.noBackspaceLearn}. {copy.noTimerHint}
                </p>
                <p>{copy.tapKeyHint}</p>
                <p>
                  {copy.unlockNeed
                    .replace('{acc}', String(MIN_ACC_TO_UNLOCK))
                    .replace('{wpm}', String(MIN_WPM_TO_UNLOCK))
                    .replace('{hits}', String(MIN_HITS_PER_NEW))
                    .replace('{needOne}', String(keyProgress.needReadyForOne))}
                </p>
                <p>
                  {copy.openNow}:{' '}
                  <span className="font-medium uppercase text-ink">
                    {keyProgress.unlockedLetters.join(' ')}
                  </span>
                </p>
                {keyProgress.nextLetters.length > 0 && (
                  <p>
                    {copy.nextKeys}:{' '}
                    <span className="font-medium uppercase text-ink">
                      {keyProgress.nextLetters.join(' ')}
                    </span>
                  </p>
                )}
                <p>
                  {copy.keysReady
                    .replace('{n}', String(keyProgress.readyCount))
                    .replace('{m}', String(keyProgress.unlockedCount))}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {keyProgress.unlockedLetters.map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => {
                        setHowOpen(false)
                        setSelectedLearnKey(ch)
                      }}
                      className="keycap w-11 flex-none"
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </HowItWorks>
              {selectedLearnKey && (
                <KeyDetail
                  keyId={selectedLearnKey}
                  perf={keySnap[selectedLearnKey] ?? emptyPerf()}
                  lang={uiLang}
                  onClose={() => setSelectedLearnKey(null)}
                />
              )}
            </>
          )}
          {view === 'learn' && forceText && (
            <p className="mt-3 text-ink-soft">
              <span className="font-medium text-ink">{copy.replayMistakes}</span>
              {': '}
              {copy.mistypedThisRun}
            </p>
          )}
    </>
  )

  let rightInARow = 0
  while (
    rightInARow < test.typed.length &&
    test.typed[test.typed.length - 1 - rightInARow] ===
      test.text[test.typed.length - 1 - rightInARow]
  ) {
    rightInARow += 1
  }

  const finished = test.status === 'finished'
  const progress = finished ? 1 : test.text.length ? test.typed.length / test.text.length : 0
  const headline = copy.headline.split('\n')
  const typingPanel = (
    <div
      ref={focusRef}
      data-focus-mode={focusMode ? '' : undefined}
      className={`min-w-0 ${focusMode ? 'flex min-h-dvh w-full flex-col justify-center overflow-y-auto bg-desk pb-8' : ''}`}
    >
      <div className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-8 sm:pt-8">
        {!focusMode && (
          <div className="steps-back flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
            {view === 'learn' ? (
              <div>
                <h1 className="title text-ink">
                  <span className="block text-[clamp(1.75rem,8vw,2.25rem)] returning:hidden sm:text-[2.75rem]">
                    <span className="block xl:inline">{headline[0]}</span>{' '}
                    <span className="block text-ink-soft xl:inline">{headline[1]}</span>
                  </span>
                  <span className="hidden text-3xl returning:block sm:text-4xl">
                    {copy.nav.learn}{' '}
                    <span className="text-ink-soft">
                      {copy.keysCount
                        .replace('{n}', String(keyProgress.unlockedCount))
                        .replace('{m}', String(keyProgress.totalLetters))}
                    </span>
                  </span>
                </h1>
                <p className="mt-2.5 max-w-xl text-ink-soft returning:hidden">{copy.startHere}</p>
                <p className="mt-4 flex flex-wrap gap-2.5 returning:hidden">
                  <button type="button" onClick={() => test.armBox()} className="btn btn-main">
                    {copy.homeLearn}
                  </button>
                  <Link href="/exam" className="btn btn-plain">
                    {copy.homeExam}
                  </Link>
                </p>
              </div>
            ) : (
              <h1 className="title text-3xl text-ink sm:text-4xl">{copy.nav[view]}</h1>
            )}
          </div>
        )}
        {!focusMode && <div className="steps-back">{controls}</div>}
        {view === 'learn' && !focusMode && !finished && !forceText && (
          <div className="mt-6 sm:mt-8">
            <KeyPath
              unlocked={keyProgress.unlockedLetters}
              next={keyProgress.nextLetters}
              fresh={newKey ? newKey.split(' ') : []}
              uiLang={uiLang}
            />
          </div>
        )}
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {liveStatus}
        </div>

        <div
          className={`mb-1 mt-4 min-h-12 flex-wrap items-center gap-x-8 gap-y-2 ${finished && !focusMode ? 'hidden' : 'flex'}`}
        >
          {test.status !== 'finished' && (
            <>
              {!test.boxArmed ? (
                <p className="text-amber">{copy.boxInactiveHint}</p>
              ) : test.status === 'idle' ? (
                <p className="text-ink-soft">
                  <span className="pointer-coarse:hidden">{copy.startTypingHint}</span>
                  <span className="hidden pointer-coarse:inline">{copy.startTypingTouch}</span>
                  {view === 'learn' && !focusMode && (
                    <button
                      type="button"
                      onClick={() => setHowOpen(true)}
                      className="link ml-3 inline-flex min-h-11 items-center"
                    >
                      {copy.howItWorks}
                    </button>
                  )}
                </p>
              ) : (
                <>
                  <LiveStat label={copy.wpmShort} value={String(test.liveNet)} />
                  <LiveStat label={copy.correctShort} value={`${test.liveAcc}%`} />
                </>
              )}
              {timedView && (
                <LiveStat
                  label={copy.signTime}
                  value={formatClock(
                    test.status === 'running' || test.status === 'paused'
                      ? (test.remainingSec ?? timerMinutes * 60)
                      : timerMinutes * 60,
                  )}
                />
              )}
              {rightInARow >= 20 && (
                <p className="fine hidden sm:block">
                  {copy.inARow.replace('{n}', String(rightInARow))}
                </p>
              )}
            </>
          )}
          <div className="ml-auto flex items-center gap-2">
            {(test.status === 'running' || test.status === 'paused') && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    test.reset()
                    refreshHistory()
                  }}
                  className="min-h-11 rounded-lg px-3 font-medium text-ink-soft hover:bg-panel hover:text-ink"
                >
                  {copy.restart}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    test.finish()
                    refreshHistory()
                  }}
                  className="btn btn-plain"
                >
                  {copy.endSession}
                </button>
              </>
            )}
            {focusMode ? (
              <button type="button" onClick={() => void exitFocus()} className="btn btn-plain">
                {copy.exitFullScreen}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void enterFocus()}
                aria-label={copy.fullScreen}
                title={copy.fullScreen}
                className="hidden h-11 w-11 items-center justify-center rounded-lg text-ink hover:bg-panel sm:inline-flex"
              >
                <Icon name="expand" />
              </button>
            )}
          </div>
        </div>

        {test.idleSecLeft != null && test.status === 'running' && (
          <p role="status" className="sun-block mt-3 rounded-2xl px-4 py-2.5 font-medium">
            {copy.idleWarn.replace('{n}', String(test.idleSecLeft))}
          </p>
        )}

        {test.status === 'paused' && (
          <p
            role="status"
            className="sun-block mt-3 flex flex-wrap items-center gap-3 rounded-2xl px-4 py-2.5 font-medium"
          >
            {copy.idleStop}
            <button type="button" onClick={() => test.resume()} className="btn btn-main">
              {copy.continue}
            </button>
          </p>
        )}

      {test.status !== 'finished' ? (
        <>
          <div className="stage" data-armed={test.boxArmed ? '' : undefined}>
            <div className="pb-3 sm:pb-4">
              <TypingArea
                text={test.text}
                caret={test.caret}
                typed={test.typed}
                status={test.status === 'paused' ? 'paused' : test.status}
                onBoxWidth={setBoxWidth}
                scrollable={view === 'exam'}
                dense={view === 'exam'}
                emphasize={view === 'learn' || view === 'practice'}
                inputRef={test.inputRef}
                imeLang={view === 'exam' && examLang !== 'english' ? 'hi' : 'en'}
                composingText={test.composingText}
                armed={test.boxArmed}
                onFocusRequest={() => test.armBox()}
              />
            </div>
            <div className="track" aria-hidden="true">
              <span style={{ transform: `scaleX(${progress.toFixed(4)})` }} />
            </div>
          </div>
          {(view === 'learn' ||
            view === 'practice' ||
            (view === 'exam' && examKind === 'live' && examLang === 'english')) && (
            <LearnKeyboard
              unlocked={
                view === 'learn'
                  ? new Set(keyProgress.unlockedLetters)
                  : new Set('abcdefghijklmnopqrstuvwxyz;,./'.split(''))
              }
              nextLetters={view === 'learn' ? keyProgress.nextLetters : []}
              targetKey={test.targetKey}
              pressedKey={test.pressedKey}
              onSelectKey={
                view === 'learn' ? (key) => setSelectedLearnKey(key) : undefined
              }
              allOpen={view !== 'learn'}
              caption={view === 'learn' ? copy.kbCaptionLearn : copy.kbCaptionPractice}
              signHint={{ shift: copy.signShift, space: copy.signSpace }}
              numbers={
                view === 'practice' &&
                practiceStyle === 'lessons' &&
                (lessonId === 'code' || lessonId === 'punctuation')
              }
              uiLang={uiLang}
            />
          )}
        </>
      ) : (
        test.result && (
          <Results
            result={test.result}
            personalBest={priorBest}
            averageNet={avgNet}
            previous={
              displayHistory.find(
                (h) =>
                  h.id !== test.result?.id &&
                  h.counted !== false &&
                  h.mode === test.result?.mode,
              ) ?? null
            }
            unlock={view === 'learn' ? unlockReadiness(keySnap) : null}
            nextLetters={view === 'learn' ? keyProgress.nextLetters : []}
            uiLang={uiLang}
            againLabel={view === 'learn' ? copy.nextAdaptive : undefined}
            unlockedKeys={test.unlockNotice?.unlocked ?? null}
            chapterNext={
              view === 'practice' && practiceStyle === 'chapters'
                ? chapterNextAction()
                : null
            }
            onAgain={() => {
              clearForceText()
              test.reset()
              refreshHistory()
              if (focusMode) void exitFocus()
            }}
            onReplayMistakes={(words) => {
              if (focusMode) void exitFocus()
              replayMistakes(words)
            }}
            onCheer={cheer}
            onDiscard={() => {
              clearForceText()
              test.discardRun()
              refreshHistory()
              if (focusMode) void exitFocus()
            }}
          />
        )
      )}

      </div>
    </div>
  )

  if (focusMode) {
    return <div className="fixed inset-0 z-[60] overflow-auto bg-desk text-ink">{typingPanel}</div>
  }

  return (
    <UiLangProvider lang={uiLang}>
      <div
        data-quiet={quiet ? '' : undefined}
        className="flex min-h-dvh w-full min-w-0 flex-col overflow-x-clip pb-24 text-ink lg:pb-0"
      >
        <TopBar
          uiLang={uiLang}
          sound={typingView ? { on: soundOn, toggle: toggleSound } : undefined}
          onLang={(lang) => {
            setUiLang(lang)
            saveUiLang(lang)
          }}
          account={<AccountBar uiLang={uiLang} />}
        />
        {typingView ? (
          <main>
            {view === 'exam' && (
              <div className="mx-auto max-w-6xl px-4 sm:px-8">
                <PhoneNotice uiLang={uiLang} />
              </div>
            )}
            {typingPanel}
          </main>
        ) : (
          <main className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-8 sm:pt-8">
            {!(view === 'exam' && examPhase === 'done') && (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <h1 className="title text-2xl text-ink sm:text-4xl">{copy.nav[view]}</h1>
                {view === 'exam' && examKindChips}
              </div>
            )}
            {view === 'exam' ? (
              <>
                <PhoneNotice uiLang={uiLang} />
                <RealExam
                  uiLang={uiLang}
                  onPhase={setExamPhase}
                  initial={initialExam}
                  onCheer={cheer}
                />
              </>
            ) : view === 'plan' ? (
              <PlanPanel uiLang={uiLang} />
            ) : (
              <AnalysisPanel
                sessionKeyStats={test.sessionKeyStats}
                liveHistory={displayHistory}
                uiLang={uiLang}
                onCleared={refreshHistory}
              />
            )}
          </main>
        )}

        <SiteFooter lang={uiLang} />
      </div>
    </UiLangProvider>
  )
}

function lessonChipLabel(id: string, fallback: string, uiLang: UiLang) {
  if (uiLang !== 'hi') return fallback
  if (id === 'both-up') return 'ऊपरी पंक्ति'
  if (id === 'both-down') return 'निचली पंक्ति'
  if (id === 'both-mix') return 'दोनों पंक्तियाँ'
  if (id === 'capitals') return 'बड़े अक्षर'
  if (id === 'punctuation') return 'विराम चिह्न'
  if (id === 'code') return 'कोडिंग'
  return fallback
}

/** Brings the chosen drill into view when the row starts scrolled away from it. */
function showActiveChip(row: HTMLDivElement | null) {
  const chip = row?.querySelector<HTMLElement>('[aria-pressed="true"]')
  if (row && chip) row.scrollLeft = chip.offsetLeft - row.offsetLeft - 16
}

function ModeChip({
  active,
  onClick,
  label,
  disabled,
}: {
  active: boolean
  onClick: () => void
  label: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className="chip shrink-0 whitespace-nowrap"
    >
      {label}
    </button>
  )
}

function LiveStat({ label, value }: { label: string; value: string }) {
  return (
    <p className="flex items-baseline gap-1.5 text-ink">
      <span className="big-number text-4xl tabular-nums">{value}</span>
      <span className="fine">{label}</span>
    </p>
  )
}
