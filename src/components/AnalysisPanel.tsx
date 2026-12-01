'use client'

import { useEffect, useMemo, useState } from 'react'
import { KeyDetail } from './KeyDetail'
import { displayKey, KEYBOARD_ROWS } from '../lib/keyLayout'
import {
  assignStrengthTiers,
  clearKeyStats,
  emptyPerf,
  keyAccuracy,
  keySpeedWpm,
  keyStrength,
  loadKeyStats,
  MIN_KEY_HITS,
  strengthTierLabel,
  tierFill,
  type KeyPerfMap,
  type StrengthTier,
} from '../lib/keyStats'
import {
  averageAccuracy,
  averageWpm,
  clearHistory,
  formatModeLabel,
  loadHistory,
  personalBest,
  statsByMode,
} from '../lib/storage'
import type { TestResult } from '../lib/stats'
import { MockAnalysis } from './MockAnalysis'
import type { UiLang } from '../lib/i18n'

type Props = {
  sessionKeyStats?: KeyPerfMap
  liveHistory?: TestResult[]
  uiLang?: UiLang
}

export function AnalysisPanel({ sessionKeyStats = {}, liveHistory, uiLang = 'en' }: Props) {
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

  const maxWpm = useMemo(() => {
    let max = 1
    for (const perf of Object.values(merged)) {
      const hits = perf.correct + perf.incorrect
      if (hits >= MIN_KEY_HITS) max = Math.max(max, keySpeedWpm(perf))
    }
    return max
  }, [merged])

  const ranked = useMemo(() => {
    return Object.entries(merged)
      .map(([key, perf]) => {
        const total = perf.correct + perf.incorrect
        return {
          key,
          perf,
          strength: keyStrength(perf, maxWpm),
          accuracy: keyAccuracy(perf),
          wpm: keySpeedWpm(perf),
          total,
        }
      })
      .filter((r) => r.total >= MIN_KEY_HITS)
      .sort((a, b) => a.strength - b.strength)
  }, [merged, maxWpm])

  const tiers = useMemo(
    () => assignStrengthTiers(ranked.map((r) => ({ key: r.key, strength: r.strength }))),
    [ranked],
  )

  const byTier = useMemo(() => {
    const groups: Record<Exclude<StrengthTier, 'insufficient'>, typeof ranked> = {
      'super-strong': [],
      strong: [],
      average: [],
      weak: [],
      'more-weak': [],
    }
    for (const r of ranked) {
      const t = tiers[r.key]
      if (t && t !== 'insufficient') groups[t].push(r)
    }
    return groups
  }, [ranked, tiers])

  const best = personalBest(history)
  const avg = averageWpm(history)
  const avgAcc = averageAccuracy(history)
  const totalCorrectWords = history.reduce((s, h) => s + (h.correctWords ?? 0), 0)
  const totalIncorrectWords = history.reduce(
    (s, h) => s + (h.incorrectWords ?? 0),
    0,
  )
  const wordTotal = totalCorrectWords + totalIncorrectWords
  const wordAccuracy =
    wordTotal === 0
      ? 0
      : Math.round((totalCorrectWords / wordTotal) * 1000) / 10
  const bestRaw =
    history.length === 0 ? 0 : Math.max(...history.map((h) => h.rawWpm))
  const avgRaw =
    history.length === 0
      ? 0
      : Math.round(
          history.slice(0, 10).reduce((s, h) => s + h.rawWpm, 0) /
            Math.min(10, history.length),
        )
  const modeStats = statsByMode(history)
  const pendingKeys = Object.values(merged).filter(
    (p) => p.correct + p.incorrect > 0 && p.correct + p.incorrect < MIN_KEY_HITS,
  ).length

  const refresh = () => {
    setStored(loadKeyStats())
    setHistory(loadHistory())
    setSelectedKey(null)
  }

  const selectedPerf = selectedKey ? (merged[selectedKey] ?? emptyPerf()) : null

  return (
    <div className="rise-in mt-6 space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
        <Metric label="Best practice net WPM" value={best ? String(best) : '—'} />
        <Metric label="Avg practice net (10)" value={avg ? String(avg) : '—'} />
        <Metric label="Best raw WPM" value={bestRaw ? String(bestRaw) : '—'} />
        <Metric label="Avg raw (10)" value={avgRaw ? String(avgRaw) : '—'} />
        <Metric label="Avg accuracy" value={avgAcc ? `${avgAcc}%` : '—'} />
        <Metric
          label="Correct words"
          value={wordTotal ? String(totalCorrectWords) : '—'}
        />
        <Metric
          label="Incorrect words"
          value={wordTotal ? String(totalIncorrectWords) : '—'}
        />
        <Metric
          label="Word accuracy"
          value={wordTotal ? `${wordAccuracy}%` : '—'}
        />
      </div>

      <p className="text-[11px] text-pending">
        Practice net WPM = correct characters ÷ 5 ÷ minutes. Exam net WPM uses the SSC-style
        penalty (full + half/2) and is shown only on real-exam mocks below.
      </p>

      <MockAnalysis uiLang={uiLang} />

      <section className="rounded-2xl border border-edge bg-panel p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold text-ink">By practice type</h2>
        <p className="mt-1 text-sm text-pending">
          Best and averages from your real finished sessions — not estimated.
        </p>
        {modeStats.length === 0 ? (
          <p className="mt-4 text-sm text-pending">Finish at least one run to unlock type breakdowns.</p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {modeStats.map((m) => (
              <div key={m.bucket} className="rounded-xl bg-panel-muted px-4 py-3">
                <p className="font-display font-bold text-ink">{m.label}</p>
                <p className="mt-1 text-xs text-pending">{m.count} session{m.count === 1 ? '' : 's'}</p>
                <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <span className="text-pending">Best net</span>
                  <span className="text-right font-semibold text-ink">{m.bestNet} wpm</span>
                  <span className="text-pending">Avg net</span>
                  <span className="text-right font-semibold text-ink">{m.avgNet} wpm</span>
                  <span className="text-pending">Best raw</span>
                  <span className="text-right font-semibold text-ink">{m.bestRaw} wpm</span>
                  <span className="text-pending">Avg raw</span>
                  <span className="text-right font-semibold text-ink">{m.avgRaw} wpm</span>
                  <span className="text-pending">Avg accuracy</span>
                  <span className="text-right font-semibold text-ink">{m.avgAccuracy}%</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-edge bg-panel p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">Key strength map</h2>
            <p className="mt-1 text-sm text-pending">
              Colored from your real keystroke timing (WPM) and accuracy. Keys need at least{' '}
              {MIN_KEY_HITS} hits before ranking.
              {pendingKeys > 0 ? ` ${pendingKeys} key${pendingKeys === 1 ? '' : 's'} still warming up.` : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-pending">
            <Legend swatch="more-weak" label="More weak" />
            <Legend swatch="weak" label="Weak" />
            <Legend swatch="average" label="Less strong" />
            <Legend swatch="strong" label="Strong" />
            <Legend swatch="super-strong" label="Super strong" />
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
                const tier: StrengthTier =
                  total >= MIN_KEY_HITS ? (tiers[key] ?? 'insufficient') : 'insufficient'
                const style = tierFill(tier)
                const wpm = perf ? keySpeedWpm(perf) : 0
                const title =
                  total === 0
                    ? `${displayKey(key)}: no data yet`
                    : total < MIN_KEY_HITS
                      ? `${displayKey(key)}: ${total}/${MIN_KEY_HITS} hits — keep typing`
                      : `${displayKey(key)} · ${strengthTierLabel(tier)} · ${keyAccuracy(perf!).toFixed(0)}% · ${wpm.toFixed(1)} wpm`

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

      <section className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {(
          [
            ['super-strong', 'Super strong'],
            ['strong', 'Strong'],
            ['average', 'Less strong'],
            ['weak', 'Weak'],
            ['more-weak', 'More weak'],
          ] as const
        ).map(([tier, label]) => (
          <TierCard
            key={tier}
            title={label}
            rows={byTier[tier]}
            onSelect={setSelectedKey}
            empty={
              ranked.length === 0
                ? `Type each key at least ${MIN_KEY_HITS} times to unlock tiers.`
                : 'No keys in this band yet.'
            }
          />
        ))}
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
                className="grid grid-cols-[auto_auto_auto_1fr_auto_auto] items-center gap-3 rounded-xl bg-panel-muted px-3 py-2 text-sm"
              >
                <span className="font-semibold text-ink">{h.netWpm} net</span>
                <span className="text-pending">{h.rawWpm} raw</span>
                <span className="text-pending">{h.accuracy}%</span>
                <span className="truncate text-xs text-pending">{formatModeLabel(h.mode)}</span>
                <span className="text-xs text-pending">
                  {h.durationSec >= 60
                    ? `${Math.floor(h.durationSec / 60)}m`
                    : `${h.durationSec}s`}
                </span>
                <span className="text-xs text-pending">
                  {(h.correctWords ?? 0)}✓/{(h.incorrectWords ?? 0)}✗
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {selectedKey && selectedPerf && (
        <KeyDetail
          keyId={selectedKey}
          perf={selectedPerf}
          tier={
            selectedPerf.correct + selectedPerf.incorrect >= MIN_KEY_HITS
              ? tiers[selectedKey]
              : 'insufficient'
          }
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

function Legend({
  swatch,
  label,
}: {
  swatch: Exclude<StrengthTier, 'insufficient'>
  label: string
}) {
  const style = tierFill(swatch)
  return (
    <span className="inline-flex items-center gap-1">
      <span className="h-3 w-3 rounded-sm border" style={style} /> {label}
    </span>
  )
}

function TierCard({
  title,
  rows,
  onSelect,
  empty,
}: {
  title: string
  rows: {
    key: string
    accuracy: number
    wpm: number
    total: number
  }[]
  onSelect: (key: string) => void
  empty: string
}) {
  return (
    <div className="rounded-2xl border border-edge bg-panel p-5">
      <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-pending">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {[...rows]
            .sort((a, b) => b.wpm - a.wpm)
            .slice(0, 8)
            .map((r) => (
              <li key={r.key}>
                <button
                  type="button"
                  onClick={() => onSelect(r.key)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl bg-panel-muted px-3 py-2 text-left text-sm transition hover:ring-1 hover:ring-teal/40"
                >
                  <span className="font-mono font-semibold uppercase text-ink">
                    {displayKey(r.key)}
                  </span>
                  <span className="text-pending">{r.accuracy.toFixed(0)}%</span>
                  <span className="text-pending">{r.wpm.toFixed(1)} wpm</span>
                  <span className="text-xs text-pending">{r.total}×</span>
                </button>
              </li>
            ))}
        </ul>
      )}
    </div>
  )
}
