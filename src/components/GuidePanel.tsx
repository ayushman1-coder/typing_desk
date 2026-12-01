'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { buildPersonalGuide, fingerHintForKey, type GuideTip } from '../lib/guide'
import type { KeyPerfMap } from '../lib/keyStats'
import type { TestResult } from '../lib/stats'

type Props = {
  sessionKeyStats?: KeyPerfMap
  liveHistory?: TestResult[]
  onOpenLesson?: (lessonId: string) => void
}

export function GuidePanel({
  sessionKeyStats = {},
  liveHistory,
  onOpenLesson,
}: Props) {
  const router = useRouter()
  const [tick, setTick] = useState(0)

  useEffect(() => {
    setTick((t) => t + 1)
  }, [liveHistory, sessionKeyStats])

  const guide = useMemo(
    () => buildPersonalGuide(liveHistory, sessionKeyStats),
    // tick forces refresh after storage-backed sessions
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [liveHistory, sessionKeyStats, tick],
  )

  const go = (tip: GuideTip) => {
    if (!tip.action) return
    if (tip.action.lessonHint) {
      onOpenLesson?.(tip.action.lessonHint)
      router.push(
        `/learn?lesson=${encodeURIComponent(tip.action.lessonHint)}`,
      )
      return
    }
    router.push(tip.action.href)
  }

  return (
    <section className="rise-in mt-8 space-y-6">
      <div className="rounded-2xl border border-edge bg-panel p-5 sm:p-8">
        <p className="font-display text-xs font-semibold uppercase tracking-[0.18em] text-teal">
          Personal guide
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Coaching from your mistakes
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-ink-soft sm:text-base">
          Built only from this browser&apos;s runs and key stats — your profile stays local. Export /
          Import in Practice if you switch devices.
        </p>
        <p className="mt-3 text-sm font-medium text-ink">{guide.summary}</p>

        {guide.ready && (
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <Stat label="Runs (this device)" value={String(guide.runCount)} />
            <Stat label="Avg net (10)" value={guide.avgNet ? String(guide.avgNet) : '—'} />
            <Stat
              label="Avg accuracy"
              value={guide.avgAcc ? `${guide.avgAcc}%` : '—'}
            />
          </div>
        )}
      </div>

      {!guide.ready && guide.emptyReason && (
        <div className="rounded-2xl border border-dashed border-edge bg-panel px-5 py-8 text-center">
          <p className="text-sm text-pending">{guide.emptyReason}</p>
        </div>
      )}

      {guide.weakKeys.length > 0 && (
        <div className="rounded-2xl border border-edge bg-panel p-5 sm:p-6">
          <h3 className="font-display text-lg font-bold text-ink">Your weak keys</h3>
          <p className="mt-1 text-sm text-pending">Ranked from misses on this device</p>
          <ul className="mt-4 space-y-2">
            {guide.weakKeys.map((k) => (
              <li
                key={k.key}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-panel-muted px-3 py-2.5"
              >
                <div>
                  <p className="font-mono text-base font-semibold text-ink">{k.label}</p>
                  <p className="text-xs text-pending">
                    {k.finger} · {fingerHintForKey(k.key)}
                  </p>
                </div>
                <div className="text-right text-sm">
                  <p className="font-semibold text-coral">
                    {k.misses} {k.misses === 1 ? 'miss' : 'misses'}
                  </p>
                  <p className="text-pending">{k.accuracy}% acc</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-3">
        <h3 className="font-display text-lg font-bold text-ink">What to do next</h3>
        {guide.tips.map((tip) => (
          <article
            key={tip.id}
            className={`rounded-2xl border px-5 py-4 ${
              tip.priority === 'high'
                ? 'border-coral/30 bg-coral/10'
                : tip.priority === 'medium'
                  ? 'border-amber/35 bg-amber/10'
                  : 'border-edge bg-panel'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-pending">
                  {tip.priority} priority
                </p>
                <h4 className="mt-0.5 font-display text-lg font-bold text-ink">{tip.title}</h4>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">{tip.body}</p>
              </div>
              {tip.action && (
                <button
                  type="button"
                  onClick={() => go(tip)}
                  className="shrink-0 rounded-xl bg-teal px-4 py-2 text-sm font-semibold text-on-strong hover:opacity-90"
                >
                  {tip.action.label}
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-panel-muted px-4 py-3">
      <p className="text-[11px] uppercase tracking-wider text-pending">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-ink">{value}</p>
    </div>
  )
}
