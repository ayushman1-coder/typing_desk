'use client'

import { useEffect } from 'react'
import { formatKeyLabel, type TestResult } from '../lib/stats'
import { t, type UiLang } from '../lib/i18n'

type Props = {
  result: TestResult
  personalBest?: number
  averageNet?: number
  onAgain: () => void
  onDiscard: () => void
  onReplayMistakes?: (words: string[]) => void
  uiLang?: UiLang
  /** Primary CTA label (e.g. next adaptive lesson). */
  againLabel?: string
  unlockedKeys?: string | null
  previous?: TestResult | null
  unlock?: {
    readyCount: number
    letters: { key: string; ready: boolean }[]
  } | null
  nextLetters?: string[]
  chapterNext?: { label: string; note: string; go: () => void } | null
  /** Called once when there is something to celebrate. */
  onCheer?: () => void
}

export function Results({
  result,
  personalBest = 0,
  averageNet = 0,
  onAgain,
  onDiscard,
  onReplayMistakes,
  uiLang = 'en',
  againLabel,
  unlockedKeys = null,
  previous = null,
  unlock = null,
  nextLetters = [],
  chapterNext = null,
  onCheer,
}: Props) {
  const copy = t(uiLang)
  const vsBest =
    personalBest > 0 ? result.netWpm - personalBest : null
  const idleEnded = result.endedReason === 'idle'
  const timerEnded = result.endedReason === 'timer'
  const mistyped = result.mistypedWords ?? []

  const newBest = result.counted !== false && personalBest > 0 && result.netWpm > personalBest
  const cheer = newBest || !!unlockedKeys
  useEffect(() => {
    if (cheer) onCheer?.()
  }, [cheer, onCheer])

  if (result.counted === false) {
    return (
      <section className="py-6">
        <h2 className="title text-2xl text-ink">{copy.tooShort}</h2>
        <p className="mt-3 max-w-xl text-lg text-ink-soft">
          {copy.notSaved}. {result.tip}
        </p>
        <button type="button" onClick={onAgain} className="btn btn-main mt-6">
          {copy.tryAgain}
        </button>
      </section>
    )
  }

  const duration =
    result.durationSec >= 60
      ? `${Math.floor(result.durationSec / 60)}m ${result.durationSec % 60}s`
      : `${result.durationSec}s`
  const change = (now: number, before: number) => {
    const diff = now - before
    return (
      <span className={`ml-2 font-mono text-sm ${diff >= 0 ? 'text-correct' : 'text-coral'}`}>
        {diff >= 0 ? '+' : ''}
        {diff}
      </span>
    )
  }

  return (
    <section className="rise-in pb-2 pt-8">
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div>
          <h2 className="sr-only">
            {idleEnded ? copy.scoreLocked : timerEnded ? copy.timesUp : copy.certificate}
          </h2>
          <p className="flex items-end gap-3 text-ink">
            <span className="big-number text-[5.5rem] sm:text-[8rem]">{result.netWpm}</span>
            <span className="pb-2 text-xl text-ink-soft sm:pb-3">{copy.wpmShort}</span>
          </p>
          {newBest && (
            <p className="mt-2 text-lg text-correct">
              {copy.newBest}
            </p>
          )}
          {unlockedKeys && (
            <p role="status" className="mt-4 text-base font-medium text-ink">
              {copy.newKeyUnlocked}:{' '}
              <span className="uppercase text-brand">
                {unlockedKeys.replace(/[^a-z;]/gi, '').split('').join(' ')}
              </span>
            </p>
          )}
          <p className="mt-4 max-w-md text-lg leading-relaxed text-ink">{result.tip}</p>
          {chapterNext && <p className="mt-3 text-ink-soft">{chapterNext.note}</p>}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {chapterNext && (
              <button type="button" onClick={chapterNext.go} className="pulse-cta btn btn-main">
                {chapterNext.label}
              </button>
            )}
            <button
              type="button"
              onClick={onAgain}
              className={`btn ${chapterNext ? 'btn-plain' : 'pulse-cta btn-main'}`}
            >
              {againLabel ?? copy.practiceAgain}
            </button>
            {mistyped.length > 0 && onReplayMistakes && (
              <button
                type="button"
                onClick={() => onReplayMistakes(mistyped)}
                className="btn btn-plain"
              >
                {copy.replayMistakes}
              </button>
            )}
            <p className="text-ink-soft">{copy.orEnter}</p>
          </div>
        </div>

        <div className="desk-panel p-5 sm:p-7">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
            <Stat label={copy.accuracy} value={`${result.accuracy}%`} />
            <Stat label={copy.correctWords} value={String(result.correctWords ?? 0)} />
            <Stat label={copy.incorrectWords} value={String(result.incorrectWords ?? 0)} />
            <Stat label={copy.consistency} value={`${result.consistency}%`} />
            <Stat label={copy.duration} value={duration} />
            <Stat label={copy.raw} value={String(result.rawWpm)} />
          </dl>
          <dl className="mt-6 space-y-2 border-t border-edge pt-5">
            <Row label={copy.previousSession}>
              {previous ? (
                <>
                  {previous.netWpm} {copy.wpmShort}
                  {change(result.netWpm, previous.netWpm)}
                </>
              ) : (
                <span className="font-medium">{copy.baselineSession}</span>
              )}
            </Row>
            {personalBest > 0 && (
              <Row label={copy.yourBest}>
                {personalBest} {copy.wpmShort}
                {vsBest != null && change(result.netWpm, personalBest)}
              </Row>
            )}
            {averageNet > 0 && (
              <Row label={copy.yourAvg}>
                {averageNet} {copy.wpmShort}
              </Row>
            )}
            {unlock && (
              <Row label={copy.nextUnlock}>
                {nextLetters.length === 0 ? (
                  <span className="font-medium">{copy.unlockBaseline}</span>
                ) : (
                  <span className="uppercase">
                    {nextLetters.join(' ')}
                    <span className="ml-2 font-medium normal-case">
                      {unlock.readyCount}/{unlock.letters.length}
                    </span>
                  </span>
                )}
              </Row>
            )}
          </dl>
          <p className="mt-5 text-ink-soft">{copy.formulaPractice}.</p>
        </div>
      </div>

      {(mistyped.length > 0 || result.weakKeys.length > 0) && (
        <div className="mt-8 grid gap-8 sm:grid-cols-2">
          {mistyped.length > 0 && (
            <div>
              <h3 className="text-base font-medium text-ink">{copy.mistypedThisRun}</h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {mistyped.slice(0, 24).map((w, i) => (
                  <li key={`${w}-${i}`} className="rounded-md border border-edge px-3 py-1.5 font-mono text-ink">
                    {w}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {result.weakKeys.length > 0 && (
            <div>
              <h3 className="text-base font-medium text-ink">{copy.weakThisRun}</h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {result.weakKeys.map((k) => (
                  <li
                    key={k.key}
                    className="inline-flex items-center gap-2.5 rounded-md border border-edge px-3 py-1.5"
                  >
                    <span className="font-medium text-ink">{formatKeyLabel(k.key)}</span>
                    <span className="text-ink-soft">
                      {k.misses} {k.misses === 1 ? copy.miss : copy.misses}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={onDiscard}
        className="mt-8 min-h-11 font-medium text-ink-soft underline decoration-edge underline-offset-4 hover:text-coral"
      >
        {copy.discardRun}
      </button>
    </section>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-base text-ink-soft">{label}</dt>
      <dd className="big-number mt-1 text-3xl text-ink">{value}</dd>
    </div>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="font-medium tabular-nums text-ink">{children}</dd>
    </div>
  )
}
