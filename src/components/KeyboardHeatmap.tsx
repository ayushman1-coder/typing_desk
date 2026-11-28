import { formatKeyLabel, type KeyErrorMap } from '../lib/stats'

const ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
  [' '],
]

type Props = {
  errors: KeyErrorMap
}

export function KeyboardHeatmap({ errors }: Props) {
  const max = Math.max(1, ...Object.values(errors))

  return (
    <div className="rise-in-delay-2">
      <p className="mb-3 text-sm font-medium text-ink-soft">Error heatmap</p>
      <div className="flex flex-col items-center gap-1.5">
        {ROWS.map((row, ri) => (
          <div key={ri} className="flex gap-1" style={{ marginLeft: ri === 1 ? 12 : ri === 2 ? 24 : 0 }}>
            {row.map((key) => {
              const misses = errors[key] ?? errors[key.toUpperCase()] ?? 0
              const intensity = misses / max
              const bg =
                misses === 0
                  ? 'bg-white/70 border-ink/10'
                  : intensity > 0.66
                    ? 'bg-coral/80 border-coral text-white'
                    : intensity > 0.33
                      ? 'bg-amber/70 border-amber/80 text-ink'
                      : 'bg-amber/30 border-amber/40 text-ink'
              return (
                <div
                  key={key}
                  title={`${formatKeyLabel(key)}: ${misses}`}
                  className={`flex h-8 items-center justify-center rounded-md border font-mono text-[11px] font-medium sm:h-9 sm:text-xs ${bg} ${
                    key === ' ' ? 'w-36 sm:w-48' : 'w-7 sm:w-8'
                  }`}
                >
                  {key === ' ' ? 'space' : key}
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
