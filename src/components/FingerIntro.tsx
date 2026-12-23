'use client'

import { FingerMap } from './FingerMap'
import { t, type UiLang } from '../lib/i18n'

type Props = {
  uiLang: UiLang
  onDone: () => void
}

/** First-run finger map — teach touch form before the first Practice/Learn run. */
export function FingerIntro({ uiLang, onDone }: Props) {
  const copy = t(uiLang)
  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-[color-mix(in_srgb,var(--ink)_45%,transparent)] p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="finger-intro-title"
    >
      <div className="desk-panel max-h-[92dvh] w-full max-w-2xl overflow-auto p-5 sm:p-7">
        <p className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-brand">
          {copy.fingerIntroEyebrow}
        </p>
        <h2
          id="finger-intro-title"
          className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl"
        >
          {copy.fingerIntroTitle}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          {copy.fingerIntroBody}
        </p>
        <FingerMap targetKey="j" pressedKey={null} layout="english" uiLang={uiLang} />
        <p className="mt-2 text-sm italic text-ink-soft">{copy.fingerIntroTip}</p>
        <button
          type="button"
          onClick={onDone}
          className="mt-5 min-h-11 w-full rounded bg-brand px-4 py-2.5 text-sm font-semibold text-on-strong sm:w-auto"
        >
          {copy.fingerIntroCta}
        </button>
      </div>
    </div>
  )
}
