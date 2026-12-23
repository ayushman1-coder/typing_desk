'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { getChapter, PRACTICE_CHAPTERS } from '../data/chapters'
import type { ExamLangCode, ExamPresetId } from '../data/examPresets'
import { suggestedExamWords, type ExamLang } from '../data/exams'
import { LEARN_LESSONS } from '../data/texts'
import { AccountBar } from './AccountBar'
import { AnalysisPanel } from './AnalysisPanel'
import { PlanPanel } from './PlanPanel'
import { HowItWorks } from './HowItWorks'
import { KeyDetail } from './KeyDetail'
import { LearnKeyboard } from './LearnKeyboard'
import { PhoneNotice } from './PhoneNotice'
import { RealExam } from './RealExam'
import { Results } from './Results'
import { TypingArea } from './TypingArea'

import {
  isChapterLevelOpen,
  loadChapterProgress,
  markChapterLevelDone,
  type ChapterProgress,
} from '../lib/chapterProgress'
import { useLocalData, useStored } from '../hooks/useStored'
import { useTheme } from '../hooks/useTheme'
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
import { emptyPerf, loadKeyStats, type KeyPerfMap } from '../lib/keyStats'
import { UiLangProvider } from '../lib/uiLang'
import {
  averageWpm,
  loadHistory,
  personalBestExcluding,
} from '../lib/storage'
import type { TestResult } from '../lib/stats'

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

const VIEW_PATH: Record<View, string> = {
  learn: '/',
  practice: '/practice',
  exam: '/exam',
  analysis: '/analysis',
  plan: '/plan',
}

function viewFromPath(pathname: string | null): View {
  if (pathname === '/analysis') return 'analysis'
  if (pathname === '/plan') return 'plan'
  if (pathname === '/practice') return 'practice'
  if (pathname === '/exam') return 'exam'
  // `/` and legacy `/learn` open Learn (adaptive unlock).
  return 'learn'
}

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
  const router = useRouter()
  const { theme, toggle } = useTheme()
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
  const [focusMode, setFocusMode] = useState(false)
  const [boxWidth, setBoxWidth] = useState(0)
  const focusRef = useRef<HTMLDivElement>(null)

  const chapter = getChapter(chapterId)
  const safeLevelId = chapter.levels.some((l) => l.id === levelId)
    ? levelId
    : 1

  const goView = (id: View) => {
    const path = VIEW_PATH[id]
    if (pathname !== path) router.push(path)
  }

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
    const unique = [...new Set(words.map((w) => w.replace(/[^a-zA-Z']/g, '')).filter(Boolean))]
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

  const typingPanel = (
    <div
      ref={focusRef}
      data-focus-mode={focusMode ? '' : undefined}
      className={`desk-panel min-w-0 p-3 sm:p-6 ${
        focusMode
          ? 'flex min-h-dvh w-full flex-col justify-center rounded-none border-0 shadow-none'
          : ''
      }`}
    >
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveStatus}
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm sm:mb-4 sm:gap-3">
        <LiveStat
          label={copy.netWpmLive}
          value={test.status === 'idle' ? '—' : String(test.liveNet)}
          emphasize
        />
        <LiveStat
          label={copy.accuracy}
          value={test.status === 'idle' ? '—' : `${test.liveAcc}%`}
        />
        <span className="hidden sm:contents">
          <LiveStat
            label={copy.raw}
            value={test.status === 'idle' ? '—' : String(test.liveRaw)}
          />
        </span>
        <span className="hidden sm:contents">
          <LiveStat
            label={copy.correctWords}
            value={test.status === 'idle' ? '—' : String(test.correctWords)}
          />
        </span>
        <span className="hidden sm:contents">
          <LiveStat
            label={copy.incorrectWords}
            value={test.status === 'idle' ? '—' : String(test.incorrectWords)}
          />
        </span>
        {test.burstCount > 0 && (
          <LiveStat label={copy.lines} value={String(test.burstCount)} />
        )}
        {test.wordCount > 0 && (
          <span className="hidden sm:contents">
            <LiveStat label={copy.words} value={String(test.wordCount)} />
          </span>
        )}
        {timedView && test.status !== 'finished' && (
          <LiveStat
            label={copy.time}
            value={formatClock(
              test.status === 'running' || test.status === 'paused'
                ? (test.remainingSec ?? timerMinutes * 60)
                : timerMinutes * 60,
            )}
            emphasize
          />
        )}
        {test.idleSecLeft != null && test.status === 'running' && (
          <LiveStat label={copy.pauseIn} value={`${test.idleSecLeft}s`} />
        )}
        {test.source && (
          <span className="ml-auto hidden text-xs text-pending sm:inline">
            {uiLang === 'hi'
              ? test.source
                  .replace('Practice · Small letters, upper row', 'अभ्यास · छोटे अक्षर, ऊपरी पंक्ति')
                  .replace('Practice · Small letters, lower row', 'अभ्यास · छोटे अक्षर, निचली पंक्ति')
                  .replace('Practice · Both rows', 'अभ्यास · दोनों पंक्तियाँ')
                  .replace('Practice · Capitals', 'अभ्यास · बड़े अक्षर')
                  .replace('Practice · Punctuation', 'अभ्यास · विराम चिह्न')
              : test.source}
          </span>
        )}
        {!focusMode &&
          (view === 'practice' || view === 'learn' || view === 'exam') && (
            <button
              type="button"
              onClick={() => void enterFocus()}
              className="ml-auto hidden min-h-11 items-center rounded-lg border border-edge px-3 text-sm font-semibold text-ink-soft hover:bg-panel-muted sm:inline-flex sm:min-h-0 sm:py-1.5 sm:text-xs"
            >
              {copy.fullScreen}
            </button>
          )}
        {focusMode && (
          <button
            type="button"
            onClick={() => void exitFocus()}
            className="ml-auto rounded-lg border border-edge px-3 py-1.5 text-xs font-semibold text-ink-soft hover:bg-panel-muted"
          >
            {copy.exitFullScreen}
          </button>
        )}
      </div>

      {test.idleSecLeft != null && test.status === 'running' && (
        <p
          role="status"
          className="mb-4 rounded-xl border border-amber/40 bg-amber/15 px-3 py-2 text-sm text-ink"
        >
          {copy.idleWarn} {test.idleSecLeft}s. {copy.continue}
        </p>
      )}

      {test.status === 'paused' && (
        <p
          role="status"
          className="mb-4 rounded-xl border border-teal/40 bg-teal/15 px-3 py-2 text-sm font-medium text-ink"
        >
          {copy.idleStop}
          <button
            type="button"
            onClick={() => test.resume()}
            className="ml-3 rounded-lg bg-teal px-3 py-1 text-xs font-semibold text-on-strong"
          >
            {copy.continue}
          </button>
        </p>
      )}

      {test.status !== 'finished' ? (
        <>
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
            idleHint={copy.startTypingHint}
            pausedHint={copy.pausedHint}
            inactiveHint={copy.boxInactiveHint}
            hidePausedHint={test.status === 'paused'}
            onFocusRequest={() => test.armBox()}
          />
          {view === 'learn' && (
            <p className="mt-3 text-center text-sm text-ink-soft">{copy.learnWrongKey}</p>
          )}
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
            onDiscard={() => {
              clearForceText()
              test.discardRun()
              refreshHistory()
              if (focusMode) void exitFocus()
            }}
          />
        )
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {(test.status === 'running' || test.status === 'paused') && (
          <>
            <button
              type="button"
              onClick={() => {
                test.reset()
                refreshHistory()
              }}
              className="text-xs font-medium text-pending hover:text-ink"
            >
              {copy.restart}
            </button>
            <button
              type="button"
              onClick={() => {
                test.finish()
                refreshHistory()
              }}
              className="rounded-lg bg-teal px-3 py-1.5 text-xs font-semibold text-on-strong"
            >
              {copy.endSession}
            </button>
          </>
        )}
      </div>
    </div>
  )

  if (focusMode) {
    return (
      <div className="fixed inset-0 z-[60] overflow-auto bg-[var(--desk)] text-ink">
        <div className="mx-auto flex min-h-dvh max-w-4xl items-stretch px-4 py-6 sm:px-8">
          {typingPanel}
        </div>
      </div>
    )
  }

  return (
    <UiLangProvider lang={uiLang}>
    <div className="mx-auto flex min-h-dvh w-full min-w-0 max-w-5xl flex-col overflow-x-clip px-4 pb-16 pt-5 sm:px-6 sm:pt-8">
      <header className="rise-in flex flex-col gap-3 sm:gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-teal">{copy.brand}</p>
            <h1
              className={
                view === 'learn'
                  ? 'mt-0.5 text-xl font-semibold leading-tight tracking-tight text-ink sm:mt-1 sm:whitespace-pre-line sm:text-[2rem]'
                  : 'mt-0.5 text-2xl font-semibold tracking-tight text-ink'
              }
            >
              {view === 'learn' ? copy.headline : copy.nav[view]}
            </h1>
            {view === 'learn' && (
              <p className="mt-2 hidden max-w-xl text-sm leading-relaxed text-ink-soft sm:block">
                {copy.startHere}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Language"
              className="inline-flex rounded-[var(--radius-control)] border border-edge bg-panel p-0.5"
            >
              <button
                type="button"
                aria-pressed={uiLang === 'en'}
                onClick={() => {
                  setUiLang('en')
                  saveUiLang('en')
                }}
                className={`min-h-10 rounded-[0.4rem] px-3 text-sm font-semibold transition ${
                  uiLang === 'en' ? 'bg-teal text-on-strong' : 'text-ink-soft hover:bg-panel-muted'
                }`}
              >
                English
              </button>
              <button
                type="button"
                aria-pressed={uiLang === 'hi'}
                onClick={() => {
                  setUiLang('hi')
                  saveUiLang('hi')
                }}
                className={`min-h-10 rounded-[0.4rem] px-3 text-sm font-semibold transition ${
                  uiLang === 'hi' ? 'bg-teal text-on-strong' : 'text-ink-soft hover:bg-panel-muted'
                }`}
              >
                हिन्दी
              </button>
            </div>
            <button
              type="button"
              onClick={toggle}
              aria-label={
                theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
              }
              className="min-h-10 rounded-[var(--radius-control)] border border-edge bg-panel px-3 text-sm font-medium text-ink-soft transition hover:bg-panel-muted"
            >
              {theme === 'dark' ? copy.themeLight : copy.themeDark}
            </button>
            <AccountBar uiLang={uiLang} hideNote />
          </div>
        </div>
        <nav aria-label="Sections" className="flex border-b border-edge sm:gap-1">
          {(
            [
              ['learn', copy.nav.learn],
              ['practice', copy.nav.practice],
              ['exam', copy.nav.exam],
              ['plan', copy.nav.plan],
              ['analysis', copy.nav.analysis],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => goView(id)}
              aria-current={view === id ? 'page' : undefined}
              className={`-mb-px min-h-11 flex-1 whitespace-nowrap border-b-2 px-1 text-[13px] font-semibold transition sm:flex-none sm:px-3 sm:text-sm ${
                view === id
                  ? 'border-teal text-ink'
                  : 'border-transparent text-ink-soft hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
        {view === 'learn' && (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setHowOpen(true)}
              className="min-h-10 rounded-[var(--radius-control)] border border-edge bg-panel px-3.5 text-sm font-semibold text-ink hover:bg-panel-muted"
            >
              {copy.howItWorks}
            </button>
            <p className="text-sm text-ink-soft">
              {copy.keysUnlocked} {keyProgress.unlockedCount}/{keyProgress.totalLetters}
              {' · '}
              {copy.unlockProgress
                .replace('{ready}', String(keyProgress.readyCount))
                .replace('{need}', String(keyProgress.needReadyForOne))}
            </p>
          </div>
        )}
      </header>
      {view === 'exam' && <PhoneNotice uiLang={uiLang} />}

      {view === 'analysis' ? (
        <main>
          <AnalysisPanel
            sessionKeyStats={test.sessionKeyStats}
            liveHistory={displayHistory}
            uiLang={uiLang}
            onCleared={refreshHistory}
          />
        </main>
      ) : view === 'plan' ? (
        <main>
          <PlanPanel uiLang={uiLang} />
        </main>
      ) : (
        <>
          <div className={`rise-in-delay-1 mt-4 flex flex-wrap items-center gap-2 ${
            view === 'exam' && examKind === 'real' && examPhase !== 'setup' ? 'hidden' : ''
          }`}>
            {view === 'exam' && (
              <>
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
              </>
            )}
            {view === 'exam' && examKind === 'live' && (
              <>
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
                <label className="desk-panel ml-1 flex items-center gap-2 px-3 py-1.5 text-sm text-ink-soft">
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
                    aria-label="Exam length in minutes — type a number from 1 to 60"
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
                    className="w-14 rounded-md border border-edge bg-panel-muted px-2 py-0.5 text-center font-semibold tabular-nums text-ink outline-none focus:border-teal"
                  />
                </label>
                <label className="desk-panel flex items-center gap-2 px-3 py-1.5 text-sm text-ink-soft">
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
                    aria-label="How many words in the exam paragraph — 20 to 2500"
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
                    className="w-16 rounded-md border border-edge bg-panel-muted px-2 py-0.5 text-center font-semibold tabular-nums text-ink outline-none focus:border-teal"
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
                    className="desk-panel px-3 py-1.5 text-xs font-semibold text-teal hover:bg-panel-muted"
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
                <p className="basis-full text-sm text-ink-soft">{copy.hindiKeyboardHint}</p>
              </>
            )}
          </div>

          {view === 'learn' && (
            <div
              className={
                test.unlockNotice?.unlocked || forceText
                  ? 'rise-in mt-3 space-y-3'
                  : undefined
              }
            >
              {test.unlockNotice?.unlocked && (
                <p
                  role="status"
                  className="rounded-[var(--radius-panel)] border border-teal/40 bg-teal/10 px-4 py-3 text-sm font-semibold text-ink"
                >
                  {copy.newKeyUnlocked}:{' '}
                  <span className="font-mono uppercase tracking-wide text-teal">
                    {test.unlockNotice.unlocked
                      .replace(/[^a-z;]/gi, '')
                      .split('')
                      .join(' ')}
                  </span>
                </p>
              )}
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
                  <span className="font-mono uppercase text-ink">
                    {keyProgress.unlockedLetters.join(' ')}
                  </span>
                </p>
                {keyProgress.nextLetters.length > 0 && (
                  <p>
                    {copy.nextKeys}:{' '}
                    <span className="font-mono uppercase text-ink">
                      {keyProgress.nextLetters.join(' ')}
                    </span>
                  </p>
                )}
                <p>
                  {keyProgress.readyCount}/{keyProgress.unlockedCount} ready
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {keyProgress.unlockedLetters.map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => {
                        setHowOpen(false)
                        setSelectedLearnKey(ch)
                      }}
                      className="flex h-9 min-w-9 items-center justify-center rounded-md border border-edge bg-panel-muted px-2 font-mono text-sm font-semibold uppercase text-ink"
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
                  onClose={() => setSelectedLearnKey(null)}
                />
              )}
              {forceText && (
                <p className="text-sm text-ink-soft">
                  <span className="font-semibold text-ink">{copy.replayMistakes}</span>
                  {' — '}
                  {copy.mistypedThisRun}
                </p>
              )}
            </div>
          )}

          {view === 'practice' && (
            <div className="rise-in mt-4">
              <div className="desk-panel space-y-2.5 px-3 py-3 sm:px-4">
                <div className="flex flex-wrap gap-2">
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
                {controlsLocked && (
                  <p className="text-sm text-ink-soft">{copy.modeLocked}</p>
                )}
                {practiceStyle === 'lessons' && !forceText && (
                  <div className="flex flex-wrap gap-2 border-t border-edge/70 pt-2.5">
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
                {practiceStyle === 'chapters' && !forceText && (
                  <div className="space-y-2.5 border-t border-edge/70 pt-2.5">
                    <div className="flex flex-wrap gap-2">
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
                    <div className="flex flex-wrap gap-2">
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
                          <p className="text-sm text-ink-soft">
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
                        <p className="text-sm text-ink-soft">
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
                <p className="mt-3 text-sm text-ink-soft">
                  <span className="font-semibold text-ink">{copy.replayMistakes}</span>
                  {' — '}
                  {copy.mistypedThisRun}
                </p>
              )}
            </div>
          )}

          {view === 'exam' && examKind === 'real' && examPhase === 'setup' && (
            <p className="mt-3 text-sm text-ink-soft rise-in">
              {copy.realExamHint}
            </p>
          )}

          {view === 'exam' && examKind === 'real' ? (
            <div className="mt-6">
              <main className="desk-panel rise-in-delay-1 min-w-0 p-5 sm:p-8">
                <RealExam uiLang={uiLang} onPhase={setExamPhase} initial={initialExam} />
              </main>
            </div>
          ) : (
            <div className="mt-3 sm:mt-6">
              <main className="rise-in-delay-1 min-w-0">{typingPanel}</main>
            </div>
          )}
        </>
      )}

      <footer className="mt-auto pt-12 text-center text-xs text-pending">
        {copy.brand} · {test.idleLimitSec}s {copy.footerIdle} · {copy.footerEsc} ·{' '}
        {copy.footerLocal} ·{' '}
        <Link href="/account" className="inline-block py-1.5 font-medium text-teal hover:underline">
          {copy.accountTitle}
        </Link>
        {' · '}
        <Link href="/contact" className="inline-block py-1.5 font-medium text-teal hover:underline">
          {copy.contact}
        </Link>
        {' · '}
        <Link href="/privacy" className="inline-block py-1.5 font-medium text-teal hover:underline">
          {copy.privacy}
        </Link>
      </footer>
    </div>
    </UiLangProvider>
  )
}

function lessonChipLabel(id: string, fallback: string, uiLang: UiLang) {
  if (uiLang !== 'hi') return fallback
  if (id === 'both-up') return 'छोटे अक्षर, ऊपरी पंक्ति'
  if (id === 'both-down') return 'छोटे अक्षर, निचली पंक्ति'
  if (id === 'both-mix') return 'दोनों पंक्तियाँ'
  if (id === 'capitals') return 'बड़े अक्षर'
  if (id === 'punctuation') return 'विराम चिह्न'
  return fallback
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
      className={`min-h-11 rounded-[var(--radius-panel)] border px-3.5 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-0 ${
        active
          ? 'border-teal bg-teal text-on-strong'
          : 'border-edge bg-panel text-ink-soft hover:bg-panel-muted'
      }`}
    >
      {label}
    </button>
  )
}

function LiveStat({
  label,
  value,
  emphasize,
}: {
  label: string
  value: string
  emphasize?: boolean
}) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wider text-pending">{label}</p>
      <p
        className={`font-display font-bold tabular-nums ${
          emphasize ? 'text-2xl text-teal' : 'text-lg text-ink'
        }`}
      >
        {value}
      </p>
    </div>
  )
}
