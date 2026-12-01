'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import {
  getChapter,
  PRACTICE_CHAPTERS,
  suggestedPracticeMinutes,
} from '../data/chapters'
import { suggestedExamWords, type ExamLang } from '../data/exams'
import { LEARN_LESSONS } from '../data/texts'
import { AnalysisPanel } from './AnalysisPanel'
import { FingerMap } from './FingerMap'
import { GuidePanel } from './GuidePanel'
import { HistoryPanel } from './HistoryPanel'
import { PhoneNotice } from './PhoneNotice'
import { RealExam } from './RealExam'
import { Results } from './Results'
import { TypingArea } from './TypingArea'
import { useTheme } from '../hooks/useTheme'
import { useTypingTest } from '../hooks/useTypingTest'
import {
  loadHindiLayout,
  loadUiLang,
  saveHindiLayout,
  saveUiLang,
  type HindiLayout,
} from '../lib/examStorage'
import { t, type UiLang } from '../lib/i18n'
import {
  averageWpm,
  loadHistory,
  personalBestExcluding,
} from '../lib/storage'
import type { TestResult } from '../lib/stats'

type View = 'practice' | 'learn' | 'exam' | 'analysis' | 'guide'

const VIEW_PATH: Record<View, string> = {
  practice: '/',
  learn: '/learn',
  exam: '/exam',
  analysis: '/analysis',
  guide: '/guide',
}

function viewFromPath(pathname: string | null): View {
  if (pathname === '/analysis') return 'analysis'
  if (pathname === '/guide') return 'guide'
  if (pathname === '/learn') return 'learn'
  if (pathname === '/exam') return 'exam'
  return 'practice'
}

function formatClock(total: number) {
  const s = Math.max(0, Math.floor(total))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${m}:${r.toString().padStart(2, '0')}`
}

type Props = {
  initialView?: View
  initialLessonId?: string
}

export default function MeridianApp({
  initialView = 'practice',
  initialLessonId,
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
  const [uiLang, setUiLang] = useState<UiLang>('en')
  const [hindiLayout, setHindiLayout] = useState<HindiLayout>('inscript')
  const [examKind, setExamKind] = useState<'live' | 'real'>('real')
  const [examLang, setExamLang] = useState<ExamLang>('english')
  const [examMinutes, setExamMinutes] = useState(5)
  const [examMinutesInput, setExamMinutesInput] = useState('5')
  const [examWords, setExamWords] = useState(() => suggestedExamWords(5))
  const [examWordsInput, setExamWordsInput] = useState(() =>
    String(suggestedExamWords(5)),
  )
  /** When true, changing minutes also updates the word target. */
  const [wordsFollowMinutes, setWordsFollowMinutes] = useState(true)
  const [practiceMinutes, setPracticeMinutes] = useState(() =>
    suggestedPracticeMinutes(1),
  )
  const [practiceMinutesInput, setPracticeMinutesInput] = useState(() =>
    String(suggestedPracticeMinutes(1)),
  )
  const [history, setHistory] = useState<TestResult[]>([])
  const view = pathname ? viewFromPath(pathname) : initialView
  const [focusMode, setFocusMode] = useState(false)
  const [boxWidth, setBoxWidth] = useState(0)
  const focusRef = useRef<HTMLDivElement>(null)

  const chapter = getChapter(chapterId)
  const level = chapter.levels.find((l) => l.id === levelId) ?? chapter.levels[0]

  useEffect(() => {
    setHistory(loadHistory())
    setUiLang(loadUiLang())
    setHindiLayout(loadHindiLayout())
  }, [])

  const goView = (id: View) => {
    const path = VIEW_PATH[id]
    if (pathname !== path) router.push(path)
  }

  const config = useMemo(
    () => ({
      textMode:
        view === 'learn'
          ? ('learn' as const)
          : view === 'exam'
            ? ('exam' as const)
            : ('practice' as const),
      duration:
        view === 'exam'
          ? examMinutes * 60
          : view === 'practice'
            ? practiceMinutes * 60
            : 0,
      lessonId,
      punctuation,
      boxWidth,
      examLang,
      examWords: view === 'exam' ? examWords : 0,
      chapterId,
      levelId,
      captureKeys: view === 'practice' || view === 'learn' || view === 'exam',
    }),
    [
      view,
      lessonId,
      punctuation,
      boxWidth,
      examLang,
      examMinutes,
      examWords,
      practiceMinutes,
      chapterId,
      levelId,
    ],
  )

  const test = useTypingTest(config)
  const controlsLocked = test.status === 'running' || test.status === 'paused'
  const refreshHistory = () => setHistory(loadHistory())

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

  const commitPracticeMinutes = (raw: string) => {
    const n = clampMinutes(raw, 30)
    if (n == null) {
      setPracticeMinutesInput(String(practiceMinutes))
      return
    }
    setPracticeMinutes(n)
    setPracticeMinutesInput(String(n))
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
    const mins = suggestedPracticeMinutes(id)
    setPracticeMinutes(mins)
    setPracticeMinutesInput(String(mins))
  }

  const timedView = view === 'exam' || view === 'practice'
  const timerMinutes = view === 'exam' ? examMinutes : practiceMinutes

  const liveStatus =
    test.status === 'idle'
      ? 'Ready — start typing'
      : test.status === 'paused'
        ? 'Paused after idle — press Enter to continue typing'
        : test.status === 'running'
          ? `Net ${test.liveNet} WPM, accuracy ${test.liveAcc}%${
              test.idleSecLeft != null
                ? `, pause in ${test.idleSecLeft} seconds`
                : ''
            }`
          : test.result
            ? `Session ended at ${test.result.netWpm} net WPM`
            : 'Session ended'

  const typingPanel = (
    <div
      ref={focusRef}
      className={`min-w-0 rounded-2xl border border-edge bg-panel p-5 shadow-[0_24px_60px_-36px_rgba(0,0,0,0.35)] backdrop-blur-md sm:p-8 ${
        focusMode
          ? 'flex min-h-dvh w-full flex-col justify-center rounded-none border-0 shadow-none'
          : ''
      }`}
    >
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveStatus}
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-4 text-sm">
        <LiveStat
          label="Net WPM"
          value={test.status === 'idle' ? '—' : String(test.liveNet)}
          emphasize
        />
        <LiveStat
          label="Accuracy"
          value={test.status === 'idle' ? '—' : `${test.liveAcc}%`}
        />
        <LiveStat
          label="Raw"
          value={test.status === 'idle' ? '—' : String(test.liveRaw)}
        />
        <LiveStat
          label="Correct words"
          value={test.status === 'idle' ? '—' : String(test.correctWords)}
        />
        <LiveStat
          label="Incorrect words"
          value={test.status === 'idle' ? '—' : String(test.incorrectWords)}
        />
        {test.burstCount > 0 && (
          <LiveStat label="Lines" value={String(test.burstCount)} />
        )}
        {test.wordCount > 0 && (
          <LiveStat label="Words" value={String(test.wordCount)} />
        )}
        {timedView && test.status !== 'finished' && (
          <LiveStat
            label="Time"
            value={formatClock(
              test.status === 'running' || test.status === 'paused'
                ? (test.remainingSec ?? timerMinutes * 60)
                : timerMinutes * 60,
            )}
            emphasize
          />
        )}
        {test.idleSecLeft != null && test.status === 'running' && (
          <LiveStat label="Pause in" value={`${test.idleSecLeft}s`} />
        )}
        {test.source && (
          <span className="ml-auto text-xs text-pending">{test.source}</span>
        )}
        {!focusMode &&
          (view === 'practice' || view === 'learn' || view === 'exam') && (
            <button
              type="button"
              onClick={() => void enterFocus()}
              className="ml-auto inline-flex min-h-11 items-center rounded-lg border border-edge px-3 text-sm font-semibold text-ink-soft hover:bg-panel-muted sm:min-h-0 sm:py-1.5 sm:text-xs"
            >
              Full screen
            </button>
          )}
        {focusMode && (
          <button
            type="button"
            onClick={() => void exitFocus()}
            className="ml-auto rounded-lg border border-edge px-3 py-1.5 text-xs font-semibold text-ink-soft hover:bg-panel-muted"
          >
            Exit full screen (Esc)
          </button>
        )}
      </div>

      {test.idleSecLeft != null && test.status === 'running' && (
        <p
          role="status"
          className="mb-4 rounded-xl border border-amber/40 bg-amber/15 px-3 py-2 text-sm text-ink"
        >
          No typing for a bit — pausing in {test.idleSecLeft}s. Type to keep going.
        </p>
      )}

      {test.status === 'paused' && (
        <p
          role="status"
          className="mb-4 rounded-xl border border-teal/40 bg-teal/15 px-3 py-2 text-sm font-medium text-ink"
        >
          Stopped after {test.idleLimitSec}s idle. Press Enter to continue typing.
          <button
            type="button"
            onClick={() => test.resume()}
            className="ml-3 rounded-lg bg-teal px-3 py-1 text-xs font-semibold text-on-strong"
          >
            Continue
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
            emphasize={view === 'practice'}
            inputRef={test.inputRef}
            imeLang={view === 'exam' && examLang !== 'english' ? 'hi' : 'en'}
            composingText={test.composingText}
          />
          <FingerMap
            targetKey={test.targetKey}
            pressedKey={test.pressedKey}
            layout={
              view === 'learn'
                ? hindiLayout === 'remington'
                  ? 'remington'
                  : hindiLayout === 'inscript'
                    ? 'hindi'
                    : 'english'
                : view === 'exam' && examLang !== 'english'
                  ? hindiLayout === 'remington'
                    ? 'remington'
                    : 'hindi'
                  : 'english'
            }
          />
        </>
      ) : (
        test.result && (
          <Results
            result={test.result}
            personalBest={priorBest}
            averageNet={avgNet}
            onAgain={() => {
              test.reset()
              refreshHistory()
              if (focusMode) void exitFocus()
            }}
            onDiscard={() => {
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
              Restart
            </button>
            <button
              type="button"
              onClick={() => {
                test.finish()
                refreshHistory()
              }}
              className="rounded-lg bg-teal px-3 py-1.5 text-xs font-semibold text-on-strong"
            >
              End session
            </button>
          </>
        )}
      </div>
    </div>
  )

  if (focusMode) {
    return (
      <div className="fixed inset-0 z-[60] overflow-auto bg-[var(--body-base,#071614)] text-ink">
        <div className="mx-auto flex min-h-dvh max-w-4xl items-stretch px-4 py-6 sm:px-8">
          {typingPanel}
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full min-w-0 max-w-5xl flex-col overflow-x-clip px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
      <header className="rise-in flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
            {t(uiLang).brand}
          </p>
          <p className="mt-2 max-w-md text-base text-ink-soft/90 sm:text-lg">
            {t(uiLang).tagline}
          </p>
        </div>
        <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
          <nav
            aria-label="Sections"
            className="flex w-full min-w-0 max-w-full flex-wrap gap-1 rounded-xl border border-edge bg-panel p-1 backdrop-blur-sm sm:w-auto"
          >
            {(
              [
                ['practice', t(uiLang).nav.practice],
                ['learn', t(uiLang).nav.learn],
                ['exam', t(uiLang).nav.exam],
                ['guide', t(uiLang).nav.guide],
                ['analysis', t(uiLang).nav.analysis],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => goView(id)}
                aria-current={view === id ? 'page' : undefined}
                className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold transition min-h-11 sm:min-h-0 ${
                  view === id
                    ? 'bg-ink text-mist'
                    : 'text-ink-soft hover:bg-panel-muted'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
          <button
            type="button"
            onClick={toggle}
            aria-label={
              theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
            }
            className="rounded-xl border border-edge bg-panel px-3.5 py-2 text-sm font-semibold text-ink-soft transition hover:bg-panel-muted"
          >
            {theme === 'dark' ? t(uiLang).themeLight : t(uiLang).themeDark}
          </button>
          <button
            type="button"
            onClick={() => {
              const next = uiLang === 'en' ? 'hi' : 'en'
              setUiLang(next)
              saveUiLang(next)
            }}
            className="rounded-xl border border-edge bg-panel px-3.5 py-2 text-sm font-semibold text-ink-soft transition hover:bg-panel-muted"
          >
            {uiLang === 'en' ? t(uiLang).langHi : t(uiLang).langEn}
          </button>
        </div>
      </header>
      <PhoneNotice uiLang={uiLang} />

      {view === 'analysis' ? (
        <main>
          <AnalysisPanel
            sessionKeyStats={test.sessionKeyStats}
            liveHistory={displayHistory}
            uiLang={uiLang}
          />
        </main>
      ) : view === 'guide' ? (
        <main>
          <GuidePanel
            sessionKeyStats={test.sessionKeyStats}
            liveHistory={displayHistory}
            uiLang={uiLang}
            onOpenLesson={(id) => {
              setLessonId(id)
            }}
          />
        </main>
      ) : (
        <>
          <div className="rise-in-delay-1 mt-8 flex flex-wrap items-center gap-2">
            {view === 'practice' && (
              <>
                <label className="flex items-center gap-2 rounded-full bg-panel px-3 py-1.5 text-sm text-ink-soft ring-1 ring-edge">
                  <span>Minutes</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={30}
                    step={1}
                    value={practiceMinutesInput}
                    disabled={
                      test.status === 'running' || test.status === 'paused'
                    }
                    aria-label="Practice length in minutes — type a number from 1 to 30"
                    onChange={(e) => setPracticeMinutesInput(e.target.value)}
                    onBlur={(e) => commitPracticeMinutes(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        commitPracticeMinutes(practiceMinutesInput)
                        ;(e.target as HTMLInputElement).blur()
                      }
                      e.stopPropagation()
                    }}
                    className="w-14 rounded-md border border-edge bg-panel-muted px-2 py-0.5 text-center font-semibold tabular-nums text-ink outline-none focus:border-teal"
                  />
                </label>
              </>
            )}
            {view === 'exam' && (
              <>
                <ModeChip
                  active={examKind === 'real'}
                  disabled={controlsLocked}
                  onClick={() => setExamKind('real')}
                  label={t(uiLang).realExam}
                />
                <ModeChip
                  active={examKind === 'live'}
                  disabled={controlsLocked}
                  onClick={() => setExamKind('live')}
                  label={t(uiLang).livePractice}
                />
              </>
            )}
            {view === 'exam' && examKind === 'live' && (
              <>
                <ModeChip
                  active={examLang === 'english'}
                  disabled={controlsLocked}
                  onClick={() => setExamLang('english')}
                  label={t(uiLang).english}
                />
                <ModeChip
                  active={examLang === 'hindi'}
                  disabled={controlsLocked}
                  onClick={() => setExamLang('hindi')}
                  label={t(uiLang).hindi}
                />
                <ModeChip
                  active={examLang === 'mixed'}
                  disabled={controlsLocked}
                  onClick={() => setExamLang('mixed')}
                  label={t(uiLang).mixed}
                />
                <label className="ml-1 flex items-center gap-2 rounded-full bg-panel px-3 py-1.5 text-sm text-ink-soft ring-1 ring-edge">
                  <span>Minutes</span>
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
                <label className="flex items-center gap-2 rounded-full bg-panel px-3 py-1.5 text-sm text-ink-soft ring-1 ring-edge">
                  <span>Words</span>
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
                    className="rounded-full px-3 py-1.5 text-xs font-semibold text-teal ring-1 ring-edge hover:bg-panel-muted"
                  >
                    Match minutes
                  </button>
                )}
              </>
            )}
            {(view === 'learn' || (view === 'exam' && examKind === 'live')) && (
              <>
                <ModeChip
                  active={hindiLayout === 'inscript'}
                  disabled={controlsLocked}
                  onClick={() => {
                    setHindiLayout('inscript')
                    saveHindiLayout('inscript')
                  }}
                  label={t(uiLang).inscript}
                />
                <ModeChip
                  active={hindiLayout === 'remington'}
                  disabled={controlsLocked}
                  onClick={() => {
                    setHindiLayout('remington')
                    saveHindiLayout('remington')
                  }}
                  label={t(uiLang).remington}
                />
              </>
            )}
            {view === 'learn' &&
              LEARN_LESSONS.map((lesson) => (
                <ModeChip
                  key={lesson.id}
                  active={lessonId === lesson.id}
                  disabled={controlsLocked}
                  onClick={() => setLessonId(lesson.id)}
                  label={lesson.title}
                />
              ))}
          </div>

          {view === 'practice' && (
            <div className="rise-in mt-4 space-y-3">
              <div className="flex flex-wrap gap-2">
                {PRACTICE_CHAPTERS.map((ch) => (
                  <ModeChip
                    key={ch.id}
                    active={chapterId === ch.id}
                    disabled={controlsLocked}
                    onClick={() => selectChapter(ch.id)}
                    label={`Ch ${ch.id}`}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {chapter.levels.map((lv) => (
                  <ModeChip
                    key={lv.id}
                    active={levelId === lv.id}
                    disabled={controlsLocked}
                    onClick={() => setLevelId(lv.id)}
                    label={lv.title}
                  />
                ))}
              </div>
              <p className="text-sm text-ink-soft">
                <span className="font-semibold text-ink">{chapter.title}</span>
                {' — '}
                {chapter.blurb} Level tip: {level.tip} Each chapter has 200–250
                unique words; L1-L5 stay at this chapter's difficulty and never
                reuse stems. Difficulty rises across chapters. Idle{' '}
                {test.idleLimitSec}s pauses — press Enter to continue.
              </p>
            </div>
          )}

          {view === 'learn' && (
            <p className="mt-3 text-sm text-ink-soft rise-in">
              {LEARN_LESSONS.find((l) => l.id === lessonId)?.tip} There is no
              left-hand-only or right-hand-only lesson — those let students cheat
              with one hand. Upper / lower / mix keep both hands moving. Finish a
              set and it refills. Idle {test.idleLimitSec}s pauses the run —
              press Enter to continue.
            </p>
          )}

          {view === 'exam' && (
            <p className="mt-3 text-sm text-ink-soft rise-in">
              {examKind === 'real'
                ? 'Real exam: passage on top, empty box below, word-level scoring after Submit. Backspace follows the preset (on for SSC, off for CPCT).'
                : `Live practice colours letters as you go. Idle ${test.idleLimitSec}s pauses — press Enter to continue. Hindi uses your system keyboard; pick InScript or Remington Gail for the on-screen map.`}{' '}
              {t(uiLang).layoutHint}
            </p>
          )}

          {view === 'exam' && examKind === 'real' ? (
            <div className="mt-6">
              <main className="rise-in-delay-1 min-w-0 rounded-2xl border border-edge bg-panel p-5 shadow-[0_24px_60px_-36px_rgba(0,0,0,0.35)] backdrop-blur-md sm:p-8">
                <RealExam uiLang={uiLang} />
              </main>
            </div>
          ) : view === 'practice' ? (
            <div className="mt-6 space-y-4">
              <main className="rise-in-delay-1 min-w-0">{typingPanel}</main>
              <aside className="rise-in-delay-2">
                <HistoryPanel
                  layout="horizontal"
                  history={displayHistory}
                  onCleared={() => setHistory([])}
                  onImported={() => setHistory(loadHistory())}
                />
              </aside>
            </div>
          ) : (
            <div className="mt-6 grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
              <main className="rise-in-delay-1 min-w-0">{typingPanel}</main>
              <aside className="rise-in-delay-2 space-y-4">
                <HistoryPanel
                  history={displayHistory}
                  onCleared={() => setHistory([])}
                  onImported={() => setHistory(loadHistory())}
                />
              </aside>
            </div>
          )}
        </>
      )}

      <footer className="mt-auto pt-12 text-center text-xs text-pending">
        Meridian · {test.idleLimitSec}s idle → Enter to continue · Esc leaves the box
        · local progress only ·{' '}
        <a href="/privacy" className="font-medium text-teal hover:underline">
          Privacy
        </a>
      </footer>
    </div>
  )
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
      className={`min-h-11 rounded-full px-3.5 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-0 ${
        active
          ? 'bg-teal text-on-strong shadow-sm'
          : 'bg-panel text-ink-soft ring-1 ring-edge hover:bg-panel-muted'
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
