'use client'

import { useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { t, type UiLang } from '../lib/i18n'
import { displayKey } from '../lib/keyLayout'
import {
  accuracyPct,
  fluctuationPct,
  keySpeedWpm,
  MIN_KEY_HITS,
  sampleCpms,
  type KeyPerf,
} from '../lib/keyStats'

type Props = {
  keyId: string
  perf: KeyPerf
  lang: UiLang
  onClose: () => void
}

/** The charts show this many of the latest presses. */
const SHOWN = 40

const TEXT = {
  en: {
    about: 'About the key {key}',
    none: 'Not typed yet. Practise a little and come back.',
    count: 'Typed {total} times: {right} right, {wrong} wrong.',
    more: 'Type it {n} more times to see its colour on the keyboard.',
    accuracy: 'Accuracy',
    speed: 'Average speed (WPM)',
    speedTitle: 'Speed of your last {n} correct presses',
    speedHint: 'A taller bar is a faster press.',
    slowest: 'Slowest {a} WPM, fastest {b} WPM.',
    jumpy: 'Your speed on this key jumps a lot. Slow down a little when it comes.',
    swing: 'Your speed on this key changes a little. Try to keep one rhythm.',
    steady: 'Your rhythm on this key is steady.',
    accTitle: 'Accuracy over your last presses',
    accHint: 'A full bar means no mistakes at that point.',
  },
  hi: {
    about: '{key} कुंजी की जानकारी',
    none: 'अभी टाइप नहीं की। थोड़ा अभ्यास करके फिर देखें।',
    count: '{total} बार टाइप की: {right} सही, {wrong} गलत।',
    more: 'कीबोर्ड पर इसका रंग देखने के लिए {n} बार और टाइप करें।',
    accuracy: 'शुद्धता',
    speed: 'औसत गति (WPM)',
    speedTitle: 'पिछली {n} सही बार की गति',
    speedHint: 'जितनी ऊँची पट्टी, उतनी तेज़ गति।',
    slowest: 'सबसे धीमी {a} WPM, सबसे तेज़ {b} WPM।',
    jumpy: 'इस कुंजी पर आपकी गति बहुत बदलती है। यह आए तो थोड़ा धीमे टाइप करें।',
    swing: 'इस कुंजी पर आपकी गति थोड़ी बदलती है। एक जैसी लय रखें।',
    steady: 'इस कुंजी पर आपकी लय एक जैसी है।',
    accTitle: 'पिछली बार की शुद्धता',
    accHint: 'पूरी पट्टी का मतलब है कि वहाँ कोई गलती नहीं थी।',
  },
} satisfies Record<UiLang, unknown>

export function KeyDetail({ keyId, perf, lang, onClose }: Props) {
  const c = TEXT[lang]
  const name = displayKey(keyId, lang)
  const speeds = useMemo(() => sampleCpms(perf).slice(-SHOWN).map((x) => x / 5), [perf])
  const swing = fluctuationPct(speeds)
  const speed = keySpeedWpm(perf)
  const total = perf.correct + perf.incorrect

  const recentAcc = useMemo(() => {
    const outs = perf.outcomes ?? []
    return outs
      .map((_, i) => {
        const slice = outs.slice(Math.max(0, i - 7), i + 1)
        return (slice.reduce((a, b) => a + b, 0) / slice.length) * 100
      })
      .slice(-SHOWN)
  }, [perf.outcomes])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  const dialog = (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-night/60 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={c.about.replace('{key}', name)}
      onClick={onClose}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div
        className="max-h-[90dvh] w-full max-w-xl overflow-auto rounded-[2rem] bg-desk p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className={`keycap keycap-next h-16 text-3xl ${keyId === ' ' ? 'px-5' : 'w-16'}`}>
            {name}
          </h2>
          <button type="button" onClick={onClose} className="btn btn-plain">
            {t(lang).close}
          </button>
        </div>
        <p className="mt-3 text-lg text-ink">
          {total === 0
            ? c.none
            : c.count
                .replace('{total}', String(total))
                .replace('{right}', String(perf.correct))
                .replace('{wrong}', String(perf.incorrect))}
        </p>
        {total > 0 && total < MIN_KEY_HITS && (
          <p className="mt-1 text-ink-soft">{c.more.replace('{n}', String(MIN_KEY_HITS - total))}</p>
        )}

        {total > 0 && (
          <dl className="mt-5 flex flex-wrap gap-x-12 gap-y-4">
            <Stat label={c.accuracy} value={`${accuracyPct(perf)}%`} />
            {speed > 0 && <Stat label={c.speed} value={String(Math.round(speed))} />}
          </dl>
        )}

        {speeds.length > 1 && (
          <section className="mt-7">
            <h3 className="title text-2xl text-ink">
              {c.speedTitle.replace('{n}', String(speeds.length))}
            </h3>
            <p className="mt-1 text-ink-soft">{c.speedHint}</p>
            <Bars values={speeds} max={Math.max(...speeds)} color="bg-brand" />
            <p className="mt-3 text-ink">
              {c.slowest
                .replace('{a}', String(Math.round(Math.min(...speeds))))
                .replace('{b}', String(Math.round(Math.max(...speeds))))}{' '}
              {swing > 35 ? c.jumpy : swing > 18 ? c.swing : c.steady}
            </p>
          </section>
        )}

        {recentAcc.length > 1 && (
          <section className="mt-7">
            <h3 className="title text-2xl text-ink">{c.accTitle}</h3>
            <p className="mt-1 text-ink-soft">{c.accHint}</p>
            <Bars values={recentAcc} max={100} color="bg-train" />
          </section>
        )}
      </div>
    </div>
  )

  if (typeof document === 'undefined') return null
  return createPortal(dialog, document.body)
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="big-number text-5xl text-ink">{value}</dd>
    </div>
  )
}

function Bars({ values, max, color }: { values: number[]; max: number; color: string }) {
  return (
    <div className="mt-4 flex h-28 items-end gap-[3px] rounded-2xl bg-panel px-3 py-3" aria-hidden="true">
      {values.map((v, i) => (
        <div
          key={i}
          className={`min-w-0 flex-1 rounded-sm ${color}`}
          style={{ height: `${Math.max(6, (v / max) * 100)}%` }}
        />
      ))}
    </div>
  )
}
