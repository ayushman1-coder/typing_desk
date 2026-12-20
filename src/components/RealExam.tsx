'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  briefSchemeOf,
  customBriefScheme,
  durationFor,
  EXAM_PRESETS,
  getPreset,
  markingOf,
  maxErrorFor,
  wordsFor,
  type CustomExamSettings,
  type ExamCategory,
  type ExamLangCode,
  type ExamPresetId,
  DEFAULT_CUSTOM,
} from '../data/examPresets'
import { buildBankText } from '../data/examPassages'
import { pickSamplePaper } from '../data/examSamplePapers'
import { ExamCompare } from './ExamCompare'
import { MinuteChart, detectFatigue } from './ProgressCharts'
import { ScorecardShare } from './ScorecardShare'
import {
  detectPhone,
  loadHindiLayout,
  loadMocks,
  saveHindiLayout,
  saveMock,
  type DeviceKind,
  type ExamMock,
  type HindiLayout,
} from '../lib/examStorage'
import { scoreExam, type MinuteSample } from '../lib/examScore'
import { t, type UiLang } from '../lib/i18n'
import {
  emptyRemington,
  remingtonType,
  type RemingtonState,
} from '../lib/remington'

type Phase = 'setup' | 'brief' | 'running' | 'done'

/** Scoring uses UR error limits; category is no longer chosen in the UI. */
const SCORE_CATEGORY: ExamCategory = 'UR'

type Props = {
  uiLang: UiLang
  onSaved?: () => void
  onPhase?: (phase: Phase) => void
}

export function RealExam({ uiLang, onSaved, onPhase }: Props) {
  const copy = t(uiLang)
  const [presetId, setPresetId] = useState<ExamPresetId>('ssc-cgl-dest')
  const [language, setLanguage] = useState<ExamLangCode>('english')
  const [layout, setLayout] = useState<HindiLayout>(() => loadHindiLayout())
  const [custom, setCustom] = useState<CustomExamSettings>({
    ...DEFAULT_CUSTOM,
    backspace: false,
  })
  const [phase, setPhase] = useState<Phase>('setup')
  const [passage, setPassage] = useState('')
  const [source, setSource] = useState('')
  const [typed, setTyped] = useState('')
  const [left, setLeft] = useState(0)
  const [startedAt, setStartedAt] = useState(0)
  const [mock, setMock] = useState<ExamMock | null>(null)
  const [device] = useState<DeviceKind>(() => (detectPhone() ? 'phone' : 'desktop'))
  const minutesRef = useRef<MinuteSample[]>([])
  const strokesRef = useRef(0)
  const lastMinRef = useRef(0)
  const remRef = useRef<RemingtonState>(emptyRemington())
  const boxRef = useRef<HTMLTextAreaElement>(null)
  const finishingRef = useRef(false)
  const passageRef = useRef<HTMLDivElement>(null)
  const [passageOverflow, setPassageOverflow] = useState(false)
  const [confirmSubmit, setConfirmSubmit] = useState(false)

  const preset = getPreset(presetId)
  const hindiExam = language === 'hindi'
  const backspaceAllowed = presetId === 'custom' ? custom.backspace : preset.backspace
  const durationMin =
    presetId === 'custom' ? custom.durationMin : durationFor(preset, SCORE_CATEGORY)
  useEffect(() => {
    if (preset.language === 'english' || preset.language === 'hindi') {
      setLanguage(preset.language)
    }
  }, [presetId, preset.language])

  useEffect(() => {
    saveHindiLayout(layout)
  }, [layout])

  useEffect(() => {
    if (phase !== 'running') return
    const id = window.setInterval(() => {
      setLeft((s) => {
        if (s <= 1) {
          window.clearInterval(id)
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [phase, startedAt])

  useEffect(() => {
    if (phase === 'running' && left === 0 && startedAt) {
      finish()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, phase])

  useEffect(() => {
    if (phase !== 'running' && phase !== 'brief') {
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => undefined)
      }
      return
    }
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusId =
      phase === 'running'
        ? window.setTimeout(() => boxRef.current?.focus({ preventScroll: true }), 40)
        : 0
    return () => {
      document.body.style.overflow = previous
      if (focusId) window.clearTimeout(focusId)
      if (phase !== 'running' && document.fullscreenElement) {
        void document.exitFullscreen().catch(() => undefined)
      }
    }
  }, [phase])

  useEffect(() => {
    onPhase?.(phase)
  }, [phase, onPhase])

  useEffect(() => {
    if (phase !== 'running') {
      setPassageOverflow(false)
      setConfirmSubmit(false)
      return
    }
    const el = passageRef.current
    if (!el) return
    const check = () => {
      setPassageOverflow(el.scrollHeight > el.clientHeight + 4)
    }
    check()
    const ro = new ResizeObserver(check)
    ro.observe(el)
    el.addEventListener('scroll', check)
    return () => {
      ro.disconnect()
      el.removeEventListener('scroll', check)
    }
  }, [phase, passage])

  const openBrief = () => {
    setPhase('brief')
  }

  const start = () => {
    const lang =
      presetId === 'custom'
        ? custom.language
        : preset.language === 'english' || preset.language === 'hindi'
          ? preset.language
          : language
    const sample = presetId === 'custom' ? null : pickSamplePaper(presetId, lang)
    const built = sample
      ? { text: sample.text, source: sample.title }
      : buildBankText(lang, passageStart(presetId), {
          targetKeyDepressions: preset.targetKeyDepressions,
          targetWords:
            presetId === 'custom' ? custom.targetWords : wordsFor(preset, lang),
        })
    setLanguage(lang)
    setPassage(built.text)
    setSource(built.source)
    setTyped('')
    remRef.current = emptyRemington()
    minutesRef.current = []
    strokesRef.current = 0
    lastMinRef.current = 0
    setStartedAt(Date.now())
    setLeft(durationMin * 60)
    finishingRef.current = false
    setPhase('running')
    setMock(null)
    // Fullscreen must be requested inside the click, before the browser drops the gesture.
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      void document.documentElement.requestFullscreen().catch(() => undefined)
    }
  }

  const finish = () => {
    if (phase !== 'running' || finishingRef.current) return
    finishingRef.current = true
    const elapsed = Math.max(1, Math.round((Date.now() - startedAt) / 1000))
    const used = Math.min(elapsed, durationMin * 60)
    const lang = presetId === 'custom' ? custom.language : language
    const score = scoreExam({
      passage,
      typed,
      durationSec: used,
      preset,
      category: SCORE_CATEGORY,
      language: lang,
      customMaxError: presetId === 'custom' ? custom.maxErrorPct : undefined,
      customWpm: presetId === 'custom' ? custom.wpmTarget : undefined,
    })
    const row: ExamMock = {
      id:
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `m-${Date.now()}`,
      at: Date.now(),
      presetId,
      presetName: preset.name,
      category: SCORE_CATEGORY,
      language: lang,
      layout,
      device,
      durationSec: used,
      passage,
      typed,
      source,
      score,
      minutes: minutesRef.current,
    }
    saveMock(row)
    setMock(row)
    setConfirmSubmit(false)
    setPhase('done')
    onSaved?.()
  }

  const onBoxKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') e.preventDefault()
    // One press → one character. Block OS key-repeat while a key is held.
    if (
      e.repeat &&
      (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter')
    ) {
      e.preventDefault()
      return
    }
    if (e.key === 'Backspace' && !backspaceAllowed) {
      e.preventDefault()
      return
    }
    if (e.key === 'Backspace' && preset.backspaceCurrentWord) {
      const el = e.currentTarget
      const start = el.selectionStart ?? 0
      const end = el.selectionEnd ?? start
      const before = typed.slice(0, start)
      const crossesWord = typed.slice(start, end).split('').some((ch) => /\s/.test(ch))
      if (start === 0 || /\s/.test(before[before.length - 1] ?? '') || crossesWord) {
        e.preventDefault()
        return
      }
    }
    if (e.ctrlKey || e.metaKey || e.altKey) {
      if (['v', 'V'].includes(e.key)) e.preventDefault()
      return
    }
    if (!(hindiExam && layout === 'remington')) return
    if (e.key !== 'Backspace' && e.key.length !== 1) return
    if (e.key === 'Backspace' && !backspaceAllowed) return
    e.preventDefault()
    remRef.current = remingtonType(
      remRef.current,
      e.key === 'Backspace' ? 'Backspace' : e.key.toLowerCase(),
      e.shiftKey,
    )
    setTyped(remRef.current.text)
    noteStroke()
  }

  const noteStroke = () => {
    strokesRef.current += 1
    const elapsed = Date.now() - startedAt
    const minute = Math.max(1, Math.ceil(elapsed / 60000))
    if (minute !== lastMinRef.current) {
      lastMinRef.current = minute
      const wpm = Math.round(strokesRef.current / 5 / Math.max(elapsed / 60000, 1 / 60))
      minutesRef.current = [
        ...minutesRef.current,
        { minute, keystrokes: strokesRef.current, wpm, mistakesSoFar: 0 },
      ]
    }
  }

  if (phase === 'done' && mock) {
    return (
      <ExamDone mock={mock} uiLang={uiLang} onAgain={() => setPhase('setup')} />
    )
  }

  if (phase === 'brief') {
    const examLang =
      presetId === 'custom'
        ? custom.language
        : preset.language === 'english' || preset.language === 'hindi'
          ? preset.language
          : language
    const stored =
      presetId === 'custom'
        ? customBriefScheme(custom, uiLang)
        : briefSchemeOf(preset, uiLang)
    const lines =
      preset.language === 'either' && presetId !== 'custom'
        ? [
            uiLang === 'hi'
              ? examLang === 'hindi'
                ? 'इस मॉक में हिंदी टाइप होगी'
                : 'इस मॉक में अंग्रेज़ी टाइप होगी'
              : examLang === 'hindi'
                ? 'This mock uses Hindi'
                : 'This mock uses English',
            ...stored,
          ]
        : stored
    return createPortal(
      <div
        className="fixed inset-0 z-[80] flex h-[100dvh] flex-col bg-[var(--desk)] text-ink"
        role="dialog"
        aria-modal="true"
        aria-labelledby="exam-brief-title"
      >
        <div className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col px-4 py-5 sm:px-6 sm:py-8">
          <div className="min-h-0 flex-1 overflow-y-auto">
            <p className="text-[11px] uppercase tracking-wider text-pending">
              {uiLang === 'hi' ? preset.nameHi : preset.name}
            </p>
            <h2 id="exam-brief-title" className="mt-1 font-display text-2xl font-bold text-ink">
              {copy.examBriefTitle}
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft">{copy.examBriefLead}</p>
            <div className="mt-4 rounded-xl border border-edge bg-panel px-4 py-4">
              <p className="text-[11px] uppercase tracking-wider text-pending">
                {copy.markingScheme}
              </p>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-ink">
                {lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-4 flex shrink-0 flex-wrap gap-3 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="min-h-11 rounded-xl border border-edge px-5 py-2.5 text-sm font-semibold text-ink"
            >
              {copy.examBriefBack}
            </button>
            <button
              type="button"
              onClick={start}
              className="min-h-11 rounded-xl bg-teal px-5 py-2.5 text-sm font-semibold text-on-strong"
            >
              {copy.examBriefConfirm}
            </button>
          </div>
        </div>
      </div>,
      document.body,
    )
  }

  if (phase === 'running') {
    const examFont = hindiExam
      ? '"Noto Sans Devanagari", sans-serif'
      : 'var(--font-mono)'
    return createPortal(
      <div className="fixed inset-0 z-[80] flex h-[100dvh] flex-col bg-[var(--desk)] text-ink">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-edge bg-panel px-4 py-3 sm:px-6">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-pending">
              {uiLang === 'hi' ? preset.nameHi : preset.name}
            </p>
            <p className="font-display text-3xl font-bold tabular-nums text-teal">
              {formatClock(left)}
            </p>
          </div>
          <p className="max-w-[14rem] text-right text-xs text-pending sm:max-w-md">
            {uiLang === 'hi' ? 'नमूना प्रश्नपत्र' : 'Sample paper'}
          </p>
          <button
            type="button"
            onClick={() => setConfirmSubmit(true)}
            className="min-h-11 rounded-xl bg-teal px-5 py-2 text-sm font-semibold text-on-strong"
          >
            {copy.submit}
          </button>
        </div>
        {confirmSubmit && (
          <div className="border-b border-edge bg-panel px-4 py-3 sm:px-6" role="dialog" aria-modal="true" aria-labelledby="submit-confirm-title">
            <p id="submit-confirm-title" className="text-sm font-medium text-ink">
              {copy.submitConfirm}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={finish}
                className="min-h-11 rounded-xl bg-teal px-4 py-2 text-sm font-semibold text-on-strong"
              >
                {copy.submitConfirmYes}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmSubmit(false)
                  boxRef.current?.focus({ preventScroll: true })
                }}
                className="min-h-11 rounded-xl border border-edge px-4 py-2 text-sm font-semibold text-ink"
              >
                {copy.submitConfirmNo}
              </button>
            </div>
          </div>
        )}
        <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-3 overflow-y-auto px-4 pb-4 pt-3 sm:px-6">
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <p className="mb-1 shrink-0 text-[11px] uppercase tracking-wider text-pending">{copy.passage}</p>
            <div
              ref={passageRef}
              className="min-h-0 flex-1 overflow-auto rounded border border-edge bg-panel p-4 text-[15px] leading-7 text-ink sm:text-base"
              style={{ fontFamily: examFont }}
            >
              {passage}
            </div>
            {passageOverflow && (
              <p className="mt-1 shrink-0 text-sm font-medium text-teal">{copy.passageScroll}</p>
            )}
          </div>
          <div className="flex min-h-[38vh] flex-1 flex-col overflow-hidden">
            <p className="mb-1 shrink-0 text-[11px] uppercase tracking-wider text-pending">{copy.typeHere}</p>
            <textarea
              ref={boxRef}
              value={typed}
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
              autoComplete="off"
              lang={hindiExam ? 'hi' : 'en'}
              onPaste={(e) => e.preventDefault()}
              onDrop={(e) => e.preventDefault()}
              onKeyDown={onBoxKeyDown}
              onChange={(e) => {
                if (hindiExam && layout === 'remington') return
                setTyped(e.target.value)
                noteStroke()
              }}
              className="min-h-[38vh] w-full flex-1 resize-none rounded border border-edge bg-panel p-4 text-[15px] leading-7 text-ink outline-none focus:border-teal sm:text-base"
              style={{ fontFamily: examFont }}
            />
          </div>
        </div>
      </div>,
      document.body,
    )
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] uppercase tracking-wider text-pending">{copy.preset}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {EXAM_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPresetId(p.id)}
              className={`rounded px-3 py-1.5 text-sm font-medium ${
                presetId === p.id
                  ? 'bg-teal text-on-strong'
                  : 'desk-panel text-ink-soft'
              }`}
            >
              {uiLang === 'hi' ? p.nameHi : p.name}
            </button>
          ))}
        </div>
        <p className="mt-2 text-sm text-ink-soft">
          {uiLang === 'hi' ? preset.bodyHi : preset.body}{' '}
          <a
            href={preset.noticeUrl}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-teal hover:underline"
          >
            {copy.checkNotice}
          </a>
        </p>
        <p className="mt-2 text-xs text-pending">
          {uiLang === 'hi'
            ? 'ये नमूना अभ्यास पत्र हैं। इन्हें सूचना या कोचिंग अनुच्छेद से नहीं लिया गया है। असली अनुच्छेद परीक्षा के दिन दिए जाते हैं।'
            : 'These are original sample papers for practice. They are not copied from a notice or a coaching passage. The real passage is given on the exam day.'}
        </p>
      </div>

      {(preset.language === 'either' || presetId === 'custom') && (
        <div className="flex flex-wrap gap-2">
          {(['english', 'hindi'] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => {
                setLanguage(l)
                setCustom((c) => ({ ...c, language: l }))
              }}
              className={`rounded px-3 py-1.5 text-sm font-medium ${
                language === l
                  ? 'bg-teal text-on-strong'
                  : 'desk-panel text-ink-soft'
              }`}
            >
              {l === 'english' ? copy.english : copy.hindi}
            </button>
          ))}
        </div>
      )}

      {language === 'hindi' && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-pending">{copy.layout}</span>
          <button
            type="button"
            onClick={() => setLayout('inscript')}
            className={`rounded px-3 py-1.5 text-sm ${
              layout === 'inscript' ? 'bg-teal text-on-strong' : 'desk-panel'
            }`}
          >
            {copy.inscript}
          </button>
          <button
            type="button"
            onClick={() => setLayout('remington')}
            className={`rounded px-3 py-1.5 text-sm ${
              layout === 'remington' ? 'bg-teal text-on-strong' : 'desk-panel'
            }`}
          >
            {copy.remington}
          </button>
        </div>
      )}

      <p className="text-sm text-ink-soft">
        {preset.backspaceCurrentWord
          ? uiLang === 'hi'
            ? 'बैकस्पेस केवल उसी शब्द में चलता है जिसे अभी टाइप किया जा रहा है। स्पेस के बाद वह शब्द अंतिम है।'
            : 'Backspace works only inside the word being typed. After Space, that word is final.'
          : backspaceAllowed
            ? copy.backspace
            : copy.noBackspaceFinal}
      </p>

      {presetId === 'custom' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <NumField
            label={copy.minutes}
            value={custom.durationMin}
            min={1}
            max={60}
            onChange={(n) => setCustom((c) => ({ ...c, durationMin: n }))}
          />
          <NumField
            label={copy.netWpm + ' target'}
            value={custom.wpmTarget}
            min={10}
            max={80}
            onChange={(n) => setCustom((c) => ({ ...c, wpmTarget: n }))}
          />
          <NumField
            label={copy.errorPct + ' max'}
            value={custom.maxErrorPct}
            min={1}
            max={40}
            onChange={(n) => setCustom((c) => ({ ...c, maxErrorPct: n }))}
          />
          <NumField
            label={copy.words}
            value={custom.targetWords}
            min={40}
            max={800}
            onChange={(n) => setCustom((c) => ({ ...c, targetWords: n }))}
          />
        </div>
      )}

      <p className="text-xs text-pending">
        {durationMin} min · {language}
        {markingOf(preset) === 'ssc-net' || presetId === 'custom'
          ? ` · max error ${presetId === 'custom' ? custom.maxErrorPct : maxErrorFor(preset, SCORE_CATEGORY)}%`
          : ''}
        {device === 'phone' ? ` · ${copy.phoneTag}` : ''}
      </p>

      <button
        type="button"
        onClick={openBrief}
        className="min-h-11 rounded-xl bg-teal px-5 py-2.5 text-sm font-semibold text-on-strong"
      >
        {copy.startExam}
      </button>
    </div>
  )
}

function ExamDone({
  mock,
  uiLang,
  onAgain,
}: {
  mock: ExamMock
  uiLang: UiLang
  onAgain: () => void
}) {
  const copy = t(uiLang)
  const s = mock.score
  return (
    <div className="space-y-5">
      <div className="desk-panel p-5 sm:p-8">
        <p
          className={`exam-stamp mb-3 text-sm ${
            s.qualified ? 'text-correct' : 'text-coral'
          }`}
        >
          {s.qualified ? copy.qualified : copy.notQualified}
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold text-ink">
          {mock.presetName}
        </h2>
        <p className="mt-2 text-base font-medium leading-relaxed text-ink">
          {s.qualified
            ? s.failReasons.join(' ') || copy.qualified
            : s.failReasons.join(' ') || copy.notQualified}
        </p>
        {mock.typed.trim().split(/\s+/).filter(Boolean).length <
          mock.passage.trim().split(/\s+/).filter(Boolean).length && (
          <p className="mt-2 text-sm leading-relaxed text-ink">{copy.omittedEarly}</p>
        )}
        <p className="mt-2 text-[11px] text-pending">{s.formulaNote || copy.formulaExam}</p>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label={copy.grossWpm} value={String(s.grossWpm)} />
          <Stat label={copy.netWpm} value={String(s.netWpm)} />
          <Stat label={copy.keyDep} value={String(s.keyDepressions)} />
          <Stat label={copy.kdHour} value={String(s.keyDepressionsPerHour)} />
          <Stat label={copy.fullMistakes} value={String(s.fullMistakes)} />
          <Stat label={copy.halfMistakes} value={String(s.halfMistakes)} />
          <Stat label={copy.errorPct} value={`${Math.min(100, s.errorPercent)}%`} />
          {s.marks != null && s.marksOutOf != null ? (
            <Stat label={uiLang === 'hi' ? 'अंक' : 'Marks'} value={`${s.marks} / ${s.marksOutOf}`} />
          ) : null}
          {s.correctWords != null ? (
            <Stat label={uiLang === 'hi' ? 'सही शब्द' : 'Correct words'} value={String(s.correctWords)} />
          ) : null}
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onAgain}
            className="min-h-11 rounded-xl border border-edge px-4 py-2 text-sm font-semibold"
          >
            {copy.again}
          </button>
          {s.qualified && <ScorecardShare mock={mock} lang={uiLang} />}
        </div>
      </div>
      <ExamCompare comparison={s.comparison} lang={uiLang} />
      <MinuteChart mock={mock} fatigue={detectFatigue(mock)} lang={uiLang} />
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wider text-pending">{label}</p>
      <p className="font-display text-xl font-bold tabular-nums text-ink">{value}</p>
    </div>
  )
}

function NumField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (n: number) => void
}) {
  return (
    <label className="flex items-center justify-between gap-2 rounded-xl border border-edge bg-panel px-3 py-2 text-sm">
      <span className="text-ink-soft">{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Math.min(max, Math.max(min, Number(e.target.value) || min)))}
        className="w-20 rounded-md border border-edge bg-panel-muted px-2 py-1 text-right font-semibold outline-none"
      />
    </label>
  )
}

function passageStart(presetId: ExamPresetId): number {
  const pools: Partial<Record<ExamPresetId, number[]>> = {
    'ssc-cgl-dest': [0, 23, 24],
    'ssc-chsl-ldc-en': [14, 23, 0],
    'ssc-chsl-ldc-hi': [14, 23, 0],
    'ssc-chsl-deo': [14, 0, 23],
    'cpct-en': [13, 3],
    'cpct-hi': [13, 3],
    'high-court': [12, 11],
    railway: [4, 23],
  }
  const pool = pools[presetId]
  if (!pool) return Math.floor(Math.random() * 30)
  return pool[Math.floor(Math.random() * pool.length)] ?? 0
}

function formatClock(total: number) {
  const s = Math.max(0, Math.floor(total))
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`
}

export function recentMocks(): ExamMock[] {
  return loadMocks()
}
