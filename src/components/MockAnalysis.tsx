'use client'

import { useEffect, useMemo, useState } from 'react'
import { ExamCompare } from './ExamCompare'
import { MistakeBars, MinuteChart, ProgressCharts, detectFatigue } from './ProgressCharts'
import { averagesByLanguage, frequentWrongWords } from '../lib/dailyPlan'
import {
  loadMocks,
  loadOnboarding,
  targetFor,
  type ExamMock,
} from '../lib/examStorage'
import { t, type UiLang } from '../lib/i18n'

export function MockAnalysis({ uiLang = 'en' }: { uiLang?: UiLang }) {
  const copy = t(uiLang)
  const [mocks, setMocks] = useState<ExamMock[]>([])
  const [target, setTarget] = useState({ wpm: 35, error: 20 })
  useEffect(() => {
    setMocks(loadMocks())
    const saved = loadOnboarding()
    if (saved) setTarget(targetFor(saved))
  }, [])
  const [filter, setFilter] = useState<'all' | 'english' | 'hindi'>('all')
  const [openId, setOpenId] = useState<string | null>(null)

  const rows = useMemo(
    () => mocks.filter((m) => filter === 'all' || m.language === filter),
    [mocks, filter],
  )
  const open = rows.find((m) => m.id === openId) ?? null
  const words = frequentWrongWords(rows)
  const byLang = averagesByLanguage(mocks)

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-edge bg-panel px-4 py-3">
          <p className="text-[11px] uppercase tracking-wider text-pending">{copy.enExamNet}</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink">
            {byLang.english.n ? byLang.english.wpm : '—'}
          </p>
        </div>
        <div className="rounded-2xl border border-edge bg-panel px-4 py-3">
          <p className="text-[11px] uppercase tracking-wider text-pending">{copy.hiExamNet}</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink">
            {byLang.hindi.n ? byLang.hindi.wpm : '—'}
          </p>
        </div>
        <div className="rounded-2xl border border-edge bg-panel px-4 py-3">
          <p className="text-[11px] uppercase tracking-wider text-pending">{copy.enError}</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink">
            {byLang.english.n ? `${byLang.english.error}%` : '—'}
          </p>
        </div>
        <div className="rounded-2xl border border-edge bg-panel px-4 py-3">
          <p className="text-[11px] uppercase tracking-wider text-pending">{copy.hiError}</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink">
            {byLang.hindi.n ? `${byLang.hindi.error}%` : '—'}
          </p>
        </div>
      </div>
      <ProgressCharts
        mocks={rows}
        lang={uiLang}
        targetWpm={target.wpm}
        targetError={target.error}
      />

      <section className="rounded-2xl border border-edge bg-panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-ink">{copy.mockHistory}</h2>
          <div className="flex gap-1">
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
        </div>
        {rows.length === 0 ? (
          <p className="mt-4 text-sm text-pending">{copy.noMocks}</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="text-xs uppercase tracking-wider text-pending">
                <tr>
                  <th className="py-2 pr-3">{copy.date}</th>
                  <th className="py-2 pr-3">{copy.preset}</th>
                  <th className="py-2 pr-3">{copy.netWpm} / {copy.keyDep}</th>
                  <th className="py-2 pr-3">{copy.fullMistakes}</th>
                  <th className="py-2 pr-3">{copy.halfMistakes}</th>
                  <th className="py-2 pr-3">{copy.errorPct}</th>
                  <th className="py-2">{copy.result}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => (
                  <tr
                    key={m.id}
                    className="cursor-pointer border-t border-edge hover:bg-panel-muted"
                    onClick={() => setOpenId(m.id === openId ? null : m.id)}
                  >
                    <td className="py-2 pr-3">
                      {new Date(m.at).toLocaleDateString('en-IN')}
                      {m.device === 'phone' ? ` · ${copy.phoneTag}` : ''}
                    </td>
                    <td className="py-2 pr-3">
                      {m.presetName} · {m.language}
                    </td>
                    <td className="py-2 pr-3 tabular-nums">
                      {m.score.netWpm} / {m.score.keyDepressions}
                    </td>
                    <td className="py-2 pr-3">{m.score.fullMistakes}</td>
                    <td className="py-2 pr-3">{m.score.halfMistakes}</td>
                    <td className="py-2 pr-3">{m.score.errorPercent}%</td>
                    <td className={m.score.qualified ? 'text-teal' : 'text-coral'}>
                      {m.score.qualified ? copy.qualified : copy.notQualified}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {open && (
          <div className="mt-5 space-y-3">
            <p className="text-[11px] text-pending">{copy.formulaExam}</p>
            <MinuteChart mock={open} fatigue={detectFatigue(open)} lang={uiLang} />
            <ExamCompare comparison={open.score.comparison} lang={uiLang} />
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-edge bg-panel p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold text-ink">{copy.mistakeBreak}</h2>
        <p className="mt-1 text-sm text-pending">{copy.noMistakeData}</p>
        <div className="mt-4 grid gap-6 lg:grid-cols-2">
          <MistakeBars mocks={rows} />
          <div>
            <p className="text-sm font-semibold text-ink">{copy.mistyped}</p>
            {words.length === 0 ? (
              <p className="mt-2 text-sm text-pending">{copy.noSpelling}</p>
            ) : (
              <ul className="mt-2 space-y-1 text-sm">
                {words.map((w) => (
                  <li key={w.word} className="flex justify-between">
                    <span className="font-mono">{w.word}</span>
                    <span className="text-pending">{w.n}×</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
