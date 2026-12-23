import { localDay } from './dates'
import { getPreset } from '../data/examPresets'
import type { ExamMock, Onboarding } from './examStorage'
import { t, type UiLang } from './i18n'
import { EXAM_MISTAKE_RULES, type MistakeKind } from '../data/examRules'

const LEARN_FOR: Record<
  MistakeKind,
  { href: string; lesson?: string; label: string; labelHi: string }
> = {
  omitted: { href: '/practice', lesson: 'both-mix', label: 'Practice · Both rows', labelHi: 'अभ्यास · दोनों पंक्तियाँ' },
  substituted: { href: '/practice', lesson: 'both-mix', label: 'Practice · Both rows', labelHi: 'अभ्यास · दोनों पंक्तियाँ' },
  extra: { href: '/practice', lesson: 'both-mix', label: 'Practice · Both rows', labelHi: 'अभ्यास · दोनों पंक्तियाँ' },
  spelling: { href: '/practice', lesson: 'both-up', label: 'Practice · Small letters, upper row', labelHi: 'अभ्यास · छोटे अक्षर, ऊपरी पंक्ति' },
  incomplete: { href: '/', label: 'Learn · Adaptive', labelHi: 'सीखें · अनुकूल' },
  repeated: { href: '/practice', lesson: 'both-down', label: 'Practice · Small letters, lower row', labelHi: 'अभ्यास · छोटे अक्षर, निचली पंक्ति' },
  capital: { href: '/practice', lesson: 'capitals', label: 'Practice · Capitals', labelHi: 'अभ्यास · बड़े अक्षर' },
  spacing: { href: '/practice', lesson: 'punctuation', label: 'Practice · Punctuation', labelHi: 'अभ्यास · विराम चिह्न' },
  punctuation: { href: '/practice', lesson: 'punctuation', label: 'Practice · Punctuation', labelHi: 'अभ्यास · विराम चिह्न' },
  paragraph: { href: '/exam', label: 'Real exam mock', labelHi: 'वास्तविक परीक्षा मॉक' },
}

export function daysUntil(examDate: string): number | null {
  if (!examDate) return null
  // Whole calendar days in the learner's own time zone.
  const exam = Date.parse(`${examDate}T00:00:00`)
  const today = Date.parse(`${localDay()}T00:00:00`)
  if (!Number.isFinite(exam)) return null
  return Math.round((exam - today) / 86_400_000)
}

export function mistakeCounts(mocks: ExamMock[]): Record<MistakeKind, number> {
  const counts = Object.fromEntries(
    Object.keys(EXAM_MISTAKE_RULES).map((k) => [k, 0]),
  ) as Record<MistakeKind, number>
  for (const mock of mocks) {
    for (const m of mock.score.comparison.mistakes) {
      counts[m.kind] += 1
    }
  }
  return counts
}

export function rankedMistakeTypes(mocks: ExamMock[], lang: UiLang = 'en'): {
  kind: MistakeKind
  count: number
  impact: string
  drill: { href: string; lesson?: string; label: string }
}[] {
  const counts = mistakeCounts(mocks)
  const totalFull = mocks.reduce((s, m) => s + m.score.fullMistakes, 0)
  const totalHalf = mocks.reduce((s, m) => s + m.score.halfMistakes, 0)
  const words = mocks.reduce((s, m) => s + m.score.comparison.passageWords, 0) || 1
  const current = Math.min(
    100,
    Math.round(((totalFull + totalHalf / 2) * 100 * 10) / words) / 10,
  )
  return (Object.keys(counts) as MistakeKind[])
    .map((kind) => {
      const count = counts[kind]
      const weight = EXAM_MISTAKE_RULES[kind].severity === 'full' ? 1 : 0.5
      const next = Math.min(
        100,
        Math.max(
          0,
          Math.round(((totalFull + totalHalf / 2 - count * weight) * 100 * 10) / words) / 10,
        ),
      )
      return {
        kind,
        count,
        impact:
          count > 0
            ? lang === 'hi'
              ? `${EXAM_MISTAKE_RULES[kind].labelHi} सुधारने से त्रुटि ${current}% से ${next}% हो जाएगी।`
              : `Fixing ${EXAM_MISTAKE_RULES[kind].label.toLowerCase()} would cut your error % from ${current}% to ${next}%.`
            : '',
        drill: {
          ...LEARN_FOR[kind],
          label: lang === 'hi' ? LEARN_FOR[kind].labelHi : LEARN_FOR[kind].label,
        },
      }
    })
    .filter((r) => r.count > 0)
    .sort((a, b) => b.count - a.count)
}

export function frequentWrongWords(mocks: ExamMock[], limit = 8): { word: string; n: number }[] {
  const map = new Map<string, number>()
  for (const mock of mocks) {
    for (const m of mock.score.comparison.mistakes) {
      if (m.kind === 'spelling' || m.kind === 'substituted' || m.kind === 'incomplete') {
        const w = (m.expected ?? m.typed ?? '').toLowerCase()
        if (!w) continue
        map.set(w, (map.get(w) ?? 0) + 1)
      }
    }
  }
  return [...map.entries()]
    .map(([word, n]) => ({ word, n }))
    .sort((a, b) => b.n - a.n)
    .slice(0, limit)
}

export function dailyPlan(
  onboard: Onboarding | null,
  mocks: ExamMock[],
  lang: UiLang = 'en',
): string {
  const hi = lang === 'hi'
  const days = onboard ? daysUntil(onboard.examDate) : null
  const top = rankedMistakeTypes(mocks, lang)[0]
  const drill = top?.drill.label ?? (hi ? 'सीखें · अनुकूल' : 'Learn · Adaptive')
  const preset = onboard ? getPreset(onboard.presetId) : null
  if (days != null && days >= 0 && days <= 14) {
    const when = hi
      ? days === 0
        ? 'परीक्षा आज है'
        : `परीक्षा में ${days} दिन`
      : days === 0
        ? 'Exam today'
        : `Exam in ${days} day${days === 1 ? '' : 's'}`
    return hi
      ? `${when}: 1 पूरा मॉक (${preset?.nameHi}) और 10 मिनट ${drill}।`
      : `${when}: 1 full mock (${preset?.name}) plus 10 min ${drill}.`
  }
  if (days != null && days > 14 && days <= 45) {
    return hi
      ? `10 मिनट ${drill} → इस सप्ताह 1 समयबद्ध मॉक। अंतिम 14 दिनों में दो पूरे मॉक।`
      : `10 min ${drill} → 1 timed mock this week. Two full mocks in the last 14 days.`
  }
  return hi ? `10 मिनट ${drill} → 1 वास्तविक परीक्षा मॉक।` : `10 min ${drill} → 1 real-exam mock.`
}

export function readinessLine(
  mocks: ExamMock[],
  onboard: Onboarding | null,
  lang: UiLang = 'en',
): string {
  const examLang = onboard?.language
  const recent = mocks.filter((m) => !examLang || m.language === examLang).slice(0, 5)
  if (recent.length === 0) return t(lang).noMocksReady
  const q = recent.filter((m) => m.score.qualified).length
  return lang === 'hi'
    ? `पिछले ${recent.length} वास्तविक परीक्षा मॉक में से ${q} में उत्तीर्ण।`
    : `Qualified in ${q} of your last ${recent.length} real-exam mock${recent.length === 1 ? '' : 's'}.`
}

export function latestAverages(mocks: ExamMock[], lang?: string) {
  const rows = mocks.filter((m) => !lang || m.language === lang).slice(0, 5)
  if (rows.length === 0) return { wpm: 0, error: 0, n: 0 }
  return {
    wpm: Math.round(rows.reduce((s, m) => s + m.score.netWpm, 0) / rows.length),
    error: Math.min(
      100,
      Math.round((rows.reduce((s, m) => s + m.score.errorPercent, 0) / rows.length) * 10) / 10,
    ),
    n: rows.length,
  }
}

export function averagesByLanguage(mocks: ExamMock[]) {
  return {
    english: latestAverages(mocks, 'english'),
    hindi: latestAverages(mocks, 'hindi'),
  }
}

export function presetLabel(onboard: Onboarding | null): string {
  if (!onboard) return 'No target yet'
  return getPreset(onboard.presetId).name
}
