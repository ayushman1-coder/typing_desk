'use client'

import { useEffect, useMemo, useState } from 'react'
import { ExamCompare } from './ExamCompare'
import { loadMocks, type ExamMock } from '../lib/examStorage'
import { t, type UiLang } from '../lib/i18n'
import { formatDayMonthYear } from '../lib/dates'

export function MockAnalysis({ uiLang = 'en' }: { uiLang?: UiLang }) {
  const copy = t(uiLang)
  const [mocks, setMocks] = useState<ExamMock[]>([])
  const [openId, setOpenId] = useState<string | null>(null)

  useEffect(() => {
    setMocks(loadMocks())
  }, [])

  const rows = useMemo(() => mocks.slice(0, 8), [mocks])
  const open = rows.find((m) => m.id === openId) ?? null

  if (mocks.length === 0) return null

  return (
    <section className="desk-panel p-5 sm:p-6">
      <h2 className="font-display text-xl font-bold text-ink">{copy.mockHistory}</h2>
      <ul className="mt-4 space-y-2">
        {rows.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              onClick={() => setOpenId(m.id === openId ? null : m.id)}
              className="grid w-full grid-cols-[1fr_auto_auto] items-center gap-3 rounded-xl bg-panel-muted px-3 py-2 text-left text-sm transition hover:ring-1 hover:ring-teal/40 sm:grid-cols-[7rem_1fr_auto_auto_auto]"
            >
              <span className="text-xs text-pending">
                {formatDayMonthYear(m.at)}
              </span>
              <span className="truncate text-ink">
                {m.presetName} · {m.language}
              </span>
              <span className="font-semibold tabular-nums text-ink">
                {m.score.netWpm} net
              </span>
              <span className="text-pending">{Math.min(100, m.score.errorPercent)}%</span>
              <span className={m.score.qualified ? 'text-teal' : 'text-coral'}>
                {m.score.qualified ? copy.qualified : copy.notQualified}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {open && (
        <div className="mt-5">
          <ExamCompare comparison={open.score.comparison} lang={uiLang} />
        </div>
      )}
    </section>
  )
}
