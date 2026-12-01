'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  durationFor,
  EXAM_PRESETS,
  getPreset,
  maxErrorFor,
  type CustomExamSettings,
  type ExamCategory,
  type ExamLangCode,
  type ExamPresetId,
  DEFAULT_CUSTOM,
} from '../data/examPresets'
import { buildBankText } from '../data/examPassages'
import { FingerMap, type KeyboardLayout } from './FingerMap'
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
  remingtonBackspace,
  remingtonSequenceForRemaining,
  remainingAfterTyped,
  remingtonType,
  type RemingtonState,
} from '../lib/remington'

type Phase = 'setup' | 'running' | 'done'

const CATEGORIES: ExamCategory[] = ['UR', 'OBC', 'EWS', 'SC', 'ST', 'PwD']

type Props = {
  uiLang: UiLang
  onSaved?: () => void
}

export function RealExam({ uiLang, onSaved }: Props) {
  const copy = t(uiLang)
  const [presetId, setPresetId] = useState<ExamPresetId>('ssc-cgl-dest')
  const [category, setCategory] = useState<ExamCategory>('UR')
  const [language, setLanguage] = useState<ExamLangCode>('english')
  const [layout, setLayout] = useState<HindiLayout>(() => loadHindiLayout())
  const [backspace, setBackspace] = useState(true)
  const [custom, setCustom] = useState<CustomExamSettings>(DEFAULT_CUSTOM)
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

  const preset = getPreset(presetId)
  const hindiExam = language === 'hindi'
  const durationMin =
    presetId === 'custom' ? custom.durationMin : durationFor(preset, category)
  const allowBackspace = presetId === 'custom' ? custom.backspace : backspace

  useEffect(() => {
    if (preset.language === 'english' || preset.language === 'hindi') {
      setLanguage(preset.language)
    }
    setBackspace(preset.backspace)
  }, [presetId, preset.language, preset.backspace])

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

  const start = () => {
    const lang = presetId === 'custom' ? custom.language : language
    const built = buildBankText(lang, Math.floor(Math.random() * 30), {
      targetKeyDepressions: preset.targetKeyDepressions,
      targetWords:
        presetId === 'custom' ? custom.targetWords : preset.targetWords,
    })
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
    window.setTimeout(() => boxRef.current?.focus({ preventScroll: true }), 50)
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
      category,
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
      category,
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
    if (!allowBackspace && e.key === 'Backspace') {
      e.preventDefault()
      return
    }
    if (e.ctrlKey || e.metaKey || e.altKey) {
      if (['v', 'V'].includes(e.key)) e.preventDefault()
      return
    }
    if (!(hindiExam && layout === 'remington')) return
    if (e.key === 'Backspace') {
      e.preventDefault()
      remRef.current = remingtonBackspace({ ...remRef.current, text: typed })
      setTyped(remRef.current.text)
      noteStroke()
      return
    }
    if (e.key.length !== 1) return
    e.preventDefault()
    remRef.current = remingtonType(remRef.current, e.key.toLowerCase(), e.shiftKey)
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

  const remSeq = useMemo(() => {
    if (!hindiExam || phase !== 'running' || layout !== 'remington') {
      return { strokes: [] as { key: string; shift: boolean }[], spoken: '', cluster: '' }
    }
    return remingtonSequenceForRemaining(remainingAfterTyped(passage, typed))
  }, [hindiExam, passage, typed, phase, layout])
  const nextHint = remSeq.cluster || remainingAfterTyped(passage, typed)[0] || null

  const kbLayout: KeyboardLayout =
    hindiExam && layout === 'remington' ? 'remington' : hindiExam ? 'hindi' : 'english'

  if (phase === 'done' && mock) {
    return (
      <ExamDone mock={mock} uiLang={uiLang} onAgain={() => setPhase('setup')} />
    )
  }

  if (phase === 'running') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-pending">{copy.timeLeft}</p>
            <p className="font-display text-3xl font-bold tabular-nums text-teal">
              {formatClock(left)}
            </p>
          </div>
          <p className="text-xs text-pending">{source}</p>
          <button
            type="button"
            onClick={finish}
            className="min-h-11 rounded-xl bg-teal px-4 py-2 text-sm font-semibold text-on-strong"
          >
            {copy.submit}
          </button>
        </div>
        <div>
          <p className="mb-1 text-[11px] uppercase tracking-wider text-pending">{copy.passage}</p>
          <div
            className="max-h-56 overflow-auto rounded-2xl border border-edge bg-panel p-4 text-[15px] leading-7 text-ink sm:max-h-72 sm:text-base"
            style={{
              fontFamily: hindiExam
                ? '"Noto Sans Devanagari", sans-serif'
                : 'var(--font-mono)',
            }}
          >
            {passage}
          </div>
        </div>
        <div>
          <p className="mb-1 text-[11px] uppercase tracking-wider text-pending">{copy.typeHere}</p>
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
            className="min-h-40 w-full resize-y rounded-2xl border border-edge bg-panel-muted p-4 text-[15px] leading-7 text-ink outline-none focus:border-teal sm:min-h-48 sm:text-base"
            style={{
              fontFamily: hindiExam
                ? '"Noto Sans Devanagari", sans-serif'
                : 'var(--font-mono)',
            }}
          />
        </div>
        {hindiExam && (
          <>
            <p className="text-xs text-pending">{copy.layoutHint}</p>
            <FingerMap
              targetKey={nextHint}
              pressedKey={null}
              layout={kbLayout}
              remingtonHint={layout === 'remington' ? remSeq.strokes : []}
              remingtonSpoken={layout === 'remington' ? remSeq.spoken : ''}
              uiLang={uiLang}
            />
          </>
        )}
      </div>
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
              className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                presetId === p.id
                  ? 'bg-teal text-on-strong'
                  : 'bg-panel text-ink-soft ring-1 ring-edge'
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
      </div>

      <div className="flex flex-wrap gap-2">
        <span className="self-center text-xs text-pending">{copy.category}</span>
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${
              category === c
                ? 'bg-ink text-mist'
                : 'bg-panel text-ink-soft ring-1 ring-edge'
            }`}
          >
            {c}
            <span className="ml-1 text-[10px] opacity-70">
              {maxErrorFor(preset, c)}%
            </span>
          </button>
        ))}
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
              className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                language === l
                  ? 'bg-teal text-on-strong'
                  : 'bg-panel text-ink-soft ring-1 ring-edge'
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
            className={`rounded-full px-3 py-1.5 text-sm ${
              layout === 'inscript' ? 'bg-teal text-on-strong' : 'bg-panel ring-1 ring-edge'
            }`}
          >
            {copy.inscript}
          </button>
          <button
            type="button"
            onClick={() => setLayout('remington')}
            className={`rounded-full px-3 py-1.5 text-sm ${
              layout === 'remington' ? 'bg-teal text-on-strong' : 'bg-panel ring-1 ring-edge'
            }`}
          >
            {copy.remington}
          </button>
          <p className="w-full text-xs text-pending">{copy.layoutHint}</p>
        </div>
      )}

      <label className="flex items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          checked={allowBackspace}
          onChange={(e) => {
            setBackspace(e.target.checked)
            setCustom((c) => ({ ...c, backspace: e.target.checked }))
          }}
        />
        {copy.backspace}
      </label>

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
        {durationMin} min · {language} · {category} max error {maxErrorFor(preset, category)}%
        {preset.pwdExtraMin > 0 && category === 'PwD'
          ? ` · +${preset.pwdExtraMin} min extra time`
          : ''}
        {device === 'phone' ? ` · ${copy.phoneTag}` : ''}
      </p>

      <button
        type="button"
        onClick={start}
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
      <div className="rounded-2xl border border-edge bg-panel p-5 sm:p-8">
        <p
          className={`font-display text-xs font-semibold uppercase tracking-[0.2em] ${
            s.qualified ? 'text-teal' : 'text-coral'
          }`}
        >
          {s.qualified ? copy.qualified : copy.notQualified}
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold text-ink">
          {mock.presetName} · {mock.category}
        </h2>
        <p className="mt-1 text-sm text-ink-soft">
          {s.failReasons.join(' ')} {s.qualified ? '' : ''}
        </p>
        <p className="mt-2 text-[11px] text-pending">{copy.formulaExam}</p>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label={copy.grossWpm} value={String(s.grossWpm)} />
          <Stat label={copy.netWpm} value={String(s.netWpm)} />
          <Stat label={copy.keyDep} value={String(s.keyDepressions)} />
          <Stat label={copy.kdHour} value={String(s.keyDepressionsPerHour)} />
          <Stat label={copy.fullMistakes} value={String(s.fullMistakes)} />
          <Stat label={copy.halfMistakes} value={String(s.halfMistakes)} />
          <Stat label={copy.errorPct} value={`${s.errorPercent}%`} />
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

function formatClock(total: number) {
  const s = Math.max(0, Math.floor(total))
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`
}

export function recentMocks(): ExamMock[] {
  return loadMocks()
}
