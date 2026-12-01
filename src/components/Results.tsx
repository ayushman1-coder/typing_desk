'use client'

import { motion } from 'framer-motion'
import { formatKeyLabel, type TestResult } from '../lib/stats'

type Props = {
  result: TestResult
  personalBest?: number
  averageNet?: number
  onAgain: () => void
  onDiscard: () => void
}

export function Results({
  result,
  personalBest = 0,
  averageNet = 0,
  onAgain,
  onDiscard,
}: Props) {
  const vsBest =
    personalBest > 0 ? result.netWpm - personalBest : null
  const idleEnded = result.endedReason === 'idle'
  const timerEnded = result.endedReason === 'timer'

  if (result.counted === false) {
    return (
      <section className="overflow-hidden rounded-2xl border border-edge bg-panel px-5 py-8 text-center sm:px-8">
        <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-amber">
          Not saved
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold text-ink">
          Run too short to count
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">
          {result.tip}
        </p>
        <button
          type="button"
          onClick={onAgain}
          className="mt-6 min-h-11 rounded-xl bg-teal px-5 py-2.5 text-sm font-semibold text-on-strong"
        >
          Try again
        </button>
      </section>
    )
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="overflow-hidden rounded-2xl border border-edge bg-panel shadow-[0_20px_50px_-28px_rgba(0,0,0,0.45)] backdrop-blur-sm"
    >
      <div className="border-b border-edge bg-ink px-5 py-4 text-mist sm:px-8 dark:bg-panel-muted dark:text-ink">
        <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-teal-bright">
          {idleEnded ? 'Score locked' : timerEnded ? "Time's up" : 'Session certificate'}
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
          {result.netWpm} net WPM
        </h2>
        <p className="mt-1 text-sm text-fog dark:text-pending">
          {idleEnded
            ? `You stopped typing, so the run closed and WPM locked at the last keystroke. Raw was ${result.rawWpm}.`
            : timerEnded
              ? `The exam clock hit zero. Net WPM is from your typing time, not empty waiting. Raw was ${result.rawWpm}.`
              : `Net = speed from correct keystrokes. Raw was ${result.rawWpm} WPM.`}
        </p>
      </div>

      <div className="grid gap-4 px-5 py-6 sm:grid-cols-2 lg:grid-cols-3 sm:px-8">
        <Stat label="Accuracy" value={`${result.accuracy}%`} />
        <Stat label="Correct words" value={String(result.correctWords ?? 0)} />
        <Stat label="Incorrect words" value={String(result.incorrectWords ?? 0)} />
        <Stat label="Consistency" value={`${result.consistency}%`} />
        <Stat
          label="Duration"
          value={
            result.durationSec >= 60
              ? `${Math.floor(result.durationSec / 60)}m ${result.durationSec % 60}s`
              : `${result.durationSec}s`
          }
        />
      </div>

      {(personalBest > 0 || averageNet > 0) && (
        <div className="grid gap-3 px-5 pb-2 sm:grid-cols-2 sm:px-8">
          {personalBest > 0 && (
            <div className="rounded-xl bg-panel-muted px-4 py-3 text-sm">
              <p className="text-xs uppercase tracking-wider text-pending">Your best (prior)</p>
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
              <p className="text-xs uppercase tracking-wider text-pending">Your avg (10)</p>
              <p className="mt-1 font-display text-xl font-bold text-ink">{averageNet} net</p>
            </div>
          )}
        </div>
      )}

      <div className="px-5 pb-6 sm:px-8">
        <p className="text-sm font-medium text-ink-soft">Coaching</p>
        <p className="mt-1 text-base leading-relaxed text-ink">{result.tip}</p>

        {result.weakKeys.length > 0 && (
          <div className="mt-5">
            <p className="text-sm font-medium text-ink-soft">Weak keys this run</p>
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

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onAgain}
            className="pulse-cta rounded-xl bg-teal px-5 py-2.5 text-sm font-semibold text-on-strong transition hover:opacity-90"
          >
            Practice again
          </button>
          <button
            type="button"
            onClick={onDiscard}
            className="rounded-xl border border-edge px-5 py-2.5 text-sm font-semibold text-ink-soft hover:border-coral hover:text-coral"
          >
            Discard this run
          </button>
          <p className="self-center text-xs text-pending">or press Enter</p>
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
