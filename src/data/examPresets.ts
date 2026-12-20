import { CGL_NOTICE_URL, CHSL_NOTICE_URL, OFFICIAL_NOTICE_URL } from './examRules'

export type ExamCategory = 'UR' | 'OBC' | 'EWS' | 'SC' | 'ST' | 'PwD'

export type ScoringUnit = 'wpm' | 'key-depressions' | 'kd-per-hour'

export type ExamLangCode = 'english' | 'hindi'

export type ErrorBase = 'passage' | 'attempted'

export type ExamPresetId =
  | 'ssc-cgl-dest'
  | 'ssc-chsl-ldc-en'
  | 'ssc-chsl-ldc-hi'
  | 'ssc-chsl-deo'
  | 'cpct-en'
  | 'cpct-hi'
  | 'high-court'
  | 'railway'
  | 'custom'

export type ExamPreset = {
  id: ExamPresetId
  name: string
  nameHi: string
  body: string
  bodyHi: string
  language: ExamLangCode | 'either'
  durationMin: number
  /** Extra minutes for PwD / VH as defined on this preset. */
  pwdExtraMin: number
  backspace: boolean
  scoringUnit: ScoringUnit
  /** Target key depressions in the passage (DEST ~2000). 0 = use word target. */
  targetKeyDepressions: number
  /** Word-count target when KD is not the length driver. */
  targetWords: number
  /** Pass if net WPM >= this (0 = not used). */
  wpmEnglish: number
  wpmHindi: number
  /** Pass if key depressions per hour >= this (0 = not used). */
  kdPerHour: number
  /** Max error % by category. */
  maxErrorPct: Record<ExamCategory, number>
  errorBase: ErrorBase
  noticeUrl: string
}

export const EXAM_PRESETS: ExamPreset[] = [
  {
    id: 'ssc-cgl-dest',
    name: 'SSC CGL DEST',
    nameHi: 'एसएससी सीजीएल DEST',
    body: 'English Data Entry Skill Test. About 2000 key depressions in 15 minutes. Error limits follow recent SSC DEST notices — always check the year’s notification.',
    bodyHi:
      'अंग्रेज़ी डाटा एंट्री कौशल परीक्षा। 15 मिनट में लगभग 2000 की-डिप्रेशन। त्रुटि सीमा अधिसूचना के अनुसार।',
    language: 'english',
    durationMin: 15,
    pwdExtraMin: 5,
    backspace: true,
    scoringUnit: 'key-depressions',
    targetKeyDepressions: 2000,
    targetWords: 0,
    wpmEnglish: 0,
    wpmHindi: 0,
    kdPerHour: 8000,
    maxErrorPct: { UR: 20, OBC: 25, EWS: 25, SC: 30, ST: 30, PwD: 30 },
    errorBase: 'passage',
    noticeUrl: CGL_NOTICE_URL,
  },
  {
    id: 'ssc-chsl-ldc-en',
    name: 'SSC CHSL · LDC/JSA English',
    nameHi: 'एसएससी सीएचएसएल · एलडीसी/जेएसए अंग्रेज़ी',
    body: 'Lower Division Clerk / Junior Secretariat Assistant typing test in English. Typical target 35 WPM. Confirm duration and error rule in the CHSL notice.',
    bodyHi: 'एलडीसी/जेएसए अंग्रेज़ी टाइपिंग। सामान्य लक्ष्य 35 शब्द प्रति मिनट।',
    language: 'english',
    durationMin: 10,
    pwdExtraMin: 5,
    backspace: true,
    scoringUnit: 'wpm',
    targetKeyDepressions: 0,
    targetWords: 350,
    wpmEnglish: 35,
    wpmHindi: 0,
    kdPerHour: 0,
    maxErrorPct: { UR: 7, OBC: 10, EWS: 10, SC: 10, ST: 10, PwD: 10 },
    errorBase: 'passage',
    noticeUrl: CHSL_NOTICE_URL,
  },
  {
    id: 'ssc-chsl-ldc-hi',
    name: 'SSC CHSL · LDC/JSA Hindi',
    nameHi: 'एसएससी सीएचएसएल · एलडीसी/जेएसए हिंदी',
    body: 'LDC/JSA Hindi typing. Typical target 30 WPM. Use Remington Gail or InScript as the notice requires.',
    bodyHi: 'एलडीसी/जेएसए हिंदी टाइपिंग। सामान्य लक्ष्य 30 शब्द प्रति मिनट।',
    language: 'hindi',
    durationMin: 10,
    pwdExtraMin: 5,
    backspace: true,
    scoringUnit: 'wpm',
    targetKeyDepressions: 0,
    targetWords: 300,
    wpmEnglish: 0,
    wpmHindi: 30,
    kdPerHour: 0,
    maxErrorPct: { UR: 7, OBC: 10, EWS: 10, SC: 10, ST: 10, PwD: 10 },
    errorBase: 'passage',
    noticeUrl: CHSL_NOTICE_URL,
  },
  {
    id: 'ssc-chsl-deo',
    name: 'SSC CHSL · DEO',
    nameHi: 'एसएससी सीएचएसएल · डीईओ',
    body: 'Data Entry Operator skill test, measured in key depressions per hour (commonly 8000 English).',
    bodyHi: 'डाटा एंट्री ऑपरेटर। माप की-डिप्रेशन प्रति घंटा (अक्सर अंग्रेज़ी में 8000)।',
    language: 'english',
    durationMin: 15,
    pwdExtraMin: 5,
    backspace: true,
    scoringUnit: 'kd-per-hour',
    targetKeyDepressions: 2000,
    targetWords: 0,
    wpmEnglish: 0,
    wpmHindi: 0,
    kdPerHour: 8000,
    maxErrorPct: { UR: 5, OBC: 5, EWS: 5, SC: 5, ST: 5, PwD: 5 },
    errorBase: 'passage',
    noticeUrl: CHSL_NOTICE_URL,
  },
  {
    id: 'cpct-en',
    name: 'CPCT (MP) English',
    nameHi: 'सीपीसीटी (म.प्र.) अंग्रेज़ी',
    body: 'Madhya Pradesh Computer Proficiency Certification Test — English paper. Backspace is disabled, matching common CPCT lab software.',
    bodyHi: 'मध्य प्रदेश सीपीसीटी अंग्रेज़ी। बैकस्पेस बंद रहता है।',
    language: 'english',
    durationMin: 15,
    pwdExtraMin: 5,
    backspace: false,
    scoringUnit: 'wpm',
    targetKeyDepressions: 0,
    targetWords: 400,
    wpmEnglish: 30,
    wpmHindi: 0,
    kdPerHour: 0,
    maxErrorPct: { UR: 5, OBC: 7, EWS: 7, SC: 8, ST: 8, PwD: 8 },
    errorBase: 'attempted',
    noticeUrl: 'https://cpct.mp.gov.in/',
  },
  {
    id: 'cpct-hi',
    name: 'CPCT (MP) Hindi',
    nameHi: 'सीपीसीटी (म.प्र.) हिंदी',
    body: 'CPCT Hindi paper. Backspace off. Remington Gail is the layout named in many MP notices.',
    bodyHi: 'सीपीसीटी हिंदी। बैकस्पेस बंद। कई सूचनाओं में रेमिंगटन गेल लेआउट है।',
    language: 'hindi',
    durationMin: 15,
    pwdExtraMin: 5,
    backspace: false,
    scoringUnit: 'wpm',
    targetKeyDepressions: 0,
    targetWords: 350,
    wpmEnglish: 0,
    wpmHindi: 25,
    kdPerHour: 0,
    maxErrorPct: { UR: 5, OBC: 7, EWS: 7, SC: 8, ST: 8, PwD: 8 },
    errorBase: 'attempted',
    noticeUrl: 'https://cpct.mp.gov.in/',
  },
  {
    id: 'high-court',
    name: 'High Court / state clerk',
    nameHi: 'उच्च न्यायालय / राज्य लिपिक',
    body: 'Generic clerk / stenographer-adjacent typing mock. Set your court’s WPM and error limit if the notice differs.',
    bodyHi: 'लिपिक टाइपिंग का सामान्य मॉक। यदि सूचना अलग हो तो लक्ष्य बदलें।',
    language: 'either',
    durationMin: 10,
    pwdExtraMin: 5,
    backspace: true,
    scoringUnit: 'wpm',
    targetKeyDepressions: 0,
    targetWords: 300,
    wpmEnglish: 30,
    wpmHindi: 25,
    kdPerHour: 0,
    maxErrorPct: { UR: 8, OBC: 10, EWS: 10, SC: 12, ST: 12, PwD: 12 },
    errorBase: 'passage',
    noticeUrl: 'https://delhihighcourt.nic.in/',
  },
  {
    id: 'railway',
    name: 'Railway typing (RRB / RRC)',
    nameHi: 'रेलवे टाइपिंग (आरआरबी / आरआरसी)',
    body: 'Railway recruitment typing skill test. Typical English 30 WPM / Hindi 25 WPM in 10 minutes. Confirm duration and error limit on that year’s RRB or RRC notice.',
    bodyHi:
      'रेलवे भर्ती टाइपिंग। सामान्यतः अंग्रेज़ी 30 / हिंदी 25 शब्द प्रति मिनट, 10 मिनट। उस वर्ष की आरआरबी/आरआरसी सूचना देखें।',
    language: 'either',
    durationMin: 10,
    pwdExtraMin: 5,
    backspace: true,
    scoringUnit: 'wpm',
    targetKeyDepressions: 0,
    targetWords: 300,
    wpmEnglish: 30,
    wpmHindi: 25,
    kdPerHour: 0,
    maxErrorPct: { UR: 7, OBC: 10, EWS: 10, SC: 10, ST: 10, PwD: 10 },
    errorBase: 'passage',
    noticeUrl: 'https://www.rrbcdg.gov.in/',
  },
  {
    id: 'custom',
    name: 'Custom',
    nameHi: 'स्वयं निर्धारित',
    body: 'You set duration, language, backspace, WPM target and error limit.',
    bodyHi: 'समय, भाषा, बैकस्पेस, गति और त्रुटि सीमा आप तय करें।',
    language: 'either',
    durationMin: 10,
    pwdExtraMin: 0,
    backspace: true,
    scoringUnit: 'wpm',
    targetKeyDepressions: 0,
    targetWords: 250,
    wpmEnglish: 35,
    wpmHindi: 30,
    kdPerHour: 0,
    maxErrorPct: { UR: 10, OBC: 12, EWS: 12, SC: 15, ST: 15, PwD: 15 },
    errorBase: 'passage',
    noticeUrl: OFFICIAL_NOTICE_URL,
  },
]

export function getPreset(id: string): ExamPreset {
  return EXAM_PRESETS.find((p) => p.id === id) ?? EXAM_PRESETS[0]
}

export function durationFor(preset: ExamPreset, category: ExamCategory): number {
  const extra = category === 'PwD' ? preset.pwdExtraMin : 0
  return preset.durationMin + extra
}

export function maxErrorFor(preset: ExamPreset, category: ExamCategory): number {
  return preset.maxErrorPct[category]
}

export type CustomExamSettings = {
  durationMin: number
  language: ExamLangCode
  backspace: boolean
  wpmTarget: number
  maxErrorPct: number
  targetWords: number
}

export const DEFAULT_CUSTOM: CustomExamSettings = {
  durationMin: 10,
  language: 'english',
  backspace: true,
  wpmTarget: 35,
  maxErrorPct: 10,
  targetWords: 250,
}
