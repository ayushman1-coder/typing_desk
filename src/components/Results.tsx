import { motion } from 'framer-motion'
import { formatKeyLabel, type TestResult } from '../lib/stats'

type Props = {
  result: TestResult
  onAgain: () => void
}

export function Results({ result, onAgain }: Props) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="overflow-hidden rounded-2xl border border-edge bg-panel shadow-[0_20px_50px_-28px_rgba(0,0,0,0.45)] backdrop-blur-sm"
    >
      <div className="border-b border-edge bg-ink px-5 py-4 text-mist sm:px-8 dark:bg-panel-muted dark:text-ink">
        <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-teal-bright">
          Session certificate
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
          {result.netWpm} net WPM
        </h2>
        <p className="mt-1 text-sm text-fog dark:text-pending">
          Honest score — errors deducted. Raw was {result.rawWpm} WPM.
        </p>
      </div>

      <div className="grid gap-4 px-5 py-6 sm:grid-cols-3 sm:px-8">
        <Stat label="Accuracy" value={`${result.accuracy}%`} />
        <Stat label="Consistency" value={`${result.consistency}%`} />
        <Stat label="Duration" value={`${result.durationSec}s`} />
      </div>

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
          <p className="self-center text-xs text-pending">or press Enter / Tab</p>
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
