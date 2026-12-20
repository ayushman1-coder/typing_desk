import { getPreset } from '../data/examPresets'
import type { ExamMock, Onboarding } from './examStorage'
import { EXAM_MISTAKE_RULES, type MistakeKind } from '../data/examRules'

const LEARN_FOR: Record<MistakeKind, { href: string; lesson?: string; label: string }> = {
  omitted: { href: '/practice', lesson: 'both-mix', label: 'Practice · Both rows' },
  substituted: { href: '/practice', lesson: 'both-mix', label: 'Practice · Both rows' },
  extra: { href: '/practice', lesson: 'both-mix', label: 'Practice · Both rows' },
  spelling: { href: '/practice', lesson: 'both-up', label: 'Practice · Small letters, upper row' },
  incomplete: { href: '/', label: 'Learn · Adaptive' },
  repeated: { href: '/practice', lesson: 'both-down', label: 'Practice · Small letters, lower row' },
  capital: { href: '/practice', lesson: 'capitals', label: 'Practice · Capitals' },
  spacing: { href: '/practice', lesson: 'punctuation', label: 'Practice · Punctuation' },
  punctuation: { href: '/practice', lesson: 'punctuation', label: 'Practice · Punctuation' },
  paragraph: { href: '/exam', label: 'Real exam mock' },
}

export function daysUntil(examDate: string): number | null {
  if (!examDate) return null
  const t = Date.parse(examDate)
  if (!Number.isFinite(t)) return null
  return Math.ceil((t - Date.now()) / 86_400_000)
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

export function rankedMistakeTypes(mocks: ExamMock[]): {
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
            ? `Fixing ${EXAM_MISTAKE_RULES[kind].label.toLowerCase()} would cut your error % from ${current}% to ${next}%.`
            : '',
        drill: LEARN_FOR[kind],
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

export function dailyPlan(onboard: Onboarding | null, mocks: ExamMock[]): string {
  const days = onboard ? daysUntil(onboard.examDate) : null
  const top = rankedMistakeTypes(mocks)[0]
  const drill = top?.drill.label ?? 'Learn · Capitals'
  if (days != null && days >= 0 && days <= 14) {
    return `Exam in ${days} day${days === 1 ? '' : 's'}: 1 full mock (${onboard?.presetId ?? 'preset'}) plus 10 min ${drill}.`
  }
  if (days != null && days > 14 && days <= 45) {
    return `10 min ${drill} → 1 timed mock this week. Two full mocks in the last 14 days.`
  }
  return `10 min ${drill} → 1 real-exam mock (15 min if DEST / CPCT).`
}

export function readinessLine(mocks: ExamMock[], onboard: Onboarding | null): string {
  const lang = onboard?.language
  const recent = mocks.filter((m) => !lang || m.language === lang).slice(0, 5)
  if (recent.length === 0) return 'Sit a real-exam mock to see readiness against your target.'
  const q = recent.filter((m) => m.score.qualified).length
  return `Qualified in ${q} of your last ${recent.length} real-exam mock${recent.length === 1 ? '' : 's'}.`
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
