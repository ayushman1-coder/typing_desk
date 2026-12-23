'use client'

import { motion } from 'framer-motion'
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
}: Props) {
  const copy = t(uiLang)
  const vsBest =
    personalBest > 0 ? result.netWpm - personalBest : null
  const idleEnded = result.endedReason === 'idle'
  const timerEnded = result.endedReason === 'timer'
  const mistyped = result.mistypedWords ?? []

  if (result.counted === false) {
    return (
      <section className="desk-panel overflow-hidden px-5 py-8 text-center sm:px-8">
        <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-amber">
          {copy.notSaved}
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold text-ink">
          {copy.tooShort}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">
          {result.tip}
        </p>
        <button
          type="button"
          onClick={onAgain}
          className="mt-6 min-h-11 rounded-xl bg-teal px-5 py-2.5 text-sm font-semibold text-on-strong"
        >
          {copy.tryAgain}
        </button>
      </section>
    )
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="desk-panel overflow-hidden"
    >
      <div className="border-b border-edge bg-ink px-5 py-4 text-mist sm:px-8 dark:bg-panel-muted dark:text-ink">
        <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-fog dark:text-teal-bright">
          {idleEnded ? copy.scoreLocked : timerEnded ? copy.timesUp : copy.certificate}
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
          {result.netWpm} {copy.practiceNetLabel}
        </h2>
        <p className="mt-1 text-sm text-fog dark:text-pending">
          {copy.formulaPractice}. {copy.raw}: {result.rawWpm}.
        </p>
      </div>

      <div className="grid gap-4 px-5 py-6 sm:grid-cols-2 lg:grid-cols-3 sm:px-8">
        <Stat label={copy.accuracy} value={`${result.accuracy}%`} />
        <Stat label={copy.correctWords} value={String(result.correctWords ?? 0)} />
        <Stat label={copy.incorrectWords} value={String(result.incorrectWords ?? 0)} />
        <Stat label={copy.consistency} value={`${result.consistency}%`} />
        <Stat
          label={copy.duration}
          value={
            result.durationSec >= 60
              ? `${Math.floor(result.durationSec / 60)}m ${result.durationSec % 60}s`
              : `${result.durationSec}s`
          }
        />
      </div>

      <div className="grid gap-3 px-5 pb-2 sm:grid-cols-2 sm:px-8">
        <div className="rounded-xl bg-panel-muted px-4 py-3 text-sm">
          <p className="text-xs uppercase tracking-wider text-pending">{copy.previousSession}</p>
          {previous ? (
            <p className="mt-1 text-ink">
              {previous.netWpm} net · {previous.accuracy}%
              <span
                className={`ml-2 font-semibold ${
                  result.netWpm - previous.netWpm >= 0 ? 'text-teal' : 'text-coral'
                }`}
              >
                {result.netWpm - previous.netWpm >= 0 ? '+' : ''}
                {result.netWpm - previous.netWpm} WPM
              </span>
            </p>
          ) : (
            <p className="mt-1 text-ink-soft">{copy.baselineSession}</p>
          )}
        </div>
        {unlock && (
          <div className="rounded-xl bg-panel-muted px-4 py-3 text-sm">
            <p className="text-xs uppercase tracking-wider text-pending">{copy.nextUnlock}</p>
            {nextLetters.length === 0 ? (
              <p className="mt-1 text-ink-soft">{copy.unlockBaseline}</p>
            ) : (
              <>
                <p className="mt-1 font-mono text-base font-semibold uppercase text-ink">
                  {nextLetters.join(' ')}
                </p>
                <p className="mt-1 text-ink-soft">
                  {unlock.readyCount}/{unlock.letters.length} keys ready
                </p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-edge">
                  <div
                    className="h-full bg-teal"
                    style={{
                      width: `${
                        unlock.letters.length
                          ? Math.round((unlock.readyCount / unlock.letters.length) * 100)
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {(personalBest > 0 || averageNet > 0) && (
        <div className="grid gap-3 px-5 pb-2 sm:grid-cols-2 sm:px-8">
          {personalBest > 0 && (
            <div className="rounded-xl bg-panel-muted px-4 py-3 text-sm">
              <p className="text-xs uppercase tracking-wider text-pending">{copy.yourBest}</p>
              <p className="mt-1 font-display text-xl font-bold text-ink">
                {personalBest} net
                {vsBest != null && (
                  <span className={`ml-2 text-sm font-semibold ${vsBest >= 0 ? 'text-teal' : 'text-coral'}`}>
                    {vsBest >= 0 ? '+' : ''}
                    {vsBest}
                  </span>
                )}
              </p>
            </div>
          )}
          {averageNet > 0 && (
            <div className="rounded-xl bg-panel-muted px-4 py-3 text-sm">
              <p className="text-xs uppercase tracking-wider text-pending">{copy.yourAvg}</p>
              <p className="mt-1 font-display text-xl font-bold text-ink">{averageNet} net</p>
            </div>
          )}
        </div>
      )}

      <div className="px-5 pb-6 sm:px-8">
        {unlockedKeys && (
          <p
            role="status"
            className="mb-4 rounded-xl border border-teal/40 bg-teal/15 px-4 py-3 text-sm font-semibold text-ink"
          >
            {copy.newKeyUnlocked}:{' '}
            <span className="font-mono uppercase tracking-wide text-teal">
              {unlockedKeys.replace(/[^a-z;]/gi, '').split('').join(' ')}
            </span>
          </p>
        )}
        <p className="text-sm font-medium text-ink-soft">{copy.coaching}</p>
        <p className="mt-1 text-base leading-relaxed text-ink">{result.tip}</p>

        {mistyped.length > 0 && (
          <div className="mt-5">
            <p className="text-sm font-medium text-ink-soft">{copy.mistypedThisRun}</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {mistyped.slice(0, 24).map((w, i) => (
                <li
                  key={`${w}-${i}`}
                  className="rounded border border-edge bg-panel-muted px-2.5 py-1 font-mono text-sm text-ink"
                >
                  {w}
                </li>
              ))}
            </ul>
          </div>
        )}

        {result.weakKeys.length > 0 && (
          <div className="mt-5">
            <p className="text-sm font-medium text-ink-soft">{copy.weakThisRun}</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {result.weakKeys.map((k) => (
                <li
                  key={k.key}
                  className="inline-flex items-center gap-2 rounded-lg border border-edge bg-panel-muted px-3 py-1.5 font-mono text-sm"
                >
                  <span className="font-semibold text-ink">{formatKeyLabel(k.key)}</span>
                  <span className="text-pending">
                    {k.misses} miss{k.misses === 1 ? '' : 'es'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {chapterNext && (
          <p className="mt-4 text-sm text-ink-soft">{chapterNext.note}</p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          {chapterNext && (
            <button
              type="button"
              onClick={chapterNext.go}
              className="pulse-cta rounded-xl bg-teal px-5 py-2.5 text-sm font-semibold text-on-strong transition hover:opacity-90"
            >
              {chapterNext.label}
            </button>
          )}
          <button
            type="button"
            onClick={onAgain}
            className={`${
              chapterNext ? 'rounded-xl border border-edge bg-panel-muted text-ink' : 'pulse-cta rounded-xl bg-teal text-on-strong'
            } px-5 py-2.5 text-sm font-semibold transition hover:opacity-90`}
          >
            {againLabel ?? copy.practiceAgain}
          </button>
          {mistyped.length > 0 && onReplayMistakes && (
            <button
              type="button"
              onClick={() => onReplayMistakes(mistyped)}
              className="rounded-xl border border-edge bg-panel-muted px-5 py-2.5 text-sm font-semibold text-ink hover:border-teal"
            >
              {copy.replayMistakes}
            </button>
          )}
          <button
            type="button"
            onClick={onDiscard}
            className="rounded-xl border border-edge px-5 py-2.5 text-sm font-semibold text-ink-soft hover:border-coral hover:text-coral"
          >
            {copy.discardRun}
          </button>
          <p className="self-center text-xs text-pending">{copy.orEnter}</p>
        </div>
      </div>
    </motion.section>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-panel-muted px-4 py-3">
      <p className="text-xs font-medium uppercase tracking-wider text-pending">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-ink">{value}</p>
    </div>
  )
}
