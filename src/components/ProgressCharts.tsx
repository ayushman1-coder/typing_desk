'use client'

import { useMemo, useState } from 'react'
import type { ExamMock } from '../lib/examStorage'
import { t, type UiLang } from '../lib/i18n'

type Range = 7 | 30 | 90

function dayKey(at: number) {
  return new Date(at).toISOString().slice(0, 10)
}

export function ProgressCharts({
  mocks,
  lang,
  targetWpm,
  targetError,
}: {
  mocks: ExamMock[]
  lang: UiLang
  targetWpm: number
  targetError: number
}) {
  const copy = t(lang)
  const [range, setRange] = useState<Range>(30)
  const [filter, setFilter] = useState<'all' | 'english' | 'hindi'>('all')
  const since = Date.now() - range * 86_400_000
  const rows = mocks.filter((m) => m.at >= since && (filter === 'all' || m.language === filter))

  const series = useMemo(() => {
    const map = new Map<string, { en?: { wpm: number; err: number }; hi?: { wpm: number; err: number } }>()
    for (const m of rows) {
      const k = dayKey(m.at)
      const slot = map.get(k) ?? {}
      const point = { wpm: m.score.netWpm, err: m.score.errorPercent }
      if (m.language === 'hindi') slot.hi = point
      else slot.en = point
      map.set(k, slot)
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b))
  }, [rows])

  return (
    <section className="rounded-2xl border border-edge bg-panel p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-display text-lg font-bold text-ink">Progress</p>
        {([7, 30, 90] as const).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRange(r)}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              range === r ? 'bg-teal text-on-strong' : 'bg-panel-muted text-ink-soft'
            }`}
          >
            {r === 7 ? copy.last7 : r === 30 ? copy.last30 : copy.last90}
          </button>
        ))}
        {(['all', 'english', 'hindi'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              filter === f ? 'bg-ink text-mist' : 'bg-panel-muted text-ink-soft'
            }`}
          >
            {f === 'all' ? 'EN+HI' : f === 'english' ? copy.english : copy.hindi}
          </button>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-pending">{copy.formulaExam}</p>
      {series.length === 0 ? (
        <p className="mt-6 text-sm text-pending">Sit real-exam mocks to plot exam net WPM and error %.</p>
      ) : (
        <LineChart
          series={series}
          targetWpm={targetWpm}
          targetError={targetError}
          showEn={filter !== 'hindi'}
          showHi={filter !== 'english'}
        />
      )}
    </section>
  )
}

function LineChart({
  series,
  targetWpm,
  targetError,
  showEn,
  showHi,
}: {
  series: [string, { en?: { wpm: number; err: number }; hi?: { wpm: number; err: number } }][]
  targetWpm: number
  targetError: number
  showEn: boolean
  showHi: boolean
}) {
  const w = 640
  const h = 220
  const pad = 28
  const maxWpm = Math.max(
    targetWpm,
    40,
    ...series.flatMap(([, v]) => [v.en?.wpm ?? 0, v.hi?.wpm ?? 0]),
  )
  const x = (i: number) => pad + (i * (w - pad * 2)) / Math.max(1, series.length - 1)
  const yW = (v: number) => h - pad - (v / maxWpm) * (h - pad * 2)
  const yE = (v: number) => h - pad - (Math.min(40, v) / 40) * (h - pad * 2)

  const path = (
    pick: (v: { en?: { wpm: number; err: number }; hi?: { wpm: number; err: number } }) => number | undefined,
    mode: 'wpm' | 'err',
  ) => {
    const pts: string[] = []
    series.forEach(([, v], i) => {
      const n = pick(v)
      if (n == null) return
      pts.push(`${pts.length ? 'L' : 'M'}${x(i)},${mode === 'wpm' ? yW(n) : yE(n)}`)
    })
    return pts.join(' ')
  }

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mt-4 w-full" role="img" aria-label="Progress chart">
      {targetWpm > 0 && (
        <line
          x1={pad}
          x2={w - pad}
          y1={yW(targetWpm)}
          y2={yW(targetWpm)}
          stroke="currentColor"
          className="text-teal"
          strokeDasharray="4 4"
        />
      )}
      {targetError > 0 && (
        <line
          x1={pad}
          x2={w - pad}
          y1={yE(targetError)}
          y2={yE(targetError)}
          stroke="currentColor"
          className="text-coral"
          strokeDasharray="4 4"
        />
      )}
      {showEn && (
        <path d={path((v) => v.en?.wpm, 'wpm')} fill="none" stroke="#0d9488" strokeWidth="2.5" />
      )}
      {showHi && (
        <path d={path((v) => v.hi?.wpm, 'wpm')} fill="none" stroke="#d97706" strokeWidth="2.5" />
      )}
      {showEn && (
        <path
          d={path((v) => v.en?.err, 'err')}
          fill="none"
          stroke="#0d9488"
          strokeWidth="1.5"
          strokeDasharray="3 3"
        />
      )}
      {showHi && (
        <path
          d={path((v) => v.hi?.err, 'err')}
          fill="none"
          stroke="#d97706"
          strokeWidth="1.5"
          strokeDasharray="3 3"
        />
      )}
      <text x={pad} y={14} className="fill-current text-[11px]" fill="currentColor">
        Solid = exam net WPM · dashed = error % · teal = English · amber = Hindi
      </text>
    </svg>
  )
}

export function MinuteChart({
  mock,
  fatigue,
}: {
  mock: ExamMock
  fatigue: boolean
}) {
  const samples = mock.minutes
  if (samples.length === 0) return null
  const w = 640
  const h = 160
  const pad = 24
  const maxW = Math.max(40, ...samples.map((s) => s.wpm))
  const x = (i: number) => pad + (i * (w - pad * 2)) / Math.max(1, samples.length - 1)
  const y = (v: number) => h - pad - (v / maxW) * (h - pad * 2)
  const d = samples
    .map((s, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(s.wpm)}`)
    .join(' ')
  return (
    <div className="mt-3">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Speed over the test">
        <path d={d} fill="none" stroke="#0d9488" strokeWidth="2.5" />
      </svg>
      {fatigue && (
        <p className="mt-1 text-xs text-amber">
          Speed dropped in later minutes — take a 30-second pause between paragraphs in the next mock.
        </p>
      )}
    </div>
  )
}

export function detectFatigue(mock: ExamMock): boolean {
  const s = mock.minutes
  if (s.length < 6) return false
  const first = s.slice(0, 3).reduce((a, b) => a + b.wpm, 0) / 3
  const last = s.slice(-3).reduce((a, b) => a + b.wpm, 0) / 3
  return first > 20 && last < first * 0.85
}

export function MistakeBars({ mocks }: { mocks: ExamMock[] }) {
  const kinds = [
    'omitted',
    'spelling',
    'capital',
    'spacing',
    'punctuation',
    'extra',
    'substituted',
    'incomplete',
    'repeated',
  ] as const
  const counts = Object.fromEntries(kinds.map((k) => [k, 0])) as Record<string, number>
  for (const m of mocks) {
    for (const x of m.score.comparison.mistakes) {
      counts[x.kind] = (counts[x.kind] ?? 0) + 1
    }
  }
  const max = Math.max(1, ...Object.values(counts))
  return (
    <ul className="space-y-2">
      {kinds.map((k) => (
        <li key={k}>
          <div className="flex items-center justify-between text-xs text-ink-soft">
            <span className="capitalize">{k}</span>
            <span>{counts[k]}</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-panel-muted">
            <div
              className="h-full rounded-full bg-teal"
              style={{ width: `${(counts[k] / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}
