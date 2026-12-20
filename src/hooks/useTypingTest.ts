import { useCallback, useEffect, useRef, useState } from 'react'
import { examCount, type ExamLang } from '../data/exams'
import { type TextMode } from '../data/texts'
import { buildFillText, buildStarterFill } from '../lib/fillText'
import { normalizeKey } from '../lib/keyLayout'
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
}

export type UnlockNotice = {
  stageId: number
  unlocked: string | null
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
  const timerRef = useRef<number | null>(null)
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
  const finishRef = useRef<(reason?: TestResult['endedReason']) => void>(() => {})
  const applyCharRef = useRef<(ch: string) => void>(() => {})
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
  const imeModeRef = useRef(false)
  /** Wall-clock ms already used on the exam timer before the current run/resume segment. */
  const examUsedMsRef = useRef(0)
  const pauseRef = useRef<(reason?: 'idle') => void>(() => {})
  const resumeRef = useRef<() => void>(() => {})

  configRef.current = config
  textRef.current = text
  imeModeRef.current =
    config.textMode === 'exam' && config.examLang !== 'english'

  const clearTimer = () => {
    if (timerRef.current != null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
  }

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
    // Keep case and shifted glyphs so FingerMap can light Shift + key.
    const ch = nextText[nextCaret]
    setTargetKey(ch ?? null)
  }

  const flashPressed = (key: string) => {
    // Preserve case so Shift-needed presses still map via baseKey in FingerMap.
    setPressedKey(key)
    if (pressClearRef.current != null) window.clearTimeout(pressClearRef.current)
    pressClearRef.current = window.setTimeout(() => setPressedKey(null), 140)
  }

  const noteStroke = (now: number) => {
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

  const finish = useCallback((reason: TestResult['endedReason'] = 'manual') => {
    if (
      statusRef.current === 'finished' ||
      statusRef.current === 'idle'
    ) {
      return
    }
    if (correctRef.current + incorrectRef.current === 0) return

    clearTimer()
    const started = startRef.current ?? Date.now()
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
  }, [])

  finishRef.current = finish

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
        setUnlockNotice(unlock)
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

    const now = Date.now()
    const strokeMs = noteStroke(now)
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

  applyCharRef.current = applyChar

  const reset = useCallback(() => {
    clearTimer()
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
  }, [])

  const discardRun = useCallback(() => {
    if (result) discardResult(result.id)
    if (statsSavedRef.current) {
      saveKeyStats(subtractKeyStats(loadKeyStats(), savedDeltaRef.current))
      statsSavedRef.current = false
      savedDeltaRef.current = {}
    }
    setResult(null)
    reset()
  }, [result, reset])

  useEffect(() => {
    reset()
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    reset,
  ])

  const armTicker = () => {
    clearTimer()
    timerRef.current = window.setInterval(() => {
      const started = startRef.current
      if (!started || statusRef.current !== 'running') return
      const nowTick = Date.now()
      const segmentMs = nowTick - started
      const durationMs = durationMsRef.current
      if (durationMs > 0) {
        const used = examUsedMsRef.current + segmentMs
        if (used >= durationMs) {
          finishRef.current('timer')
          return
        }
        showRemaining(Math.max(0, Math.ceil((durationMs - used) / 1000)))
      }
      const last = lastStrokeAtRef.current ?? started
      const idleMs = nowTick - last
      if (idleMs >= IDLE_PAUSE_MS) {
        showIdle(0)
        pauseRef.current('idle')
        return
      }
      if (idleMs >= IDLE_WARN_AFTER_MS) {
        showIdle(Math.ceil((IDLE_PAUSE_MS - idleMs) / 1000))
      } else {
        showIdle(null)
      }
    }, 100)
  }

  const pause = useCallback((_reason: 'idle' = 'idle') => {
    if (statusRef.current !== 'running') return
    const started = startRef.current
    if (started != null) {
      examUsedMsRef.current += Math.max(0, Date.now() - started)
    }
    clearTimer()
    statusRef.current = 'paused'
    setStatus('paused')
    startRef.current = null
    lastTickRef.current = null
    showIdle(null)
  }, [])

  pauseRef.current = pause

  const resume = useCallback(() => {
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
    armTicker()
  }, [])

  resumeRef.current = resume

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
    armTicker()
  }

  const undoChar = () => {
    if (statusRef.current === 'finished') return
    if (statusRef.current === 'running') noteStroke(Date.now())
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

  const armBox = useCallback(() => {
    boxArmedRef.current = true
    setBoxArmed(true)
    inputRef.current?.focus({ preventScroll: true })
  }, [])

  const onKeyDown = useCallback((e: KeyboardEvent) => {
    if (!configRef.current.captureKeys) return
    if (Date.now() < ignoreKeyUntilRef.current) return
    if (e.isComposing || composingRef.current) return

    const target = e.target as HTMLElement | null
    const inOtherField =
      target != null &&
      target !== inputRef.current &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable === true)
    if (inOtherField) return

    if (e.key === 'Escape') {
      // A dialog (How it works) owns Escape. Closing it must not also stop the box.
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return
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
        resumeRef.current()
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
      undoChar()
      return
    }

    if (e.key === 'Enter') {
      e.preventDefault()
      if (textRef.current[caretRef.current] === '\n') applyCharRef.current('\n')
      return
    }

    // Textarea keystrokes arrive again as beforeinput/input. Apply here only
    // when focus is elsewhere, so desktop still types without a click.
    if (e.key.length !== 1) return
    if (e.target === inputRef.current) return
    e.preventDefault()
    applyCharRef.current(e.key)
  }, [reset])

  const onKeyUp = useCallback((e: KeyboardEvent) => {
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
  }, [])

  useEffect(() => {
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    const clearHeld = () => heldKeysRef.current.clear()
    window.addEventListener('blur', clearHeld)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', clearHeld)
    }
  }, [onKeyDown, onKeyUp])

  useEffect(() => {
    const el = inputRef.current
    if (!el) return

    const onStart = () => {
      composingRef.current = true
    }
    const onUpdate = (e: CompositionEvent) => {
      setComposingText(e.data || '')
    }
    const onEnd = (e: CompositionEvent) => {
      composingRef.current = false
      ignoreKeyUntilRef.current = Date.now() + 80
      setComposingText('')
      el.value = ''
      const data = e.data || ''
      if (!data || !configRef.current.captureKeys) return
      insertedRef.current = data
      for (let i = 0; i < data.length; i++) applyCharRef.current(data[i])
    }
    const onBeforeInput = (e: InputEvent) => {
      if (!configRef.current.captureKeys) return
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
      if (
        e.inputType !== 'insertText' &&
        e.inputType !== 'insertReplacementText'
      ) {
        return
      }
      const data = e.data || ''
      if (!data || composingRef.current) return
      e.preventDefault()
      insertedRef.current = data
      for (let i = 0; i < data.length; i++) applyCharRef.current(data[i])
    }
    const onInput = () => {
      if (composingRef.current) return
      if (!configRef.current.captureKeys) {
        el.value = ''
        return
      }
      const value = el.value
      el.value = ''
      if (!value) {
        insertedRef.current = ''
        return
      }
      if (
        insertedRef.current &&
        (value === insertedRef.current || value.endsWith(insertedRef.current))
      ) {
        insertedRef.current = ''
        return
      }
      insertedRef.current = ''
      if (Date.now() < ignoreKeyUntilRef.current) return
      for (let i = 0; i < value.length; i++) applyCharRef.current(value[i])
    }

    el.addEventListener('compositionstart', onStart)
    el.addEventListener('compositionupdate', onUpdate)
    el.addEventListener('compositionend', onEnd)
    el.addEventListener('beforeinput', onBeforeInput)
    el.addEventListener('input', onInput)
    return () => {
      el.removeEventListener('compositionstart', onStart)
      el.removeEventListener('compositionupdate', onUpdate)
      el.removeEventListener('compositionend', onEnd)
      el.removeEventListener('beforeinput', onBeforeInput)
      el.removeEventListener('input', onInput)
    }
  }, [status])

  useEffect(() => {
    return () => {
      clearTimer()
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
    resume: () => resumeRef.current(),
  }
}
