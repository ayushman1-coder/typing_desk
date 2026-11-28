import type { TestResult } from '../lib/stats'
import { averageWpm, clearHistory, personalBest } from '../lib/storage'

type Props = {
  history: TestResult[]
  onCleared: () => void
}

export function HistoryPanel({ history, onCleared }: Props) {
  const best = personalBest(history)
  const avg = averageWpm(history)

  if (history.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-edge bg-panel px-5 py-6 text-sm text-pending">
        Finish a run to unlock local progress — no account required.
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-edge bg-panel p-5 backdrop-blur-sm">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="font-display text-lg font-bold text-ink">Your lane</p>
          <p className="text-sm text-pending">Saved on this device only</p>
        </div>
        <button
          type="button"
          onClick={() => {
            clearHistory()
            onCleared()
          }}
          className="text-xs font-medium text-pending underline-offset-2 hover:text-coral hover:underline"
        >
          Clear
        </button>
      </div>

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
    </div>
  )
}
