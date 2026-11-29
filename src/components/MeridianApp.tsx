'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { LEARN_LESSONS, type TextMode } from '../data/texts'
import { AnalysisPanel } from './AnalysisPanel'
import { HistoryPanel } from './HistoryPanel'
import { LiveKeyboard } from './LiveKeyboard'
import { Results } from './Results'
import { TypingArea } from './TypingArea'
import { useTheme } from '../hooks/useTheme'
import { useTypingTest } from '../hooks/useTypingTest'
import {
  averageWpm,
  loadHistory,
  personalBestExcluding,
} from '../lib/storage'
import type { TestResult } from '../lib/stats'

type View = 'practice' | 'learn' | 'analysis'

const VIEW_PATH: Record<View, string> = {
  practice: '/',
  learn: '/learn',
  analysis: '/analysis',
}

function viewFromPath(pathname: string | null): View {
  if (pathname === '/analysis') return 'analysis'
  if (pathname === '/learn') return 'learn'
  return 'practice'
}

type Props = {
  initialView?: View
}

export default function MeridianApp({ initialView = 'practice' }: Props) {
  const pathname = usePathname()
  const router = useRouter()
  const { theme, toggle } = useTheme()
  const [textMode, setTextMode] = useState<TextMode>('real')
  const [lessonId, setLessonId] = useState(LEARN_LESSONS[0].id)
  const [punctuation, setPunctuation] = useState(true)
  const [history, setHistory] = useState<TestResult[]>([])
  const [view, setView] = useState<View>(initialView)
  const [focusMode, setFocusMode] = useState(false)
  const [boxWidth, setBoxWidth] = useState(0)
  const focusRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setHistory(loadHistory())
  }, [])

  useEffect(() => {
    const next = viewFromPath(pathname)
    setView(next)
  }, [pathname])

  const goView = (id: View) => {
    setView(id)
    const path = VIEW_PATH[id]
    if (pathname !== path) router.push(path)
  }

  const config = useMemo(
    () => ({
      textMode: view === 'learn' ? ('learn' as const) : textMode,
      duration: 60 as const,
      lessonId,
      punctuation,
      boxWidth,
    }),
    [view, textMode, lessonId, punctuation, boxWidth],
  )

  const test = useTypingTest(config)
  const refreshHistory = () => setHistory(loadHistory())

  const displayHistory =
    test.result && !history.some((h) => h.id === test.result?.id)
      ? [test.result, ...history]
      : history

  const priorBest = test.result
    ? personalBestExcluding(displayHistory, test.result.id)
    : 0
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

  const liveStatus =
    test.status === 'idle'
      ? 'Ready — start typing'
      : test.status === 'running'
        ? `Net ${test.liveNet} WPM, accuracy ${test.liveAcc}%${
            test.idleSecLeft != null
              ? `, idle end in ${test.idleSecLeft} seconds`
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
      <div
        className="sr-only"
        aria-live="polite"
        aria-atomic="true"
      >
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
        {test.burstCount > 0 && <LiveStat label="Lines" value={String(test.burstCount)} />}
        {test.wordCount > 0 && <LiveStat label="Words" value={String(test.wordCount)} />}
        {test.idleSecLeft != null && (
          <LiveStat label="Idle end" value={`${test.idleSecLeft}s`} />
        )}
        {test.source && <span className="ml-auto text-xs text-pending">{test.source}</span>}
        {!focusMode && (view === 'practice' || view === 'learn') && (
          <button
            type="button"
            onClick={() => void enterFocus()}
            className="ml-auto rounded-lg border border-edge px-3 py-1.5 text-xs font-semibold text-ink-soft hover:bg-panel-muted"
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
          No typing detected — session ends in {test.idleSecLeft}s. Type any key to continue.
        </p>
      )}

      {test.status !== 'finished' ? (
        <>
          <TypingArea
            text={test.text}
            caret={test.caret}
            typed={test.typed}
            status={test.status}
            onBoxWidth={setBoxWidth}
          />
          <LiveKeyboard targetKey={test.targetKey} pressedKey={test.pressedKey} />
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
        {test.status === 'running' && (
          <>
            <button
              type="button"
              onClick={() => {
                test.reset()
                refreshHistory()
              }}
              className="text-xs font-medium text-pending hover:text-ink"
            >
              Restart (Tab)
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
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
      <header className="rise-in flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
            Meridian
          </p>
          <p className="mt-2 max-w-md text-base text-ink-soft/90 sm:text-lg">
            Honest typing practice — real prose, net WPM, and coaching for the keys you miss.
            Progress stays on this device; export anytime.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <nav className="flex gap-1 rounded-xl border border-edge bg-panel p-1 backdrop-blur-sm">
            {(
              [
                ['practice', 'Practice'],
                ['learn', 'Learn'],
                ['analysis', 'Analysis'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => goView(id)}
                className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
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
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="rounded-xl border border-edge bg-panel px-3.5 py-2 text-sm font-semibold text-ink-soft transition hover:bg-panel-muted"
          >
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>
      </header>

      {view === 'analysis' ? (
        <AnalysisPanel
          sessionKeyStats={test.sessionKeyStats}
          liveHistory={displayHistory}
        />
      ) : (
        <>
          <div className="rise-in-delay-1 mt-8 flex flex-wrap items-center gap-2">
            {view === 'practice' && (
              <>
                <ModeChip
                  active={textMode === 'real'}
                  onClick={() => setTextMode('real')}
                  label="Real English"
                />
                <ModeChip
                  active={textMode === 'common'}
                  onClick={() => setTextMode('common')}
                  label="Common words"
                />
                <ModeChip
                  active={textMode === 'quotes'}
                  onClick={() => setTextMode('quotes')}
                  label="Quotes"
                />
                {textMode !== 'quotes' && (
                  <ModeChip
                    active={punctuation}
                    onClick={() => setPunctuation((p) => !p)}
                    label={punctuation ? 'Punctuation on' : 'Punctuation off'}
                  />
                )}
              </>
            )}
            {view === 'learn' &&
              LEARN_LESSONS.map((lesson) => (
                <ModeChip
                  key={lesson.id}
                  active={lessonId === lesson.id}
                  onClick={() => setLessonId(lesson.id)}
                  label={lesson.title}
                />
              ))}
          </div>

          {view === 'learn' && (
            <p className="mt-3 text-sm text-ink-soft rise-in">
              {LEARN_LESSONS.find((l) => l.id === lessonId)?.tip} Words fill the box (not a fixed
              count). When you finish the line set, it refills — WPM, accuracy, and raw keep going.
              Idle {test.idleLimitSec}s ends the session with a recoverable result.
            </p>
          )}

          {view === 'practice' && (
            <p className="mt-3 text-sm text-ink-soft rise-in">
              {textMode === 'quotes'
                ? 'One quote at a time — next quote loads when you finish. Stats keep rolling until you end or go idle.'
                : 'Words are shuffled from the pool and sized to fill this box. Finish a set and it refills — stats keep rolling.'}{' '}
              After 20s of no typing you&apos;ll see a countdown; at {test.idleLimitSec}s the run
              ends and you can keep or discard it.
            </p>
          )}

          {view === 'practice' && textMode === 'common' && (
            <p className="mt-2 text-sm text-amber rise-in">
              Common-word mode inflates WPM. Prefer Real English for transferable scores.
            </p>
          )}

          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_260px]">
            <main className="rise-in-delay-1">{typingPanel}</main>
            <aside className="rise-in-delay-2 space-y-4">
              <HistoryPanel
                history={displayHistory}
                onCleared={() => setHistory([])}
                onImported={() => setHistory(loadHistory())}
              />
            </aside>
          </div>
        </>
      )}

      <footer className="mt-auto pt-12 text-center text-xs text-pending">
        Meridian · idle {test.idleLimitSec}s ends session · Tab to restart · Full screen for focus ·
        local progress only
      </footer>
    </div>
  )
}

function ModeChip({
  active,
  onClick,
  label,
}: {
  active: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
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
