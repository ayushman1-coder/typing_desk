import { EXAM_PAGES } from '../src/data/examPages'
import { EXAM_PRESETS, getPreset, type ExamPresetId } from '../src/data/examPresets'
import { scoreExam } from '../src/lib/examScore'

/** Every exam page must say what its mock really does. */
const fails: string[] = []
const check = (name: string, ok: boolean) => {
  if (!ok) fails.push(name)
}

// One page for every mock, and every page complete in both languages.
for (const p of EXAM_PRESETS) {
  if (p.id === 'custom') continue
  check(`${p.id} has one page`, EXAM_PAGES.filter((g) => g.mocks.some((m) => m.preset === p.id)).length === 1)
}
check('addresses are unique', new Set(EXAM_PAGES.map((p) => p.slug)).size === EXAM_PAGES.length)
for (const page of EXAM_PAGES) {
  check(`${page.slug} address`, /^[a-z0-9-]+$/.test(page.slug))
  check(`${page.slug} notes match`, page.en.notes.length === page.hi.notes.length)
  check(`${page.slug} description length`, page.en.about.length <= 160 && page.hi.about.length <= 160)
  check(`${page.slug} hindi layout`, !!page.en.layout === !!page.hi.layout)
  page.mocks.forEach((m, i) => {
    const preset = getPreset(m.preset)
    check(`${page.slug} language ${m.language}`, preset.language === 'either' || preset.language === m.language)
    if (page.wpm.length) {
      const target = m.language === 'hindi' ? preset.wpmHindi : preset.wpmEnglish
      check(`${page.slug} shows ${page.wpm[i]}, mock needs ${target}`, page.wpm[i] === target)
    }
  })
  // The numbers in the two languages must be the same.
  const numbers = (s: string) => (s.match(/\d[\d,.]*\d|\d/g) ?? []).sort().join(' ')
  for (const key of ['passage', 'pass', 'mistakes', 'example'] as const) {
    check(`${page.slug} ${key} numbers`, numbers(page.en[key]) === numbers(page.hi[key]))
  }
}

/** Five key presses to a word, as the exams count. The last letters differ, so words do not repeat. */
const word = (i: number) => 'abcd'.replace('d', String.fromCharCode(97 + (i % 26))).replace('c', String.fromCharCode(97 + (Math.floor(i / 26) % 26)))
const line = (n: number, wrong = 0) =>
  Array.from({ length: n }, (_, i) => (i > 0 && i <= wrong * 4 && i % 4 === 0 ? 'zzzz' : word(i))).join(' ')
function mock(id: ExamPresetId, passage: number, typed: number, wrong: number, seconds?: number) {
  const preset = getPreset(id)
  const full = preset.durationMin * 60
  return scoreExam({
    passage: line(passage),
    typed: line(typed, wrong),
    durationSec: seconds ?? full,
    examDurationSec: full,
    preset,
    category: 'UR',
    language: 'english',
  })
}
const passes = (name: string, s: { qualified: boolean; failReasons: string[] }, want: boolean) =>
  check(`${name}: ${s.failReasons.join(', ') || 'passed'}`, s.qualified === want)

passes('CGL, 68 of 340', mock('ssc-cgl-dest', 340, 340, 68), true)
passes('CGL, 69 of 340', mock('ssc-cgl-dest', 340, 340, 69), false)
passes('CGL, untyped words are mistakes', mock('ssc-cgl-dest', 340, 260, 0), false)
passes('CHSL, 21 of 300', mock('ssc-chsl-ldc-en', 300, 300, 21), true)
passes('CHSL, 22 of 300', mock('ssc-chsl-ldc-en', 300, 300, 22), false)
passes('DEO, 17 of 340', mock('ssc-chsl-deo', 340, 340, 17), true)
passes('DEO, 18 of 340', mock('ssc-chsl-deo', 340, 340, 18), false)
passes('CPCT, 460 correct', mock('cpct-en', 560, 480, 20), true)
passes('CPCT, 449 correct', mock('cpct-en', 560, 449, 0), false)
check('CPCT speed 30', mock('cpct-en', 560, 480, 20).netWpm === 30)
check('UPSSSC speed 30', mock('upsssc-ja', 300, 160, 7).netWpm === 30)
passes('RSSB, 180 correct', mock('rssb-clerk', 500, 180, 0), true)
passes('RSSB, 179 correct', mock('rssb-clerk', 500, 179, 0), false)
check('BSSC speed 38', mock('bssc-ldc', 350, 350, 10, 540).netWpm === 38)
passes('Supreme Court, 10 of 360', mock('sci-jca', 450, 360, 10), true)
passes('Supreme Court, 11 of 360', mock('sci-jca', 450, 360, 11), false)
passes('Delhi High Court, 11 of 370', mock('dhc-jja', 450, 370, 11), true)
passes('Delhi High Court, 12 of 370', mock('dhc-jja', 450, 370, 12), false)
check('Allahabad marks 48', mock('allahabad-hc', 500, 500, 20).marks === 48)
passes('Patna, 40 of 400', mock('patna-hc', 400, 400, 40), true)
passes('Patna, 41 of 400', mock('patna-hc', 400, 400, 41), false)
passes('DSSSB JJA, 12 of 420', mock('dsssb-jja', 500, 420, 12), true)
passes('DSSSB JJA, 13 of 420', mock('dsssb-jja', 500, 420, 13), false)
check('Railway speed 31', mock('railway', 420, 340, 20).netWpm === 31)
check('Railway speed 26', mock('railway', 420, 340, 25).netWpm === 26)
passes('EPFO, 350 correct', mock('epfo-ssa', 400, 350, 0), true)
check('DSSSB JA speed 35', mock('dsssb-ja', 400, 370, 20).netWpm === 35)

// A different word is one mistake. Missing and extra words are still found beside it.
const count = (typed: string) =>
  scoreExam({
    passage: 'the clerk wrote a short letter to the district office before noon',
    typed,
    durationSec: 60,
    examDurationSec: 60,
    preset: getPreset('ssc-cgl-dest'),
    category: 'UR',
    language: 'english',
  }).fullMistakes
check('a different word is 1', count('the clerk wrote a short paper to the district office before noon') === 1)
check('a missing word is 1', count('the clerk wrote a short to the district office before noon') === 1)
check('an extra word is 1', count('the clerk wrote a very short letter to the district office before noon') === 1)
check('two for one is 2', count('the clerk wrote a short blue paper to the district office before noon') === 2)
check('one for two is 2', count('the clerk wrote a paper to the district office before noon') === 2)

if (fails.length) {
  console.error(`FAIL\n${fails.join('\n')}`)
  process.exit(1)
}
console.log(`exam pages PASS (${EXAM_PAGES.length} exams)`)
