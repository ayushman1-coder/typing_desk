import { UNLOCK_ORDER } from '../data/keyPath'
import { t, type UiLang } from '../lib/i18n'

type Props = {
  unlocked: string[]
  next: string[]
  /** Keys that opened a moment ago. */
  fresh: string[]
  uiLang: UiLang
}

/** All 26 letters in the order Learn opens them, filled in as the learner goes. */
export function KeyPath({ unlocked, next, fresh, uiLang }: Props) {
  const copy = t(uiLang)
  const seen = new Set([...unlocked, ...next])
  const letters = [...unlocked, ...next, ...UNLOCK_ORDER.filter((k) => !seen.has(k))]
  const shown = fresh.length > 0 ? fresh : next
  return (
    <div className="flex items-end gap-x-6 gap-y-2 max-sm:flex-col max-sm:items-stretch">
      <ol className="key-path" aria-hidden="true">
        {letters.map((k) => (
          <li
            key={k}
            data-state={
              fresh.includes(k)
                ? 'fresh'
                : unlocked.includes(k)
                  ? 'open'
                  : next.includes(k)
                    ? 'next'
                    : undefined
            }
          >
            <span className="max-sm:hidden">{k}</span>
          </li>
        ))}
      </ol>
      {shown.length > 0 && (
        <p
          className={`shrink-0 leading-none max-sm:text-[0.9375rem] ${fresh.length > 0 ? 'text-correct' : 'text-ink-soft'}`}
          role={fresh.length > 0 ? 'status' : undefined}
        >
          {fresh.length > 0 ? copy.newKeyUnlocked : copy.signNextKey}{' '}
          <span className="ml-1 font-mono uppercase text-ink">{shown.join(' ')}</span>
        </p>
      )}
    </div>
  )
}
