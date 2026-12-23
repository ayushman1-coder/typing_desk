'use client'

import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import {
  briefSchemeOf,
  customBriefScheme,
  durationFor,
  getPreset,
  markingOf,
  maxErrorFor,
  passageCharsFor,
  wordsFor,
  type CustomExamSettings,
  type ExamCategory,
  type ExamLangCode,
  type ExamPresetId,
  DEFAULT_CUSTOM,
} from '../data/examPresets'
import { buildBankText, trimPassage } from '../data/examPassages'
import { pickSamplePaper } from '../data/examSamplePapers'
import { useStored } from '../hooks/useStored'
import { ExamCompare } from './ExamCompare'
import { ExamPicker } from './ExamPicker'
import { MinuteChart, detectFatigue } from './ProgressCharts'
import { ScorecardShare } from './ScorecardShare'
import {
  clearDraft,
  draftSnapshot,
  parseDraft,
  saveDraft,
  type ExamDraft,
} from '../lib/examDraft'
import {
  detectPhone,
  loadHindiLayout,
  saveHindiLayout,
  saveMock,
  type DeviceKind,
  type ExamMock,
  type HindiLayout,
} from '../lib/examStorage'
import { finishedPassage, minuteSamples, scoreExam } from '../lib/examScore'
import { EXTRA_MARKS, isLatinKey, typeHindiKey } from '../lib/hindiInput'
import { t, type UiLang } from '../lib/i18n'
import { emptyRemington, type RemingtonState } from '../lib/remington'

type Phase = 'setup' | 'brief' | 'running' | 'done'

/** Scoring uses UR error limits; category is no longer chosen in the UI. */
const SCORE_CATEGORY: ExamCategory = 'UR'

type Props = {
  uiLang: UiLang
  onPhase?: (phase: Phase) => void
  initial?: { presetId: ExamPresetId; language: ExamLangCode }
}

export function RealExam({ uiLang, onPhase, initial }: Props) {
  const copy = t(uiLang)
  const [presetId, setPresetId] = useState<ExamPresetId>(initial?.presetId ?? 'ssc-cgl-dest')
  const [chosenLanguage, setChosenLanguage] = useState<ExamLangCode>(initial?.language ?? 'english')
  const storedLayout = useStored(loadHindiLayout, 'inscript')
  const [chosenLayout, setChosenLayout] = useState<HindiLayout | null>(null)
  const layout = chosenLayout ?? storedLayout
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
  const device: DeviceKind = useStored(detectPhone, false) ? 'phone' : 'desktop'
  const draftRaw = useStored(draftSnapshot, '')
  const strokesByMinuteRef = useRef<number[]>([])
  /** Half-struck Remington signs (ि, reph) waiting for their consonant. */
  const pendingRef = useRef<RemingtonState>(emptyRemington())
  /** Text that was fixed when an input-method composition began. */
  const composeBaseRef = useRef<string | null>(null)
  const nextCaretRef = useRef<number | null>(null)
  const boxRef = useRef<HTMLTextAreaElement>(null)
  const finishingRef = useRef(false)
  const passageRef = useRef<HTMLDivElement>(null)
  const [passageOverflow, setPassageOverflow] = useState(false)
  const [confirmSubmit, setConfirmSubmit] = useState(false)

  const preset = getPreset(presetId)
  const language: ExamLangCode = preset.language === 'either' ? chosenLanguage : preset.language
  const hindiExam = language === 'hindi'
  const backspaceAllowed = presetId === 'custom' ? custom.backspace : preset.backspace
  const durationMin =
    presetId === 'custom' ? custom.durationMin : durationFor(preset, SCORE_CATEGORY)
  const [openedAt] = useState(() => Date.now())
  const draft = useMemo(() => parseDraft(draftRaw, openedAt), [draftRaw, openedAt])

  const pickLayout = (next: HindiLayout) => {
    setChosenLayout(next)
    saveHindiLayout(next)
  }

  const finish = () => {
    if (phase !== 'running' || finishingRef.current) return
    finishingRef.current = true
    const now = Date.now()
    const elapsedMs = Math.min(Math.max(1000, now - startedAt), durationMin * 60_000)
    const used = Math.round(elapsedMs / 1000)
    const score = scoreExam({
      passage,
      typed,
      durationSec: used,
      examDurationSec: durationMin * 60,
      preset,
      category: SCORE_CATEGORY,
      language,
      customMaxError: presetId === 'custom' ? custom.maxErrorPct : undefined,
      customWpm: presetId === 'custom' ? custom.wpmTarget : undefined,
    })
    const row: ExamMock = {
      id:
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `m-${now}`,
      at: now,
      presetId,
      presetName: preset.name,
      category: SCORE_CATEGORY,
      language,
      layout,
      device,
      durationSec: used,
      passage,
      typed,
      source,
      score,
      minutes: minuteSamples(strokesByMinuteRef.current, elapsedMs),
    }
    saveMock(row)
    clearDraft()
    setMock(row)
    setConfirmSubmit(false)
    setPhase('done')
  }

  // The clock follows real time, so a slow tab or a sleeping laptop cannot add minutes.
  const onClock = useEffectEvent(() => {
    const remaining = Math.ceil((startedAt + durationMin * 60_000 - Date.now()) / 1000)
    setLeft(Math.max(0, remaining))
    if (remaining <= 0) finish()
  })
  const keepDraft = useEffectEvent(() => {
    if (finishingRef.current) return
    saveDraft({
      presetId,
      language,
      layout,
      custom,
      passage,
      source,
      typed,
      startedAt,
      durationMin,
      strokesByMinute: strokesByMinuteRef.current,
    })
  })

  useEffect(() => {
    if (phase !== 'running') return
    const clock = window.setInterval(() => onClock(), 250)
    const saver = window.setInterval(() => keepDraft(), 1000)
    const wake = () => onClock()
    const leave = () => keepDraft()
    const warn = (e: BeforeUnloadEvent) => {
      keepDraft()
      e.preventDefault()
    }
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('pagehide', leave)
    window.addEventListener('beforeunload', warn)
    return () => {
      window.clearInterval(clock)
      window.clearInterval(saver)
      document.removeEventListener('visibilitychange', wake)
      window.removeEventListener('pagehide', leave)
      window.removeEventListener('beforeunload', warn)
      keepDraft()
    }
  }, [phase])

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
        ? window.setTimeout(() => {
            const el = boxRef.current
            el?.focus({ preventScroll: true })
            // A continued mock goes on after the text already typed.
            el?.setSelectionRange(el.value.length, el.value.length)
          }, 40)
        : 0
    return () => {
      document.body.style.overflow = previous
      if (focusId) window.clearTimeout(focusId)
    }
  }, [phase])

  useEffect(() => {
    onPhase?.(phase)
  }, [phase, onPhase])

  useEffect(() => {
    if (phase !== 'running') return
    const el = passageRef.current
    if (!el) return
    const check = () => {
      setPassageOverflow(el.scrollTop + el.clientHeight < el.scrollHeight - 4)
    }
    const ro = new ResizeObserver(check)
    ro.observe(el)
    el.addEventListener('scroll', check)
    return () => {
      ro.disconnect()
      el.removeEventListener('scroll', check)
    }
  }, [phase, passage])

  useLayoutEffect(() => {
    if (nextCaretRef.current == null) return
    boxRef.current?.setSelectionRange(nextCaretRef.current, nextCaretRef.current)
    nextCaretRef.current = null
  }, [typed])

  const enterRunning = () => {
    pendingRef.current = emptyRemington()
    composeBaseRef.current = null
    finishingRef.current = false
    setConfirmSubmit(false)
    setMock(null)
    setPhase('running')
    // Fullscreen must be requested inside the click, before the browser drops the gesture.
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      void document.documentElement.requestFullscreen().catch(() => undefined)
    }
  }

  const start = () => {
    const sample = presetId === 'custom' ? null : pickSamplePaper(presetId, language)
    const built = sample
      ? { text: sample.text, source: sample.title }
      : buildBankText(language, passageStart(presetId), {
          targetKeyDepressions: preset.targetKeyDepressions,
          targetWords:
            presetId === 'custom' ? custom.targetWords : wordsFor(preset, language),
        })
    setPassage(trimPassage(built.text, passageCharsFor(preset, language)))
    setSource(built.source)
    setTyped('')
    strokesByMinuteRef.current = []
    setStartedAt(Date.now())
    setLeft(durationMin * 60)
    enterRunning()
  }

  const resumeDraft = (d: ExamDraft) => {
    setPresetId(d.presetId)
    setChosenLanguage(d.language)
    setChosenLayout(d.layout)
    setCustom(d.custom)
    setPassage(d.passage)
    setSource(d.source)
    setTyped(d.typed)
    strokesByMinuteRef.current = [...d.strokesByMinute]
    setStartedAt(d.startedAt)
    setLeft(Math.max(0, Math.ceil((d.startedAt + d.durationMin * 60_000 - Date.now()) / 1000)))
    enterRunning()
  }

  const dropDraft = () => {
    clearDraft()
    // Re-render, so the notice reads the cleared value.
    setMock(null)
    setPassage('')
    setLeft((n) => n + 1)
  }

  const noteStroke = () => {
    const minute = Math.max(0, Math.floor((Date.now() - startedAt) / 60_000))
    const rows = strokesByMinuteRef.current
    while (rows.length <= minute) rows.push(0)
    rows[minute] += 1
  }

  /** Text that may no longer change: all of it without backspace, finished words on RSSB. */
  const fixedText = () => {
    if (!backspaceAllowed) return typed
    if (preset.backspaceCurrentWord) return typed.slice(0, typed.search(/\S*$/))
    return ''
  }

  const typeAtCaret = (make: (state: RemingtonState) => RemingtonState) => {
    const el = boxRef.current
    if (!el) return
    let from = el.selectionStart ?? typed.length
    let to = el.selectionEnd ?? from
    if (from < fixedText().length) from = to = typed.length
    const next = make({ ...pendingRef.current, text: typed.slice(0, from) })
    pendingRef.current = next
    const text = next.text + typed.slice(to)
    noteStroke()
    if (text === typed) return
    nextCaretRef.current = next.text.length
    setTyped(text)
  }

  const onBoxKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault()
      return
    }
    // One press → one character. Block OS key-repeat while a key is held.
    if (e.repeat && (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter')) {
      e.preventDefault()
      return
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === 'Backspace') {
      const { pendingI, pendingReph } = pendingRef.current
      if (!backspaceAllowed) e.preventDefault()
      else if (pendingI || pendingReph) {
        e.preventDefault()
        pendingRef.current = emptyRemington()
      }
      return
    }
    // The site turns English-keyboard keys into Hindi. A system Hindi keyboard still works.
    if (!hindiExam || !isLatinKey(e.key)) return
    e.preventDefault()
    const { key, shiftKey } = e
    typeAtCaret((state) => typeHindiKey(layout, state, key, shiftKey))
  }

  const onBoxChange = (next: string, inputType: string) => {
    const fixed = composeBaseRef.current ?? fixedText()
    // Undo could bring back or repeat fixed words.
    if (inputType.startsWith('history') && (!backspaceAllowed || preset.backspaceCurrentWord)) return
    // Delete, cut, undo and select-all all arrive here, not only the Backspace key.
    if (!next.startsWith(fixed)) return
    pendingRef.current = emptyRemington()
    setTyped(next)
    noteStroke()
  }

  if (phase === 'done' && mock) {
    return (
      <ExamDone mock={mock} uiLang={uiLang} onAgain={() => setPhase('setup')} />
    )
  }

  if (phase === 'brief') {
    const stored =
      presetId === 'custom'
        ? customBriefScheme({ ...custom, language }, uiLang)
        : briefSchemeOf(preset, uiLang)
    const lines =
      preset.language === 'either' && presetId !== 'custom'
        ? [
            uiLang === 'hi'
              ? hindiExam
                ? 'इस मॉक में हिंदी टाइप होगी'
                : 'इस मॉक में अंग्रेज़ी टाइप होगी'
              : hindiExam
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
            {hindiExam && (
              <p className="mt-4 text-sm leading-6 text-ink-soft">
                {copy.layout}:{' '}
                <span className="font-semibold text-ink">
                  {layout === 'remington' ? copy.remington : copy.inscript}
                </span>
                . {copy.hindiKeyboardHint}
              </p>
            )}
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
      ? 'var(--font-deva)'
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
              {copy.submitConfirm}{' '}
              {!finishedPassage(passage, typed) &&
                copy.submitUnfinished.replace('{min}', String(durationMin))}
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
              onCompositionStart={() => {
                composeBaseRef.current = fixedText()
              }}
              onCompositionEnd={() => {
                composeBaseRef.current = null
              }}
              onChange={(e) =>
                onBoxChange(e.target.value, (e.nativeEvent as InputEvent).inputType ?? '')
              }
              className="min-h-0 w-full flex-1 resize-none rounded border border-edge bg-panel p-4 text-[15px] leading-7 text-ink outline-none focus:border-teal sm:text-base"
              style={{ fontFamily: examFont }}
            />
            {hindiExam && (
              <div className="mt-2 flex shrink-0 flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs text-ink-soft">{copy.extraMarks}</span>
                {EXTRA_MARKS[layout].map((mark) => (
                  <button
                    key={mark}
                    type="button"
                    aria-label={mark}
                    onPointerDown={(e) => e.preventDefault()}
                    onClick={() => {
                      typeAtCaret((state) => ({
                        text: state.text + mark,
                        pendingI: false,
                        pendingReph: false,
                      }))
                      boxRef.current?.focus({ preventScroll: true })
                    }}
                    className="min-h-9 min-w-9 rounded-md border border-edge bg-panel px-2 text-base text-ink hover:bg-panel-muted"
                    style={{ fontFamily: examFont }}
                  >
                    {/^[\u093C\u0901]$/.test(mark) ? `\u25CC${mark}` : mark}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>,
      document.body,
    )
  }

  return (
    <div className="space-y-5">
      {draft && (
        <div role="status" className="rounded-xl border border-amber/50 bg-amber/10 px-4 py-3">
          <p className="text-sm font-medium text-ink">
            {copy.draftFound.replace(
              '{exam}',
              uiLang === 'hi' ? getPreset(draft.presetId).nameHi : getPreset(draft.presetId).name,
            )}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => resumeDraft(draft)}
              className="min-h-11 rounded-xl bg-teal px-4 py-2 text-sm font-semibold text-on-strong"
            >
              {copy.draftResume}
            </button>
            <button
              type="button"
              onClick={dropDraft}
              className="min-h-11 rounded-xl border border-edge bg-panel px-4 py-2 text-sm font-semibold text-ink"
            >
              {copy.draftDrop}
            </button>
          </div>
        </div>
      )}
      <ExamPicker value={presetId} onChange={setPresetId} uiLang={uiLang} />
      <div className="border-t border-edge pt-5">
        <h2 className="text-lg font-semibold text-ink">
          {uiLang === 'hi' ? preset.nameHi : preset.name}
        </h2>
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

      {preset.language === 'either' && (
        <div className="flex flex-wrap gap-2">
          {(['english', 'hindi'] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => {
                setChosenLanguage(l)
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
            aria-pressed={layout === 'inscript'}
            onClick={() => pickLayout('inscript')}
            className={`rounded px-3 py-1.5 text-sm ${
              layout === 'inscript' ? 'bg-teal text-on-strong' : 'desk-panel'
            }`}
          >
            {copy.inscript}
          </button>
          <button
            type="button"
            aria-pressed={layout === 'remington'}
            onClick={() => pickLayout('remington')}
            className={`rounded px-3 py-1.5 text-sm ${
              layout === 'remington' ? 'bg-teal text-on-strong' : 'desk-panel'
            }`}
          >
            {copy.remington}
          </button>
          <p className="basis-full text-sm text-ink-soft">{copy.hindiKeyboardHint}</p>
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
            label={copy.speedTargetField}
            value={custom.wpmTarget}
            min={10}
            max={80}
            onChange={(n) => setCustom((c) => ({ ...c, wpmTarget: n }))}
          />
          <NumField
            label={copy.errorLimitField}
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
        {durationMin} {copy.minutes.toLowerCase()} · {hindiExam ? copy.hindi : copy.english}
        {markingOf(preset) === 'ssc-net' || presetId === 'custom'
          ? ` · ${copy.errorLimitField.replace(' %', '')} ${presetId === 'custom' ? custom.maxErrorPct : maxErrorFor(preset, SCORE_CATEGORY)}%`
          : ''}
        {device === 'phone' ? ` · ${copy.phoneTag}` : ''}
      </p>

      <button
        type="button"
        onClick={() => setPhase('brief')}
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
        {!s.qualified && (
          <p className="mt-2 text-base font-medium leading-relaxed text-ink">
            {s.failReasons.join('. ')}
          </p>
        )}
        {!finishedPassage(mock.passage, mock.typed) && (
          <p className="mt-2 text-sm leading-relaxed text-ink">
            {(s.untypedCounted ? copy.untypedCounted : copy.untypedNotCounted).replace(
              '{min}',
              String(Math.round((s.speedSec ?? mock.durationSec) / 60)),
            )}
          </p>
        )}
        <p className="mt-2 text-xs text-pending">{s.formulaNote || copy.formulaExam}</p>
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
  // Free typing first; the limits apply when the field is left or Enter is pressed.
  const [draft, setDraft] = useState<string | null>(null)
  const commit = () => {
    if (draft == null) return
    const n = Number.parseInt(draft, 10)
    if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)))
    setDraft(null)
  }
  return (
    <label className="flex items-center justify-between gap-2 rounded-xl border border-edge bg-panel px-3 py-2 text-sm">
      <span className="text-ink-soft">
        {label}{' '}
        <span className="text-xs">
          ({min}–{max})
        </span>
      </span>
      <input
        type="number"
        min={min}
        max={max}
        inputMode="numeric"
        value={draft ?? value}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit()
        }}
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
