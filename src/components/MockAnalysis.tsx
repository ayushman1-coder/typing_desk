'use client'

import { useState } from 'react'
import { useLocalData } from '../hooks/useStored'
import { ExamCompare } from './ExamCompare'
import { loadMocks, type ExamMock } from '../lib/examStorage'
import { t, type UiLang } from '../lib/i18n'
import { formatDayMonthYear } from '../lib/dates'

const NO_MOCKS: ExamMock[] = []

export function MockAnalysis({ uiLang = 'en' }: { uiLang?: UiLang }) {
  const copy = t(uiLang)
  const mocks = useLocalData(loadMocks, NO_MOCKS)
  const [openId, setOpenId] = useState<string | null>(null)

  const rows = mocks.slice(0, 8)
  const open = rows.find((m) => m.id === openId) ?? null

  if (mocks.length === 0) return null

  return (
    <section className="desk-panel p-5 sm:p-8">
      <h2 className="title text-xl text-ink">{copy.mockHistory}</h2>
      <ul className="mt-3 divide-y divide-edge">
        {rows.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              onClick={() => setOpenId(m.id === openId ? null : m.id)}
              className="grid w-full grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1 py-3 text-left hover:text-ink sm:grid-cols-[10.5rem_1fr_auto_auto_auto]"
            >
              <span className="tabular-nums text-ink-soft">
                {formatDayMonthYear(m.at, uiLang)}
              </span>
              <span className="truncate text-ink">
                {m.presetName}, {m.language === 'hindi' ? copy.hindi : copy.english}
              </span>
              <span className="font-medium tabular-nums text-ink">
                {m.score.netWpm} {copy.wpmShort}
              </span>
              <span className="tabular-nums text-ink-soft">{Math.min(100, m.score.errorPercent)}%</span>
              <span className={m.score.qualified ? 'font-medium text-correct' : 'font-medium text-coral'}>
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
