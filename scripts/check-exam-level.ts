import { ENGLISH_PASSAGES, HINDI_PASSAGES, buildBankText } from '../src/data/examPassages'
import { EXAM_SAMPLE_PAPERS } from '../src/data/examSamplePapers'
import { EXAM_PRESETS, wordsFor } from '../src/data/examPresets'

function stats(rows: { wordCount: number; keyDepressions: number; text: string }[]) {
  const w = rows.map((r) => r.wordCount)
  const k = rows.map((r) => r.keyDepressions)
  const avg = (a: number[]) => Math.round(a.reduce((s, n) => s + n, 0) / a.length)
  return {
    n: rows.length,
    wordsAvg: avg(w),
    wordsMin: Math.min(...w),
    wordsMax: Math.max(...w),
    kdAvg: avg(k),
    kdMin: Math.min(...k),
    kdMax: Math.max(...k),
    allHaveDigits: rows.every((r) => /\d/.test(r.text)),
    allHavePunct: rows.every((r) => /[,".?!\-]/.test(r.text)),
  }
}

console.log('EN', stats(ENGLISH_PASSAGES))
console.log('HI', stats(HINDI_PASSAGES))

for (const p of EXAM_PRESETS) {
  if (p.id === 'custom') continue
  const lang = p.language === 'hindi' ? 'hindi' : 'english'
  const samples = EXAM_SAMPLE_PAPERS[p.id]?.[lang]
  if (samples?.length) {
    const words = samples.map((s) => s.wordCount)
    console.log(
      p.id,
      'sample',
      `words=${Math.min(...words)}-${Math.max(...words)}`,
      `needWords=${wordsFor(p, lang)}`,
      `dur=${p.durationMin}m`,
    )
    continue
  }
  const built = buildBankText(lang, 0, {
    targetKeyDepressions: p.targetKeyDepressions,
    targetWords: p.targetWords,
  })
  console.log(
    p.id,
    '→',
    `words=${built.wordCount}`,
    `kd=${built.keyDepressions}`,
    `needKd=${p.targetKeyDepressions}`,
    `needWords=${p.targetWords}`,
    `dur=${p.durationMin}m`,
  )
}
