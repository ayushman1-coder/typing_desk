import { useCallback, useEffect, useRef, useState } from 'react'
import { type TextMode } from '../data/texts'
import { buildFillText, buildStarterFill } from '../lib/fillText'
import { normalizeKey } from '../lib/keyLayout'
import {
  emptyPerf,
  loadKeyStats,
  mergeKeyStats,
  saveKeyStats,
  type KeyPerfMap,
} from '../lib/keyStats'
import {
  calcAccuracy,
  calcConsistency,
  calcNetWpm,
  calcRawWpm,
  coachingTip,
  topWeakKeys,
  type KeyErrorMap,
  type TestResult,
} from '../lib/stats'
import { discardResult, loadHistory, personalBest, saveResult } from '../lib/storage'

export type Status = 'idle' | 'running' | 'finished'

export type Config = {
  textMode: TextMode
  duration: 30 | 60 | 120
  lessonId: string
  punctuation: boolean
  boxWidth: number
}

/** Softer idle end — reading ahead is common. */
const IDLE_END_MS = 45_000
/** Show countdown once this much idle time has passed. */
const IDLE_WARN_AFTER_MS = 20_000

function fillFrom(config: Config, random: boolean) {
  const base = {
    textMode: config.textMode,
    lessonId: config.lessonId,
    punctuation: config.punctuation,
    boxWidth: config.boxWidth > 0 ? config.boxWidth : 640,
    targetLines: 3,
  }
  return random ? buildFillText(base) : buildStarterFill(base)
}

export function useTypingTest(config: Config) {
  const starter = fillFrom(config, false)
  const [status, setStatus] = useState<Status>('idle')
  const [text, setText] = useState(starter.text)
  const [source, setSource] = useState<string | undefined>(starter.source)
  const [wordCount, setWordCount] = useState(starter.wordCount)
  const [caret, setCaret] = useState(0)
  const [typed, setTyped] = useState('')
  const [elapsedMs, setElapsedMs] = useState(0)
  const [correctChars, setCorrectChars] = useState(0)
  const [incorrectChars, setIncorrectChars] = useState(0)
  const [errors, setErrors] = useState<KeyErrorMap>({})
  const [sessionKeyStats, setSessionKeyStats] = useState<KeyPerfMap>({})
  const [wpmSamples, setWpmSamples] = useState<number[]>([])
  const [result, setResult] = useState<TestResult | null>(null)
  const [liveRaw, setLiveRaw] = useState(0)
  const [liveNet, setLiveNet] = useState(0)
  const [liveAcc, setLiveAcc] = useState(100)
  const [pressedKey, setPressedKey] = useState<string | null>(null)
  const [targetKey, setTargetKey] = useState<string | null>(() =>
    starter.text[0] != null ? normalizeKey(starter.text[0]) : null,
  )
  const [burstCount, setBurstCount] = useState(0)
  const [idleSecLeft, setIdleSecLeft] = useState<number | null>(null)

  const startRef = useRef<number | null>(null)
  const timerRef = useRef<number | null>(null)
  const correctRef = useRef(0)
  const incorrectRef = useRef(0)
  const errorsRef = useRef<KeyErrorMap>({})
  const sessionStatsRef = useRef<KeyPerfMap>({})
  const samplesRef = useRef<number[]>([])
  const caretRef = useRef(0)
  const statusRef = useRef<Status>('idle')
  const textRef = useRef(starter.text)
  const configRef = useRef(config)
  const lastStrokeAtRef = useRef<number | null>(null)
  const pressClearRef = useRef<number | null>(null)
  const burstCountRef = useRef(0)
  const finishRef = useRef<(reason?: TestResult['endedReason']) => void>(() => {})
  const lastWidthRef = useRef(config.boxWidth)

  configRef.current = config
  textRef.current = text

  const clearTimer = () => {
    if (timerRef.current != null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
  }

  const syncTarget = (nextText: string, nextCaret: number) => {
    const ch = nextText[nextCaret]
    setTargetKey(ch != null ? normalizeKey(ch) : null)
  }

  const flashPressed = (key: string) => {
    setPressedKey(normalizeKey(key))
    if (pressClearRef.current != null) window.clearTimeout(pressClearRef.current)
    pressClearRef.current = window.setTimeout(() => setPressedKey(null), 140)
  }

  const updateLive = (elapsed: number) => {
    const raw = calcRawWpm(correctRef.current + incorrectRef.current, elapsed)
    const net = calcNetWpm(correctRef.current, incorrectRef.current, elapsed)
    const acc = calcAccuracy(correctRef.current, incorrectRef.current)
    setLiveRaw(raw)
    setLiveNet(net)
    setLiveAcc(acc)
    setElapsedMs(elapsed)
    samplesRef.current = [...samplesRef.current, net].slice(-40)
    setWpmSamples([...samplesRef.current])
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

  const persistSessionStats = () => {
    const merged = mergeKeyStats(loadKeyStats(), sessionStatsRef.current)
    saveKeyStats(merged)
  }

  const finish = useCallback((reason: TestResult['endedReason'] = 'manual') => {
    if (statusRef.current === 'finished' || statusRef.current === 'idle') return
    if (correctRef.current + incorrectRef.current === 0) return

    clearTimer()
    const ended = Date.now()
    const started = startRef.current ?? ended
    const elapsed = Math.max(ended - started, 1)
    const correct = correctRef.current
    const incorrect = incorrectRef.current
    const rawWpm = calcRawWpm(correct + incorrect, elapsed)
    const netWpm = calcNetWpm(correct, incorrect, elapsed)
    const accuracy = calcAccuracy(correct, incorrect)
    const weakKeys = topWeakKeys(errorsRef.current)
    const consistency = calcConsistency(samplesRef.current)
    const priorBest = personalBest(loadHistory())
    const modeLabel =
      configRef.current.textMode === 'learn'
        ? `learn:${configRef.current.lessonId}`
        : configRef.current.textMode === 'quotes'
          ? 'quotes'
          : `${configRef.current.textMode}${configRef.current.punctuation ? '+punct' : ''}`

    const next: TestResult = {
      id: `${ended}-${Math.random().toString(36).slice(2, 8)}`,
      at: ended,
      mode: modeLabel,
      durationSec: Math.round(elapsed / 1000),
      rawWpm,
      netWpm,
      accuracy,
      correctChars: correct,
      incorrectChars: incorrect,
      totalChars: correct + incorrect,
      consistency,
      weakKeys,
      tip: coachingTip(netWpm, accuracy, weakKeys, priorBest),
      endedReason: reason,
    }

    persistSessionStats()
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
    setIdleSecLeft(null)
    saveResult(next)
  }, [])

  finishRef.current = finish

  const applyBuilt = (built: { text: string; source?: string; wordCount: number }) => {
    setText(built.text)
    textRef.current = built.text
    setSource(built.source)
    setWordCount(built.wordCount)
    setCaret(0)
    caretRef.current = 0
    setTyped('')
    syncTarget(built.text, 0)
  }

  const refreshBurst = () => {
    const built = fillFrom(configRef.current, true)
    burstCountRef.current += 1
    setBurstCount(burstCountRef.current)
    applyBuilt(built)
  }

  const reset = useCallback(() => {
    if (
      Object.keys(sessionStatsRef.current).length > 0 &&
      statusRef.current !== 'finished'
    ) {
      persistSessionStats()
    }
    clearTimer()
    const built = fillFrom(configRef.current, true)
    applyBuilt(built)
    setElapsedMs(0)
    setCorrectChars(0)
    setIncorrectChars(0)
    setErrors({})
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
    burstCountRef.current = 0
    setBurstCount(0)
    setPressedKey(null)
    setIdleSecLeft(null)
  }, [])

  /** Drop the finished run from history and start fresh. */
  const discardRun = useCallback(() => {
    if (result) discardResult(result.id)
    setResult(null)
    reset()
  }, [result, reset])

  useEffect(() => {
    reset()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.textMode, config.lessonId, config.punctuation, reset])

  useEffect(() => {
    if (config.boxWidth <= 0) return
    const prev = lastWidthRef.current
    lastWidthRef.current = config.boxWidth
    if (statusRef.current !== 'idle') return
    if (prev > 0 && Math.abs(prev - config.boxWidth) < 40) return
    const built = fillFrom(config, true)
    applyBuilt(built)
  }, [config.boxWidth, config])

  useEffect(() => {
    return () => {
      clearTimer()
      if (pressClearRef.current != null) window.clearTimeout(pressClearRef.current)
    }
  }, [])

  const startIfNeeded = () => {
    if (statusRef.current !== 'idle') return
    statusRef.current = 'running'
    setStatus('running')
    startRef.current = Date.now()
    lastStrokeAtRef.current = Date.now()
    setIdleSecLeft(null)
    timerRef.current = window.setInterval(() => {
      const started = startRef.current
      if (!started || statusRef.current !== 'running') return
      const now = Date.now()
      const elapsed = now - started
      updateLive(elapsed)

      const last = lastStrokeAtRef.current ?? started
      const idleMs = now - last
      if (idleMs >= IDLE_END_MS) {
        setIdleSecLeft(0)
        finishRef.current('idle')
        return
      }
      if (idleMs >= IDLE_WARN_AFTER_MS) {
        setIdleSecLeft(Math.ceil((IDLE_END_MS - idleMs) / 1000))
      } else {
        setIdleSecLeft(null)
      }
    }, 100)
  }

  const onKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        e.preventDefault()
        reset()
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
        if (caretRef.current === 0) return
        lastStrokeAtRef.current = Date.now()
        setIdleSecLeft(null)
        const nextCaret = caretRef.current - 1
        caretRef.current = nextCaret
        setCaret(nextCaret)
        setTyped((t) => t.slice(0, -1))
        syncTarget(textRef.current, nextCaret)
        return
      }

      const expected = textRef.current[caretRef.current]
      const inputChar =
        e.key === 'Enter' && expected === '\n'
          ? '\n'
          : e.key.length === 1
            ? e.key
            : null
      if (inputChar == null) return

      e.preventDefault()
      if (inputChar !== '\n') flashPressed(inputChar)
      startIfNeeded()
      if (expected == null) return

      const now = Date.now()
      const strokeMs = Math.min(
        2000,
        Math.max(40, now - (lastStrokeAtRef.current ?? now)),
      )
      lastStrokeAtRef.current = now
      setIdleSecLeft(null)

      setTyped((t) => t + inputChar)
      const ok = inputChar === expected
      if (ok) {
        correctRef.current += 1
        setCorrectChars(correctRef.current)
      } else {
        incorrectRef.current += 1
        setIncorrectChars(incorrectRef.current)
      }
      recordKey(expected, ok, strokeMs)

      const started = startRef.current ?? now
      updateLive(Math.max(now - started, 1))

      const nextCaret = caretRef.current + 1
      caretRef.current = nextCaret
      setCaret(nextCaret)

      if (nextCaret >= textRef.current.length) {
        refreshBurst()
        return
      }

      syncTarget(textRef.current, nextCaret)
    },
    [reset],
  )

  useEffect(() => {
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onKeyDown])

  return {
    status,
    text,
    source,
    wordCount,
    caret,
    typed,
    elapsedMs,
    remainingSec: null as number | null,
    correctChars,
    incorrectChars,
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
    idleLimitSec: IDLE_END_MS / 1000,
    reset,
    finish: () => finish('manual'),
    discardRun,
  }
}
