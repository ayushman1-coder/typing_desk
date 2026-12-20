import { fingerFor, fingerKeyLabel } from './fingers'
import {
  keyAccuracy,
  keySpeedWpm,
  keyStrength,
  loadKeyStats,
  MIN_KEY_HITS,
  type KeyPerfMap,
} from './keyStats'
import { formatKeyLabel, type TestResult } from './stats'
import {
  averageAccuracy,
  averageWpm,
  loadHistory,
  personalBest,
} from './storage'

export type GuideAction = {
  label: string
  href: '/practice' | '/exam' | '/' | '/analysis'
  lessonHint?: string
}

export type GuideTip = {
  id: string
  priority: 'high' | 'medium' | 'low'
  title: string
  body: string
  action?: GuideAction
}

export type GuideSnapshot = {
  ready: boolean
  emptyReason?: string
  summary: string
  avgNet: number
  avgAcc: number
  bestNet: number
  runCount: number
  weakKeys: {
    key: string
    label: string
    accuracy: number
    misses: number
    finger: string
  }[]
  tips: GuideTip[]
}

function mergeSession(base: KeyPerfMap, session: KeyPerfMap): KeyPerfMap {
  const next: KeyPerfMap = { ...base }
  for (const [key, perf] of Object.entries(session)) {
    const cur = next[key]
    next[key] = cur
      ? {
          correct: cur.correct + perf.correct,
          incorrect: cur.incorrect + perf.incorrect,
          correctMs: cur.correctMs + perf.correctMs,
          samples: [...(cur.samples ?? []), ...(perf.samples ?? [])].slice(-80),
          outcomes: [...(cur.outcomes ?? []), ...(perf.outcomes ?? [])].slice(-80),
        }
      : { ...perf }
  }
  return next
}

function lessonForKey(key: string): GuideAction {
  const lower = key.toLowerCase()
  if (key.length === 1 && key >= 'A' && key <= 'Z') {
    return { label: 'Open Practice · Capitals', href: '/practice', lessonHint: 'capitals' }
  }
  if (/[,.;:!?'"]/.test(key) || lower === '.' || lower === ',' || lower === ';' || lower === '/') {
    return { label: 'Open Practice · Punctuation', href: '/practice', lessonHint: 'punctuation' }
  }
  if ('zxcvbnm'.includes(lower)) {
    return { label: 'Open Practice · Small letters, lower row', href: '/practice', lessonHint: 'both-down' }
  }
  if ('qwertyuiop'.includes(lower)) {
    return { label: 'Open Practice · Small letters, upper row', href: '/practice', lessonHint: 'both-up' }
  }
  return { label: 'Open Practice · Both rows', href: '/practice', lessonHint: 'both-mix' }
}

/**
 * Build a personal guide from this browser's history + key stats.
 * No account — each device (or export/import) is its own learner profile.
 */
export function buildPersonalGuide(
  liveHistory?: TestResult[],
  sessionKeyStats: KeyPerfMap = {},
  mockCount = 0,
  latestMock?: { presetName: string; netWpm: number; errorPercent: number; qualified: boolean } | null,
): GuideSnapshot {
  const history = liveHistory ?? loadHistory()
  const keys = mergeSession(loadKeyStats(), sessionKeyStats)
  const runCount = history.length
  const avgNet = averageWpm(history)
  const avgAcc = averageAccuracy(history)
  const bestNet = personalBest(history)

  if (runCount === 0 && Object.keys(keys).length === 0) {
    if (mockCount > 0 && latestMock) {
      const err = Math.min(100, latestMock.errorPercent)
      return {
        ready: true,
        summary: `Saved mock: ${latestMock.presetName}, ${latestMock.netWpm} exam net WPM, ${err}% error, ${
          latestMock.qualified ? 'qualified' : 'not qualified'
        }.`,
        avgNet: 0,
        avgAcc: 0,
        bestNet: 0,
        runCount: 0,
        weakKeys: [],
        tips: [
          {
            id: 'after-mock',
            priority: 'high',
            title: latestMock.qualified ? 'Mock saved' : 'Review the mock you just sat',
            body: `Your latest mock is saved on this device: ${latestMock.presetName}, ${latestMock.netWpm} exam net WPM and ${err}% error. Open Analysis for the mock history, or sit another mock.`,
            action: { label: 'Open Analysis', href: '/analysis' },
          },
        ],
      }
    }
    return {
      ready: false,
      emptyReason:
        'Finish a Practice, Learn, or Exam run on this device. Your guide fills from your mistakes — not a generic tip sheet.',
      summary: 'No personal data yet',
      avgNet: 0,
      avgAcc: 0,
      bestNet: 0,
      runCount: 0,
      weakKeys: [],
      tips: [
        {
          id: 'start',
          priority: 'high',
          title: 'Start with a short Practice run',
          body: 'Type for a minute in Practice chapters. After a few runs, this page ranks your weak keys and picks drills for you.',
          action: { label: 'Go to Practice', href: '/practice' },
        },
      ],
    }
  }

  let maxWpm = 1
  for (const perf of Object.values(keys)) {
    const hits = perf.correct + perf.incorrect
    if (hits >= MIN_KEY_HITS) maxWpm = Math.max(maxWpm, keySpeedWpm(perf))
  }

  const ranked = Object.entries(keys)
    .map(([key, perf]) => {
      const total = perf.correct + perf.incorrect
      return {
        key,
        perf,
        total,
        incorrect: perf.incorrect,
        accuracy: keyAccuracy(perf),
        strength: keyStrength(perf, maxWpm),
      }
    })
    .filter((r) => r.total >= 30 && r.incorrect > 0)
    .sort((a, b) => {
      if (a.strength < 0 && b.strength >= 0) return 1
      if (b.strength < 0 && a.strength >= 0) return -1
      if (a.strength !== b.strength && a.strength >= 0 && b.strength >= 0) {
        return a.strength - b.strength
      }
      return b.incorrect - a.incorrect
    })
    .slice(0, 6)

  const weakKeys = ranked.map((r) => {
    const finger = fingerFor(r.key)
    return {
      key: r.key,
      label: formatKeyLabel(r.key),
      accuracy: Math.round(r.accuracy * 10) / 10,
      misses: r.incorrect,
      finger: finger?.name ?? 'Special / other',
    }
  })

  const tips: GuideTip[] = []
  const recent = history.slice(0, 5)
  const recentAcc =
    recent.length === 0
      ? 100
      : recent.reduce((s, h) => s + h.accuracy, 0) / recent.length
  const recentNet =
    recent.length === 0 ? 0 : recent.reduce((s, h) => s + h.netWpm, 0) / recent.length

  if (recentAcc < 92) {
    tips.push({
      id: 'accuracy-first',
      priority: 'high',
      title: 'Accuracy before speed',
      body: `${
        recent.length === 1
          ? 'Your last run averages'
          : `Your last ${recent.length || 'few'} runs average`
      } ${Math.round(recentAcc * 10) / 10}% accuracy. Slow 10–15% until you stay above 95%, then raise speed.`,
      action: { label: 'Open Practice · Small letters, upper row', href: '/practice', lessonHint: 'both-up' },
    })
  }

  if (weakKeys[0]) {
    const top = weakKeys[0]
    tips.push({
      id: `weak-${top.key}`,
      priority: 'high',
      title: `Fix "${top.label}" (${top.finger})`,
      body: `This key is your biggest leak — ${top.misses} ${top.misses === 1 ? 'miss' : 'misses'} at ${top.accuracy}% accuracy. Use the matching finger color and drill until misses drop.`,
      action: lessonForKey(top.key),
    })
  }

  if (weakKeys.length >= 2) {
    const cluster = weakKeys
      .slice(0, 3)
      .map((k) => k.label)
      .join(', ')
    tips.push({
      id: 'multi-weak',
      priority: 'medium',
      title: 'Several keys need attention',
      body: `Focus order: ${cluster}. One short Learn burst on each is better than racing Exam with the same mistakes.`,
      action: { label: 'Open Practice · Both rows', href: '/practice', lessonHint: 'both-mix' },
    })
  }

  if (recentNet > 0 && bestNet > 0 && recentNet < bestNet - 12) {
    tips.push({
      id: 'under-best',
      priority: 'medium',
      title: 'Below your personal best',
      body: `Recent average is ${Math.round(recentNet)} net vs best ${bestNet}. Keep accuracy high and use Exam with a short timer to rebuild race pace.`,
      action: { label: 'Open Exam', href: '/exam' },
    })
  }

  if (recentAcc >= 95 && recentNet >= 40) {
    tips.push({
      id: 'exam-ready',
      priority: 'low',
      title: 'Prove it under a clock',
      body: 'Accuracy is solid. Take a timed Exam passage (English or Mixed) so net WPM is measured like a competition run.',
      action: { label: 'Open Exam', href: '/exam' },
    })
  }

  if (tips.length === 0) {
    tips.push({
      id: 'keep-going',
      priority: 'low',
      title: 'Keep building volume',
      body: 'No sharp weak spot yet. Alternate Practice chapters with a short Exam so your guide has more mistake data to work with.',
      action: { label: 'Open Practice', href: '/practice' },
    })
  }

  const keystrokeTotal = Object.values(keys).reduce(
    (sum, perf) => sum + perf.correct + perf.incorrect,
    0,
  )
  const sample =
    mockCount > 0
      ? `based on ${mockCount} mock${mockCount === 1 ? '' : 's'}, ${keystrokeTotal.toLocaleString()} keystrokes`
      : `based on ${runCount} counted run${runCount === 1 ? '' : 's'}, ${keystrokeTotal.toLocaleString()} keystrokes`
  const summary =
    weakKeys.length > 0
      ? `${sample} — top leak is "${weakKeys[0].label}" (${weakKeys[0].misses} ${
          weakKeys[0].misses === 1 ? 'miss' : 'misses'
        } on that key).`
      : `${sample} — keep typing so weak keys can be ranked.`

  return {
    ready: true,
    summary,
    avgNet,
    avgAcc,
    bestNet,
    runCount,
    weakKeys,
    tips,
  }
}

export function fingerHintForKey(key: string): string {
  const f = fingerFor(key)
  if (!f) return 'Type the symbol exactly as shown.'
  return `Use ${f.name} · keys ${f.keys
    .filter((k) => !/[0-9\-=\[\]]/.test(k))
    .map((k) => fingerKeyLabel(k))
    .join(' ')}`
}
