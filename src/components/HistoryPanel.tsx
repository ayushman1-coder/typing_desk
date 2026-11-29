'use client'

import { useRef, useState } from 'react'
import type { TestResult } from '../lib/stats'
import {
  averageWpm,
  clearHistory,
  exportProgress,
  importProgress,
  personalBest,
  type ProgressExport,
} from '../lib/storage'

type Props = {
  history: TestResult[]
  onCleared: () => void
  onImported?: () => void
}

export function HistoryPanel({ history, onCleared, onImported }: Props) {
  const best = personalBest(history)
  const avg = averageWpm(history)
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<string | null>(null)

  const downloadExport = () => {
    const data = exportProgress()
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `meridian-progress-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMsg('Exported progress JSON')
  }

  const onFile = async (file: File | undefined) => {
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as ProgressExport
      const result = importProgress(parsed)
      if (!result.ok) {
        setMsg(result.error)
        return
      }
      setMsg('Imported — history & key stats replaced')
      onImported?.()
    } catch {
      setMsg('Could not read that file')
    }
  }

  return (
    <div className="rounded-2xl border border-edge bg-panel p-5 backdrop-blur-sm">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="font-display text-lg font-bold text-ink">Your lane</p>
          <p className="text-sm text-pending">Saved on this device only</p>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={() => {
              clearHistory()
              onCleared()
              setMsg(null)
            }}
            className="text-xs font-medium text-pending underline-offset-2 hover:text-coral hover:underline"
          >
            Clear
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <p className="mt-4 text-sm text-pending">
          Finish a run to unlock local progress — no account required.
        </p>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-panel-muted px-3 py-2">
              <p className="text-[11px] uppercase tracking-wider text-pending">Best net</p>
              <p className="font-display text-xl font-bold text-ink">{best}</p>
            </div>
            <div className="rounded-xl bg-panel-muted px-3 py-2">
              <p className="text-[11px] uppercase tracking-wider text-pending">Avg (10)</p>
              <p className="font-display text-xl font-bold text-ink">{avg}</p>
            </div>
          </div>

          <ul className="mt-4 max-h-48 space-y-2 overflow-auto pr-1">
            {history.slice(0, 8).map((h) => (
              <li
                key={h.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-panel-muted px-3 py-2 text-sm"
              >
                <span className="font-semibold text-ink">{h.netWpm} wpm</span>
                <span className="text-pending">{h.accuracy}%</span>
                <span className="truncate text-xs text-pending">{h.mode}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-4 flex flex-wrap gap-2 border-t border-edge pt-4">
        <button
          type="button"
          onClick={downloadExport}
          className="rounded-lg border border-edge px-3 py-1.5 text-xs font-semibold text-ink-soft hover:bg-panel-muted"
        >
          Export
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="rounded-lg border border-edge px-3 py-1.5 text-xs font-semibold text-ink-soft hover:bg-panel-muted"
        >
          Import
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
      </div>
      {msg && <p className="mt-2 text-xs text-pending">{msg}</p>}
    </div>
  )
}
