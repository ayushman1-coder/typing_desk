import { runAcceptanceChecks } from '../src/lib/examScore'
import { runRemingtonAcceptance } from '../src/lib/remington'
import { CODE_LINES } from '../src/data/codeLines'
import { PRACTICE_CHAPTERS } from '../src/data/practiceWords'
import { ENGLISH_PASSAGES, HINDI_PASSAGES } from '../src/data/examPassages'
import { EXAM_SAMPLE_PAPERS } from '../src/data/examSamplePapers'
import { EXAM_PRESETS, getPreset, wordsFor } from '../src/data/examPresets'
import { scoreExam, mistakesOnAttempt } from '../src/lib/examScore'

import { buildBankText, trimPassage } from '../src/data/examPassages'
import { pickSamplePaper } from '../src/data/examSamplePapers'
import { durationFor, passageCharsFor } from '../src/data/examPresets'
import { minuteSamples } from '../src/lib/examScore'
import { EXTRA_MARKS, typeHindiKey } from '../src/lib/hindiInput'
import { INSCRIPT_BY_KEY } from '../src/lib/inscript'
import { emptyRemington, remingtonTypeText } from '../src/lib/remington'
import { mergeCloud, newKeyStats, newSessions } from '../src/lib/cloudSync'
import { keyTier, mergeKeyStats, type KeyPerfMap } from '../src/lib/keyStats'
import type { TestResult } from '../src/lib/stats'
import { formatModeLabel } from '../src/lib/storage'
import { formatDayMonthYear, localDay } from '../src/lib/dates'

import { goalMet, goalsFor, goalValue } from '../src/lib/examGoals'
import { buildGoalTasks, buildTasks, daysUntil, goalProgress, taskProgress, topMistakes } from '../src/lib/dailyPlan'
import { lessonForKey, weakestKey } from '../src/lib/weakestKey'
import type { ExamMock, Onboarding } from '../src/lib/examStorage'

const fails: string[] = [
  ...runAcceptanceChecks().map((f) => `exam: ${f}`),
  ...runRemingtonAcceptance().map((f) => `remington: ${f}`),
]

for (const ch of PRACTICE_CHAPTERS) {
  if (ch.levels.length !== 3) fails.push(`ch ${ch.id} has ${ch.levels.length} levels (want 3)`)
  const stems = ch.levels.flatMap((l) =>
    l.words.map((w) => w.replace(/[^a-z]/gi, '').toLowerCase()),
  )
  if (stems.length < 200 || stems.length > 250) {
    fails.push(`ch ${ch.id} has ${stems.length} stems`)
  }
  if (new Set(stems).size !== stems.length) fails.push(`ch ${ch.id} has repeats`)
  // Stems must stay plain — formatting is applied at fill time.
  for (const w of ch.levels.flatMap((l) => l.words)) {
    if (w !== w.toLowerCase() || /[^a-z]/.test(w)) {
      fails.push(`ch ${ch.id} has preformatted stem ${w}`)
      break
    }
  }
}

const all = PRACTICE_CHAPTERS.flatMap((ch) =>
  ch.levels.flatMap((l) => l.words.map((w) => w.replace(/[^a-z]/gi, '').toLowerCase())),
)
if (new Set(all).size !== all.length) fails.push('curriculum has repeated stems')
for (const bad of ['usr', 'tue', 'eur', 'aug', 'oct', 'dec', 'jan', 'nov', 'rss', 'usa', 'url', 'dvd']) {
  if (all.includes(bad)) fails.push(`chapter token ${bad} is not an ordinary word`)
}

if (ENGLISH_PASSAGES.length < 30) fails.push('need 30 English passages')
if (HINDI_PASSAGES.length < 30) fails.push('need 30 Hindi passages')
if (!EXAM_PRESETS.some((p) => p.id === 'railway')) fails.push('missing railway preset')
for (const preset of EXAM_PRESETS) {
  if (!preset.schemeBrief?.length || !preset.schemeBriefHi?.length) {
    fails.push(`missing brief scheme ${preset.id}`)
  }
  if (preset.schemeBrief.length !== preset.schemeBriefHi.length) {
    fails.push(`brief scheme language mismatch ${preset.id}`)
  }
  for (const line of [...preset.schemeBrief, ...preset.schemeBriefHi]) {
    if (line.length > 140) fails.push(`brief scheme line too long ${preset.id}`)
  }
}
for (const id of [
  'dsssb-ja',
  'dsssb-jja',
  'epfo-ssa',
  'upsssc-ja',
  'rssb-clerk',
  'sci-jca',
  'dhc-jja',
  'patna-hc',
  'allahabad-hc',
  'bssc-ldc',
]) {
  const preset = EXAM_PRESETS.find((p) => p.id === id)
  if (!preset) fails.push(`missing preset ${id}`)
  else if (!preset.scheme || !preset.schemeHi) fails.push(`missing scheme ${id}`)
  const langs = preset?.language === 'either' ? (['english', 'hindi'] as const) : ([preset?.language ?? 'english'] as const)
  for (const lang of langs) {
    if (lang !== 'english' && lang !== 'hindi') continue
    const papers = EXAM_SAMPLE_PAPERS[id]?.[lang] ?? []
    if (papers.length < 2) fails.push(`${id} ${lang} needs 2 sample papers`)
    const need = preset ? wordsFor(preset, lang) : 0
    for (const paper of papers) {
      if (paper.wordCount < need) fails.push(`${paper.id} has ${paper.wordCount} words, need ${need}`)
    }
  }
}

{
  const rssb = getPreset('rssb-clerk')
  const paper = EXAM_SAMPLE_PAPERS['rssb-clerk']?.english?.[0]
  if (paper) {
    const perfect = scoreExam({
      passage: paper.text,
      typed: paper.text,
      durationSec: 600,
      preset: rssb,
      category: 'UR',
      language: 'english',
    })
    if (!perfect.qualified || perfect.marks !== 25) {
      fails.push(`RSSB perfect paper should score 25, got ${perfect.marks}`)
    }
  }
  const alld = getPreset('allahabad-hc')
  const alldPaper = EXAM_SAMPLE_PAPERS['allahabad-hc']?.english?.[0]
  if (alldPaper) {
    const perfect = scoreExam({
      passage: alldPaper.text,
      typed: alldPaper.text,
      durationSec: 1200,
      preset: alld,
      category: 'UR',
      language: 'english',
    })
    if (!perfect.qualified || perfect.marks !== 50) {
      fails.push(`Allahabad perfect paper should score 50, got ${perfect.marks}`)
    }
  }
  const sci = getPreset('sci-jca')
  const sciPaper = EXAM_SAMPLE_PAPERS['sci-jca']?.english?.[0]
  if (sciPaper) {
    const shortTyped = sciPaper.text.split(/\s+/).slice(0, 15).join(' ')
    const short = scoreExam({
      passage: sciPaper.text,
      typed: shortTyped,
      durationSec: 30,
      preset: sci,
      category: 'UR',
      language: 'english',
    })
    const units = mistakesOnAttempt(sciPaper.text, shortTyped)
    if (units > 0) fails.push(`Supreme Court short clean attempt counted ${units} mistakes`)
    if (short.errorPercent > 0) fails.push(`Supreme Court short attempt error ${short.errorPercent}% is inflated`)
    if (short.failReasons.some((r) => r.startsWith('Mistakes'))) {
      fails.push(`Supreme Court short clean attempt failed the mistake limit: ${short.failReasons.join(' ')}`)
    }
    if (short.fullMistakes !== 0 || short.halfMistakes !== 0) {
      fails.push(`Supreme Court short clean attempt showed ${short.fullMistakes} full and ${short.halfMistakes} half`)
    }
  }
}

// Every exam: a clean typist above the target passes, and a few words cannot.
for (const preset of EXAM_PRESETS) {
  if (preset.id === 'custom') continue
  const langs = preset.language === 'either' ? (['english', 'hindi'] as const) : [preset.language]
  for (const lang of langs) {
    const paper =
      pickSamplePaper(preset.id, lang)?.text ??
      buildBankText(lang, 0, {
        targetKeyDepressions: preset.targetKeyDepressions,
        targetWords: wordsFor(preset, lang),
      }).text
    const passage = trimPassage(paper, passageCharsFor(preset, lang))
    const examDurationSec = durationFor(preset, 'UR') * 60
    const score = (typed: string, durationSec: number) =>
      scoreExam({ passage, typed, durationSec, examDurationSec, preset, category: 'UR', language: lang })
    const words = passage.split(/\s+/)

    const early = score(words.slice(0, 10).join(' '), 12)
    if (early.qualified) fails.push(`${preset.id} ${lang}: 10 words in 12 seconds qualified`)

    // EPFO and RSSB count real words, not five-character words, so leave a margin.
    const wpm = ((lang === 'hindi' ? preset.wpmHindi : preset.wpmEnglish) || 27) * 1.2
    const chars = Math.round(wpm * 5 * (examDurationSec / 60))
    const typed = passage.slice(0, chars)
    const clean = score(typed, Math.min(examDurationSec, Math.round((typed.length / 5 / wpm) * 60)))
    if (!clean.qualified) {
      fails.push(`${preset.id} ${lang}: clean typist failed (${clean.failReasons.join('; ')})`)
    }

    // My Plan must agree with the exam result: all goals met means qualified.
    const goals = goalsFor(preset, lang)
    const met = (s: typeof clean) => goals.every((g) => goalMet(g, goalValue(g, s)))
    if (!met(clean)) fails.push(`${preset.id} ${lang}: qualified, but My Plan shows a gap`)
    if (met(early)) fails.push(`${preset.id} ${lang}: not qualified, but My Plan shows no gap`)
    if (goals.some((g) => !(g.need > 0))) fails.push(`${preset.id} ${lang}: a goal has no number`)

    const skipped = [...words.slice(0, 20), ...words.slice(21, 120)].join(' ')
    const units = mistakesOnAttempt(passage, skipped)
    if (units !== 1) fails.push(`${preset.id} ${lang}: one skipped word counted ${units} mistakes`)
  }
}

{
  // InScript: type the whole Hindi bank through the key map.
  const keyFor = new Map<string, [string, boolean]>()
  for (const [key, label] of Object.entries(INSCRIPT_BY_KEY)) {
    if (Array.from(label.shift).length === 1) keyFor.set(label.shift, [key, true])
    keyFor.set(label.primary, [key, false])
  }
  const missing = new Set<string>()
  let state = emptyRemington()
  const text = HINDI_PASSAGES.map((p) => p.text).join(' ')
  for (const ch of text) {
    const stroke = keyFor.get(ch)
    if (stroke) state = typeHindiKey('inscript', state, stroke[0], stroke[1])
    else {
      if (!EXTRA_MARKS.inscript.includes(ch)) missing.add(ch)
      state = { ...state, text: state.text + ch }
    }
  }
  if (missing.size) fails.push(`InScript cannot type: ${[...missing].join(' ')}`)
  if (state.text !== text) fails.push('InScript round trip changed the text')

  for (const [keys, want] of [
    ['Hkkjr', 'भारत'],
    ['ds', 'के'],
    ['yksx', 'लोग'],
    ['ijh{kk', 'परीक्षा'],
    ['vkSj', 'और'],
    ['fgUnh', 'हिन्दी'],
  ] as const) {
    const got = remingtonTypeText(keys)
    if (got !== want) fails.push(`Remington ${keys}: got ${got}, want ${want}`)
  }
}

{
  const perf = (n: number): KeyPerfMap => ({
    a: { correct: n, incorrect: 0, correctMs: n * 200, samples: Array(n).fill(200), outcomes: Array(n).fill(1) },
  })
  const run = (id: string, at: number) => ({ id, at, counted: true }) as TestResult
  const total = (m: KeyPerfMap) => m.a?.correct ?? 0
  let cloudKeys: KeyPerfMap = {}
  const sync = (keys: KeyPerfMap, history: TestResult[], baseline: Parameters<typeof newKeyStats>[1], sub = 'u1') => {
    const sent = newKeyStats(keys, baseline)
    cloudKeys = mergeKeyStats(cloudKeys, sent)
    const sessions = newSessions(history, baseline)
    cloudRuns = [...cloudRuns, ...sessions]
    return mergeCloud({ sub, baseline, sentFrom: keys, localKeys: keys, localHistory: history, cloud: { keyStats: cloudKeys, sessions: cloudRuns } })
  }
  let cloudRuns: TestResult[] = []
  const first = sync(perf(10), [run('r1', 1)], null)
  const again = sync(first.keys, first.history, first.baseline)
  if (total(cloudKeys) !== 10 || total(again.keys) !== 10) fails.push(`second sync doubled totals: ${total(cloudKeys)}`)
  const other = sync({}, [], null)
  if (total(other.keys) !== 10 || other.history.length !== 1) fails.push('second device did not get the progress')
  const more = sync(mergeKeyStats(other.keys, perf(5)), [run('r2', 2), ...other.history], other.baseline)
  if (total(more.keys) !== 15) fails.push(`second device total ${total(more.keys)}, want 15`)
  const back = sync(again.keys, again.history, again.baseline)
  if (total(back.keys) !== 15 || back.history.length !== 2) fails.push('first device did not get the new run')
  const discarded = sync(back.keys, back.history.filter((r) => r.id !== 'r1'), back.baseline)
  if (discarded.history.some((r) => r.id === 'r1')) fails.push('a discarded run came back')
  cloudKeys = {}
  cloudRuns = []
  const kept = sync(discarded.keys, discarded.history, discarded.baseline)
  if (total(kept.keys) !== 15) fails.push('deleting the cloud copy wiped this device')
}

{
  const now = new Date(2026, 11, 24, 9, 0)
  const target = (over: Partial<Onboarding> = {}): Onboarding => ({
    presetId: 'ssc-chsl-ldc-en', language: 'english', category: 'UR', examDate: '', level: 'knows', ...over,
  })
  const mockAt = (daysAgo: number) => {
    const preset = getPreset('ssc-chsl-ldc-en')
    const passage = 'The clerk shall check the list. The list is kept in the office.'
    const typed = 'the clerk shall chek the list.'
    return {
      at: new Date(2026, 11, 24 - daysAgo, 8, 0).getTime(), presetId: preset.id, language: 'english',
      durationSec: 600, passage, typed,
      score: scoreExam({ passage, typed, durationSec: 600, examDurationSec: 600, preset, category: 'UR', language: 'english' }),
    } as ExamMock
  }
  const kinds = (t: Onboarding, mocks: ExamMock[] = [], weakKey: string | null = null) =>
    buildTasks({ target: t, mocks, weakKey, chartSeen: false, now }).map((x) => x.kind).join()
  const want = (name: string, got: unknown, expected: unknown) => {
    if (JSON.stringify(got) !== JSON.stringify(expected)) fails.push(`plan ${name}: got ${JSON.stringify(got)}`)
  }
  want('first day', kinds(target()), 'lesson,lesson,mock')
  want('beginner', kinds(target({ level: 'new' })), 'chart,learn,lesson')
  want('mock yesterday, no date', kinds(target(), [mockAt(1)]), 'lesson,lesson,live')
  want('mock yesterday, 10 days left', kinds(target({ examDate: '2027-01-03' }), [mockAt(1)]), 'lesson,lesson,mock')
  want('mock yesterday, 30 days left', kinds(target({ examDate: '2027-01-23' }), [mockAt(1)]), 'lesson,lesson,live')
  want('exam day', kinds(target({ examDate: '2026-12-24' })), 'lesson')
  want('hindi', kinds(target({ language: 'hindi', presetId: 'ssc-chsl-ldc-hi' })), 'live,chart,mock')
  want('days', daysUntil('2027-01-03', now), 10)
  want('final week', (buildTasks({ target: target({ examDate: '2026-12-28' }), mocks: [mockAt(1)], weakKey: 't', chartSeen: true, now })[2] as { count?: number }).count, 2)
  // Unfinished words are not reported as skipped words.
  want('mistakes', topMistakes([mockAt(0)]).map((m) => [m.kind, m.count]), [['spelling', 1], ['capital', 1]])
  for (const w of [null, 't', 'm', 'a', ',']) {
    const [a, b] = buildTasks({ target: target(), mocks: [mockAt(0)], weakKey: w, chartSeen: true, now })
    if (a?.kind === 'lesson' && b?.kind === 'lesson' && a.lesson === b.lesson) fails.push(`plan repeats ${a.lesson}`)
  }
  const run = (mode: string, durationSec: number, daysAgo = 0) =>
    ({ mode, durationSec, counted: true, at: new Date(2026, 11, 24 - daysAgo, 7).getTime() }) as TestResult
  const warm = buildTasks({ target: target(), mocks: [], weakKey: null, chartSeen: true, now })[0]!
  want('progress', taskProgress(warm, target(), [run('practice:mix:both-mix', 200), run('practice:mix:both-mix', 160), run('practice:mix:both-mix', 900, 1), run('practice:mix:capitals', 300)], [], now)?.have, 6)
  const goalKinds = (level: 'new' | 'knows', code: boolean) =>
    buildGoalTasks({ goal: { wpm: 40, level, code }, weakKey: null, chartSeen: false, now })
      .map((x) => (x.kind === 'lesson' ? x.lesson : x.kind))
      .join()
  want('no exam, beginner', goalKinds('new', false), 'chart,learn,both-up')
  want('no exam, coding', goalKinds('knows', true), 'both-mix,code,live')
  const speed = (mode: string, netWpm: number) => ({ ...run(mode, 60), netWpm, accuracy: 96 }) as TestResult
  want('goal leaves code out', goalProgress([speed('practice:mix:code', 9), speed('learn:adaptive', 30), speed('practice:ch1:L1', 40), speed('exam:hindi:5m:150w', 5)]), { runs: 2, wpm: 35, error: 4 })
  if (CODE_LINES.some((line) => !/^[ -~]+$/.test(line) || line !== line.trim() || line.includes('  '))) fails.push('code lines need plain keyboard signs')
  const perf = (correct: number, incorrect: number) => ({ correct, incorrect, correctMs: correct * 200, samples: [], outcomes: [] })
  want('weakest', weakestKey({ t: perf(60, 20), e: perf(100, 5), q: perf(3, 9), क: perf(30, 30) }, 'english'), 't')
  // Colours come from each key's own accuracy, whatever order the keys were saved in.
  want('same accuracy, same colour', keyTier(perf(100, 0)) === keyTier(perf(40, 0)), true)
  want(
    'colour bands',
    [perf(84, 16), perf(85, 15), perf(917, 83), perf(92, 8), perf(96, 4), perf(99, 1), perf(20, 0)].map(keyTier).join(' '),
    'more-weak weak weak average strong super-strong insufficient',
  )
  want('weakest is the most missed', weakestKey({ t: perf(96, 4), e: perf(85, 15) }, 'english'), 'e')
  want('run name', formatModeLabel('practice:mix:both-up', 'hi'), 'छोटे अक्षर, ऊपरी पंक्ति')
  want('chapter name', formatModeLabel('practice:ch2:L3', 'en'), 'Chapter 2, level 3')
  want('live exam name', formatModeLabel('exam:english:10m:300w', 'en'), 'Live practice, English, 10 min')
  want('date', formatDayMonthYear('2027-02-04', 'en'), '4 February 2027')
  want('date in Hindi', formatDayMonthYear('2027-02-04', 'hi'), '4 फ़रवरी 2027')
  want('weakest none', weakestKey({ t: perf(100, 1) }, 'english'), null)
  want('lesson', ['t', 'n', 'a', ','].map(lessonForKey), ['both-up', 'both-down', 'both-mix', 'punctuation'])
}

{
  const m = minuteSamples([200, 100], 90_000)
  if (m.length !== 2 || m[0].wpm !== 40 || m[1].wpm !== 40) fails.push(`minute speeds ${JSON.stringify(m)}`)
  if (localDay(new Date(2026, 11, 24, 3, 0)) !== '2026-12-24') fails.push('streak day is not the local day')
}

if (fails.length) {
  console.error(fails.join('\n'))
  process.exit(1)
}
console.log('selftest PASS')
console.log(
  `chapters ${PRACTICE_CHAPTERS.map((c) => c.levels.reduce((n, l) => n + l.words.length, 0)).join(',')}`,
)
console.log(`passages EN ${ENGLISH_PASSAGES.length} HI ${HINDI_PASSAGES.length}`)
