import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { examCount, type ExamLang } from '../data/exams'
import { type TextMode } from '../data/texts'
import { buildFillText, buildStarterFill } from '../lib/fillText'
import { isLatinKey, typeHindiKey, type HindiLayoutId } from '../lib/hindiInput'
import { normalizeKey } from '../lib/keyLayout'
import { emptyRemington, type RemingtonState } from '../lib/remington'
import {
  emptyPerf,
  loadKeyStats,
  mergeKeyStats,
  saveKeyStats,
  subtractKeyStats,
  type KeyPerfMap,
} from '../lib/keyStats'
import {
  calcAccuracy,
  calcConsistency,
  calcNetWpm,
  calcRawWpm,
  charsMatch,
  coachingTip,
  countWordOutcomes,
  MIN_COUNTED_CHARS,
  MIN_COUNTED_MS,
  MIN_WEAK_KEY_HITS,
  topWeakKeys,
  type KeyErrorMap,
  type TestResult,
} from '../lib/stats'
import { maybeUnlockNextStage } from '../lib/keyProgress'
import { recordKeySnapshot } from '../lib/keySnapshots'
import { discardResult, loadHistory, personalBest, saveResult } from '../lib/storage'

export type Status = 'idle' | 'running' | 'paused' | 'finished'

export type Config = {
  textMode: TextMode
  /** Timed length in seconds. 0 means no countdown (learn). */
  duration: number
  lessonId: string
  punctuation: boolean
  boxWidth: number
  examLang: ExamLang
  /** Exam paragraph length in words (scales with time / user choice). */
  examWords: number
  chapterId: number
  levelId: number
  /** When false, ignore global key capture (Analysis, Guide). */
  captureKeys: boolean
  uiLang?: 'en' | 'hi'
  /** Override passage (mistake replay). */
  forceText?: string | null
  /** adaptive = Learn unlock; chapters/lessons = Practice. */
  practiceStyle?: 'chapters' | 'adaptive' | 'lessons'
  /** Learn: typed characters cannot be erased with Backspace. */
  noBackspace?: boolean
  /** Hindi passages: turn English-keyboard keys into this layout. */
  hindiLayout?: HindiLayoutId
  /** Called once per finished run, after it is saved. */
  onFinish?: (result: TestResult) => void
}

export type UnlockNotice = {
  stageId: number
  unlocked: string | null
  /** The first text box that uses the new key. Missing when the run has ended. */
  box?: number
}

/** After this idle gap, pause and ask for Enter to continue. */
const IDLE_PAUSE_MS = 10_000
/** Show a countdown before the pause. */
const IDLE_WARN_AFTER_MS = 5_000
/** Any gap longer than this is not added to the scoring clock. */
const GAP_CAP_MS = 1_500

function fillFrom(config: Config, random: boolean, passageIndex?: number) {
  if (config.forceText && config.forceText.trim()) {
    const text = config.forceText.trim()
    return {
      text,
      source: 'Drill',
      wordCount: text.split(/\s+/).filter(Boolean).length,
    }
  }
  const index =
    config.textMode === 'exam'
      ? (passageIndex ??
        (random ? Math.floor(Math.random() * examCount(config.examLang)) : 0))
      : undefined
  const shared = {
    textMode: config.textMode,
    lessonId: config.lessonId,
    punctuation: config.punctuation,
    boxWidth: config.boxWidth > 0 ? config.boxWidth : 640,
    targetLines: config.textMode === 'practice' ? 6 : 3,
    examLang: config.examLang,
    passageIndex: index,
    examWords: config.examWords,
    chapterId: config.chapterId,
    levelId: config.levelId,
    practiceStyle: config.practiceStyle ?? 'lessons',
  }
  if (!random && passageIndex == null) return buildStarterFill(shared)
  return buildFillText(shared)
}

export function useTypingTest(config: Config) {
  const [status, setStatus] = useState<Status>('idle')
  const [text, setText] = useState(() => fillFrom(config, false).text)
  const [source, setSource] = useState<string | undefined>(
    () => fillFrom(config, false).source,
  )
  const [focusKeys, setFocusKeys] = useState<string[]>(
    () => fillFrom(config, false).focusKeys ?? [],
  )
  const [wordCount, setWordCount] = useState(
    () => fillFrom(config, false).wordCount,
  )
  const [caret, setCaret] = useState(0)
  const [typed, setTyped] = useState('')
  const [elapsedMs, setElapsedMs] = useState(0)
  const [correctChars, setCorrectChars] = useState(0)
  const [incorrectChars, setIncorrectChars] = useState(0)
  const [correctWords, setCorrectWords] = useState(0)
  const [incorrectWords, setIncorrectWords] = useState(0)
  const [errors, setErrors] = useState<KeyErrorMap>({})
  const [sessionKeyStats, setSessionKeyStats] = useState<KeyPerfMap>({})
  const [wpmSamples, setWpmSamples] = useState<number[]>([])
  const [result, setResult] = useState<TestResult | null>(null)
  const [liveRaw, setLiveRaw] = useState(0)
  const [liveNet, setLiveNet] = useState(0)
  const [liveAcc, setLiveAcc] = useState(100)
  const [pressedKey, setPressedKey] = useState<string | null>(null)
  const [targetKey, setTargetKey] = useState<string | null>(null)
  const [burstCount, setBurstCount] = useState(0)
  const [idleSecLeft, setIdleSecLeft] = useState<number | null>(null)
  const [remainingSec, setRemainingSec] = useState<number | null>(null)
  const [composingText, setComposingText] = useState('')
  const [unlockNotice, setUnlockNotice] = useState<UnlockNotice | null>(null)
  /** After Esc, ignore typing until the box is focused again. */
  const [boxArmed, setBoxArmed] = useState(true)
  const boxArmedRef = useRef(true)

  const inputRef = useRef<HTMLTextAreaElement>(null)
  const startRef = useRef<number | null>(null)
  const correctRef = useRef(0)
  const incorrectRef = useRef(0)
  const typedRef = useRef('')
  const correctWordsRef = useRef(0)
  const incorrectWordsRef = useRef(0)
  /** Current-passage strokes so Backspace can unwind scores. */
  const strokesRef = useRef<{ expected: string; ok: boolean; strokeMs: number }[]>([])
  /** Physical keys currently held — OS auto-repeat must not advance the caret. */
  const heldKeysRef = useRef(new Set<string>())
  /** Char already applied from keydown, so a following input event is not double-counted. */
  const pendingKeyRef = useRef('')
  const errorsRef = useRef<KeyErrorMap>({})
  const sessionStatsRef = useRef<KeyPerfMap>({})
  const samplesRef = useRef<number[]>([])
  const caretRef = useRef(0)
  const statusRef = useRef<Status>('idle')
  const textRef = useRef(text)
  const statsSavedRef = useRef(false)
  /** All key stats persisted this run (across completed boxes) — used to undo on discard. */
  const savedDeltaRef = useRef<KeyPerfMap>({})
  const backspaceAtRef = useRef(0)
  const insertedRef = useRef('')
  const configRef = useRef(config)
  const lastStrokeAtRef = useRef<number | null>(null)
  const lastTickRef = useRef<number | null>(null)
  const scoredMsRef = useRef(0)
  const durationMsRef = useRef(0)
  const passageIndexRef = useRef(0)
  const pressClearRef = useRef<number | null>(null)
  const burstCountRef = useRef(0)
  const idleShownRef = useRef<number | null>(null)
  const remainShownRef = useRef<number | null>(null)
  const composingRef = useRef(false)
  const ignoreKeyUntilRef = useRef(0)
  /** Drop the leftover event from the key that finished a text box. */
  const dropFinishedStrokeRef = useRef(false)
  const finishedStrokeKeyRef = useRef('')
  const dropStrokeTimerRef = useRef<number | null>(null)
  /** Last live scores while a run is in progress, so Backspace-to-empty does not flash 0 / 100%. */
  const heldLiveRef = useRef<{ raw: number; net: number; acc: number } | null>(null)
  /** Half-struck Hindi signs (ि, reph) waiting for their consonant. */
  const hindiPendingRef = useRef<RemingtonState>(emptyRemington())
  /** Wall-clock ms already used on the exam timer before the current run/resume segment. */
  const examUsedMsRef = useRef(0)

  // Runs before the other effects, so they always see the current settings.
  useLayoutEffect(() => {
    configRef.current = config
  })

  const showIdle = (next: number | null) => {
    if (idleShownRef.current === next) return
    idleShownRef.current = next
    setIdleSecLeft(next)
  }

  const showRemaining = (next: number | null) => {
    if (remainShownRef.current === next) return
    remainShownRef.current = next
    setRemainingSec(next)
  }

  const syncTarget = (nextText: string, nextCaret: number) => {
    // Keep case and shifted glyphs so the on-screen keyboard can light Shift + key.
    const ch = nextText[nextCaret]
    setTargetKey(ch ?? null)
  }

  const flashPressed = (key: string) => {
    // Preserve case so Shift-needed presses still map via baseKey on the on-screen keyboard.
    setPressedKey(key)
    if (pressClearRef.current != null) window.clearTimeout(pressClearRef.current)
    pressClearRef.current = window.setTimeout(() => setPressedKey(null), 140)
  }

  const noteStroke = () => {
    const now = Date.now()
    const last = lastTickRef.current
    lastStrokeAtRef.current = now
    if (last == null) {
      lastTickRef.current = now
      scoredMsRef.current = Math.max(scoredMsRef.current, 400)
      return 400
    }
    const gap = Math.max(1, now - last)
    scoredMsRef.current += Math.min(gap, GAP_CAP_MS)
    lastTickRef.current = now
    return Math.min(2000, Math.max(40, gap))
  }

  const updateLive = (elapsed: number) => {
    const typedNow = correctRef.current + incorrectRef.current
    // Emptying the current box with Backspace must not wipe a run that is still open.
    if (
      typedNow === 0 &&
      statusRef.current === 'running' &&
      heldLiveRef.current
    ) {
      setLiveRaw(heldLiveRef.current.raw)
      setLiveNet(heldLiveRef.current.net)
      setLiveAcc(heldLiveRef.current.acc)
      setElapsedMs(elapsed)
      return
    }
    const raw = calcRawWpm(typedNow, elapsed)
    const net = calcNetWpm(correctRef.current, incorrectRef.current, elapsed)
    const acc = calcAccuracy(correctRef.current, incorrectRef.current)
    setLiveRaw(raw)
    setLiveNet(net)
    setLiveAcc(acc)
    setElapsedMs(elapsed)
    if (typedNow > 0) heldLiveRef.current = { raw, net, acc }
    samplesRef.current = [...samplesRef.current, net].slice(-40)
    setWpmSamples([...samplesRef.current])
  }

  const armDropFinishedStroke = (key: string) => {
    dropFinishedStrokeRef.current = true
    finishedStrokeKeyRef.current = key
    if (dropStrokeTimerRef.current != null) window.clearTimeout(dropStrokeTimerRef.current)
    dropStrokeTimerRef.current = window.setTimeout(() => {
      dropFinishedStrokeRef.current = false
      finishedStrokeKeyRef.current = ''
      dropStrokeTimerRef.current = null
    }, 120)
  }

  const clearDropFinishedStroke = () => {
    dropFinishedStrokeRef.current = false
    finishedStrokeKeyRef.current = ''
    if (dropStrokeTimerRef.current != null) {
      window.clearTimeout(dropStrokeTimerRef.current)
      dropStrokeTimerRef.current = null
    }
  }

  const shouldDropFinishedStroke = (ch: string) => {
    if (!dropFinishedStrokeRef.current) return false
    const finished = finishedStrokeKeyRef.current
    // Only the leftover event from the key that finished the box is dropped.
    if (!finished || ch === finished) {
      clearDropFinishedStroke()
      return true
    }
    return false
  }

  const recordKey = (expected: string, ok: boolean, strokeMs: number) => {
    const key = normalizeKey(expected)
    const cur = sessionStatsRef.current[key] ?? emptyPerf()
    const next = {
      correct: cur.correct + (ok ? 1 : 0),
      incorrect: cur.incorrect + (ok ? 0 : 1),
      correctMs: cur.correctMs + (ok ? strokeMs : 0),
      samples: ok ? [...cur.samples, strokeMs].slice(-80) : [...cur.samples],
      outcomes: [...cur.outcomes, ok ? 1 : 0].slice(-80),
    }
    sessionStatsRef.current = { ...sessionStatsRef.current, [key]: next }
    setSessionKeyStats(sessionStatsRef.current)

    if (!ok) {
      errorsRef.current = {
        ...errorsRef.current,
        [key]: (errorsRef.current[key] ?? 0) + 1,
      }
      setErrors({ ...errorsRef.current })
    }
  }

  const unrecordKey = (expected: string, ok: boolean, strokeMs: number) => {
    const key = normalizeKey(expected)
    const cur = sessionStatsRef.current[key]
    if (!cur) return
    const next = {
      correct: Math.max(0, cur.correct - (ok ? 1 : 0)),
      incorrect: Math.max(0, cur.incorrect - (ok ? 0 : 1)),
      correctMs: Math.max(0, cur.correctMs - (ok ? strokeMs : 0)),
      samples: ok ? cur.samples.slice(0, -1) : cur.samples,
      outcomes: cur.outcomes.slice(0, -1),
    }
    if (next.correct + next.incorrect === 0) {
      const rest = { ...sessionStatsRef.current }
      delete rest[key]
      sessionStatsRef.current = rest
    } else {
      sessionStatsRef.current = { ...sessionStatsRef.current, [key]: next }
    }
    setSessionKeyStats(sessionStatsRef.current)
    if (!ok) {
      const misses = (errorsRef.current[key] ?? 1) - 1
      const nextErrors = { ...errorsRef.current }
      if (misses <= 0) delete nextErrors[key]
      else nextErrors[key] = misses
      errorsRef.current = nextErrors
      setErrors(nextErrors)
    }
  }

  const persistSessionStats = () => {
    const merged = mergeKeyStats(loadKeyStats(), sessionStatsRef.current)
    saveKeyStats(merged)
  }

  const finish = (reason: TestResult['endedReason'] = 'manual') => {
    if (
      statusRef.current === 'finished' ||
      statusRef.current === 'idle'
    ) {
      return
    }
    if (correctRef.current + incorrectRef.current === 0) return

    const elapsed = Math.max(scoredMsRef.current, 1)
    const correct = correctRef.current
    const incorrect = incorrectRef.current
    const rawWpm = calcRawWpm(correct + incorrect, elapsed)
    const netWpm = calcNetWpm(correct, incorrect, elapsed)
    const accuracy = calcAccuracy(correct, incorrect)
    const weakKeys = topWeakKeys(errorsRef.current).filter((item) => {
      const perf = sessionStatsRef.current[item.key]
      return !!perf && perf.correct + perf.incorrect >= MIN_WEAK_KEY_HITS
    })
    const consistency = calcConsistency(samplesRef.current)
    const priorBest = personalBest(loadHistory())
    const cfg = configRef.current
    const liveWords = countWordOutcomes(textRef.current, typedRef.current)
    const totalCorrectWords = correctWordsRef.current + liveWords.correctWords
    const totalIncorrectWords = incorrectWordsRef.current + liveWords.incorrectWords
    setCorrectWords(totalCorrectWords)
    setIncorrectWords(totalIncorrectWords)
    const mistypedWords = liveWords.mistypedWords.slice(0, 40)

    const practiceStyle = cfg.practiceStyle ?? 'adaptive'
    const modeLabel =
      cfg.textMode === 'learn'
        ? `learn:${cfg.lessonId}`
        : cfg.textMode === 'exam'
          ? `exam:${cfg.examLang}:${Math.max(1, Math.round(cfg.duration / 60))}m:${cfg.examWords}w`
          : cfg.textMode === 'practice'
            ? practiceStyle === 'adaptive'
              ? `learn:adaptive`
              : practiceStyle === 'lessons'
                ? `practice:mix:${cfg.lessonId}`
                : `practice:ch${cfg.chapterId}:L${cfg.levelId}`
            : `${cfg.textMode}${cfg.punctuation ? '+punct' : ''}`

    const next: TestResult = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      at: Date.now(),
      mode: modeLabel,
      durationSec: Math.max(1, Math.round(elapsed / 1000)),
      rawWpm,
      netWpm,
      accuracy,
      correctChars: correct,
      incorrectChars: incorrect,
      totalChars: correct + incorrect,
      correctWords: totalCorrectWords,
      incorrectWords: totalIncorrectWords,
      consistency,
      weakKeys,
      mistypedWords,
      tip: coachingTip(netWpm, accuracy, weakKeys, priorBest, cfg.uiLang ?? 'en'),
      endedReason: reason,
      counted: true,
      language:
        cfg.textMode === 'exam' && cfg.examLang === 'hindi' ? 'hindi' : 'english',
    }

    const counted =
      elapsed >= MIN_COUNTED_MS || correct + incorrect >= MIN_COUNTED_CHARS
    if (!counted) {
      next.counted = false
      next.endedReason = 'short'
      next.tip =
        cfg.uiLang === 'hi'
          ? 'यह रन गिनने के लिए बहुत छोटा है। कम से कम 15 सेकंड या 50 अक्षर टाइप करें।'
          : 'This run is too short to count. Type for at least 15 seconds or 50 characters.'
      if (statsSavedRef.current) {
        saveKeyStats(subtractKeyStats(loadKeyStats(), savedDeltaRef.current))
      }
      statsSavedRef.current = false
      savedDeltaRef.current = {}
      sessionStatsRef.current = {}
      setSessionKeyStats({})
      setResult(next)
      setStatus('finished')
      statusRef.current = 'finished'
      setElapsedMs(elapsed)
      setLiveRaw(rawWpm)
      setLiveNet(netWpm)
      setLiveAcc(accuracy)
      setWpmSamples([...samplesRef.current])
      setErrors({ ...errorsRef.current })
      setTargetKey(null)
      showIdle(null)
      setComposingText('')
      return
    }

    persistSessionStats()
    savedDeltaRef.current = mergeKeyStats(
      savedDeltaRef.current,
      sessionStatsRef.current,
    )
    statsSavedRef.current = true
    const merged = loadKeyStats()
    recordKeySnapshot(merged)
    if (cfg.textMode === 'practice' && (cfg.practiceStyle ?? 'adaptive') === 'adaptive') {
      const unlock = maybeUnlockNextStage(merged)
      setUnlockNotice(unlock.unlocked ? unlock : { stageId: unlock.stageId, unlocked: null })
    } else {
      setUnlockNotice(null)
    }
    setResult(next)
    setStatus('finished')
    statusRef.current = 'finished'
    setElapsedMs(elapsed)
    setLiveRaw(rawWpm)
    setLiveNet(netWpm)
    setLiveAcc(accuracy)
    setWpmSamples([...samplesRef.current])
    setErrors({ ...errorsRef.current })
    setTargetKey(null)
    showIdle(null)
    if (reason === 'timer') showRemaining(0)
    setComposingText('')
    saveResult(next)
    cfg.onFinish?.(next)
  }

  const applyBuilt = (built: {
    text: string
    source?: string
    wordCount: number
    focusKeys?: string[]
  }) => {
    setText(built.text)
    textRef.current = built.text
    setSource(built.source)
    setFocusKeys(built.focusKeys ?? [])
    setWordCount(built.wordCount)
    setCaret(0)
    caretRef.current = 0
    setTyped('')
    typedRef.current = ''
    strokesRef.current = []
    hindiPendingRef.current = emptyRemington()
    syncTarget(built.text, 0)
  }

  const bankFinishedWords = () => {
    const words = countWordOutcomes(textRef.current, typedRef.current)
    correctWordsRef.current += words.correctWords
    incorrectWordsRef.current += words.incorrectWords
    setCorrectWords(correctWordsRef.current)
    setIncorrectWords(incorrectWordsRef.current)
  }

  const refreshBurst = () => {
    bankFinishedWords()
    const cfg = configRef.current
    if (
      cfg.textMode === 'practice' &&
      (cfg.practiceStyle ?? '') === 'adaptive'
    ) {
      // Persist this completed box so unlock progress updates after each fill.
      persistSessionStats()
      savedDeltaRef.current = mergeKeyStats(
        savedDeltaRef.current,
        sessionStatsRef.current,
      )
      statsSavedRef.current = true
      sessionStatsRef.current = {}
      setSessionKeyStats({})
      const unlockedStats = loadKeyStats()
      const unlock = maybeUnlockNextStage(unlockedStats)
      if (unlock.unlocked) {
        setUnlockNotice({ ...unlock, box: burstCountRef.current + 1 })
        recordKeySnapshot(unlockedStats)
      }
    }
    if (cfg.textMode === 'exam') {
      passageIndexRef.current += 1
      const built = fillFrom(cfg, true, passageIndexRef.current)
      burstCountRef.current += 1
      setBurstCount(burstCountRef.current)
      applyBuilt(built)
      return
    }
    const built = fillFrom(cfg, true)
    burstCountRef.current += 1
    setBurstCount(burstCountRef.current)
    applyBuilt(built)
  }

  const applyChar = (inputChar: string) => {
    if (statusRef.current === 'finished' || statusRef.current === 'paused') return
    if (!inputChar) return
    if (shouldDropFinishedStroke(inputChar)) return
    const expected = textRef.current[caretRef.current]
    if (inputChar !== '\n') flashPressed(inputChar)
    startIfNeeded()
    if (expected == null) return

    const strokeMs = noteStroke()
    showIdle(null)

    const ok = charsMatch(inputChar, expected)
    const learnStrict = configRef.current.textMode === 'learn'

    // Learn: wrong key counts as a miss and does not move the caret.
    if (learnStrict && !ok) {
      incorrectRef.current += 1
      setIncorrectChars(incorrectRef.current)
      recordKey(expected, false, strokeMs)
      updateLive(Math.max(scoredMsRef.current, 1))
      syncTarget(textRef.current, caretRef.current)
      return
    }

    const nextTyped = typedRef.current + inputChar
    typedRef.current = nextTyped
    setTyped(nextTyped)
    if (ok) {
      correctRef.current += 1
      setCorrectChars(correctRef.current)
    } else {
      incorrectRef.current += 1
      setIncorrectChars(incorrectRef.current)
    }
    recordKey(expected, ok, strokeMs)
    strokesRef.current.push({ expected, ok, strokeMs })
    updateLive(Math.max(scoredMsRef.current, 1))

    const nextCaret = caretRef.current + 1
    caretRef.current = nextCaret
    setCaret(nextCaret)

    const liveWords = countWordOutcomes(textRef.current, nextTyped)
    setCorrectWords(correctWordsRef.current + liveWords.correctWords)
    setIncorrectWords(incorrectWordsRef.current + liveWords.incorrectWords)

    if (nextCaret >= textRef.current.length) {
      const finishedKey = inputChar
      refreshBurst()
      armDropFinishedStroke(finishedKey)
      return
    }
    syncTarget(textRef.current, nextCaret)
  }

  const reset = () => {
    passageIndexRef.current =
      configRef.current.textMode === 'exam'
        ? Math.floor(Math.random() * examCount(configRef.current.examLang))
        : 0
    const built = fillFrom(
      configRef.current,
      true,
      configRef.current.textMode === 'exam' ? passageIndexRef.current : undefined,
    )
    applyBuilt(built)
    setElapsedMs(0)
    setCorrectChars(0)
    setIncorrectChars(0)
    setCorrectWords(0)
    setIncorrectWords(0)
    setErrors({})
    typedRef.current = ''
    strokesRef.current = []
    pendingKeyRef.current = ''
    correctWordsRef.current = 0
    incorrectWordsRef.current = 0
    setSessionKeyStats({})
    setWpmSamples([])
    setResult(null)
    setLiveRaw(0)
    setLiveNet(0)
    setLiveAcc(100)
    setStatus('idle')
    statusRef.current = 'idle'
    startRef.current = null
    correctRef.current = 0
    incorrectRef.current = 0
    errorsRef.current = {}
    sessionStatsRef.current = {}
    samplesRef.current = []
    lastStrokeAtRef.current = null
    lastTickRef.current = null
    scoredMsRef.current = 0
    durationMsRef.current = 0
    examUsedMsRef.current = 0
    burstCountRef.current = 0
    setBurstCount(0)
    setPressedKey(null)
    showIdle(null)
    showRemaining(null)
    setComposingText('')
    statsSavedRef.current = false
    savedDeltaRef.current = {}
    insertedRef.current = ''
    heldKeysRef.current.clear()
    setUnlockNotice(null)
    boxArmedRef.current = true
    setBoxArmed(true)
    heldLiveRef.current = null
    clearDropFinishedStroke()
    if (inputRef.current) inputRef.current.value = ''
  }

  const discardRun = () => {
    if (result) discardResult(result.id)
    if (statsSavedRef.current) {
      saveKeyStats(subtractKeyStats(loadKeyStats(), savedDeltaRef.current))
      statsSavedRef.current = false
      savedDeltaRef.current = {}
    }
    setResult(null)
    reset()
  }

  const resetForConfig = useEffectEvent(reset)
  useEffect(() => {
    resetForConfig()
  }, [
    config.textMode,
    config.lessonId,
    config.punctuation,
    config.examLang,
    config.examWords,
    config.duration,
    config.chapterId,
    config.levelId,
    config.forceText,
    config.practiceStyle,
    config.hindiLayout,
  ])

  const pause = () => {
    if (statusRef.current !== 'running') return
    const started = startRef.current
    if (started != null) {
      examUsedMsRef.current += Math.max(0, Date.now() - started)
    }
    statusRef.current = 'paused'
    setStatus('paused')
    startRef.current = null
    lastTickRef.current = null
    showIdle(null)
  }

  const onTick = useEffectEvent(() => {
    const started = startRef.current
    if (!started || statusRef.current !== 'running') return
    const nowTick = Date.now()
    const durationMs = durationMsRef.current
    if (durationMs > 0) {
      const used = examUsedMsRef.current + (nowTick - started)
      if (used >= durationMs) {
        finish('timer')
        return
      }
      showRemaining(Math.max(0, Math.ceil((durationMs - used) / 1000)))
    }
    const idleMs = nowTick - (lastStrokeAtRef.current ?? started)
    if (idleMs >= IDLE_PAUSE_MS) pause()
    else if (idleMs >= IDLE_WARN_AFTER_MS) {
      showIdle(Math.ceil((IDLE_PAUSE_MS - idleMs) / 1000))
    } else showIdle(null)
  })

  useEffect(() => {
    if (status !== 'running') return
    const id = window.setInterval(onTick, 100)
    return () => window.clearInterval(id)
  }, [status])

  const resume = () => {
    if (statusRef.current !== 'paused') return
    const now = Date.now()
    statusRef.current = 'running'
    setStatus('running')
    startRef.current = now
    lastStrokeAtRef.current = now
    lastTickRef.current = null
    showIdle(null)
    if (durationMsRef.current > 0) {
      showRemaining(
        Math.max(0, Math.ceil((durationMsRef.current - examUsedMsRef.current) / 1000)),
      )
    }
  }

  const startIfNeeded = () => {
    if (statusRef.current === 'paused') return
    if (statusRef.current !== 'idle') return
    statusRef.current = 'running'
    setStatus('running')
    const now = Date.now()
    startRef.current = now
    lastStrokeAtRef.current = now
    lastTickRef.current = null
    scoredMsRef.current = 0
    examUsedMsRef.current = 0
    durationMsRef.current = Math.max(0, configRef.current.duration) * 1000
    showIdle(null)
    if (durationMsRef.current > 0) {
      showRemaining(Math.ceil(durationMsRef.current / 1000))
    }
  }

  const undoChar = () => {
    if (statusRef.current === 'finished') return
    if (statusRef.current === 'running') noteStroke()
    showIdle(null)
    if (caretRef.current === 0) return
    const stroke = strokesRef.current.pop()
    if (stroke) {
      if (stroke.ok) {
        correctRef.current = Math.max(0, correctRef.current - 1)
        setCorrectChars(correctRef.current)
      } else {
        incorrectRef.current = Math.max(0, incorrectRef.current - 1)
        setIncorrectChars(incorrectRef.current)
      }
      unrecordKey(stroke.expected, stroke.ok, stroke.strokeMs)
      updateLive(Math.max(scoredMsRef.current, 1))
    }
    const nextCaret = caretRef.current - 1
    caretRef.current = nextCaret
    setCaret(nextCaret)
    const nextTyped = typedRef.current.slice(0, -1)
    typedRef.current = nextTyped
    setTyped(nextTyped)
    const liveWords = countWordOutcomes(textRef.current, nextTyped)
    setCorrectWords(correctWordsRef.current + liveWords.correctWords)
    setIncorrectWords(incorrectWordsRef.current + liveWords.incorrectWords)
    syncTarget(textRef.current, nextCaret)
  }

  /**
   * Hindi passages: one English-keyboard key becomes a key of the chosen layout.
   * Remington can rewrite the last sign (भ् + ा = भ), so the change is replayed
   * as undo + type and the scores follow.
   */
  const applyHindiKey = (key: string, shift: boolean, layout: HindiLayoutId) => {
    if (statusRef.current === 'finished' || statusRef.current === 'paused') return
    const expected = textRef.current[caretRef.current] ?? ''
    if (key === expected && !/[\u0900-\u097F]/.test(expected)) {
      hindiPendingRef.current = emptyRemington()
      applyChar(key)
      return
    }
    const before = typedRef.current
    const next = typeHindiKey(layout, { ...hindiPendingRef.current, text: before }, key, shift)
    hindiPendingRef.current = next
    if (next.text === before) return
    let same = 0
    while (same < before.length && before[same] === next.text[same]) same += 1
    for (let i = before.length; i > same; i--) undoChar()
    for (const ch of next.text.slice(same)) applyChar(ch)
  }

  /** True when the key was used up as a Hindi key. */
  const takeHindiKey = (e: KeyboardEvent) => {
    const cfg = configRef.current
    if (!cfg.hindiLayout || cfg.textMode !== 'exam' || cfg.examLang === 'english') return false
    if (!isLatinKey(e.key)) return false
    // In mixed passages the English words are typed as they are.
    const expected = textRef.current[caretRef.current] ?? ''
    const latinWord = /[A-Za-z]/.test(expected)
    if (latinWord) return false
    e.preventDefault()
    applyHindiKey(e.key, e.shiftKey, cfg.hindiLayout)
    return true
  }

  const armBox = () => {
    boxArmedRef.current = true
    setBoxArmed(true)
    inputRef.current?.focus({ preventScroll: true })
  }

  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (!configRef.current.captureKeys) return
    if (Date.now() < ignoreKeyUntilRef.current) return
    if (e.isComposing || composingRef.current) return
    // Ctrl+R, Ctrl+C, Cmd+C … belong to the browser. AltGr still types characters.
    if ((e.ctrlKey || e.metaKey || e.altKey) && !e.getModifierState('AltGraph')) return

    const target = e.target as HTMLElement | null
    const inOtherField =
      target != null &&
      target !== inputRef.current &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable === true)
    if (inOtherField) return

    // A button or link reached with Tab keeps Enter and Space. After a mouse
    // click the control is not :focus-visible, so typing can start straight away.
    if (
      (e.key === 'Enter' || e.key === ' ') &&
      target?.closest('button, a[href], summary, [role="button"]')?.matches(':focus-visible')
    ) {
      return
    }

    if (e.key === 'Escape') {
      // A dialog or the full-screen view owns Escape. Closing it must not also stop the box.
      if (document.querySelector('[role="dialog"][aria-modal="true"], [data-focus-mode]')) return
      e.preventDefault()
      boxArmedRef.current = false
      setBoxArmed(false)
      inputRef.current?.blur()
      return
    }

    if (!boxArmedRef.current) return

    const strokeKey =
      e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter'
    const holdId = e.code || e.key
    // One physical press → one character. Holding a key must not keep racing the caret.
    if (strokeKey && (e.repeat || heldKeysRef.current.has(holdId))) {
      e.preventDefault()
      return
    }
    if (strokeKey) heldKeysRef.current.add(holdId)

    if (statusRef.current === 'paused') {
      if (e.key === 'Enter') {
        e.preventDefault()
        resume()
      }
      return
    }

    if (statusRef.current === 'finished') {
      if (e.key === 'Enter') {
        e.preventDefault()
        reset()
      }
      return
    }

    if (e.key === 'Backspace') {
      e.preventDefault()
      backspaceAtRef.current = Date.now()
      if (configRef.current.noBackspace) return
      if (hindiPendingRef.current.pendingI || hindiPendingRef.current.pendingReph) {
        hindiPendingRef.current = emptyRemington()
        return
      }
      undoChar()
      return
    }

    if (e.key === 'Enter') {
      e.preventDefault()
      if (textRef.current[caretRef.current] === '\n') applyChar('\n')
      return
    }

    if (e.key.length !== 1) return
    const inBox = e.target === inputRef.current
    if (!takeHindiKey(e)) {
      // Textarea keystrokes arrive again as beforeinput/input. Apply here only
      // when focus is elsewhere, so desktop still types without a click.
      if (inBox) return
      e.preventDefault()
      applyChar(e.key)
    }
    if (!inBox) inputRef.current?.focus({ preventScroll: true })
  })

  const onKeyUp = useEffectEvent((e: KeyboardEvent) => {
    heldKeysRef.current.delete(e.code || e.key)
    if (dropFinishedStrokeRef.current && e.key === finishedStrokeKeyRef.current) {
      // Keep a short window so a late input event from this same key is still dropped.
      if (dropStrokeTimerRef.current != null) window.clearTimeout(dropStrokeTimerRef.current)
      dropStrokeTimerRef.current = window.setTimeout(() => {
        dropFinishedStrokeRef.current = false
        finishedStrokeKeyRef.current = ''
        dropStrokeTimerRef.current = null
      }, 40)
    }
  })

  useEffect(() => {
    const down = (e: KeyboardEvent) => onKeyDown(e)
    const up = (e: KeyboardEvent) => onKeyUp(e)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    const clearHeld = () => heldKeysRef.current.clear()
    window.addEventListener('blur', clearHeld)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clearHeld)
    }
  }, [])

  const onCompositionStart = useEffectEvent((e: Event) => {
    if (e.target === inputRef.current) composingRef.current = true
  })
  const onCompositionUpdate = useEffectEvent((e: CompositionEvent) => {
    if (e.target === inputRef.current) setComposingText(e.data || '')
  })
  const onCompositionEnd = useEffectEvent((e: CompositionEvent) => {
    const el = inputRef.current
    if (!el || e.target !== el) return
    composingRef.current = false
    ignoreKeyUntilRef.current = Date.now() + 80
    setComposingText('')
    el.value = ''
    const data = e.data || ''
    if (!data || !configRef.current.captureKeys) return
    insertedRef.current = data
    for (let i = 0; i < data.length; i++) applyChar(data[i])
  })
  const onBeforeInput = useEffectEvent((e: InputEvent) => {
    if (e.target !== inputRef.current || !configRef.current.captureKeys) return
    if (!boxArmedRef.current) {
      e.preventDefault()
      return
    }
    if (e.inputType === 'insertCompositionText') return
    if (e.inputType === 'deleteContentBackward') {
      e.preventDefault()
      if (configRef.current.noBackspace) return
      if (Date.now() - backspaceAtRef.current < 40) return
      backspaceAtRef.current = Date.now()
      undoChar()
      return
    }
    if (e.inputType !== 'insertText' && e.inputType !== 'insertReplacementText') return
    const data = e.data || ''
    if (!data || composingRef.current) return
    e.preventDefault()
    insertedRef.current = data
    for (let i = 0; i < data.length; i++) applyChar(data[i])
  })
  const onInput = useEffectEvent((e: Event) => {
    const el = inputRef.current
    if (!el || e.target !== el || composingRef.current) return
    const value = el.value
    el.value = ''
    if (!configRef.current.captureKeys) return
    const inserted = insertedRef.current
    insertedRef.current = ''
    if (!value) return
    if (inserted && (value === inserted || value.endsWith(inserted))) return
    if (Date.now() < ignoreKeyUntilRef.current) return
    for (let i = 0; i < value.length; i++) applyChar(value[i])
  })

  // Listen on the document, not on the textarea: the box is replaced when the
  // view changes (full screen, Live practice) and its own listeners would be lost.
  useEffect(() => {
    const start = (e: Event) => onCompositionStart(e)
    const update = (e: CompositionEvent) => onCompositionUpdate(e)
    const end = (e: CompositionEvent) => onCompositionEnd(e)
    const before = (e: InputEvent) => onBeforeInput(e)
    const input = (e: Event) => onInput(e)
    document.addEventListener('compositionstart', start)
    document.addEventListener('compositionupdate', update)
    document.addEventListener('compositionend', end)
    document.addEventListener('beforeinput', before)
    document.addEventListener('input', input)
    return () => {
      document.removeEventListener('compositionstart', start)
      document.removeEventListener('compositionupdate', update)
      document.removeEventListener('compositionend', end)
      document.removeEventListener('beforeinput', before)
      document.removeEventListener('input', input)
    }
  }, [])

  // Leaving the page midway keeps a run that is long enough to count.
  const saveOnLeave = useEffectEvent(() => {
    if (statusRef.current !== 'running' && statusRef.current !== 'paused') return
    const chars = correctRef.current + incorrectRef.current
    if (scoredMsRef.current >= MIN_COUNTED_MS || chars >= MIN_COUNTED_CHARS) finish('manual')
  })
  useEffect(() => {
    const leave = () => saveOnLeave()
    window.addEventListener('pagehide', leave)
    return () => {
      window.removeEventListener('pagehide', leave)
      leave()
    }
  }, [])

  useEffect(() => {
    return () => {
      if (pressClearRef.current != null) window.clearTimeout(pressClearRef.current)
      if (dropStrokeTimerRef.current != null) window.clearTimeout(dropStrokeTimerRef.current)
    }
  }, [])

  return {
    status,
    text,
    source,
    focusKeys,
    wordCount,
    caret,
    typed,
    elapsedMs,
    remainingSec,
    correctChars,
    incorrectChars,
    correctWords,
    incorrectWords,
    errors,
    sessionKeyStats,
    wpmSamples,
    result,
    liveRaw,
    liveNet,
    liveAcc,
    pressedKey,
    targetKey,
    burstCount,
    idleSecLeft,
    idleLimitSec: IDLE_PAUSE_MS / 1000,
    composingText,
    unlockNotice,
    boxArmed,
    armBox,
    inputRef,
    reset,
    finish: () => finish('manual'),
    discardRun,
    resume,
  }
}
