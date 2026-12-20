/**
 * SSC / CPCT-style full and half mistakes.
 * Update this file when an official notification changes the table.
 */
export type MistakeSeverity = 'full' | 'half'

export type MistakeKind =
  | 'omitted'
  | 'substituted'
  | 'extra'
  | 'spelling'
  | 'incomplete'
  | 'repeated'
  | 'capital'
  | 'spacing'
  | 'punctuation'
  | 'paragraph'

export type MistakeRule = {
  id: MistakeKind
  severity: MistakeSeverity
  label: string
  labelHi: string
  explain: string
  explainHi: string
}

export const EXAM_MISTAKE_RULES: Record<MistakeKind, MistakeRule> = {
  omitted: {
    id: 'omitted',
    severity: 'full',
    label: 'Omitted',
    labelHi: 'छूटा शब्द',
    explain:
      'Full mistake: a word or figure printed in the passage was skipped. Later words are still aligned, so one skip does not spoil the rest of the comparison.',
    explainHi:
      'पूर्ण त्रुटि: अनुच्छेद में छपा शब्द या अंक छोड़ दिया गया। बाद के शब्द फिर भी मिलाए जाते हैं।',
  },
  substituted: {
    id: 'substituted',
    severity: 'full',
    label: 'Wrong word',
    labelHi: 'गलत शब्द',
    explain:
      'Full mistake: a different word was typed in place of the printed word.',
    explainHi: 'पूर्ण त्रुटि: छपे शब्द की जगह कोई और शब्द लिखा गया।',
  },
  extra: {
    id: 'extra',
    severity: 'full',
    label: 'Extra word',
    labelHi: 'अतिरिक्त शब्द',
    explain: 'Full mistake: a word that is not in the passage was added.',
    explainHi: 'पूर्ण त्रुटि: अनुच्छेद में न होने वाला शब्द जोड़ दिया गया।',
  },
  spelling: {
    id: 'spelling',
    severity: 'full',
    label: 'Spelling',
    labelHi: 'वर्तनी',
    explain: 'Full mistake: the letters of the printed word were changed.',
    explainHi: 'पूर्ण त्रुटि: छपे शब्द की वर्तनी बदल गई।',
  },
  incomplete: {
    id: 'incomplete',
    severity: 'full',
    label: 'Incomplete',
    labelHi: 'अधूरा शब्द',
    explain: 'Full mistake: only part of the printed word was typed.',
    explainHi: 'पूर्ण त्रुटि: छपा शब्द अधूरा छोड़ा गया।',
  },
  repeated: {
    id: 'repeated',
    severity: 'full',
    label: 'Repeated',
    labelHi: 'दोहरा शब्द',
    explain: 'Full mistake: the same word was typed twice.',
    explainHi: 'पूर्ण त्रुटि: एक ही शब्द दो बार लिखा गया।',
  },
  capital: {
    id: 'capital',
    severity: 'half',
    label: 'Capital',
    labelHi: 'आकार',
    explain:
      'Half mistake: the letters match but capitalisation does not (for example “the” for “The”).',
    explainHi: 'आधी त्रुटि: अक्षर सही हैं, पर बड़ा/छोटा अक्षर गलत है।',
  },
  spacing: {
    id: 'spacing',
    severity: 'half',
    label: 'Spacing',
    labelHi: 'अंतराल',
    explain:
      'Half mistake: a space is missing or extra (including a double space).',
    explainHi: 'आधी त्रुटि: स्पेस गायब है या अतिरिक्त है (दोहरा स्पेस भी)।',
  },
  punctuation: {
    id: 'punctuation',
    severity: 'half',
    label: 'Punctuation',
    labelHi: 'विराम चिह्न',
    explain: 'Half mistake: a comma, stop, quote or other mark does not match the passage.',
    explainHi: 'आधी त्रुटि: अल्पविराम, पूर्ण विराम या अन्य चिह्न अनुच्छेद से मेल नहीं खाता।',
  },
  paragraph: {
    id: 'paragraph',
    severity: 'half',
    label: 'Paragraph',
    labelHi: 'अनुच्छेद विराम',
    explain: 'Half mistake: a paragraph break was added or missed.',
    explainHi: 'आधी त्रुटि: पैराग्राफ ब्रेक जोड़ा या छोड़ा गया।',
  },
}

export const FULL_MISTAKE_KINDS: MistakeKind[] = [
  'omitted',
  'substituted',
  'extra',
  'spelling',
  'incomplete',
  'repeated',
]

export const HALF_MISTAKE_KINDS: MistakeKind[] = [
  'capital',
  'spacing',
  'punctuation',
  'paragraph',
]

/** Official-notification reminder shown on every preset. */
export const OFFICIAL_NOTICE_URL = 'https://ssc.gov.in/'
export const CGL_NOTICE_URL =
  'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2026.pdf'
export const CHSL_NOTICE_URL =
  'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_chsl_2026.pdf'

export function mistakeWeight(kind: MistakeKind): number {
  return EXAM_MISTAKE_RULES[kind].severity === 'full' ? 1 : 0.5
}
