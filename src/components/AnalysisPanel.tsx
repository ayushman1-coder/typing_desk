'use client'

import { useEffect, useMemo, useState } from 'react'
import { KeyDetail } from './KeyDetail'
import { displayKey, KEYBOARD_ROWS } from '../lib/keyLayout'
import {
  assignStrengthTiers,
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
  clearAllProgress,
  formatModeLabel,
  loadHistory,
  personalBest,
} from '../lib/storage'
import type { TestResult } from '../lib/stats'
import { MockAnalysis } from './MockAnalysis'
import { t, type UiLang } from '../lib/i18n'
import { averagesByLanguage } from '../lib/dailyPlan'
import { loadMocks, type ExamMock } from '../lib/examStorage'
import { useLocalData } from '../hooks/useStored'
import { recordKeySnapshot, stillWeakKeys } from '../lib/keySnapshots'

type Props = {
  sessionKeyStats?: KeyPerfMap
  liveHistory?: TestResult[]
  uiLang?: UiLang
  onCleared?: () => void
}

const NO_KEYS: KeyPerfMap = {}
const NO_RUNS: TestResult[] = []
const NO_MOCKS: ExamMock[] = []

export function AnalysisPanel({ sessionKeyStats = {}, liveHistory, uiLang = 'en', onCleared }: Props) {
  const copy = t(uiLang)
  const [version, setVersion] = useState(0)
  const stored = useLocalData(loadKeyStats, NO_KEYS, version)
  const savedHistory = useLocalData(loadHistory, NO_RUNS, version)
  const mocks = useLocalData(loadMocks, NO_MOCKS, version)
  const history = version === 0 ? (liveHistory ?? savedHistory) : savedHistory
  const langAvgs = useMemo(() => averagesByLanguage(mocks), [mocks])
  const mockCount = mocks.length
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  useEffect(() => {
    recordKeySnapshot()
  }, [version])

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
  }, [merged, maxWpm])

  const tiers = useMemo(
    () => assignStrengthTiers(ranked.map((r) => ({ key: r.key, strength: r.strength }))),
    [ranked],
  )

  const best = personalBest(history)
  const avg = averageWpm(history)
  const avgAcc = averageAccuracy(history)
  const stillWeak = useMemo(() => stillWeakKeys(merged, 8), [merged])

  const examNet = (() => {
    const en = langAvgs.english
    const hi = langAvgs.hindi
    if (en.n && hi.n) return `${en.wpm} EN · ${hi.wpm} HI`
    if (en.n) return String(en.wpm)
    if (hi.n) return String(hi.wpm)
    return '—'
  })()

  const refresh = () => {
    setVersion((v) => v + 1)
    setSelectedKey(null)
  }

  const selectedPerf = selectedKey ? (merged[selectedKey] ?? emptyPerf()) : null

  return (
    <div className="rise-in mt-6 space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label={copy.bestPractice} value={best ? String(best) : '—'} />
        <Metric label={copy.avgPractice} value={avg ? String(avg) : '—'} />
        <Metric label={copy.avgAccuracy} value={avgAcc ? `${avgAcc}%` : '—'} />
        <Metric label={copy.examNetOverview} value={examNet} />
      </div>

      <section className="desk-panel p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold text-ink">{copy.stillWeak}</h2>
        <p className="mt-1 text-sm text-pending">{copy.weakKeysHint}</p>
        {stillWeak.length === 0 ? (
          <p className="mt-3 text-sm text-pending">{copy.noWeakYet}</p>
        ) : (
          <ul className="mt-4 flex flex-wrap gap-2">
            {stillWeak.map((row) => (
              <li key={row.key}>
                <button
                  type="button"
                  onClick={() => setSelectedKey(row.key)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-panel-muted px-3 py-2 text-sm transition hover:ring-1 hover:ring-coral/40"
                >
                  <span className="font-mono font-semibold uppercase text-ink">
                    {displayKey(row.key)}
                  </span>
                  <span className="text-pending">{row.accuracy.toFixed(0)}%</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="desk-panel p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">{copy.keyMap}</h2>
            <p className="mt-1 text-sm text-pending">{copy.keyMapHint}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-pending">
            <Legend swatch="more-weak" label={copy.moreWeak} />
            <Legend swatch="weak" label={copy.weak} />
            <Legend swatch="average" label={copy.lessStrong} />
            <Legend swatch="strong" label={copy.strong} />
            <Legend swatch="super-strong" label={copy.superStrong} />
          </div>
        </div>

        <div className="mt-6 flex w-full max-w-full flex-col items-center gap-1 sm:gap-1.5">
          {KEYBOARD_ROWS.map((row, ri) => (
            <div
              key={ri}
              className={`flex w-full max-w-full justify-center gap-0.5 sm:w-auto sm:gap-1.5 ${
                ri === 1 ? 'sm:ml-3.5' : ri === 2 ? 'sm:ml-7' : ''
              }`}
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
                    className={`flex h-9 min-w-0 flex-1 items-center justify-center rounded-md border font-mono text-[10px] font-semibold uppercase transition hover:scale-[1.04] focus:outline-none focus:ring-2 focus:ring-teal/50 sm:h-10 sm:flex-none sm:rounded-lg sm:text-xs ${
                      key === ' ' ? 'max-w-40 sm:w-52 sm:max-w-none' : 'sm:w-9'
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

      {mockCount > 0 && <MockAnalysis uiLang={uiLang} />}

      <section className="desk-panel p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-lg font-bold text-ink">{copy.recentSessions}</h3>
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="min-h-10 px-2 text-sm font-medium text-pending underline-offset-2 hover:text-coral hover:underline"
          >
            {copy.clearAll}
          </button>
        </div>
        {confirmClear && (
          <div role="alert" className="mt-3 rounded-xl border border-coral/50 bg-coral/10 px-4 py-3">
            <p className="text-sm font-medium text-ink">{copy.clearConfirm}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  clearAllProgress()
                  refresh()
                  setConfirmClear(false)
                  onCleared?.()
                }}
                className="min-h-11 rounded-xl border border-coral px-4 py-2 text-sm font-semibold text-coral"
              >
                {copy.clearYes}
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => setConfirmClear(false)}
                className="min-h-11 rounded-xl border border-edge bg-panel px-4 py-2 text-sm font-semibold text-ink"
              >
                {copy.cancel}
              </button>
            </div>
          </div>
        )}
        {history.length === 0 ? (
          <p className="mt-3 text-sm text-pending">
            {mockCount > 0
              ? uiLang === 'hi'
                ? 'मॉक सहेजा गया है। अभ्यास रन सीखें या अभ्यास पूरा करने के बाद यहाँ दिखेंगे।'
                : 'A mock is saved above. Practice runs appear here after you finish Learn or Practice.'
              : copy.finishAnalysis}
          </p>
        ) : (
          <ul className="mt-3 max-h-64 space-y-2 overflow-auto">
            {history.slice(0, 12).map((h) => (
              <li
                key={h.id}
                className="grid grid-cols-[auto_auto_1fr_auto] items-center gap-3 rounded-xl bg-panel-muted px-3 py-2 text-sm"
              >
                <span className="font-semibold text-ink">{h.netWpm} net</span>
                <span className="text-pending">{h.accuracy}%</span>
                <span className="truncate text-xs text-pending">
                  {formatModeLabel(h.mode, uiLang)}
                  <span className="ml-2 text-pending/80">{h.rawWpm} raw</span>
                </span>
                <span className="text-xs text-pending">
                  {h.durationSec >= 60
                    ? `${Math.floor(h.durationSec / 60)}m`
                    : `${h.durationSec}s`}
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
    <div className="desk-panel px-4 py-3">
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
