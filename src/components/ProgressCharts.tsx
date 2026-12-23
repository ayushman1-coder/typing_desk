'use client'

import type { ExamMock } from '../lib/examStorage'
import { t, type UiLang } from '../lib/i18n'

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
  const w = 640
  const h = 180
  const left = 34
  const bottom = 26
  const top = 12
  const peak = Math.max(20, ...samples.map((s) => s.wpm))
  const maxW = Math.ceil(peak / 20) * 20
  const x = (i: number) => left + 10 + (i * (w - left - 24)) / (samples.length - 1)
  const y = (v: number) => h - bottom - (v / maxW) * (h - bottom - top)
  const every = Math.ceil(samples.length / 10)
  const d = samples.map((s, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(s.wpm)}`).join(' ')
  return (
    <section className="desk-panel p-5 sm:p-6">
      <h2 className="title text-2xl text-ink">{copy.minuteChart}</h2>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="mt-3 w-full text-ink-soft"
        role="img"
        aria-label={`${copy.minuteChart}: ${samples.map((s) => s.wpm).join(', ')}`}
      >
        {[0, maxW / 2, maxW].map((v) => (
          <g key={v}>
            <line x1={left} x2={w - 8} y1={y(v)} y2={y(v)} stroke="var(--edge)" />
            <text x={left - 6} y={y(v) + 4} textAnchor="end" fontSize="13" fill="currentColor">
              {v}
            </text>
          </g>
        ))}
        <path d={d} fill="none" stroke="var(--brand)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        {samples.map((s, i) => (
          <g key={s.minute}>
            <circle cx={x(i)} cy={y(s.wpm)} r="5" fill="var(--train)">
              <title>{`${s.minute}: ${s.wpm}`}</title>
            </circle>
            {i % every === 0 && (
              <text x={x(i)} y={h - 8} textAnchor="middle" fontSize="13" fill="currentColor">
                {s.minute}
              </text>
            )}
          </g>
        ))}
      </svg>
      {fatigue && <p className="mt-2 font-semibold text-ink">{copy.fatigue}</p>}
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
