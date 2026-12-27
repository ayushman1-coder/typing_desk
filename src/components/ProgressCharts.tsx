'use client'

import type { ExamMock } from '../lib/examStorage'
import { formatDayMonth } from '../lib/dates'
import { t, type UiLang } from '../lib/i18n'
import type { TestResult } from '../lib/stats'

type Point = { value: number; label: string; title: string }

/** One line over time. The labels are page text, so they stay readable on a phone. */
function LineChart({ points, name }: { points: Point[]; name: string }) {
  const top = Math.max(20, Math.ceil(Math.max(...points.map((p) => p.value)) / 20) * 20)
  const x = (i: number) => (i / (points.length - 1)) * 100
  const y = (v: number) => 100 - (v / top) * 100
  const every = Math.ceil(points.length / 8)
  const last = points.length - 1
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.value)}`).join(' ')
  return (
    <div
      role="img"
      aria-label={`${name}: ${points.map((p) => p.value).join(', ')}`}
      className="mt-7 pl-9 pr-4 text-sm tabular-nums text-ink-soft"
    >
      <div className="relative h-40 sm:h-48">
        {[0, top / 2, top].map((v) => (
          <div key={v} className="absolute inset-x-0 border-t border-edge" style={{ top: `${y(v)}%` }}>
            <span className="absolute -left-9 w-7 -translate-y-1/2 text-right">{v}</span>
          </div>
        ))}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <path
            d={line}
            fill="none"
            stroke="var(--ink)"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {points.map((p, i) => (
          <span
            key={i}
            title={p.title}
            className="group absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
            style={{ left: `${x(i)}%`, top: `${y(p.value)}%` }}
          >
            <span
              className={`rounded-full bg-ink group-hover:h-2.5 group-hover:w-2.5 ${i === last ? 'h-2.5 w-2.5' : 'h-1.5 w-1.5'}`}
            />
            {i === last && (
              <span className="absolute bottom-full font-medium text-ink">{p.value}</span>
            )}
          </span>
        ))}
      </div>
      <div className="relative mt-2 h-5">
        {points.map(
          (p, i) =>
            i % every === 0 && (
              <span key={i} className="absolute -translate-x-1/2" style={{ left: `${x(i)}%` }}>
                {p.label}
              </span>
            ),
        )}
      </div>
    </div>
  )
}

export function MinuteChart({
  mock,
  fatigue,
  lang = 'en',
}: {
  mock: ExamMock
  fatigue: boolean
  lang?: UiLang
}) {
  const copy = t(lang)
  const samples = mock.minutes
  // Older saved mocks stored only the first key of each minute, so they cannot be drawn.
  if (samples.length < 2 || mock.score.speedSec == null) return null
  return (
    <section className="desk-panel p-5 sm:p-6">
      <h2 className="title text-xl text-ink">{copy.minuteChart}</h2>
      <LineChart
        name={copy.minuteChart}
        points={samples.map((s) => ({
          value: s.wpm,
          label: String(s.minute),
          title: `${s.minute}: ${s.wpm}`,
        }))}
      />
      {fatigue && <p className="mt-2 font-medium text-ink">{copy.fatigue}</p>}
    </section>
  )
}

/** Shown from the third saved run. Two dots say nothing about a trend. */
export function SpeedTrend({ runs, uiLang }: { runs: TestResult[]; uiLang: UiLang }) {
  const copy = t(uiLang)
  const shown = runs.filter((r) => r.counted !== false).slice(0, 20).reverse()
  if (shown.length < 3) return null
  return (
    <section className="desk-panel p-5 sm:p-8">
      <h2 className="title text-xl text-ink">{copy.speedTrend}</h2>
      <p className="mt-1.5 text-ink-soft">
        {copy.speedTrendHint.replace('{n}', String(shown.length))}
      </p>
      <LineChart
        name={copy.speedTrend}
        points={shown.map((r, i) => ({
          value: r.netWpm,
          label: String(i + 1),
          title: `${formatDayMonth(r.at, uiLang)}: ${r.netWpm} ${copy.wpmShort}, ${r.accuracy}%`,
        }))}
      />
    </section>
  )
}

export function detectFatigue(mock: ExamMock): boolean {
  const s = mock.minutes
  if (s.length < 6) return false
  const first = s.slice(0, 3).reduce((a, b) => a + b.wpm, 0) / 3
  const last = s.slice(-3).reduce((a, b) => a + b.wpm, 0) / 3
  return first > 20 && last < first * 0.85
}
