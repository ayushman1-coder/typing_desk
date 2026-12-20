import { runAcceptanceChecks } from '../src/lib/examScore'
import { runRemingtonAcceptance } from '../src/lib/remington'
import { PRACTICE_CHAPTERS } from '../src/data/practiceWords'
import { ENGLISH_PASSAGES, HINDI_PASSAGES } from '../src/data/examPassages'
import { EXAM_SAMPLE_PAPERS } from '../src/data/examSamplePapers'
import { EXAM_PRESETS, getPreset, wordsFor } from '../src/data/examPresets'
import { scoreExam, mistakesOnAttempt, compareExamText } from '../src/lib/examScore'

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

if (fails.length) {
  console.error(fails.join('\n'))
  process.exit(1)
}
console.log('selftest PASS')
console.log(
  `chapters ${PRACTICE_CHAPTERS.map((c) => c.levels.reduce((n, l) => n + l.words.length, 0)).join(',')}`,
)
console.log(`passages EN ${ENGLISH_PASSAGES.length} HI ${HINDI_PASSAGES.length}`)
