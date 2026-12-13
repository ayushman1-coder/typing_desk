'use client'

import { useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { displayKey } from '../lib/keyLayout'
import {
  fluctuationPct,
  keyAccuracy,
  keySpeedWpm,
  mean,
  MIN_KEY_HITS,
  sampleCpms,
  stdDev,
  strengthTierLabel,
  type KeyPerf,
  type StrengthTier,
} from '../lib/keyStats'

type Props = {
  keyId: string
  perf: KeyPerf
  tier?: StrengthTier
  onClose: () => void
}

export function KeyDetail({ keyId, perf, tier = 'insufficient', onClose }: Props) {
  const wpms = useMemo(() => sampleCpms(perf).map((c) => c / 5), [perf])
  const avgWpm = keySpeedWpm(perf)
  const avgSample = mean(wpms)
  const sd = stdDev(wpms)
  const fluct = fluctuationPct(wpms)
  const minWpm = wpms.length ? Math.min(...wpms) : 0
  const maxWpm = wpms.length ? Math.max(...wpms) : 0
  const accuracy = keyAccuracy(perf)
  const total = perf.correct + perf.incorrect

  const recentAcc = useMemo(() => {
    const outs = perf.outcomes ?? []
    if (outs.length === 0) return []
    const window = 8
    const points: number[] = []
    for (let i = 0; i < outs.length; i++) {
      const slice = outs.slice(Math.max(0, i - window + 1), i + 1)
      const hits = slice.reduce((a, b) => a + b, 0)
      points.push((hits / slice.length) * 100)
    }
    return points
  }, [perf.outcomes])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  const dialog = (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/40 p-4 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={`Analysis for ${displayKey(keyId)}`}
      onClick={onClose}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div
        className="max-h-[90dvh] w-full max-w-lg overflow-auto desk-panel p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pending">
              Key detail
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold uppercase text-ink">
              {displayKey(keyId)}
            </h2>
            <p className="mt-1 text-sm text-pending">
              {total === 0
                ? 'No hits recorded yet — type more to unlock trends.'
                : `${total} hits · ${perf.correct} correct · ${perf.incorrect} miss · ${strengthTierLabel(tier)}`}
            </p>
            {total > 0 && total < MIN_KEY_HITS && (
              <p className="mt-2 text-sm text-amber">
                Need {MIN_KEY_HITS - total} more hit{MIN_KEY_HITS - total === 1 ? '' : 's'} before this
                key joins the ranked tiers.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-edge px-3 py-1.5 text-sm font-medium text-ink-soft hover:bg-panel-muted"
          >
            Close
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Accuracy" value={total === 0 ? '—' : `${accuracy.toFixed(0)}%`} />
          <Stat label="Avg WPM" value={avgWpm ? avgWpm.toFixed(1) : '—'} />
          <Stat label="Fluctuation" value={wpms.length > 1 ? `${fluct}%` : '—'} />
          <Stat
            label="Consistency"
            value={wpms.length > 1 ? `${Math.max(0, Math.round(100 - fluct))}%` : '—'}
          />
        </div>

        <section className="mt-6">
          <h3 className="font-display text-lg font-bold text-ink">Speed fluctuation (WPM)</h3>
          <p className="mt-1 text-sm text-pending">
            Each bar is a recent correct hit on this key from your real typing. Taller = faster.
          </p>
          {wpms.length === 0 ? (
            <p className="mt-4 text-sm text-pending">Need a few correct hits on this key first.</p>
          ) : (
            <>
              <SparkBars values={wpms} accent="teal" />
              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs text-pending">
                <div>
                  <p className="uppercase tracking-wider">Min</p>
                  <p className="mt-0.5 font-semibold text-ink">{minWpm.toFixed(1)}</p>
                </div>
                <div>
                  <p className="uppercase tracking-wider">Avg</p>
                  <p className="mt-0.5 font-semibold text-ink">
                    {(avgSample || avgWpm).toFixed(1)}
                  </p>
                </div>
                <div>
                  <p className="uppercase tracking-wider">Max</p>
                  <p className="mt-0.5 font-semibold text-ink">{maxWpm.toFixed(1)}</p>
                </div>
              </div>
              {wpms.length > 1 && (
                <p className="mt-3 text-sm text-ink-soft">
                  Std deviation {sd.toFixed(1)} wpm
                  {fluct > 35
                    ? ' — this key is jumpy; slow down slightly when it appears.'
                    : fluct > 18
                      ? ' — moderate swing; keep rhythm on home row before the reach.'
                      : ' — solid rhythm on this key.'}
                </p>
              )}
            </>
          )}
        </section>

        <section className="mt-6">
          <h3 className="font-display text-lg font-bold text-ink">Accuracy trend</h3>
          <p className="mt-1 text-sm text-pending">Rolling accuracy over your last hits on this key.</p>
          {recentAcc.length === 0 ? (
            <p className="mt-4 text-sm text-pending">No outcome history yet.</p>
          ) : (
            <SparkBars values={recentAcc} accent="amber" maxHint={100} />
          )}
        </section>
      </div>
    </div>
  )

  if (typeof document === 'undefined') return null
  return createPortal(dialog, document.body)
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-panel-muted px-3 py-2">
      <p className="text-[10px] uppercase tracking-wider text-pending">{label}</p>
      <p className="mt-0.5 font-display text-lg font-bold text-ink">{value}</p>
    </div>
  )
}

function SparkBars({
  values,
  accent,
  maxHint,
}: {
  values: number[]
  accent: 'teal' | 'amber'
  maxHint?: number
}) {
  const max = Math.max(maxHint ?? 0, ...values, 1)
  const shown = values.slice(-40)
  const color = accent === 'teal' ? 'bg-teal' : 'bg-amber'

  return (
    <div className="mt-4 flex h-28 items-end gap-[3px] rounded-xl border border-edge bg-panel-muted/70 px-2 py-2">
      {shown.map((v, i) => (
        <div
          key={i}
          className={`min-w-0 flex-1 rounded-sm ${color} transition-all`}
          style={{ height: `${Math.max(6, (v / max) * 100)}%`, opacity: 0.45 + (v / max) * 0.55 }}
          title={`${v.toFixed(1)}`}
        />
      ))}
    </div>
  )
}
