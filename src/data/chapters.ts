/**
 * Practice path: 10 chapters × 5 levels.
 * Word pools are unique across the whole curriculum (no repeats between chapters).
 * Difficulty rises within each chapter and across chapters.
 */

export type PracticeLevel = {
  id: number
  title: string
  tip: string
  words: string[]
}

export type PracticeChapter = {
  id: number
  title: string
  blurb: string
  levels: PracticeLevel[]
}

const C1 = [
  'cat', 'dog', 'run', 'sit', 'map', 'pen', 'cup', 'bag', 'sun', 'hat',
  'red', 'blue', 'jump', 'walk', 'talk', 'read', 'open', 'close', 'soft', 'hard',
  'desk', 'lamp', 'note', 'page', 'book', 'line', 'mark', 'form', 'list', 'plan',
]
const C1L5 = [
  'Ask!', 'Buy?', 'Cut.', 'Dip,', 'Elf!', 'Fog?', 'Gem.', 'Hop,', 'Ink!', 'Joy?',
]

const C2 = [
  'apple', 'bread', 'chair', 'table', 'water', 'paper', 'glass', 'stone', 'river', 'cloud',
  'green', 'white', 'black', 'brown', 'plant', 'flower', 'garden', 'window', 'doorway', 'corner',
  'simple', 'gentle', 'steady', 'quiet', 'calmly', 'slowly', 'neatly', 'clearly', 'kindly', 'softly',
]
const C2L5 = [
  'Grace,', 'Honey.', 'Ivory!', 'Jewel?', 'Knife!', 'Lemon.', 'Melon,', 'Noble!', 'Olive?', 'Pearl.',
]

const C3 = [
  'animal', 'bridge', 'castle', 'market', 'orange', 'purple', 'silver', 'yellow', 'family', 'friend',
  'school', 'lesson', 'teacher', 'student', 'number', 'letter', 'sentence', 'chapter', 'section', 'volume',
  'forward', 'toward', 'around', 'beside', 'across', 'beyond', 'inside', 'outside', 'middle', 'center',
]
const C3L5 = [
  'Anchor,', 'Basket.', 'Candle!', 'Dragon?', 'Engine!', 'Forest.', 'Guitar,', 'Harbor!', 'Island?', 'Jacket.',
]

const C4 = [
  'balance', 'capture', 'diamond', 'explore', 'freedom', 'gravity', 'history', 'journey', 'kingdom', 'library',
  'measure', 'natural', 'observe', 'package', 'quality', 'respect', 'support', 'triumph', 'unusual', 'village',
  'weather', 'analyze', 'benefit', 'confirm', 'deliver', 'educate', 'finance', 'harvest', 'imagine', 'justify',
]
const C4L5 = [
  'Balloon,', 'Cascade.', 'Decimal!', 'Eclipse?', 'Fragrance!', 'Glacier.', 'Horizon,', 'Impulse!', 'Journal?', 'Kitchen.',
]

const C5 = [
  'accurate', 'boundary', 'ceremony', 'dominant', 'elephant', 'frequent', 'generous', 'hospital', 'identity', 'junction',
  'knowledge', 'language', 'mountain', 'notebook', 'ordinary', 'powerful', 'question', 'reliable', 'strength', 'triangle',
  'umbrella', 'valuable', 'workshop', 'yearning', 'absolute', 'brilliant', 'complete', 'definite', 'essential', 'flexible',
]
const C5L5 = [
  'Calendar!', 'Diagonal?', 'Equation.', 'Festival,', 'Geometry!', 'Heritage.', 'Illusion?', 'Keyboard!', 'Landmark,', 'Momentum.',
]

const C6 = [
  'adventure', 'beautiful', 'challenge', 'dangerous', 'excellent', 'furniture', 'gentleman', 'happiness', 'important', 'judgement',
  'kilometer', 'lightning', 'mechanism', 'narrative', 'operation', 'particular', 'quarantine', 'revolution', 'signature', 'technique',
  'universe', 'vibration', 'wonderful', 'xylophone', 'yesterday', 'zoologist', 'architecture', 'bureaucracy', 'circumference', 'dictionary',
]
const C6L5 = [
  'Algorithm!', 'Blueprint?', 'Catalyst.', 'Doctrine,', 'Emphasize!', 'Framework.', 'Guideline?', 'Hierarchy!', 'Interface,', 'Judicious.',
]

const C7 = [
  'abbreviation', 'bibliography', 'catastrophe', 'determination', 'encyclopedia', 'fascinating', 'geography', 'hypothesis', 'illustration', 'jurisdiction',
  'kindergarten', 'laboratory', 'mathematics', 'neighborhood', 'opportunity', 'philosophy', 'questionnaire', 'responsibility', 'sophisticated', 'temperature',
  'undergraduate', 'vocabulary', 'wheelchair', 'xenophobia', 'youthfulness', 'zoological', 'accomplishment', 'breakthrough', 'consciousness', 'demonstration',
]
const C7L5 = [
  'Ambiguous?', 'Benchmark!', 'Criterion.', 'Derivative,', 'Empirical!', 'Formalism.', 'Gradient?', 'Heuristic!', 'Invariant,', 'Juxtapose.',
]

const C8 = [
  'acknowledgment', 'biotechnology', 'constitutional', 'disappointment', 'entrepreneurial', 'fundamentally', 'grandiloquent', 'horticultural', 'incomprehensible', 'jurisprudential',
  'knowledgeable', 'lexicographer', 'meteorological', 'nevertheless', 'ophthalmology', 'pharmaceutical', 'quintessential', 'representative', 'simultaneously', 'thermodynamics',
  'unquestionable', 'vulnerability', 'wholesomeness', 'extraterrestrial', 'youthfulnesses', 'zoogeography', 'administration', 'characteristics', 'discrimination', 'environmental',
]
const C8L5 = [
  'Multifaceted,', 'Orchestration!', 'Proliferation?', 'Recapitulate.', 'Specialization!', 'Transliterate.', 'Underestimate?', 'Verification!', 'Whimsicality,', 'Xenobiology.',
]

const C9 = [
  'anthropomorphism', 'biodegradability', 'counterproductive', 'disproportionate', 'electromagnetism', 'photosynthesis', 'intercontinental', 'jurisprudentially', 'knowledgeability', 'lithographically',
  'miscommunication', 'neurotransmitter', 'overcompensation', 'psychotherapeutic', 'quintessentially', 'radiotelegraphy', 'straightforwardly', 'transcontinental', 'underdevelopment', 'videocassettes',
  'weatherproofing', 'extracurricular', 'yieldabilities', 'zooplanktonic', 'autobiographical', 'characterization', 'disestablishment', 'electrocardiogram', 'indistinguishable', 'telecommunications',
]
const C9L5 = [
  'Multidimensional!', 'Nomenclature?', 'Overabundance.', 'Paleontology,', 'Quadriplegic!', 'Refrigeration.', 'Spectroscopy?', 'Transcription!', 'Ultrasonography,', 'Ventilation.',
]

const C10 = [
  'antidisestablishment', 'compartmentalization', 'counterrevolutionary', 'electroencephalogram', 'immunoelectrophoresis', 'interdenominational', 'microminiaturization', 'neurophysiologically', 'overintellectualize', 'psychopharmacological',
  'radioimmunoassay', 'spectrophotometric', 'thermoelectricity', 'uncharacteristically', 'videoconferencing', 'weatherproofnesses', 'xanthochroism', 'yellowishnesses', 'zygomorphic', 'administratively',
  'biotechnological', 'circumlocutionary', 'disproportionately', 'electromagnetically', 'incomprehensibility', 'jurisprudentialism', 'knowledgeablenesses', 'lithographership', 'mispronunciations', 'ophthalmological',
]
const C10L5 = [
  'Pseudoscientific!', 'Quasiperiodicity?', 'Reconceptualize.', 'Superconductivity,', 'Tetrahydrofuran!', 'Ultracentrifuge.', 'Viscoelasticity?', 'Warrantableness!', 'Xeroradiography,', 'Yttriumoxide.',
]

function levelsFor(
  chapterId: number,
  base: string[],
  climax: string[],
  tips: [string, string, string, string, string],
): PracticeLevel[] {
  const n = Math.floor(base.length / 4)
  const slices = [
    base.slice(0, n),
    base.slice(n, n * 2),
    base.slice(n * 2, n * 3),
    base.slice(n * 3),
    climax,
  ]
  const titles = ['Warm-up', 'Build', 'Stretch', 'Pressure', 'Peak']
  return slices.map((words, i) => ({
    id: i + 1,
    title: `L${i + 1} · ${titles[i]}`,
    tip: tips[i],
    words,
  }))
}

export const PRACTICE_CHAPTERS: PracticeChapter[] = [
  {
    id: 1,
    title: 'Ch 1 · First steps',
    blurb: 'Short everyday words. Peak level adds simple capitals and punctuation.',
    levels: levelsFor(1, C1, C1L5, [
      'Short three-letter words — settle on the home row.',
      'Four-letter words — keep both hands sharing the work.',
      'Desk and page words — stay accurate before speeding up.',
      'Longer warm words — prepare for capitals next.',
      'Capitals and light punctuation — end of chapter peak.',
    ]),
  },
  {
    id: 2,
    title: 'Ch 2 · Everyday objects',
    blurb: 'Familiar nouns and calm adverbs. Peak adds polite phrases.',
    levels: levelsFor(2, C2, C2L5, [
      'Common object words.',
      'Colors and outdoor words.',
      'Calm adverbs — rhythm over rush.',
      'Neatly and clearly — finish cleanly.',
      'Polite phrases with punctuation — chapter peak.',
    ]),
  },
  {
    id: 3,
    title: 'Ch 3 · Places & people',
    blurb: 'School and place words. Peak brings weekday punctuation.',
    levels: levelsFor(3, C3, C3L5, [
      'Places and colors.',
      'School vocabulary.',
      'Direction words.',
      'Across and beyond — stretch reaches.',
      'Weekdays with marks — peak difficulty.',
    ]),
  },
  {
    id: 4,
    title: 'Ch 4 · Action words',
    blurb: 'Seven-letter verbs and nouns. Peak capitalizes them.',
    levels: levelsFor(4, C4, C4L5, [
      'Seven-letter nouns.',
      'Quality and respect words.',
      'Action verbs.',
      'Analyze and confirm — mental stretch.',
      'Capitalized verbs with marks — peak.',
    ]),
  },
  {
    id: 5,
    title: 'Ch 5 · Longer forms',
    blurb: 'Eight-letter words. Peak mixes emphasis punctuation.',
    levels: levelsFor(5, C5, C5L5, [
      'Eight-letter foundations.',
      'Language and strength.',
      'Absolute and brilliant.',
      'Essential vocabulary.',
      'Emphatic capitals — chapter peak.',
    ]),
  },
  {
    id: 6,
    title: 'Ch 6 · Multi-syllable',
    blurb: 'Longer multi-syllable words. Peak punctuates them.',
    levels: levelsFor(6, C6, C6L5, [
      'Adventure-length words.',
      'Technique and signature.',
      'Architecture starts appearing.',
      'Dictionary-level stretch.',
      'Punctuated long words — peak.',
    ]),
  },
  {
    id: 7,
    title: 'Ch 7 · Academic',
    blurb: 'Academic vocabulary. Peak asks hard question/exclaim forms.',
    levels: levelsFor(7, C7, C7L5, [
      'Academic starters.',
      'Responsibility words.',
      'Sophisticated forms.',
      'Demonstration stretch.',
      'Academic peak with punctuation.',
    ]),
  },
  {
    id: 8,
    title: 'Ch 8 · Professional',
    blurb: 'Professional and technical terms. Peak is dense punctuation.',
    levels: levelsFor(8, C8, C8L5, [
      'Professional vocabulary.',
      'Pharmaceutical stretch.',
      'Simultaneously-length words.',
      'Environmental terms.',
      'Dense punctuated peak.',
    ]),
  },
  {
    id: 9,
    title: 'Ch 9 · Advanced clusters',
    blurb: 'Long scientific and formal words. Peak is exam-hard punctuation.',
    levels: levelsFor(9, C9, C9L5, [
      'Advanced cluster words.',
      'Neurotransmitter territory.',
      'Transcontinental stretch.',
      'Telecommunications length.',
      'Exam-hard punctuated peak.',
    ]),
  },
  {
    id: 10,
    title: 'Ch 10 · Mastery',
    blurb: 'Longest words in the path. Peak is the curriculum maximum.',
    levels: levelsFor(10, C10, C10L5, [
      'Mastery warm-up giants.',
      'Immunoelectrophoresis class.',
      'Psychopharmacological stretch.',
      'Incomprehensibility territory.',
      'Maximum difficulty — curriculum peak.',
    ]),
  },
]

export function getChapter(id: number): PracticeChapter {
  return PRACTICE_CHAPTERS.find((c) => c.id === id) ?? PRACTICE_CHAPTERS[0]
}

export function getLevel(chapterId: number, levelId: number): PracticeLevel {
  const chapter = getChapter(chapterId)
  return chapter.levels.find((l) => l.id === levelId) ?? chapter.levels[0]
}

/** Suggested practice minutes grows mildly with chapter difficulty. */
export function suggestedPracticeMinutes(chapterId: number): number {
  return Math.min(15, Math.max(1, Math.ceil(chapterId / 2) + 1))
}
