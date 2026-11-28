import { useEffect, useMemo, useState } from 'react'
import { KeyDetail } from './KeyDetail'
import { displayKey, KEYBOARD_ROWS } from '../lib/keyLayout'
import {
  clearKeyStats,
  emptyPerf,
  keyAccuracy,
  keySpeedCpm,
  keyStrength,
  loadKeyStats,
  type KeyPerfMap,
} from '../lib/keyStats'
import { averageWpm, clearHistory, loadHistory, personalBest } from '../lib/storage'
import type { TestResult } from '../lib/stats'

type Props = {
  sessionKeyStats?: KeyPerfMap
  liveHistory?: TestResult[]
}

export function AnalysisPanel({ sessionKeyStats = {}, liveHistory }: Props) {
  const [stored, setStored] = useState<KeyPerfMap>(() => loadKeyStats())
  const [history, setHistory] = useState<TestResult[]>(() => liveHistory ?? loadHistory())
  const [selectedKey, setSelectedKey] = useState<string | null>(null)

  useEffect(() => {
    setStored(loadKeyStats())
    if (liveHistory) setHistory(liveHistory)
  }, [liveHistory, sessionKeyStats])

  const merged = useMemo(() => {
    const base: KeyPerfMap = { ...stored }
    for (const [key, perf] of Object.entries(sessionKeyStats)) {
      const cur = base[key] ?? emptyPerf()
      base[key] = {
        correct: cur.correct + perf.correct,
        incorrect: cur.incorrect + perf.incorrect,
        correctMs: cur.correctMs + perf.correctMs,
        samples: [...(cur.samples ?? []), ...(perf.samples ?? [])].slice(-80),
        outcomes: [...(cur.outcomes ?? []), ...(perf.outcomes ?? [])].slice(-80),
      }
    }
    return base
  }, [stored, sessionKeyStats])

  const maxCpm = useMemo(() => {
    let max = 1
    for (const perf of Object.values(merged)) {
      max = Math.max(max, keySpeedCpm(perf))
    }
    return max
  }, [merged])

  const ranked = useMemo(() => {
    return Object.entries(merged)
      .map(([key, perf]) => ({
        key,
        perf,
        strength: keyStrength(perf, maxCpm),
        accuracy: keyAccuracy(perf),
        cpm: keySpeedCpm(perf),
        total: perf.correct + perf.incorrect,
      }))
      .filter((r) => r.total > 0)
      .sort((a, b) => a.strength - b.strength)
  }, [merged, maxCpm])

  const best = personalBest(history)
  const avg = averageWpm(history)
  const avgAcc =
    history.length === 0
      ? 0
      : Math.round(
          (history.slice(0, 10).reduce((s, h) => s + h.accuracy, 0) /
            Math.min(10, history.length)) *
            10,
        ) / 10

  const refresh = () => {
    setStored(loadKeyStats())
    setHistory(loadHistory())
    setSelectedKey(null)
  }

  const selectedPerf = selectedKey ? (merged[selectedKey] ?? emptyPerf()) : null

  return (
    <div className="rise-in mt-6 space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Metric label="Best net WPM" value={best ? String(best) : '—'} />
        <Metric label="Avg net (10)" value={avg ? String(avg) : '—'} />
        <Metric label="Avg accuracy" value={avgAcc ? `${avgAcc}%` : '—'} />
      </div>

      <section className="rounded-2xl border border-edge bg-panel p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">Key strength map</h2>
            <p className="mt-1 text-sm text-pending">
              Darker = higher accuracy and speed. Click any key for speed fluctuation and trends.
            </p>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-pending">
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded-sm bg-teal/20" /> weak
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded-sm bg-teal/90" /> strong
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center gap-1.5">
          {KEYBOARD_ROWS.map((row, ri) => (
            <div
              key={ri}
              className="flex gap-1.5"
              style={{ marginLeft: ri === 1 ? 14 : ri === 2 ? 28 : 0 }}
            >
              {row.map((key) => {
                const perf = merged[key]
                const total = perf ? perf.correct + perf.incorrect : 0
                const strength = perf ? keyStrength(perf, maxCpm) : -1
                const title =
                  total === 0
                    ? `${displayKey(key)}: no data yet — click for empty detail`
                    : `${displayKey(key)} · ${keyAccuracy(perf!).toFixed(0)}% · ${Math.round(keySpeedCpm(perf!))} cpm · click for detail`

                const style =
                  strength < 0
                    ? {
                        background: 'var(--color-panel-muted)',
                        color: 'var(--color-pending)',
                        borderColor: 'var(--color-edge)',
                      }
                    : {
                        background: `color-mix(in srgb, var(--color-teal) ${Math.round(18 + strength * 82)}%, var(--color-panel-muted))`,
                        color: strength > 0.55 ? 'var(--color-on-strong)' : 'var(--color-ink)',
                        borderColor: `color-mix(in srgb, var(--color-teal) ${Math.round(30 + strength * 50)}%, var(--color-edge))`,
                      }

                return (
                  <button
                    key={key}
                    type="button"
                    title={title}
                    onClick={() => setSelectedKey(key)}
                    className={`flex h-9 items-center justify-center rounded-lg border font-mono text-[11px] font-semibold uppercase transition hover:scale-[1.04] focus:outline-none focus:ring-2 focus:ring-teal/50 sm:h-10 sm:text-xs ${
                      key === ' ' ? 'w-40 sm:w-52' : 'w-8 sm:w-9'
                    } ${selectedKey === key ? 'ring-2 ring-amber' : ''}`}
                    style={style}
                  >
                    {displayKey(key)}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-edge bg-panel p-5">
          <h3 className="font-display text-lg font-bold text-ink">Weakest keys</h3>
          {ranked.length === 0 ? (
            <p className="mt-3 text-sm text-pending">Type a few runs — per-key data will land here.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {ranked.slice(0, 6).map((r) => (
                <li key={r.key}>
                  <button
                    type="button"
                    onClick={() => setSelectedKey(r.key)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl bg-panel-muted px-3 py-2 text-left text-sm transition hover:ring-1 hover:ring-teal/40"
                  >
                    <span className="font-mono font-semibold uppercase text-ink">
                      {displayKey(r.key)}
                    </span>
                    <span className="text-pending">{r.accuracy.toFixed(0)}% acc</span>
                    <span className="text-pending">{Math.round(r.cpm)} cpm</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-edge bg-panel p-5">
          <h3 className="font-display text-lg font-bold text-ink">Strongest keys</h3>
          {ranked.length === 0 ? (
            <p className="mt-3 text-sm text-pending">No key data yet.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {[...ranked]
                .reverse()
                .slice(0, 6)
                .map((r) => (
                  <li key={r.key}>
                    <button
                      type="button"
                      onClick={() => setSelectedKey(r.key)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl bg-panel-muted px-3 py-2 text-left text-sm transition hover:ring-1 hover:ring-teal/40"
                    >
                      <span className="font-mono font-semibold uppercase text-ink">
                        {displayKey(r.key)}
                      </span>
                      <span className="text-pending">{r.accuracy.toFixed(0)}% acc</span>
                      <span className="text-pending">{Math.round(r.cpm)} cpm</span>
                    </button>
                  </li>
                ))}
            </ul>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-edge bg-panel p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-lg font-bold text-ink">Recent sessions</h3>
          <button
            type="button"
            onClick={() => {
              clearHistory()
              clearKeyStats()
              refresh()
            }}
            className="text-xs font-medium text-pending underline-offset-2 hover:text-coral hover:underline"
          >
            Clear all data
          </button>
        </div>
        {history.length === 0 ? (
          <p className="mt-3 text-sm text-pending">Finish a practice run to populate analysis.</p>
        ) : (
          <ul className="mt-3 max-h-64 space-y-2 overflow-auto">
            {history.slice(0, 12).map((h) => (
              <li
                key={h.id}
                className="grid grid-cols-[auto_auto_1fr_auto] items-center gap-3 rounded-xl bg-panel-muted px-3 py-2 text-sm"
              >
                <span className="font-semibold text-ink">{h.netWpm} wpm</span>
                <span className="text-pending">{h.accuracy}%</span>
                <span className="truncate text-xs text-pending">{h.mode}</span>
                <span className="text-xs text-pending">{h.durationSec}s</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {selectedKey && selectedPerf && (
        <KeyDetail
          keyId={selectedKey}
          perf={selectedPerf}
          onClose={() => setSelectedKey(null)}
        />
      )}
    </div>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-edge bg-panel px-4 py-3">
      <p className="text-[11px] uppercase tracking-wider text-pending">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-ink">{value}</p>
    </div>
  )
}
