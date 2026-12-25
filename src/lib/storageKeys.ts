/**
 * Canonical localStorage keys for Typing Desk.
 * Legacy "meridian-*" keys are still read so existing progress is not lost.
 */

export function readStorage(primary: string, ...legacy: string[]): string | null {
  try {
    const hit = localStorage.getItem(primary)
    if (hit != null) return hit
    for (const key of legacy) {
      const old = localStorage.getItem(key)
      if (old != null) return old
    }
  } catch {
    /* ignore */
  }
  return null
}

export function writeStorage(primary: string, value: string, ...legacyToClear: string[]): void {
  try {
    localStorage.setItem(primary, value)
    for (const key of legacyToClear) {
      localStorage.removeItem(key)
    }
  } catch {
    /* ignore */
  }
}

export function removeStorage(...keys: string[]): void {
  try {
    for (const key of keys) localStorage.removeItem(key)
  } catch {
    /* ignore */
  }
}

let runs = 0
const listeners = new Set<() => void>()

/** Tell open views that the saved runs changed. */
export function runsChanged(): void {
  runs += 1
  for (const listener of listeners) listener()
}

export const runsVersion = () => runs

export function subscribeRuns(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const STORAGE = {
  history: 'typing-desk-history-v1',
  historyLegacy: 'meridian-history-v1',
  keyStats: 'typing-desk-key-stats-v2',
  keyStatsLegacyV2: 'meridian-key-stats-v2',
  keyStatsLegacyV1: 'meridian-key-stats-v1',
  mocks: 'typing-desk-exam-mocks-v1',
  mocksLegacy: 'meridian-exam-mocks-v1',
  onboarding: 'typing-desk-onboarding-v1',
  onboardingLegacy: 'meridian-onboarding-v1',
  uiLang: 'typing-desk-ui-lang',
  uiLangLegacy: 'meridian-ui-lang',
  hindiLayout: 'typing-desk-hindi-layout',
  hindiLayoutLegacy: 'meridian-hindi-layout',
  streak: 'typing-desk-streak-v1',
  streakLegacy: 'meridian-streak-v1',
  plan: 'typing-desk-plan-v1',
  typingGoal: 'typing-desk-typing-goal-v1',
  chartSeen: 'typing-desk-chart-seen',
  examDraft: 'typing-desk-exam-draft-v1',
  syncBaseline: 'typing-desk-sync-baseline-v1',
  signedIn: 'typing-desk-signed-in',
  phoneAck: 'typing-desk-phone-ack',
  phoneAckLegacy: 'meridian-phone-ack',
  keySound: 'typing-desk-key-sound',
  theme: 'typing-desk-theme',
  themeLegacy: 'meridian-theme',
} as const
