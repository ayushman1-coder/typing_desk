import { useCallback, useEffect, useRef, useState } from 'react'
import {
  generateQuoteText,
  generateWordText,
  getLesson,
  type TextMode,
} from '../data/texts'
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
    return { text: lesson.text, source: lesson.title }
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
  const [wpmSamples, setWpmSamples] = useState<number[]>([])
  const [result, setResult] = useState<TestResult | null>(null)
  const [liveRaw, setLiveRaw] = useState(0)
  const [liveNet, setLiveNet] = useState(0)
  const [liveAcc, setLiveAcc] = useState(100)

  const startRef = useRef<number | null>(null)
  const timerRef = useRef<number | null>(null)
  const correctRef = useRef(0)
  const incorrectRef = useRef(0)
  const errorsRef = useRef<KeyErrorMap>({})
  const samplesRef = useRef<number[]>([])
  const caretRef = useRef(0)
  const statusRef = useRef<Status>('idle')
  const textRef = useRef('')
  const configRef = useRef(config)

  configRef.current = config

  const clearTimer = () => {
    if (timerRef.current != null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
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

    setResult(next)
    setStatus('finished')
    statusRef.current = 'finished'
    setElapsedMs(elapsed)
    setLiveRaw(rawWpm)
    setLiveNet(netWpm)
    setLiveAcc(accuracy)
    setWpmSamples([...samplesRef.current])
    setErrors({ ...errorsRef.current })
    saveResult(next)
  }, [])

  const reset = useCallback(() => {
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
    samplesRef.current = []
  }, [])

  useEffect(() => {
    reset()
  }, [config.textMode, config.duration, config.lessonId, config.punctuation, reset])

  useEffect(() => {
    return () => clearTimer()
  }, [])

  const startIfNeeded = () => {
    if (statusRef.current !== 'idle') return
    statusRef.current = 'running'
    setStatus('running')
    startRef.current = Date.now()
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
        return
      }

      if (e.key.length !== 1) return
      e.preventDefault()
      startIfNeeded()

      const expected = textRef.current[caretRef.current]
      if (expected == null) return

      setTyped((t) => t + e.key)

      if (e.key === expected) {
        correctRef.current += 1
        setCorrectChars(correctRef.current)
      } else {
        incorrectRef.current += 1
        setIncorrectChars(incorrectRef.current)
        const missKey = expected
        errorsRef.current = {
          ...errorsRef.current,
          [missKey]: (errorsRef.current[missKey] ?? 0) + 1,
        }
        setErrors({ ...errorsRef.current })
      }

      const nextCaret = caretRef.current + 1
      caretRef.current = nextCaret
      setCaret(nextCaret)

      const isPassageDone =
        nextCaret >= textRef.current.length &&
        (configRef.current.textMode === 'quotes' ||
          configRef.current.textMode === 'learn')
      if (isPassageDone) finish()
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
    wpmSamples,
    result,
    liveRaw,
    liveNet,
    liveAcc,
    reset,
  }
}
