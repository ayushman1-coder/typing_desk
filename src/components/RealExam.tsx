'use client'

import Link from 'next/link'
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
import { Confetti } from './Confetti'
import { ExamCompare } from './ExamCompare'
import { examPath, pageForPreset } from '../data/examPages'
import { ExamPageLinks } from './ExamPageBody'
import { ExamPicker } from './ExamPicker'
import { MinuteChart, detectFatigue } from './ProgressCharts'
import { ScorecardShare } from './ScorecardShare'
import { Sign, TrainScene } from './TrainScene'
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
  /** Called once when a mock is passed. */
  onCheer?: () => void
}

export function RealExam({ uiLang, onPhase, initial, onCheer }: Props) {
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
  const cardRef = useRef<HTMLElement>(null)
  const [passageOverflow, setPassageOverflow] = useState(false)
  const [confirmSubmit, setConfirmSubmit] = useState(false)

  const preset = getPreset(presetId)
  const rulesPage = pageForPreset(presetId)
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
      <ExamDone
        mock={mock}
        uiLang={uiLang}
        onAgain={() => setPhase('setup')}
        onCheer={onCheer}
      />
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
        className="fixed inset-0 z-[80] flex h-[100dvh] flex-col bg-desk text-ink"
        role="dialog"
        aria-modal="true"
        aria-labelledby="exam-brief-title"
      >
        <div className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col px-4 py-5 sm:px-6 sm:py-8">
          <div className="min-h-0 flex-1 overflow-y-auto">
            <p className="text-lg font-semibold text-ink-soft">
              {uiLang === 'hi' ? preset.nameHi : preset.name}
            </p>
            <h2 id="exam-brief-title" className="title mt-1 text-4xl text-ink">
              {copy.examBriefTitle}
            </h2>
            <p className="mt-3 text-lg text-ink-soft">{copy.examBriefLead}</p>
            <div className="desk-panel mt-6 px-5 py-5 sm:px-7">
              <h3 className="text-xl font-bold text-ink">{copy.markingScheme}</h3>
              <ul className="mt-3 list-disc space-y-2.5 pl-5 text-lg text-ink marker:text-brand">
                {lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
            {hindiExam && (
              <p className="mt-5 text-ink-soft">
                {copy.layout}:{' '}
                <span className="font-semibold text-ink">
                  {layout === 'remington' ? copy.remington : copy.inscript}
                </span>
                . {copy.hindiKeyboardHint}
              </p>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap gap-3 pt-5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="btn btn-plain"
            >
              {copy.examBriefBack}
            </button>
            <button
              type="button"
              onClick={start}
              className="btn btn-main"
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
      <div className="fixed inset-0 z-[80] flex h-[100dvh] flex-col bg-desk text-ink">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-2 bg-panel px-4 py-3 sm:px-6">
          <p data-exam-clock className="big-number text-4xl text-ink">
            {formatClock(left)}
          </p>
          <p className="order-last w-full truncate font-semibold text-ink-soft sm:order-none sm:w-auto">
            {uiLang === 'hi' ? preset.nameHi : preset.name}
          </p>
          <button type="button" onClick={() => setConfirmSubmit(true)} className="btn btn-main">
            {copy.submit}
          </button>
        </div>
        {confirmSubmit && (
          <div className="sun-block px-4 py-4 sm:px-6" role="dialog" aria-modal="true" aria-labelledby="submit-confirm-title">
            <p id="submit-confirm-title" className="text-lg font-semibold">
              {copy.submitConfirm}{' '}
              {!finishedPassage(passage, typed) &&
                copy.submitUnfinished.replace('{min}', String(durationMin))}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={finish}
                className="btn btn-main"
              >
                {copy.submitConfirmYes}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmSubmit(false)
                  boxRef.current?.focus({ preventScroll: true })
                }}
                className="btn btn-plain"
              >
                {copy.submitConfirmNo}
              </button>
            </div>
          </div>
        )}
        <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-3 overflow-y-auto px-4 pb-4 pt-3 sm:px-6">
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <p className="mb-1 shrink-0 text-base font-semibold text-ink">{copy.passage}</p>
            <div
              ref={passageRef}
              data-exam-passage
              className="min-h-0 flex-1 overflow-auto rounded-2xl bg-panel p-4 text-base leading-7 text-ink sm:text-[1.0625rem]"
              style={{ fontFamily: examFont }}
            >
              {passage}
            </div>
            {passageOverflow && (
              <p className="mt-1 shrink-0 text-base font-semibold text-brand">{copy.passageScroll}</p>
            )}
          </div>
          <div className="flex min-h-[38vh] flex-1 flex-col overflow-hidden">
            <p className="mb-1 shrink-0 text-base font-semibold text-ink">{copy.typeHere}</p>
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
              className="min-h-0 w-full flex-1 resize-none rounded-2xl border-2 border-edge bg-desk p-4 text-base leading-7 text-ink outline-none focus:border-brand sm:text-[1.0625rem]"
              style={{ fontFamily: examFont }}
            />
            {hindiExam && (
              <div className="mt-2 flex shrink-0 flex-wrap items-center gap-1.5">
                <span className="mr-1 text-base text-ink-soft">{copy.extraMarks}</span>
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
                    className="min-h-10 min-w-10 rounded-xl bg-panel px-2 text-lg font-semibold text-ink hover:bg-sun hover:text-night"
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

  const marking = markingOf(preset)
  return (
    <div className="space-y-8">
      {draft && (
        <div role="status" className="sun-block rounded-3xl px-5 py-4 sm:px-7">
          <p className="text-lg font-semibold">
            {copy.draftFound.replace(
              '{exam}',
              uiLang === 'hi' ? getPreset(draft.presetId).nameHi : getPreset(draft.presetId).name,
            )}
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" onClick={() => resumeDraft(draft)} className="btn btn-main">
              {copy.draftResume}
            </button>
            <button type="button" onClick={dropDraft} className="btn btn-plain">
              {copy.draftDrop}
            </button>
          </div>
        </div>
      )}
      <div className="grid items-start gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <ExamPicker
          value={presetId}
          onChange={(id) => {
            setPresetId(id)
            // On a phone the card with the Start button is above the list.
            if (window.innerWidth < 1024) {
              cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
          }}
          uiLang={uiLang}
        />

        <section
          ref={cardRef}
          className="sun-block order-first scroll-mt-4 rounded-[2rem] p-6 sm:p-8 lg:sticky lg:top-6 lg:order-none"
        >
          <h2 className="title text-3xl">{uiLang === 'hi' ? preset.nameHi : preset.name}</h2>
          <p className="mt-4 flex flex-wrap items-baseline gap-x-6 gap-y-1">
            <span className="flex items-baseline gap-1.5">
              <span className="big-number text-6xl">{durationMin}</span>
              <span className="font-semibold">{copy.minutes.toLowerCase()}</span>
            </span>
            {(marking === 'ssc-net' || marking === 'ssc-error' || presetId === 'custom') && (
              <span className="flex items-baseline gap-1.5">
                <span className="big-number text-6xl">
                  {presetId === 'custom' ? custom.maxErrorPct : maxErrorFor(preset, SCORE_CATEGORY)}%
                </span>
                <span className="font-semibold">
                  {copy.errorLimitField.replace(' %', '').toLowerCase()}
                </span>
              </span>
            )}
          </p>

          {preset.language === 'either' && (
            <div className="mt-5 flex flex-wrap gap-2">
              {(['english', 'hindi'] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  aria-pressed={language === l}
                  onClick={() => setChosenLanguage(l)}
                  className="chip"
                >
                  {l === 'english' ? copy.english : copy.hindi}
                </button>
              ))}
            </div>
          )}

          {language === 'hindi' && (
            <div className="mt-5">
              <p className="font-semibold">{copy.layout}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={layout === 'inscript'}
                  onClick={() => pickLayout('inscript')}
                  className="chip"
                >
                  {copy.inscript}
                </button>
                <button
                  type="button"
                  aria-pressed={layout === 'remington'}
                  onClick={() => pickLayout('remington')}
                  className="chip"
                >
                  {copy.remington}
                </button>
              </div>
              <p className="mt-2 text-base">{copy.hindiKeyboardHint}</p>
            </div>
          )}

          {presetId === 'custom' && (
            <div className="mt-5 grid gap-2.5">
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

          <p className="mt-5 font-semibold">
            {preset.backspaceCurrentWord
              ? uiLang === 'hi'
                ? 'बैकस्पेस केवल उसी शब्द में चलता है जिसे अभी टाइप किया जा रहा है। स्पेस के बाद वह शब्द अंतिम है।'
                : 'Backspace works only inside the word being typed. After Space, that word is final.'
              : backspaceAllowed
                ? copy.backspace
                : copy.noBackspaceFinal}
          </p>
          <button
            type="button"
            onClick={() => setPhase('brief')}
            className="btn btn-main mt-5 w-full text-lg"
          >
            {copy.startExam}
          </button>
        </section>
      </div>

      <div className="max-w-3xl space-y-2 text-base text-ink-soft">
        <p>
          {uiLang === 'hi' ? preset.bodyHi : preset.body}{' '}
          <a href={preset.noticeUrl} target="_blank" rel="noreferrer" className="link">
            {copy.checkNotice}
          </a>
          {rulesPage && (
            <>
              {' '}
              <Link href={examPath(rulesPage.slug, uiLang)} className="link">
                {uiLang === 'hi' ? 'नियम और अंकन समझें' : 'See the rules and marking'}
              </Link>
            </>
          )}
        </p>
        <p>
          {uiLang === 'hi'
            ? 'ये नमूना अभ्यास पत्र हैं। इन्हें सूचना या कोचिंग अनुच्छेद से नहीं लिया गया है। असली अनुच्छेद परीक्षा के दिन दिए जाते हैं।'
            : 'These are original sample papers for practice. They are not copied from a notice or a coaching passage. The real passage is given on the exam day.'}
        </p>
        <p>{copy.independent}</p>
      </div>
      <ExamPageLinks lang={uiLang} title={uiLang === 'hi' ? 'हर परीक्षा के नियम' : 'Rules for each exam'} />
    </div>
  )
}

function ExamDone({
  mock,
  uiLang,
  onAgain,
  onCheer,
}: {
  mock: ExamMock
  uiLang: UiLang
  onAgain: () => void
  onCheer?: () => void
}) {
  const copy = t(uiLang)
  const s = mock.score
  const preset = getPreset(mock.presetId)
  useEffect(() => {
    if (s.qualified) onCheer?.()
  }, [s.qualified, onCheer])
  return (
    <div className="space-y-10">
      {s.qualified && <Confetti />}
      <div>
        <TrainScene
          progress={s.qualified ? 0.86 : 0.35}
          height="h-[20rem]"
          className="rounded-[2rem]"
          sign={
            <Sign big stamp>
              {s.qualified ? copy.qualified : copy.notQualified}
            </Sign>
          }
        >
          <h1 className="title relative z-20 max-w-[14em] px-6 pt-6 text-2xl text-ink sm:px-9 sm:pt-8 sm:text-4xl">
            {uiLang === 'hi' ? preset.nameHi : mock.presetName}
          </h1>
        </TrainScene>
        <div className="mt-6 grid items-start gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          <div>
            <p className="flex items-end gap-3 text-ink">
              <span className="big-number text-[6rem] sm:text-[8rem]">{s.netWpm}</span>
              <span className="pb-2 text-xl font-bold leading-tight sm:pb-4">{copy.netWpm}</span>
            </p>
            {!s.qualified && s.failReasons.length > 0 && (
              <p className="mt-3 text-xl font-semibold leading-snug text-ink">
                {s.failReasons.join('. ')}
              </p>
            )}
            {!finishedPassage(mock.passage, mock.typed) && (
              <p className="mt-3 text-ink">
                {(s.untypedCounted ? copy.untypedCounted : copy.untypedNotCounted).replace(
                  '{min}',
                  String(Math.round((s.speedSec ?? mock.durationSec) / 60)),
                )}
              </p>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onAgain}
                className={`btn ${s.qualified ? 'btn-plain' : 'btn-main'}`}
              >
                {copy.again}
              </button>
              {s.qualified && <ScorecardShare mock={mock} lang={uiLang} />}
            </div>
          </div>
          <div className="desk-panel p-5 sm:p-7">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
              <Stat label={copy.grossWpm} value={String(s.grossWpm)} />
              <Stat label={copy.errorPct} value={`${Math.min(100, s.errorPercent)}%`} />
              <Stat label={copy.fullMistakes} value={String(s.fullMistakes)} />
              <Stat label={copy.halfMistakes} value={String(s.halfMistakes)} />
              <Stat label={copy.keyDep} value={String(s.keyDepressions)} />
              <Stat label={copy.kdHour} value={String(s.keyDepressionsPerHour)} />
              {s.marks != null && s.marksOutOf != null ? (
                <Stat
                  label={uiLang === 'hi' ? 'अंक' : 'Marks'}
                  value={`${s.marks} / ${s.marksOutOf}`}
                />
              ) : null}
              {s.correctWords != null ? (
                <Stat
                  label={uiLang === 'hi' ? 'सही शब्द' : 'Correct words'}
                  value={String(s.correctWords)}
                />
              ) : null}
            </dl>
            <p className="mt-5 border-t-2 border-edge pt-4 text-base text-ink-soft">
              {s.formulaNote || copy.formulaExam}
            </p>
          </div>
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
      <dt className="text-base text-ink-soft">{label}</dt>
      <dd className="big-number mt-1 text-3xl text-ink">{value}</dd>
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
    <label className="flex items-center justify-between gap-2 rounded-2xl bg-panel-muted px-4 py-2">
      <span className="font-semibold">
        {label}{' '}
        <span className="font-medium">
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
        className="w-20 rounded-xl bg-white px-2.5 py-1.5 text-right text-lg font-bold"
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
