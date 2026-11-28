import { useCallback, useEffect, useRef, useState } from 'react'
import {
  generateLearnBurst,
  generateQuoteText,
  generateWordText,
  getLesson,
  type TextMode,
} from '../data/texts'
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
import { saveResult } from '../lib/storage'

export type Status = 'idle' | 'running' | 'finished'

export type Config = {
  textMode: TextMode
  duration: 30 | 60 | 120
  lessonId: string
  punctuation: boolean
}

function maybePunctuate(text: string, on: boolean): string {
  if (!on) return text.toLowerCase()
  const words = text.split(' ')
  return words
    .map((w, i) => {
      let out = w
      if (i === 0 || words[i - 1]?.endsWith('.')) {
        out = out.charAt(0).toUpperCase() + out.slice(1)
      }
      if ((i + 1) % 9 === 0 && i < words.length - 1) out += ','
      if ((i + 1) % 18 === 0 && i < words.length - 1) out = out.replace(/,?$/, '') + '.'
      return out
    })
    .join(' ')
}

function buildText(config: Config): { text: string; source?: string } {
  if (config.textMode === 'learn') {
    const lesson = getLesson(config.lessonId)
    return { text: generateLearnBurst(config.lessonId, 4), source: lesson.title }
  }
  if (config.textMode === 'quotes') {
    const q = generateQuoteText()
    return { text: q.text, source: q.source }
  }
  const base = generateWordText(config.textMode === 'common' ? 'common' : 'real', 100)
  return {
    text: maybePunctuate(base, config.punctuation || config.textMode === 'real'),
  }
}

export function useTypingTest(config: Config) {
  const [status, setStatus] = useState<Status>('idle')
  const [text, setText] = useState('')
  const [source, setSource] = useState<string | undefined>()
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
  const [targetKey, setTargetKey] = useState<string | null>(null)
  const [burstCount, setBurstCount] = useState(0)

  const startRef = useRef<number | null>(null)
  const timerRef = useRef<number | null>(null)
  const correctRef = useRef(0)
  const incorrectRef = useRef(0)
  const errorsRef = useRef<KeyErrorMap>({})
  const sessionStatsRef = useRef<KeyPerfMap>({})
  const samplesRef = useRef<number[]>([])
  const caretRef = useRef(0)
  const statusRef = useRef<Status>('idle')
  const textRef = useRef('')
  const configRef = useRef(config)
  const lastStrokeAtRef = useRef<number | null>(null)
  const pressClearRef = useRef<number | null>(null)
  const burstCountRef = useRef(0)

  configRef.current = config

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

  const recordKey = (expected: string, ok: boolean, strokeMs: number) => {
    const key = normalizeKey(expected)
    const cur = sessionStatsRef.current[key] ?? emptyPerf()
    const next: typeof cur = {
      correct: cur.correct + (ok ? 1 : 0),
      incorrect: cur.incorrect + (ok ? 0 : 1),
      correctMs: cur.correctMs + (ok ? strokeMs : 0),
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

  const finish = useCallback(() => {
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
    const modeLabel =
      configRef.current.textMode === 'learn'
        ? `learn:${configRef.current.lessonId}`
        : configRef.current.textMode === 'quotes'
          ? 'quotes'
          : `${configRef.current.textMode}${configRef.current.punctuation ? '+punct' : ''}`

    const next: TestResult = {
      id: `${ended}`,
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
      tip: coachingTip(netWpm, accuracy, weakKeys),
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
    saveResult(next)
  }, [])

  const refreshLearnBurst = () => {
    const built = buildText(configRef.current)
    setText(built.text)
    textRef.current = built.text
    setSource(built.source)
    setCaret(0)
    caretRef.current = 0
    setTyped('')
    burstCountRef.current += 1
    setBurstCount(burstCountRef.current)
    syncTarget(built.text, 0)
  }

  const reset = useCallback(() => {
    if (
      Object.keys(sessionStatsRef.current).length > 0 &&
      statusRef.current !== 'finished'
    ) {
      persistSessionStats()
    }
    clearTimer()
    const built = buildText(configRef.current)
    setText(built.text)
    textRef.current = built.text
    setSource(built.source)
    setCaret(0)
    caretRef.current = 0
    setTyped('')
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
    syncTarget(built.text, 0)
  }, [])

  useEffect(() => {
    reset()
  }, [config.textMode, config.duration, config.lessonId, config.punctuation, reset])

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
    timerRef.current = window.setInterval(() => {
      const started = startRef.current
      if (!started) return
      const elapsed = Date.now() - started
      setElapsedMs(elapsed)
      const raw = calcRawWpm(correctRef.current + incorrectRef.current, elapsed)
      const net = calcNetWpm(correctRef.current, incorrectRef.current, elapsed)
      const acc = calcAccuracy(correctRef.current, incorrectRef.current)
      setLiveRaw(raw)
      setLiveNet(net)
      setLiveAcc(acc)
      samplesRef.current = [...samplesRef.current, net].slice(-40)
      setWpmSamples([...samplesRef.current])

      const timed =
        configRef.current.textMode !== 'quotes' &&
        configRef.current.textMode !== 'learn' &&
        elapsed >= configRef.current.duration * 1000
      if (timed) finish()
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
        const nextCaret = caretRef.current - 1
        caretRef.current = nextCaret
        setCaret(nextCaret)
        setTyped((t) => t.slice(0, -1))
        syncTarget(textRef.current, nextCaret)
        return
      }

      if (e.key.length !== 1) return
      e.preventDefault()
      flashPressed(e.key)
      startIfNeeded()

      const expected = textRef.current[caretRef.current]
      if (expected == null) return

      const now = Date.now()
      const strokeMs = Math.min(
        2000,
        Math.max(40, now - (lastStrokeAtRef.current ?? now)),
      )
      lastStrokeAtRef.current = now

      setTyped((t) => t + e.key)
      const ok = e.key === expected
      if (ok) {
        correctRef.current += 1
        setCorrectChars(correctRef.current)
      } else {
        incorrectRef.current += 1
        setIncorrectChars(incorrectRef.current)
      }
      recordKey(expected, ok, strokeMs)

      const nextCaret = caretRef.current + 1
      caretRef.current = nextCaret
      setCaret(nextCaret)

      if (nextCaret >= textRef.current.length) {
        if (configRef.current.textMode === 'learn') {
          // Reset words only — keep WPM / accuracy / raw running.
          refreshLearnBurst()
          return
        }
        if (configRef.current.textMode === 'quotes') {
          finish()
          return
        }
      }

      syncTarget(textRef.current, nextCaret)
    },
    [finish, reset],
  )

  useEffect(() => {
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onKeyDown])

  const remainingSec =
    config.textMode === 'quotes' || config.textMode === 'learn'
      ? null
      : Math.max(0, config.duration - Math.floor(elapsedMs / 1000))

  return {
    status,
    text,
    source,
    caret,
    typed,
    elapsedMs,
    remainingSec,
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
    reset,
    finish,
  }
}
