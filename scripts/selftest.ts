import { runAcceptanceChecks } from '../src/lib/examScore'
import { runRemingtonAcceptance } from '../src/lib/remington'
import { PRACTICE_CHAPTERS } from '../src/data/practiceWords'
import { ENGLISH_PASSAGES, HINDI_PASSAGES } from '../src/data/examPassages'
import { EXAM_PRESETS } from '../src/data/examPresets'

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

if (ENGLISH_PASSAGES.length < 30) fails.push('need 30 English passages')
if (HINDI_PASSAGES.length < 30) fails.push('need 30 Hindi passages')
if (!EXAM_PRESETS.some((p) => p.id === 'railway')) fails.push('missing railway preset')

if (fails.length) {
  console.error(fails.join('\n'))
  process.exit(1)
}
console.log('selftest PASS')
console.log(
  `chapters ${PRACTICE_CHAPTERS.map((c) => c.levels.reduce((n, l) => n + l.words.length, 0)).join(',')}`,
)
console.log(`passages EN ${ENGLISH_PASSAGES.length} HI ${HINDI_PASSAGES.length}`)
