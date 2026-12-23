'use client'

import Link from 'next/link'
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
import { averagesByLanguage, loadMocks, type ExamMock } from '../lib/examStorage'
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
    if (en.n && hi.n) return `${en.wpm} / ${hi.wpm}`
    if (en.n) return String(en.wpm)
    if (hi.n) return String(hi.wpm)
    return '—'
  })()

  const empty = history.length === 0 && mockCount === 0 && Object.keys(merged).length === 0

  const refresh = () => {
    setVersion((v) => v + 1)
    setSelectedKey(null)
  }

  const selectedPerf = selectedKey ? (merged[selectedKey] ?? emptyPerf()) : null

  return (
    <div className="rise-in space-y-6 sm:space-y-8">
      {empty ? (
        <section className="sun-block rounded-[2rem] px-6 py-10 sm:px-10 sm:py-14">
          <h2 className="title text-3xl sm:text-5xl">{copy.emptyTitle}</h2>
          <p className="mt-3 max-w-lg text-xl font-medium">{copy.emptyBody}</p>
          <Link href="/" className="btn btn-main mt-7 text-lg">
            {copy.emptyCta}
          </Link>
        </section>
      ) : (
        <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Metric first label={copy.bestPractice} value={best ? String(best) : '—'} />
        <Metric label={copy.avgPractice} value={avg ? String(avg) : '—'} />
        <Metric label={copy.avgAccuracy} value={avgAcc ? `${avgAcc}%` : '—'} />
        <Metric
          label={
            langAvgs.english.n && langAvgs.hindi.n
              ? `${copy.examNetOverview} (${copy.english} / ${copy.hindi})`
              : copy.examNetOverview
          }
          value={examNet}
        />
      </div>

      <section className="desk-panel p-5 sm:p-8">
        <h2 className="title text-2xl text-ink sm:text-3xl">{copy.stillWeak}</h2>
        <p className="mt-1.5 text-ink-soft">{copy.weakKeysHint}</p>
        {stillWeak.length === 0 ? (
          <p className="mt-3 text-ink-soft">{copy.noWeakYet}</p>
        ) : (
          <ul className="mt-4 flex flex-wrap gap-2">
            {stillWeak.map((row) => (
              <li key={row.key}>
                <button
                  type="button"
                  onClick={() => setSelectedKey(row.key)}
                  className="chip inline-flex items-center gap-2.5"
                >
                  <span className="text-xl font-bold uppercase text-ink">
                    {displayKey(row.key)}
                  </span>
                  <span className="tabular-nums text-ink-soft">{row.accuracy.toFixed(0)}%</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="desk-panel p-5 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="title text-2xl text-ink sm:text-3xl">{copy.keyMap}</h2>
            <p className="mt-1.5 text-ink-soft">{copy.keyMapHint}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-base text-ink-soft">
            <Legend swatch="more-weak" label={copy.moreWeak} />
            <Legend swatch="weak" label={copy.weak} />
            <Legend swatch="average" label={copy.lessStrong} />
            <Legend swatch="strong" label={copy.strong} />
            <Legend swatch="super-strong" label={copy.superStrong} />
          </div>
        </div>

        <div className="mx-auto mt-6 flex w-full max-w-[46rem] flex-col gap-1.5 sm:gap-2">
          {KEYBOARD_ROWS.map((row, ri) => (
            <div
              key={ri}
              className="flex w-full justify-center gap-1 sm:gap-2"
              style={{ paddingLeft: ri === 1 ? '3%' : ri === 2 ? '9%' : 0 }}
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
                    className={`flex h-10 min-w-0 items-center justify-center rounded-[0.6rem] text-base font-bold transition hover:scale-105 sm:h-12 sm:text-lg ${
                      key === ' ' ? 'w-1/2 font-semibold' : 'flex-1 uppercase'
                    } ${selectedKey === key ? 'outline outline-3 outline-offset-2 outline-ink' : ''}`}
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

        </>
      )}

      {mockCount > 0 && <MockAnalysis uiLang={uiLang} />}

      <section className="desk-panel p-5 sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <h2 className="title text-2xl text-ink sm:text-3xl">{copy.recentSessions}</h2>
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="min-h-11 px-2 font-semibold text-ink-soft underline decoration-2 underline-offset-4 hover:text-coral"
          >
            {copy.clearAll}
          </button>
        </div>
        {confirmClear && (
          <div role="alert" className="sun-block mt-4 rounded-2xl px-5 py-4">
            <p className="text-lg font-semibold">{copy.clearConfirm}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  clearAllProgress()
                  refresh()
                  setConfirmClear(false)
                  onCleared?.()
                }}
                className="btn btn-danger"
              >
                {copy.clearYes}
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => setConfirmClear(false)}
                className="btn btn-main"
              >
                {copy.cancel}
              </button>
            </div>
          </div>
        )}
        {history.length === 0 ? (
          <p className="mt-3 text-ink-soft">
            {mockCount > 0
              ? uiLang === 'hi'
                ? 'मॉक सहेजा गया है। अभ्यास रन सीखें या अभ्यास पूरा करने के बाद यहाँ दिखेंगे।'
                : 'A mock is saved above. Practice runs appear here after you finish Learn or Practice.'
              : copy.finishAnalysis}
          </p>
        ) : (
          <ul className="mt-5 space-y-2">
            {history.slice(0, 12).map((h) => (
              <li
                key={h.id}
                className="grid grid-cols-[5.5rem_1fr_auto] items-baseline gap-x-3 rounded-2xl bg-panel-muted px-4 py-3 sm:grid-cols-[5.5rem_4rem_minmax(0,1fr)_auto]"
              >
                <span className="text-lg font-bold tabular-nums text-ink">
                  {h.netWpm} {copy.wpmShort}
                </span>
                <span className="font-semibold tabular-nums text-ink-soft">{h.accuracy}%</span>
                <span className="order-last col-span-full text-ink-soft sm:order-none sm:col-span-1 sm:truncate">
                  {formatModeLabel(h.mode, uiLang)}
                </span>
                <span className="tabular-nums text-ink-soft">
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

function Metric({ label, value, first }: { label: string; value: string; first?: boolean }) {
  return (
    <div
      className={`flex flex-col justify-between gap-5 rounded-3xl px-5 py-5 ${
        first ? 'sun-block' : 'bg-panel'
      }`}
    >
      <p className={`leading-snug ${first ? 'font-semibold' : 'text-ink-soft'}`}>{label}</p>
      <p className="big-number text-5xl text-ink">{value}</p>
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
    <span className="inline-flex items-center gap-1.5">
      <span className="h-4 w-4 rounded-md" style={style} /> {label}
    </span>
  )
}
