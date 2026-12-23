import { fingerFor, fingerKeyLabel } from './fingers'
import {
  keyAccuracy,
  keySpeedWpm,
  keyStrength,
  loadKeyStats,
  MIN_KEY_HITS,
  type KeyPerfMap,
} from './keyStats'
import type { UiLang } from './i18n'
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

const LESSON_LABEL: Record<string, { en: string; hi: string }> = {
  capitals: { en: 'Open Practice · Capitals', hi: 'अभ्यास खोलें · बड़े अक्षर' },
  punctuation: { en: 'Open Practice · Punctuation', hi: 'अभ्यास खोलें · विराम चिह्न' },
  'both-down': {
    en: 'Open Practice · Small letters, lower row',
    hi: 'अभ्यास खोलें · छोटे अक्षर, निचली पंक्ति',
  },
  'both-up': {
    en: 'Open Practice · Small letters, upper row',
    hi: 'अभ्यास खोलें · छोटे अक्षर, ऊपरी पंक्ति',
  },
  'both-mix': { en: 'Open Practice · Both rows', hi: 'अभ्यास खोलें · दोनों पंक्तियाँ' },
}

function lessonAction(lesson: string, lang: UiLang): GuideAction {
  return { label: LESSON_LABEL[lesson]![lang], href: '/practice', lessonHint: lesson }
}

const FINGER_HI: Record<string, string> = {
  'Left pinky': 'बाईं कनिष्ठा',
  'Left ring': 'बाईं अनामिका',
  'Left middle': 'बाईं मध्यमा',
  'Left index': 'बाईं तर्जनी',
  'Right index': 'दाईं तर्जनी',
  'Right middle': 'दाईं मध्यमा',
  'Right ring': 'दाईं अनामिका',
  'Right pinky': 'दाईं कनिष्ठा',
  Thumb: 'अँगूठा',
  Thumbs: 'अँगूठे',
}

function fingerName(name: string, lang: UiLang): string {
  return lang === 'hi' ? (FINGER_HI[name] ?? name) : name
}

function lessonForKey(key: string, lang: UiLang): GuideAction {
  const lower = key.toLowerCase()
  if (key.length === 1 && key >= 'A' && key <= 'Z') {
    return lessonAction('capitals', lang)
  }
  if (/[,.;:!?'"]/.test(key) || lower === '.' || lower === ',' || lower === ';' || lower === '/') {
    return lessonAction('punctuation', lang)
  }
  if ('zxcvbnm'.includes(lower)) {
    return lessonAction('both-down', lang)
  }
  if ('qwertyuiop'.includes(lower)) {
    return lessonAction('both-up', lang)
  }
  return lessonAction('both-mix', lang)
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
  lang: UiLang = 'en',
): GuideSnapshot {
  const say = (en: string, hi: string) => (lang === 'hi' ? hi : en)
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
        summary: say(
          `Saved mock: ${latestMock.presetName}, ${latestMock.netWpm} exam net WPM, ${err}% error, ${
            latestMock.qualified ? 'qualified' : 'not qualified'
          }.`,
          `सहेजा मॉक: ${latestMock.presetName}, परीक्षा नेट ${latestMock.netWpm} शब्द/मिनट, ${err}% त्रुटि, ${
            latestMock.qualified ? 'उत्तीर्ण' : 'अनुत्तीर्ण'
          }।`,
        ),
        avgNet: 0,
        avgAcc: 0,
        bestNet: 0,
        runCount: 0,
        weakKeys: [],
        tips: [
          {
            id: 'after-mock',
            priority: 'high',
            title: latestMock.qualified
              ? say('Mock saved', 'मॉक सहेजा गया')
              : say('Review the mock you just sat', 'अभी दिए मॉक को दोबारा देखें'),
            body: say(
              `Your latest mock is saved on this device: ${latestMock.presetName}, ${latestMock.netWpm} exam net WPM and ${err}% error. Open Analysis for the mock history, or sit another mock.`,
              `आपका ताज़ा मॉक इसी उपकरण पर सहेजा है: ${latestMock.presetName}, परीक्षा नेट ${latestMock.netWpm} शब्द/मिनट और ${err}% त्रुटि। मॉक इतिहास के लिए विश्लेषण खोलें, या एक और मॉक दें।`,
            ),
            action: { label: say('Open Analysis', 'विश्लेषण खोलें'), href: '/analysis' },
          },
        ],
      }
    }
    return {
      ready: false,
      summary: say('No personal data yet', 'अभी व्यक्तिगत डेटा नहीं'),
      avgNet: 0,
      avgAcc: 0,
      bestNet: 0,
      runCount: 0,
      weakKeys: [],
      tips: [
        {
          id: 'start',
          priority: 'high',
          title: say('Start with a short Practice run', 'एक छोटे अभ्यास रन से शुरू करें'),
          body: say(
            'Type for a minute in Practice. After a few runs, this page ranks your weak keys and picks drills for you.',
            'अभ्यास में एक मिनट टाइप करें। कुछ रन के बाद यह पेज आपकी कमज़ोर कुंजियाँ क्रम से दिखाएगा और अभ्यास सुझाएगा।',
          ),
          action: { label: say('Go to Practice', 'अभ्यास पर जाएँ'), href: '/practice' },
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
      finger: finger ? fingerName(finger.name, lang) : say('Special / other', 'विशेष / अन्य'),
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
      title: say('Accuracy before speed', 'पहले शुद्धता, फिर गति'),
      body: say(
        `${
          recent.length === 1
            ? 'Your last run averages'
            : `Your last ${recent.length || 'few'} runs average`
        } ${Math.round(recentAcc * 10) / 10}% accuracy. Slow 10–15% until you stay above 95%, then raise speed.`,
        `आपके पिछले ${recent.length} रन की औसत शुद्धता ${Math.round(recentAcc * 10) / 10}% है। 95% से ऊपर रहने तक गति 10–15% घटाएँ, फिर बढ़ाएँ।`,
      ),
      action: lessonAction('both-up', lang),
    })
  }

  if (weakKeys[0]) {
    const top = weakKeys[0]
    tips.push({
      id: `weak-${top.key}`,
      priority: 'high',
      title: say(`Fix "${top.label}" (${top.finger})`, `"${top.label}" सुधारें (${top.finger})`),
      body: say(
        `This key is your biggest leak — ${top.misses} ${top.misses === 1 ? 'miss' : 'misses'} at ${top.accuracy}% accuracy. Drill it slowly until misses drop.`,
        `सबसे अधिक चूक इसी कुंजी पर है — ${top.misses} गलत, शुद्धता ${top.accuracy}%। चूक घटने तक इसे धीरे-धीरे दोहराएँ।`,
      ),
      action: lessonForKey(top.key, lang),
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
      title: say('Several keys need attention', 'कई कुंजियों पर ध्यान चाहिए'),
      body: say(
        `Focus order: ${cluster}. One short Learn burst on each is better than racing Exam with the same mistakes.`,
        `इस क्रम में अभ्यास करें: ${cluster}। उन्हीं गलतियों के साथ परीक्षा देने से बेहतर है कि हर कुंजी पर सीखें में थोड़ा अभ्यास करें।`,
      ),
      action: lessonAction('both-mix', lang),
    })
  }

  if (recentNet > 0 && bestNet > 0 && recentNet < bestNet - 12) {
    tips.push({
      id: 'under-best',
      priority: 'medium',
      title: say('Below your personal best', 'आपके सर्वोत्तम से नीचे'),
      body: say(
        `Recent average is ${Math.round(recentNet)} net vs best ${bestNet}. Keep accuracy high and use Exam with a short timer to rebuild race pace.`,
        `हाल का औसत ${Math.round(recentNet)} नेट है, सर्वोत्तम ${bestNet}। शुद्धता ऊँची रखें और कम समय की परीक्षा से गति वापस बनाएँ।`,
      ),
      action: { label: say('Open Exam', 'परीक्षा खोलें'), href: '/exam' },
    })
  }

  if (recentAcc >= 95 && recentNet >= 40) {
    tips.push({
      id: 'exam-ready',
      priority: 'low',
      title: say('Prove it under a clock', 'अब घड़ी के साथ परखें'),
      body: say(
        'Accuracy is solid. Take a timed Exam passage (English or Mixed) so net WPM is measured like a competition run.',
        'शुद्धता अच्छी है। अब समयबद्ध परीक्षा अनुच्छेद टाइप करें, ताकि नेट गति असली परीक्षा की तरह मापी जाए।',
      ),
      action: { label: say('Open Exam', 'परीक्षा खोलें'), href: '/exam' },
    })
  }

  if (tips.length === 0) {
    tips.push({
      id: 'keep-going',
      priority: 'low',
      title: say('Keep building volume', 'अभ्यास जारी रखें'),
      body: say(
        'No sharp weak spot yet. Alternate Practice chapters with a short Exam so your guide has more mistake data to work with.',
        'अभी कोई बड़ी कमज़ोरी नहीं दिखी। अभ्यास के अध्याय और छोटी परीक्षा बारी-बारी से करें, ताकि मार्गदर्शिका को और डेटा मिले।',
      ),
      action: { label: say('Open Practice', 'अभ्यास खोलें'), href: '/practice' },
    })
  }

  const keystrokeTotal = Object.values(keys).reduce(
    (sum, perf) => sum + perf.correct + perf.incorrect,
    0,
  )
  const total = keystrokeTotal.toLocaleString()
  const sample =
    mockCount > 0
      ? say(
          `Based on ${mockCount} mock${mockCount === 1 ? '' : 's'} and ${total} keystrokes`,
          `${mockCount} मॉक और ${total} कीस्ट्रोक के आधार पर`,
        )
      : say(
          `Based on ${runCount} counted run${runCount === 1 ? '' : 's'} and ${total} keystrokes`,
          `${runCount} गिने गए रन और ${total} कीस्ट्रोक के आधार पर`,
        )
  const top = weakKeys[0]
  const summary = top
    ? say(
        `${sample}, your top leak is "${top.label}" (${top.misses} ${
          top.misses === 1 ? 'miss' : 'misses'
        } on that key).`,
        `${sample} सबसे अधिक चूक "${top.label}" पर है (${top.misses} गलत)।`,
      )
    : say(
        `${sample}. Keep typing so weak keys can be ranked.`,
        `${sample}। टाइप करते रहें ताकि कमज़ोर कुंजियाँ क्रम से दिखें।`,
      )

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

export function fingerHintForKey(key: string, lang: UiLang = 'en'): string {
  const f = fingerFor(key)
  if (!f) {
    return lang === 'hi' ? 'चिह्न ठीक वैसा ही टाइप करें।' : 'Type the symbol exactly as shown.'
  }
  const keys = f.keys
    .filter((k) => !/[0-9\-=\[\]]/.test(k))
    .map((k) => fingerKeyLabel(k))
    .join(' ')
  return lang === 'hi'
    ? `${fingerName(f.name, lang)} से दबाएँ · कुंजियाँ ${keys}`
    : `Use ${f.name} · keys ${keys}`
}
