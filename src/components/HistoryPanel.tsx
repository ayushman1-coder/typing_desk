'use client'

import { useRef, useState } from 'react'
import type { TestResult } from '../lib/stats'
import {
  averageWpm,
  clearHistory,
  formatModeLabel,
  personalBest,
} from '../lib/storage'
import { exportAllProgress, importAllProgress } from '../lib/examStorage'
import { t, type UiLang } from '../lib/i18n'

type Props = {
  history: TestResult[]
  onCleared: () => void
  onImported?: () => void
  /** Horizontal layout under the typing lane (practice). */
  layout?: 'sidebar' | 'horizontal'
  uiLang?: UiLang
  signedIn?: boolean
}

export function HistoryPanel({
  history,
  onCleared,
  onImported,
  layout = 'sidebar',
  uiLang = 'en',
  signedIn = false,
}: Props) {
  const copy = t(uiLang)
  const best = personalBest(history)
  const avg = averageWpm(history)
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const horizontal = layout === 'horizontal'

  const downloadExport = () => {
    const data = exportAllProgress()
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `typing-desk-progress-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMsg(copy.exported)
  }

  const onFile = async (file: File | undefined) => {
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as ReturnType<typeof exportAllProgress>
      const result = importAllProgress(parsed)
      if (!result.ok) {
        setMsg(result.error)
        return
      }
      setMsg(copy.imported)
      onImported?.()
    } catch {
      setMsg(copy.importFail)
    }
  }

  return (
    <div
      className={`desk-panel ${horizontal ? 'p-4 sm:p-5' : 'p-5'}`}
    >
      <div
        className={`flex gap-3 ${
          horizontal
            ? 'flex-col sm:flex-row sm:items-end sm:justify-between'
            : 'items-end justify-between'
        }`}
      >
        <div>
          <p className="font-display text-lg font-bold text-ink">{copy.yourLane}</p>
          <p className="text-sm text-pending">
            {signedIn ? copy.cloudSynced : copy.localOnly}
          </p>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={() => {
              clearHistory()
              onCleared()
              setMsg(null)
            }}
            className="inline-flex min-h-11 items-center self-start text-sm font-medium text-pending underline-offset-2 hover:text-coral hover:underline sm:min-h-0 sm:self-auto sm:text-xs"
          >
            {copy.clear}
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <p className="mt-4 text-sm text-pending">{copy.finishRun}</p>
      ) : horizontal ? (
        <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-stretch">
          <div className="flex shrink-0 gap-3">
            <div className="min-w-[5.5rem] rounded-xl bg-panel-muted px-3 py-2">
              <p className="text-[11px] uppercase tracking-wider text-pending">
                {copy.bestPractice}
              </p>
              <p className="font-display text-xl font-bold text-ink">{best}</p>
            </div>
            <div className="min-w-[5.5rem] rounded-xl bg-panel-muted px-3 py-2">
              <p className="text-[11px] uppercase tracking-wider text-pending">{copy.avgTen}</p>
              <p className="font-display text-xl font-bold text-ink">{avg}</p>
            </div>
          </div>
          <ul className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1">
            {history.slice(0, 10).map((h) => (
              <li
                key={h.id}
                className="flex min-w-[9.5rem] shrink-0 flex-col gap-1 rounded-lg bg-panel-muted px-3 py-2 text-sm"
              >
                <span className="font-semibold text-ink">
                  {h.netWpm} {copy.practiceNetLabel}
                </span>
                <span className="text-pending">{h.accuracy}%</span>
                <span className="truncate text-xs text-pending">
                  {formatModeLabel(h.mode, uiLang)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-panel-muted px-3 py-2">
              <p className="text-[11px] uppercase tracking-wider text-pending">
                {copy.bestPractice}
              </p>
              <p className="font-display text-xl font-bold text-ink">{best}</p>
            </div>
            <div className="rounded-xl bg-panel-muted px-3 py-2">
              <p className="text-[11px] uppercase tracking-wider text-pending">{copy.avgTen}</p>
              <p className="font-display text-xl font-bold text-ink">{avg}</p>
            </div>
          </div>

          <ul className="mt-4 max-h-48 space-y-2 overflow-auto pr-1">
            {history.slice(0, 8).map((h) => (
              <li
                key={h.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-panel-muted px-3 py-2 text-sm"
              >
                <span className="font-semibold text-ink">
                  {h.netWpm} {copy.practiceNetLabel}
                </span>
                <span className="text-pending">{h.accuracy}%</span>
                <span className="truncate text-xs text-pending">
                  {formatModeLabel(h.mode, uiLang)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <div
        className={`mt-4 flex flex-wrap gap-2 border-t border-edge pt-4 ${
          horizontal ? 'items-center' : ''
        }`}
      >
        <button
          type="button"
          onClick={downloadExport}
          className="inline-flex min-h-11 items-center rounded-lg border border-edge px-3 text-sm font-semibold text-ink-soft hover:bg-panel-muted sm:min-h-0 sm:py-1.5 sm:text-xs"
        >
          {copy.export}
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex min-h-11 items-center rounded-lg border border-edge px-3 text-sm font-semibold text-ink-soft hover:bg-panel-muted sm:min-h-0 sm:py-1.5 sm:text-xs"
        >
          {copy.import}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            void onFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        {msg && <p className="text-xs text-pending">{msg}</p>}
      </div>
    </div>
  )
}
