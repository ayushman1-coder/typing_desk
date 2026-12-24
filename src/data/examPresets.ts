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
  | 'dsssb-ja'
  | 'dsssb-jja'
  | 'epfo-ssa'
  | 'upsssc-ja'
  | 'rssb-clerk'
  | 'sci-jca'
  | 'dhc-jja'
  | 'patna-hc'
  | 'allahabad-hc'
  | 'bssc-ldc'
  | 'custom'

/** How this mock decides pass or fail. Each exam keeps its own published rule. */
export type MarkingKind =
  | 'ssc-net'
  | 'ssc-error'
  | 'cpct-correct'
  | 'rrb-net'
  | 'speed-only'
  | 'court-mistakes'
  | 'delhi-mistakes'
  | 'jja-mistakes'
  | 'epfo-correct'
  | 'upsssc-free5'
  | 'rssb-marks'
  | 'patna-accuracy'
  | 'allahabad-marks'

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
  /** Marking rule used by this mock. Omitted means the SSC net-speed rule. */
  marking?: MarkingKind
  /** Hindi passage length when it differs from the English target. */
  targetWordsHindi?: number
  /** RSSB: backspace works only inside the word being typed. */
  backspaceCurrentWord?: boolean
  scheme: string
  schemeHi: string
  /** Short lines for the pre-mock warning. Facts come from scheme / schemeHi. */
  schemeBrief: string[]
  schemeBriefHi: string[]
}

export const EXAM_PRESETS: ExamPreset[] = [
  {
    id: 'ssc-cgl-dest',
    name: 'SSC CGL DEST',
    nameHi: 'एसएससी सीजीएल DEST',
    body: 'English Data Entry Skill Test. About 2000 key depressions in 15 minutes. SSC decides by the error percentage. Check the limit in this year’s notification.',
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
    kdPerHour: 0,
    maxErrorPct: { UR: 20, OBC: 25, EWS: 25, SC: 30, ST: 30, PwD: 30 },
    errorBase: 'passage',
    noticeUrl: CGL_NOTICE_URL,
    marking: 'ssc-error',
    scheme:
      'The passage has about 2,000 key depressions and the time is 15 minutes. SSC decides by the error percentage: full mistakes plus half of the half mistakes, divided by the words in the passage. Words left untyped are mistakes. The limit is 20% for unreserved, 25% for OBC and EWS, and 30% for the other categories. Posts that need a higher standard had a stricter limit in the 2025 cycle: 5%, 7% and 10%. This mock uses 20%.',
    schemeHi:
      'अनुच्छेद में लगभग 2,000 की-डिप्रेशन हैं और समय 15 मिनट है। एसएससी त्रुटि प्रतिशत से तय करता है: पूर्ण गलतियाँ और आधी गलतियों का आधा, अनुच्छेद के शब्दों से भाग। छूटे शब्द भी गलती हैं। सीमा अनारक्षित 20%, ओबीसी और ईडब्ल्यूएस 25%, अन्य 30%। ऊँचे मानक वाले पदों पर 2025 में सीमा 5%, 7% और 10% थी। यह मॉक 20% लेता है।',
    schemeBrief: [
      '15 minutes · English',
      'The passage has about 2,000 key depressions',
      'Pass: error within 20% on this mock',
      'Words you leave untyped count as mistakes',
      'Full mistake counts 1. Half mistake counts 0.5',
      'Backspace is allowed',
    ],
    schemeBriefHi: [
      '15 मिनट · अंग्रेज़ी',
      'अनुच्छेद में लगभग 2,000 की-डिप्रेशन',
      'उत्तीर्ण: इस मॉक पर त्रुटि 20% तक',
      'जो शब्द टाइप नहीं हुए, वे भी गलती हैं',
      'पूर्ण गलती 1। आधी गलती 0.5',
      'बैकस्पेस चलता है',
    ],
  },
  {
    id: 'ssc-chsl-ldc-en',
    name: 'SSC CHSL, LDC/JSA English',
    nameHi: 'एसएससी सीएचएसएल, एलडीसी/जेएसए अंग्रेज़ी',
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
    marking: 'ssc-error',
    scheme:
      'CHSL LDC/JSA English: 35 words per minute for 10 minutes, so the passage has about 1,750 key depressions. SSC decides by the error percentage on the whole passage, and words left untyped are mistakes. The 2026 notice does not print the limit. The last result used 7% for unreserved and 10% for the other categories. This mock uses 7%.',
    schemeHi:
      'सीएचएसएल एलडीसी/जेएसए अंग्रेज़ी: 10 मिनट तक 35 शब्द प्रति मिनट, यानी अनुच्छेद में लगभग 1,750 की-डिप्रेशन। एसएससी पूरे अनुच्छेद पर त्रुटि प्रतिशत से तय करता है और छूटे शब्द भी गलती हैं। 2026 की अधिसूचना में सीमा नहीं छपी है। पिछले परिणाम में अनारक्षित 7% और अन्य 10% थी। यह मॉक 7% लेता है।',
    schemeBrief: [
      '10 minutes · English',
      'The passage matches 35 words per minute: about 1,750 key depressions',
      'Pass: error within 7% on this mock',
      'Words you leave untyped count as mistakes',
      'Full mistake counts 1. Half mistake counts 0.5',
      'Backspace is allowed',
    ],
    schemeBriefHi: [
      '10 मिनट · अंग्रेज़ी',
      'अनुच्छेद 35 शब्द प्रति मिनट के बराबर है: लगभग 1,750 की-डिप्रेशन',
      'उत्तीर्ण: इस मॉक पर त्रुटि 7% तक',
      'जो शब्द टाइप नहीं हुए, वे भी गलती हैं',
      'पूर्ण गलती 1। आधी गलती 0.5',
      'बैकस्पेस चलता है',
    ],
  },
  {
    id: 'ssc-chsl-ldc-hi',
    name: 'SSC CHSL, LDC/JSA Hindi',
    nameHi: 'एसएससी सीएचएसएल, एलडीसी/जेएसए हिंदी',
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
    marking: 'ssc-error',
    scheme:
      'CHSL LDC/JSA Hindi: 30 words per minute for 10 minutes, so the passage has about 1,500 key depressions. SSC decides by the error percentage on the whole passage, and words left untyped are mistakes. The 2026 notice does not print the limit. The last result used 7% for unreserved and 10% for the other categories. This mock uses 7%.',
    schemeHi:
      'सीएचएसएल एलडीसी/जेएसए हिंदी: 10 मिनट तक 30 शब्द प्रति मिनट, यानी अनुच्छेद में लगभग 1,500 की-डिप्रेशन। एसएससी पूरे अनुच्छेद पर त्रुटि प्रतिशत से तय करता है और छूटे शब्द भी गलती हैं। 2026 की अधिसूचना में सीमा नहीं छपी है। पिछले परिणाम में अनारक्षित 7% और अन्य 10% थी। यह मॉक 7% लेता है।',
    schemeBrief: [
      '10 minutes · Hindi · Mangal font',
      'The passage matches 30 words per minute: about 1,500 key depressions',
      'Pass: error within 7% on this mock',
      'Words you leave untyped count as mistakes',
      'Full mistake counts 1. Half mistake counts 0.5',
      'Backspace is allowed',
    ],
    schemeBriefHi: [
      '10 मिनट · हिंदी · मंगल फॉन्ट',
      'अनुच्छेद 30 शब्द प्रति मिनट के बराबर है: लगभग 1,500 की-डिप्रेशन',
      'उत्तीर्ण: इस मॉक पर त्रुटि 7% तक',
      'जो शब्द टाइप नहीं हुए, वे भी गलती हैं',
      'पूर्ण गलती 1। आधी गलती 0.5',
      'बैकस्पेस चलता है',
    ],
  },
  {
    id: 'ssc-chsl-deo',
    name: 'SSC CHSL, DEO',
    nameHi: 'एसएससी सीएचएसएल, डीईओ',
    body:
      'Data Entry Operator skill test in English. This mock is the 8,000 key depressions an hour paper. Some departments ask for 15,000.',
    bodyHi:
      'डाटा एंट्री ऑपरेटर कौशल परीक्षा, अंग्रेज़ी में। यह मॉक 8,000 की-डिप्रेशन प्रति घंटा वाला पत्र है। कुछ विभागों में 15,000 चाहिए।',
    language: 'english',
    durationMin: 15,
    pwdExtraMin: 5,
    backspace: true,
    scoringUnit: 'kd-per-hour',
    targetKeyDepressions: 2000,
    targetWords: 0,
    wpmEnglish: 0,
    wpmHindi: 0,
    kdPerHour: 0,
    maxErrorPct: { UR: 5, OBC: 7, EWS: 7, SC: 7, ST: 7, PwD: 7 },
    errorBase: 'passage',
    noticeUrl: CHSL_NOTICE_URL,
    marking: 'ssc-error',
    scheme:
      'CHSL DEO: 8,000 key depressions an hour, tested with a passage of about 2,000 key depressions in 15 minutes. Departments listed in para 8.1 of the notice ask for 15,000 an hour, with a passage of about 3,700 to 4,000. SSC decides by the error percentage, and words left untyped are mistakes. The last result used 5% for unreserved and 7% for the other categories. This mock uses the 8,000 paper and 5%.',
    schemeHi:
      'सीएचएसएल डीईओ: 8,000 की-डिप्रेशन प्रति घंटा, यानी 15 मिनट में लगभग 2,000 का अनुच्छेद। अधिसूचना के पैरा 8.1 वाले विभागों में 15,000 प्रति घंटा और लगभग 3,700 से 4,000 का अनुच्छेद है। एसएससी त्रुटि प्रतिशत से तय करता है और छूटे शब्द भी गलती हैं। पिछले परिणाम में अनारक्षित 5% और अन्य 7% थी। यह मॉक 8,000 वाला पत्र और 5% लेता है।',
    schemeBrief: [
      '15 minutes · English',
      'About 2,000 key depressions, which is 8,000 an hour',
      'Pass: error within 5% on this mock',
      'Words you leave untyped count as mistakes',
      'Some departments ask for 15,000 an hour. That paper is not in this mock',
      'Backspace is allowed',
    ],
    schemeBriefHi: [
      '15 मिनट · अंग्रेज़ी',
      'लगभग 2,000 की-डिप्रेशन, यानी 8,000 प्रति घंटा',
      'उत्तीर्ण: इस मॉक पर त्रुटि 5% तक',
      'जो शब्द टाइप नहीं हुए, वे भी गलती हैं',
      'कुछ विभागों में 15,000 प्रति घंटा चाहिए। वह पत्र इस मॉक में नहीं है',
      'बैकस्पेस चलता है',
    ],
  },
  {
    id: 'cpct-en',
    name: 'CPCT (MP) English',
    nameHi: 'सीपीसीटी (म.प्र.) अंग्रेज़ी',
    body:
      'Madhya Pradesh CPCT English typing. 30 correct words a minute for 15 minutes.',
    bodyHi:
      'मध्य प्रदेश सीपीसीटी अंग्रेज़ी टाइपिंग। 15 मिनट तक 30 सही शब्द प्रति मिनट।',
    language: 'english',
    durationMin: 15,
    pwdExtraMin: 5,
    backspace: true,
    scoringUnit: 'wpm',
    targetKeyDepressions: 0,
    targetWords: 560,
    wpmEnglish: 30,
    wpmHindi: 0,
    kdPerHour: 0,
    maxErrorPct: { UR: 100, OBC: 100, EWS: 100, SC: 100, ST: 100, PwD: 100 },
    errorBase: 'attempted',
    noticeUrl: 'https://cpct.mp.gov.in/',
    marking: 'cpct-correct',
    scheme:
      'CPCT English: 15 minutes, and 30 net words per minute in English or 20 in Hindi to pass. Net speed is correct words divided by the minutes. A wrong word earns nothing and there is no other penalty. Backspace is allowed. The score card shows English and Hindi separately.',
    schemeHi:
      'सीपीसीटी अंग्रेज़ी: 15 मिनट, और उत्तीर्ण के लिए अंग्रेज़ी 30 या हिंदी 20 नेट शब्द प्रति मिनट। नेट गति यानी सही शब्द भाग मिनट। गलत शब्द नहीं गिना जाता, और कोई अलग कटौती नहीं है। बैकस्पेस चलता है। स्कोर कार्ड में अंग्रेज़ी और हिंदी अलग-अलग दिखती हैं।',
    schemeBrief: [
      '15 minutes · English',
      'Pass: 30 correct words a minute, so 450 correct words in all',
      'A wrong word is not counted. There is no other penalty',
      'Backspace is allowed',
    ],
    schemeBriefHi: [
      '15 मिनट · अंग्रेज़ी',
      'उत्तीर्ण: 30 सही शब्द प्रति मिनट, यानी कुल 450 सही शब्द',
      'गलत शब्द नहीं गिना जाता। और कोई कटौती नहीं',
      'बैकस्पेस चलता है',
    ],
  },
  {
    id: 'cpct-hi',
    name: 'CPCT (MP) Hindi',
    nameHi: 'सीपीसीटी (म.प्र.) हिंदी',
    body:
      'Madhya Pradesh CPCT Hindi typing. 20 correct words a minute for 15 minutes.',
    bodyHi:
      'मध्य प्रदेश सीपीसीटी हिंदी टाइपिंग। 15 मिनट तक 20 सही शब्द प्रति मिनट।',
    language: 'hindi',
    durationMin: 15,
    pwdExtraMin: 5,
    backspace: true,
    scoringUnit: 'wpm',
    targetKeyDepressions: 0,
    targetWords: 420,
    wpmEnglish: 0,
    wpmHindi: 20,
    kdPerHour: 0,
    maxErrorPct: { UR: 100, OBC: 100, EWS: 100, SC: 100, ST: 100, PwD: 100 },
    errorBase: 'attempted',
    noticeUrl: 'https://cpct.mp.gov.in/',
    marking: 'cpct-correct',
    scheme:
      'CPCT Hindi: 15 minutes, and 30 net words per minute in English or 20 in Hindi to pass. Net speed is correct words divided by the minutes. A wrong word earns nothing and there is no other penalty. Backspace is allowed. The score card shows English and Hindi separately.',
    schemeHi:
      'सीपीसीटी हिंदी: 15 मिनट, और उत्तीर्ण के लिए अंग्रेज़ी 30 या हिंदी 20 नेट शब्द प्रति मिनट। नेट गति यानी सही शब्द भाग मिनट। गलत शब्द नहीं गिना जाता, और कोई अलग कटौती नहीं है। बैकस्पेस चलता है। स्कोर कार्ड में अंग्रेज़ी और हिंदी अलग-अलग दिखती हैं।',
    schemeBrief: [
      '15 minutes · Hindi · InScript or Remington Gail',
      'Pass: 20 correct words a minute, so 300 correct words in all',
      'A wrong word is not counted. There is no other penalty',
      'Backspace is allowed',
    ],
    schemeBriefHi: [
      '15 मिनट · हिंदी · इनस्क्रिप्ट या रेमिंगटन गेल',
      'उत्तीर्ण: 20 सही शब्द प्रति मिनट, यानी कुल 300 सही शब्द',
      'गलत शब्द नहीं गिना जाता। और कोई कटौती नहीं',
      'बैकस्पेस चलता है',
    ],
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
    marking: 'ssc-net',
    scheme:
      'General clerk mock only: 30 words per minute in English or 25 in Hindi, 10 minutes, 8% error on this mock. Named courts on this page have their own marking. Use those when you are preparing for a particular court.',
    schemeHi:
      'यह सामान्य लिपिक मॉक है: अंग्रेज़ी 30 या हिंदी 25 शब्द प्रति मिनट, 10 मिनट। नाम वाले न्यायालयों का अंकन अलग है।',
    schemeBrief: [
      '10 minutes · English or Hindi',
      'Pass: 30 words per minute in English, or 25 in Hindi',
      'This mock uses an 8% error limit for the unreserved check',
      'Full mistake counts 1. Half mistake counts 0.5',
      'Backspace is allowed',
      'Named courts on this page have their own marking',
    ],
    schemeBriefHi: [
      '10 मिनट · अंग्रेज़ी या हिंदी',
      'उत्तीर्ण: अंग्रेज़ी 30 या हिंदी 25 शब्द प्रति मिनट',
      'इस मॉक पर अनारक्षित जाँच के लिए 8% त्रुटि सीमा',
      'पूर्ण गलती 1। आधी गलती 0.5',
      'बैकस्पेस चलता है',
      'इस पृष्ठ के नाम वाले न्यायालयों का अंकन अलग है',
    ],
  },
  {
    id: 'railway',
    name: 'Railway typing (RRB / RRC)',
    nameHi: 'रेलवे टाइपिंग (आरआरबी / आरआरसी)',
    body:
      'Railway NTPC typing skill test. English 30 or Hindi 25 words per minute for 10 minutes, without Backspace.',
    bodyHi:
      'रेलवे एनटीपीसी टाइपिंग कौशल परीक्षा। 10 मिनट तक अंग्रेज़ी 30 या हिंदी 25 शब्द प्रति मिनट, बिना बैकस्पेस।',
    language: 'either',
    durationMin: 10,
    pwdExtraMin: 5,
    backspace: false,
    scoringUnit: 'wpm',
    targetKeyDepressions: 0,
    targetWords: 420,
    targetWordsHindi: 350,
    wpmEnglish: 30,
    wpmHindi: 25,
    kdPerHour: 0,
    maxErrorPct: { UR: 100, OBC: 100, EWS: 100, SC: 100, ST: 100, PwD: 100 },
    errorBase: 'attempted',
    noticeUrl: 'https://www.rrbcdg.gov.in/uploads/2024/05-NTPCG/052024-CBTST_Instructions.pdf',
    marking: 'rrb-net',
    scheme:
      'RRB NTPC typing skill test: at least 300 words in English or 250 in Hindi in 10 minutes. Correcting typed text is not permitted. Mistakes up to 5% of the words typed are ignored. Each mistake after that takes away 10 words. Net speed is what remains, divided by 10. Pass is 30 in English or 25 in Hindi. A half mistake counts 0.5. The test is qualifying.',
    schemeHi:
      'आरआरबी एनटीपीसी टाइपिंग कौशल परीक्षा: 10 मिनट में अंग्रेज़ी में कम से कम 300 या हिंदी में 250 शब्द। टाइप किए पाठ को सुधारने की अनुमति नहीं है। टाइप किए शब्दों के 5% तक गलतियाँ नहीं गिनी जातीं। उसके बाद हर गलती पर 10 शब्द कटते हैं। बचे शब्द भाग 10 ही नेट गति है। उत्तीर्ण: अंग्रेज़ी 30 या हिंदी 25। आधी गलती 0.5। परीक्षा अर्हकारी है।',
    schemeBrief: [
      '10 minutes · English or Hindi',
      'Pass: net speed of 30 words per minute in English, or 25 in Hindi',
      'Mistakes up to 5% of the words typed are ignored',
      'Each mistake after that takes away 10 words',
      'Backspace is off',
    ],
    schemeBriefHi: [
      '10 मिनट · अंग्रेज़ी या हिंदी',
      'उत्तीर्ण: नेट गति अंग्रेज़ी 30 या हिंदी 25 शब्द प्रति मिनट',
      'टाइप किए शब्दों के 5% तक गलतियाँ नहीं गिनी जातीं',
      'उसके बाद हर गलती पर 10 शब्द कटते हैं',
      'बैकस्पेस बंद है',
    ],
  },
  {
    id: 'dsssb-ja',
    name: 'DSSSB, Junior Assistant / LDC',
    nameHi: 'डीएसएसएसबी, कनिष्ठ सहायक / एलडीसी',
    body: 'Delhi Junior Assistant and LDC typing. English 35 or Hindi 30 words per minute. One language, chosen before the test.',
    bodyHi: 'दिल्ली कनिष्ठ सहायक और एलडीसी टाइपिंग। अंग्रेज़ी 35 या हिंदी 30 शब्द प्रति मिनट। भाषा परीक्षा से पहले चुनी जाती है।',
    language: 'either',
    durationMin: 10,
    pwdExtraMin: 5,
    backspace: true,
    scoringUnit: 'wpm',
    targetKeyDepressions: 0,
    targetWords: 380,
    targetWordsHindi: 330,
    wpmEnglish: 35,
    wpmHindi: 30,
    kdPerHour: 0,
    maxErrorPct: { UR: 100, OBC: 100, EWS: 100, SC: 100, ST: 100, PwD: 100 },
    errorBase: 'attempted',
    noticeUrl: 'https://dsssb.delhi.gov.in/',
    marking: 'speed-only',
    scheme:
      'Advertisement 05/2023, post code 802/23: typing speed of 35 words per minute in English or 30 in Hindi on computer. The July 2026 skill-test instructions for that post code use 10 minutes, 15 minutes for eligible PwBD candidates, and screen typing. Hindi may be typed in Kruti Dev or Mangal. Those papers state the speed and the time. They do not publish an error percentage or a marks formula. This mock therefore qualifies on exam net speed at 35 or 30, and it shows the error count without treating an unpublished percentage as a fail rule. The test is qualifying.',
    schemeHi:
      'विज्ञापन 05/2023, पद कूट 802/23: कंप्यूटर पर अंग्रेज़ी 35 या हिंदी 30 शब्द प्रति मिनट। जुलाई 2026 के निर्देश 10 मिनट देते हैं, पात्र पीडब्ल्यूबीडी को 15 मिनट। हिंदी कृतिदेव या मंगल में। उन पत्रों में त्रुटि प्रतिशत या अंक सूत्र नहीं छपा है। यह मॉक नेट गति 35 या 30 पर अर्हता देखता है और त्रुटि गिनती दिखाता है। परीक्षा अर्हकारी है।',
    schemeBrief: [
      '10 minutes · English or Hindi · 15 minutes for eligible PwBD',
      'Pass: exam net speed of 35 words per minute in English, or 30 in Hindi',
      'Hindi may be typed in Kruti Dev or Mangal',
      'The skill-test papers do not publish an error percentage or a marks formula',
      'This mock qualifies on speed and still shows the error count',
      'Backspace is allowed · qualifying test',
    ],
    schemeBriefHi: [
      '10 मिनट · अंग्रेज़ी या हिंदी · पात्र पीडब्ल्यूबीडी को 15 मिनट',
      'उत्तीर्ण: परीक्षा नेट गति अंग्रेज़ी 35 या हिंदी 30 शब्द प्रति मिनट',
      'हिंदी कृतिदेव या मंगल में टाइप की जा सकती है',
      'कौशल परीक्षा पत्रों में त्रुटि प्रतिशत या अंक सूत्र नहीं छपा है',
      'यह मॉक गति पर अर्हता देखता है और त्रुटि गिनती दिखाता है',
      'बैकस्पेस चलता है · परीक्षा अर्हकारी है',
    ],
  },
  {
    id: 'dsssb-jja',
    name: 'DSSSB, Junior Judicial Assistant',
    nameHi: 'डीएसएसएसबी, कनिष्ठ न्यायिक सहायक',
    body: 'Delhi District Court Junior Judicial Assistant. English typing, not less than 40 words per minute.',
    bodyHi: 'दिल्ली जिला न्यायालय कनिष्ठ न्यायिक सहायक। अंग्रेज़ी टाइपिंग, 40 शब्द प्रति मिनट से कम नहीं।',
    language: 'english',
    durationMin: 10,
    pwdExtraMin: 5,
    backspace: true,
    scoringUnit: 'wpm',
    targetKeyDepressions: 0,
    targetWords: 430,
    wpmEnglish: 40,
    wpmHindi: 0,
    kdPerHour: 0,
    maxErrorPct: { UR: 3, OBC: 3, EWS: 3, SC: 3, ST: 3, PwD: 3 },
    errorBase: 'attempted',
    noticeUrl: 'https://dsssb.delhi.gov.in/',
    marking: 'jja-mistakes',
    scheme:
      'Advertisement 04/2026, post code 806/26, requires English typing of not less than 40 words per minute on computer. The advertisement does not print the duration or the mistake limit. The previous cycle, post code 802/24, used 10 minutes, speed by characters with space, and mistakes up to 3% of the words typed, with 15 minutes for eligible PwBD candidates. This mock uses that previous skill-test rule and says so: gross speed at least 40, and mistakes at most 3% of the words typed. A word or figure error counts 1. A capital-letter or punctuation error counts 0.5. Check the skill-test instructions issued for the current post code.',
    schemeHi:
      'विज्ञापन 04/2026, पद कूट 806/26: कंप्यूटर पर अंग्रेज़ी टाइपिंग 40 शब्द प्रति मिनट से कम नहीं। अवधि और गलती सीमा विज्ञापन में नहीं है। पिछले चक्र 802/24 में 10 मिनट, स्पेस सहित अक्षरों से गति, और टाइप किए शब्दों का 3% तक गलती थी। यह मॉक वही पिछला नियम लगाता है। शब्द या अंक की गलती 1, बड़े-छोटे अक्षर या विराम की गलती 0.5। वर्तमान पद कूट के निर्देश देखें।',
    schemeBrief: [
      '10 minutes · English · this mock uses the previous cycle’s skill-test rule',
      'Pass: gross speed of at least 40 words per minute',
      'Mistakes allowed: up to 3% of the words typed',
      'Word or figure error counts 1. Capital or punctuation error counts 0.5',
      'The current advertisement does not print the duration or the mistake limit',
      'Backspace is allowed · check the current skill-test instructions',
    ],
    schemeBriefHi: [
      '10 मिनट · अंग्रेज़ी · यह मॉक पिछले चक्र का कौशल-परीक्षा नियम लगाता है',
      'उत्तीर्ण: सकल गति कम से कम 40 शब्द प्रति मिनट',
      'गलती टाइप किए शब्दों के 3% तक',
      'शब्द या अंक की गलती 1। बड़े-छोटे अक्षर या विराम की गलती 0.5',
      'वर्तमान विज्ञापन में अवधि और गलती सीमा नहीं छपी है',
      'बैकस्पेस चलता है · वर्तमान कौशल-परीक्षा निर्देश देखें',
    ],
  },
  {
    id: 'epfo-ssa',
    name: 'EPFO, Social Security Assistant',
    nameHi: 'ईपीएफओ, सामाजिक सुरक्षा सहायक',
    body: 'EPFO Social Security Assistant skill test. English 35 or Hindi 30 words per minute, 10 minutes. Hindi on Mangal with InScript.',
    bodyHi: 'ईपीएफओ सामाजिक सुरक्षा सहायक कौशल परीक्षा। अंग्रेज़ी 35 या हिंदी 30 शब्द प्रति मिनट, 10 मिनट। हिंदी मंगल और इनस्क्रिप्ट पर।',
    language: 'either',
    durationMin: 10,
    pwdExtraMin: 5,
    backspace: true,
    scoringUnit: 'wpm',
    targetKeyDepressions: 0,
    targetWords: 380,
    targetWordsHindi: 330,
    wpmEnglish: 35,
    wpmHindi: 30,
    kdPerHour: 0,
    maxErrorPct: { UR: 100, OBC: 100, EWS: 100, SC: 100, ST: 100, PwD: 100 },
    errorBase: 'attempted',
    noticeUrl: 'https://www.epfindia.gov.in/site_en/Recruitments.php',
    marking: 'epfo-correct',
    scheme:
      'EPFO advertisement A-12024/3/2021-EXAM/188: 35 words per minute in English or 30 in Hindi, 10 minutes, 5 key depressions to a word. The skill test is qualifying and its marks are not added to merit. NTA’s November 2023 instructions allow correction throughout, keep the clock running, and count speed as correct words divided by 10. Left-out words, spelling, paragraph, punctuation, and anything not in the passage are full mistakes. No error percentage is published. This mock counts a word as correct only when it matches the passage, then divides correct words by the minutes used. Pass is 35 in English or 30 in Hindi.',
    schemeHi:
      'ईपीएफओ विज्ञापन: अंग्रेज़ी 35 या हिंदी 30 शब्द प्रति मिनट, 10 मिनट। कौशल परीक्षा अर्हकारी है। एनटीए निर्देशों में सुधार की अनुमति है और गति सही शब्द बटा 10 है। छूटा शब्द, वर्तनी, अनुच्छेद, विराम और अनुच्छेद से बाहर की सामग्री पूर्ण गलती है। त्रुटि प्रतिशत नहीं छपा है। यह मॉक केवल मेल खाने वाले शब्द सही गिनता है।',
    schemeBrief: [
      '10 minutes · English or Hindi · Hindi on Mangal with InScript',
      'Pass: 35 correct words a minute in English, or 30 in Hindi',
      'A word counts only when it matches the passage',
      'Left-out words, spelling, punctuation, and extra text are full mistakes',
      'No error percentage is published · correction is allowed throughout',
      'Backspace is allowed · qualifying test, marks are not added to merit',
    ],
    schemeBriefHi: [
      '10 मिनट · अंग्रेज़ी या हिंदी · हिंदी मंगल और इनस्क्रिप्ट पर',
      'उत्तीर्ण: अंग्रेज़ी 35 या हिंदी 30 सही शब्द प्रति मिनट',
      'शब्द तभी सही गिना जाता है जब वह अनुच्छेद से मेल खाए',
      'छूटा शब्द, वर्तनी, विराम और अतिरिक्त पाठ पूर्ण गलती हैं',
      'त्रुटि प्रतिशत नहीं छपा है · पूरे समय सुधार की अनुमति है',
      'बैकस्पेस चलता है · परीक्षा अर्हकारी है, अंक मेरिट में नहीं जुड़ते',
    ],
  },
  {
    id: 'upsssc-ja',
    name: 'UPSSSC, Junior Assistant',
    nameHi: 'यूपीएसएसएससी, कनिष्ठ सहायक',
    body: 'UP Junior Assistant typing. Both languages are required in the real test: Hindi 25 and English 30 words per minute. This mock checks the language you select.',
    bodyHi: 'उत्तर प्रदेश कनिष्ठ सहायक टाइपिंग। असली परीक्षा में दोनों भाषाएँ चाहिए: हिंदी 25 और अंग्रेज़ी 30। यह मॉक चुनी भाषा जाँचता है।',
    language: 'either',
    durationMin: 5,
    pwdExtraMin: 0,
    backspace: true,
    scoringUnit: 'wpm',
    targetKeyDepressions: 0,
    targetWords: 180,
    targetWordsHindi: 160,
    wpmEnglish: 30,
    wpmHindi: 25,
    kdPerHour: 0,
    maxErrorPct: { UR: 100, OBC: 100, EWS: 100, SC: 100, ST: 100, PwD: 100 },
    errorBase: 'attempted',
    noticeUrl: 'https://upsssc.gov.in/',
    marking: 'upsssc-free5',
    scheme:
      'Advertisement 12-Exam/2024 requires Hindi typing at 25 words per minute and English typing at 30 words per minute. Both are compulsory, and the typing test is qualifying. The advertisement does not print the minutes. Copies of the UPSSSC typing instructions use 5 minutes for each language, Hindi in Mangal with InScript or Kruti Dev, and this marking: a full mistake counts 1, a half mistake counts 0.5, the first 5 mistakes are free, and each further mistake removes 5 words. Net speed is words typed, minus 5 times the mistakes charged, divided by 5. Pass is 30 in English or 25 in Hindi on this mock. The real selection needs both.',
    schemeHi:
      'विज्ञापन 12-परीक्षा/2024: हिंदी 25 और अंग्रेज़ी 30 शब्द प्रति मिनट, दोनों अनिवार्य, परीक्षा अर्हकारी। मिनट विज्ञापन में नहीं हैं। टाइपिंग निर्देशों की प्रतियाँ प्रत्येक भाषा के लिए 5 मिनट देती हैं। पूर्ण गलती 1, आधी 0.5, पहली 5 गलतियाँ छूट, उसके बाद प्रत्येक गलती पर 5 शब्द कटते हैं। इस मॉक पर अंग्रेज़ी 30 या हिंदी 25 चाहिए। असली चयन में दोनों चाहिए।',
    schemeBrief: [
      '5 minutes · English or Hindi · the advertisement does not print the minutes',
      'Pass on this mock: 30 words per minute in English, or 25 in Hindi',
      'Full mistake counts 1. Half mistake counts 0.5',
      'The first 5 mistakes are free. Each further mistake removes 5 words',
      'Backspace is allowed · qualifying test',
      'The real selection needs both languages',
    ],
    schemeBriefHi: [
      '5 मिनट · अंग्रेज़ी या हिंदी · विज्ञापन में मिनट नहीं छपे हैं',
      'इस मॉक पर उत्तीर्ण: अंग्रेज़ी 30 या हिंदी 25 शब्द प्रति मिनट',
      'पूर्ण गलती 1। आधी गलती 0.5',
      'पहली 5 गलतियाँ छूट। उसके बाद प्रत्येक गलती पर 5 शब्द कटते हैं',
      'बैकस्पेस चलता है · परीक्षा अर्हकारी है',
      'असली चयन में दोनों भाषाएँ चाहिए',
    ],
  },
  {
    id: 'rssb-clerk',
    name: 'RSSB, Clerk / Junior Assistant',
    nameHi: 'आरएसएसबी, लिपिक / कनिष्ठ सहायक',
    body: 'Rajasthan clerk speed paper. English 500 words or Hindi 400 words, 10 minutes. Word and Excel efficiency papers are separate and are not in this mock.',
    bodyHi: 'राजस्थान लिपिक गति पत्र। अंग्रेज़ी 500 शब्द या हिंदी 400 शब्द, 10 मिनट। वर्ड और एक्सेल दक्षता पत्र अलग हैं और इस मॉक में नहीं हैं।',
    language: 'either',
    durationMin: 10,
    pwdExtraMin: 0,
    backspace: true,
    backspaceCurrentWord: true,
    scoringUnit: 'wpm',
    targetKeyDepressions: 0,
    targetWords: 500,
    targetWordsHindi: 400,
    wpmEnglish: 18,
    wpmHindi: 15,
    kdPerHour: 0,
    maxErrorPct: { UR: 100, OBC: 100, EWS: 100, SC: 100, ST: 100, PwD: 100 },
    errorBase: 'passage',
    noticeUrl: 'https://rssb.rajasthan.gov.in/',
    marking: 'rssb-marks',
    scheme:
      'RSSB Phase-II instructions dated 22 October 2026, as reported from the Board paper: four papers of 10 minutes and 25 marks each. This mock is the speed paper only. English passage 500 words, 0.05 mark for each correct word. Hindi passage 400 words, 0.0625 mark for each correct word. Maximum 25. Minimum 9 marks. A word earns nothing if a letter, punctuation mark, space or capital is wrong. There is no negative marking. Backspace works only inside the word being typed; after Space the word is final. Hindi in the real test uses DevLys 010. This site types the same Hindi in Unicode, on InScript or Remington Gail. SC and ST candidates get up to 5% relaxation in the minimum; this mock uses the 9-mark line. Efficiency papers in Word and Excel are not simulated.',
    schemeHi:
      'आरएसएसबी चरण-II निर्देश, 22 अक्टूबर 2026: चार पत्र, प्रत्येक 10 मिनट और 25 अंक। यह मॉक केवल गति पत्र है। अंग्रेज़ी 500 शब्द, प्रत्येक सही शब्द पर 0.05 अंक। हिंदी 400 शब्द, प्रत्येक सही शब्द पर 0.0625 अंक। न्यूनतम 9 अंक। गलत अक्षर, विराम, स्थान या बड़े-छोटे अक्षर वाला शब्द अंक नहीं देता। बैकस्पेस केवल उसी शब्द में चलता है जिसे टाइप किया जा रहा है। असली हिंदी परीक्षा देवलीस 010 पर है। यह साइट वही हिंदी यूनिकोड में दिखाती है।',
    schemeBrief: [
      '10 minutes · speed paper only · English or Hindi',
      'English: 500 words, 0.05 mark for each correct word',
      'Hindi: 400 words, 0.0625 mark for each correct word',
      'Maximum 25 marks. Pass: at least 9 marks. No negative marking',
      'A word earns nothing if a letter, punctuation mark, space or capital is wrong',
      'Backspace works only inside the word being typed. After Space, that word is final',
      'Word and Excel papers are not in this mock',
    ],
    schemeBriefHi: [
      '10 मिनट · केवल गति पत्र · अंग्रेज़ी या हिंदी',
      'अंग्रेज़ी: 500 शब्द, प्रत्येक सही शब्द पर 0.05 अंक',
      'हिंदी: 400 शब्द, प्रत्येक सही शब्द पर 0.0625 अंक',
      'अधिकतम 25 अंक। उत्तीर्ण: कम से कम 9 अंक। ऋणात्मक अंकन नहीं',
      'गलत अक्षर, विराम, स्थान या बड़े-छोटे अक्षर वाला शब्द अंक नहीं देता',
      'बैकस्पेस केवल उसी शब्द में चलता है। स्पेस के बाद वह शब्द अंतिम है',
      'वर्ड और एक्सेल पत्र इस मॉक में नहीं हैं',
    ],
  },
  {
    id: 'sci-jca',
    name: 'Supreme Court, Junior Court Assistant',
    nameHi: 'उच्चतम न्यायालय, कनिष्ठ न्यायालय सहायक',
    body: 'Supreme Court Junior Court Assistant. English typing, 10 minutes, minimum 35 words per minute. The typing test carries 50 marks.',
    bodyHi: 'उच्चतम न्यायालय कनिष्ठ न्यायालय सहायक। अंग्रेज़ी टाइपिंग, 10 मिनट, न्यूनतम 35 शब्द प्रति मिनट। टाइपिंग के 50 अंक हैं।',
    language: 'english',
    durationMin: 10,
    pwdExtraMin: 0,
    backspace: true,
    scoringUnit: 'wpm',
    targetKeyDepressions: 0,
    targetWords: 380,
    wpmEnglish: 35,
    wpmHindi: 0,
    kdPerHour: 0,
    maxErrorPct: { UR: 3, OBC: 3, EWS: 3, SC: 3, ST: 3, PwD: 3 },
    errorBase: 'attempted',
    noticeUrl: 'https://www.sci.gov.in/',
    marking: 'court-mistakes',
    scheme:
      'Advertisement F.6/2026-SC (RC), 30 September 2026: English typing on computer, 10 minutes, minimum 35 words per minute, 50 marks, minimum 25 to qualify. Mistakes allowed: 3% of the total words typed. An error in a word or figure is a full mistake. A capital letter typed for a small letter, or the reverse, is a half mistake. Omitting, adding or changing a punctuation mark is a half mistake. The advertisement does not print the formula that turns speed and mistakes into the 50 marks. This mock therefore qualifies on gross speed of at least 35 and mistakes within 3% of the words typed, and it does not invent a marks formula. The descriptive paper is marked only if typing is qualified.',
    schemeHi:
      'विज्ञापन एफ.6/2026-एससी (आरसी): अंग्रेज़ी टाइपिंग, 10 मिनट, न्यूनतम 35 शब्द प्रति मिनट, 50 अंक, अर्हता के लिए 25। गलती टाइप किए शब्दों के 3% तक। शब्द या अंक की गलती पूर्ण। बड़े-छोटे अक्षर या विराम की गलती आधी। 50 अंकों का सूत्र विज्ञापन में नहीं है। यह मॉक गति 35 और 3% गलती सीमा देखता है, अंक सूत्र नहीं गढ़ता।',
    schemeBrief: [
      '10 minutes · English',
      'Minimum 35 words per minute. The typing test carries 50 marks; 25 to qualify',
      'Mistakes allowed: up to 3% of the words typed',
      'Word or figure error is a full mistake. Capital or punctuation error is a half mistake',
      'The advertisement does not print the formula that turns speed and mistakes into 50 marks',
      'This mock qualifies on 35 WPM and the 3% mistake limit. Backspace is allowed',
    ],
    schemeBriefHi: [
      '10 मिनट · अंग्रेज़ी',
      'न्यूनतम 35 शब्द प्रति मिनट। टाइपिंग के 50 अंक, अर्हता के लिए 25',
      'गलती टाइप किए शब्दों के 3% तक',
      'शब्द या अंक की गलती पूर्ण। बड़े-छोटे अक्षर या विराम की गलती आधी',
      '50 अंकों का सूत्र विज्ञापन में नहीं छपा है',
      'यह मॉक गति 35 और 3% गलती सीमा देखता है। बैकस्पेस चलता है',
    ],
  },
  {
    id: 'dhc-jja',
    name: 'Delhi High Court, JJA',
    nameHi: 'दिल्ली उच्च न्यायालय, जेजेए',
    body: 'Delhi High Court Junior Judicial Assistant / Restorer. English typing, 10 minutes, 35 words per minute. Qualifying stage.',
    bodyHi: 'दिल्ली उच्च न्यायालय कनिष्ठ न्यायिक सहायक / रेस्टोरर। अंग्रेज़ी टाइपिंग, 10 मिनट, 35 शब्द प्रति मिनट। अर्हकारी चरण।',
    language: 'english',
    durationMin: 10,
    pwdExtraMin: 0,
    backspace: true,
    scoringUnit: 'wpm',
    targetKeyDepressions: 0,
    targetWords: 380,
    wpmEnglish: 35,
    wpmHindi: 0,
    kdPerHour: 0,
    maxErrorPct: { UR: 3, OBC: 3, EWS: 3, SC: 3, ST: 3, PwD: 3 },
    errorBase: 'attempted',
    noticeUrl: 'https://delhihighcourt.nic.in/files/2026-01/announcements/vacancy_notice_jja.pdf',
    marking: 'delhi-mistakes',
    scheme:
      'Delhi High Court vacancy notice for Junior Judicial Assistant / Restorer, Examination 2026: Stage III English typing, 10 minutes, minimum 35 words per minute. Speed is counted by characters with space. Mistakes allowed: 3% of the total words typed. That figure is rounded to 0.5 when the fraction is 0.01 to 0.49, and to 1 when the fraction is 0.51 to 0.99. The stage is qualifying. The notice does not list full and half mistakes. This mock counts a word or figure error as 1 and a capital-letter, spacing or punctuation error as 0.5, then applies the 3% limit and the rounding rule.',
    schemeHi:
      'दिल्ली उच्च न्यायालय जेजेए सूचना 2026: अंग्रेज़ी टाइपिंग, 10 मिनट, 35 शब्द प्रति मिनट, गति स्पेस सहित अक्षरों से। गलती टाइप किए शब्दों के 3% तक। भिन्न 0.01 से 0.49 हो तो 0.5, 0.51 से 0.99 हो तो 1 पर पूर्णांक। चरण अर्हकारी है। पूर्ण और आधी गलती की सूची सूचना में नहीं है। यह मॉक शब्द गलती 1 और अक्षर, स्थान या विराम गलती 0.5 गिनकर 3% और पूर्णांक नियम लगाता है।',
    schemeBrief: [
      '10 minutes · English · qualifying stage',
      'Pass: at least 35 words per minute. Speed uses characters with space',
      'Mistakes allowed: up to 3% of the words typed',
      'A fraction from 0.01 to 0.49 rounds to 0.5; from 0.51 to 0.99 rounds to 1',
      'The notice does not list full and half mistakes',
      'This mock counts a word or figure error as 1, and a capital, spacing or punctuation error as 0.5',
      'Backspace is allowed',
    ],
    schemeBriefHi: [
      '10 मिनट · अंग्रेज़ी · अर्हकारी चरण',
      'उत्तीर्ण: कम से कम 35 शब्द प्रति मिनट। गति स्पेस सहित अक्षरों से',
      'गलती टाइप किए शब्दों के 3% तक',
      'भिन्न 0.01 से 0.49 हो तो 0.5, 0.51 से 0.99 हो तो 1',
      'पूर्ण और आधी गलती की सूची सूचना में नहीं है',
      'यह मॉक शब्द या अंक की गलती 1, और अक्षर, स्थान या विराम की गलती 0.5 गिनता है',
      'बैकस्पेस चलता है',
    ],
  },
  {
    id: 'patna-hc',
    name: 'Patna High Court, Computer Operator',
    nameHi: 'पटना उच्च न्यायालय, कंप्यूटर ऑपरेटर',
    body: 'Patna High Court Computer Operator-cum-Typist. English 40 words per minute for 400 words, and Hindi 30 for 300 words. Both papers are required. Hindi uses Remington Gail and Mangal.',
    bodyHi: 'पटना उच्च न्यायालय कंप्यूटर ऑपरेटर सह टंकक। अंग्रेज़ी 40 शब्द प्रति मिनट, 400 शब्द; हिंदी 30, 300 शब्द। दोनों पत्र चाहिए। हिंदी रेमिंगटन गेल और मंगल पर।',
    language: 'either',
    durationMin: 10,
    pwdExtraMin: 0,
    backspace: true,
    scoringUnit: 'wpm',
    targetKeyDepressions: 0,
    targetWords: 400,
    targetWordsHindi: 300,
    wpmEnglish: 40,
    wpmHindi: 30,
    kdPerHour: 0,
    maxErrorPct: { UR: 10, OBC: 10, EWS: 10, SC: 10, ST: 10, PwD: 10 },
    errorBase: 'attempted',
    noticeUrl: 'https://patnahighcourt.gov.in/getfile/MTA1MDc=-m31Xuk1D5BQ=',
    marking: 'patna-accuracy',
    scheme:
      'Patna High Court advertisement PHC/02/2026: English computer typing at 40 words per minute for 400 words, 10 minutes, 100 marks, minimum 90. Hindi computer typing at 30 words per minute for 300 words, 10 minutes, 100 marks, minimum 85. Accuracy in percent is the marks out of 100. Both typing papers must be qualified. Hindi layout is Remington Gail and the font is Mangal. The notice does not print mistake weights. This mock treats a wrong, missing or extra word as 1 and a capital, spacing or punctuation error as 0.5, then sets accuracy as words typed minus those mistakes, divided by words typed. Pass needs the speed and the accuracy line for the language you type. The real exam requires both languages.',
    schemeHi:
      'पटना उच्च न्यायालय विज्ञापन पीएचसी/02/2026: अंग्रेज़ी 40 शब्द प्रति मिनट, 400 शब्द, 10 मिनट, न्यूनतम 90। हिंदी 30 शब्द प्रति मिनट, 300 शब्द, 10 मिनट, न्यूनतम 85। शुद्धता प्रतिशत ही 100 में से अंक हैं। हिंदी लेआउट रेमिंगटन गेल और फॉन्ट मंगल। गलती का भार विज्ञापन में नहीं छपा है। यह मॉक शब्द गलती 1 और अक्षर, स्थान या विराम गलती 0.5 मानकर शुद्धता निकालता है। असली परीक्षा में दोनों भाषाएँ चाहिए।',
    schemeBrief: [
      '10 minutes · English or Hindi · the real exam requires both',
      'English: 40 words per minute, 400 words, minimum 90 marks',
      'Hindi: 30 words per minute, 300 words, minimum 85 marks',
      'Accuracy percent is the marks out of 100. Hindi uses Remington Gail and Mangal',
      'The notice does not print mistake weights',
      'This mock counts a wrong, missing or extra word as 1, and a capital, spacing or punctuation error as 0.5',
      'Backspace is allowed',
    ],
    schemeBriefHi: [
      '10 मिनट · अंग्रेज़ी या हिंदी · असली परीक्षा में दोनों चाहिए',
      'अंग्रेज़ी: 40 शब्द प्रति मिनट, 400 शब्द, न्यूनतम 90 अंक',
      'हिंदी: 30 शब्द प्रति मिनट, 300 शब्द, न्यूनतम 85 अंक',
      'शुद्धता प्रतिशत ही 100 में से अंक हैं। हिंदी रेमिंगटन गेल और मंगल पर',
      'गलती का भार विज्ञापन में नहीं छपा है',
      'यह मॉक गलत, छूटा या अतिरिक्त शब्द 1, और अक्षर, स्थान या विराम गलती 0.5 गिनता है',
      'बैकस्पेस चलता है',
    ],
  },
  {
    id: 'allahabad-hc',
    name: 'Allahabad High Court, RO / ARO',
    nameHi: 'इलाहाबाद उच्च न्यायालय, आरओ / एआरओ',
    body: 'Allahabad High Court Review Officer, Assistant Review Officer and Computer Assistant. English passage of about 500 words, 20 minutes, minimum 25 words per minute.',
    bodyHi: 'इलाहाबाद उच्च न्यायालय समीक्षा अधिकारी, सहायक समीक्षा अधिकारी और कंप्यूटर सहायक। लगभग 500 शब्दों का अंग्रेज़ी अनुच्छेद, 20 मिनट, न्यूनतम 25 शब्द प्रति मिनट।',
    language: 'english',
    durationMin: 20,
    pwdExtraMin: 0,
    backspace: true,
    scoringUnit: 'wpm',
    targetKeyDepressions: 0,
    targetWords: 500,
    wpmEnglish: 25,
    wpmHindi: 0,
    kdPerHour: 0,
    maxErrorPct: { UR: 100, OBC: 100, EWS: 100, SC: 100, ST: 100, PwD: 100 },
    errorBase: 'passage',
    noticeUrl: 'https://www.allahabadhighcourt.in/event/event_25859_01-06-2026.pdf',
    marking: 'allahabad-marks',
    scheme:
      'Allahabad High Court recruitment examination 2026, conducted by NTA: Stage III computer test, English text of about 500 words, to be reproduced in the same format within 20 minutes. Maximum 50 marks, minimum 25. Each mistake deducts 0.1 mark. Left-out words and spelling mistakes are full mistakes. Letters, words, characters or symbols that are not in the passage are full mistakes. Words typed beyond the prescribed limit are ignored. The candidate must also have 25 words per minute. The notice does not list half mistakes. This mock deducts 0.1 for each full mistake and 0.05 for each half mistake, from 50, and also checks 25 words per minute. Stage III marks are added to the mains marks for merit.',
    schemeHi:
      'इलाहाबाद उच्च न्यायालय भर्ती 2026, एनटीए: लगभग 500 शब्दों का अंग्रेज़ी पाठ, 20 मिनट में उसी रूप में टाइप करना। अधिकतम 50 अंक, न्यूनतम 25। प्रत्येक गलती पर 0.1 अंक कटता है। छूटा शब्द और वर्तनी पूर्ण गलती हैं। पाठ से बाहर अक्षर या शब्द भी पूर्ण गलती हैं। निर्धारित सीमा से आगे टाइप शब्द नहीं गिने जाते। 25 शब्द प्रति मिनट भी चाहिए। आधी गलती की सूची सूचना में नहीं है। यह मॉक पूर्ण गलती पर 0.1 और आधी गलती पर 0.05 काटता है।',
    schemeBrief: [
      '20 minutes · English · about 500 words, typed in the same format',
      'Maximum 50 marks. Pass: at least 25 marks and 25 words per minute',
      'Each mistake deducts 0.1 mark',
      'Left-out words, spelling, and text that is not in the passage are full mistakes',
      'Words typed beyond the prescribed limit are ignored',
      'The notice does not list half mistakes. This mock deducts 0.1 for a full mistake and 0.05 for a half mistake',
      'Backspace is allowed',
    ],
    schemeBriefHi: [
      '20 मिनट · अंग्रेज़ी · लगभग 500 शब्द, उसी रूप में टाइप करें',
      'अधिकतम 50 अंक। उत्तीर्ण: कम से कम 25 अंक और 25 शब्द प्रति मिनट',
      'प्रत्येक गलती पर 0.1 अंक कटता है',
      'छूटा शब्द, वर्तनी, और पाठ से बाहर का पाठ पूर्ण गलती है',
      'निर्धारित सीमा से आगे टाइप शब्द नहीं गिने जाते',
      'आधी गलती की सूची सूचना में नहीं है। यह मॉक पूर्ण गलती पर 0.1 और आधी पर 0.05 काटता है',
      'बैकस्पेस चलता है',
    ],
  },
  {
    id: 'bssc-ldc',
    name: 'BSSC, Inter Level clerk',
    nameHi: 'बीएसएससी, इंटर स्तरीय लिपिक',
    body: 'Bihar Inter Level clerk typing. English 35 words per minute, 350 words, or Hindi 30 words per minute, 300 words, in 10 minutes. Hindi on Mangal with Remington Gail.',
    bodyHi: 'बिहार इंटर स्तरीय लिपिक टाइपिंग। अंग्रेज़ी 35 शब्द प्रति मिनट, 350 शब्द, या हिंदी 30 शब्द प्रति मिनट, 300 शब्द, 10 मिनट। हिंदी मंगल और रेमिंगटन गेल पर।',
    language: 'either',
    durationMin: 10,
    pwdExtraMin: 0,
    backspace: true,
    scoringUnit: 'wpm',
    targetKeyDepressions: 0,
    targetWords: 350,
    targetWordsHindi: 300,
    wpmEnglish: 35,
    wpmHindi: 30,
    kdPerHour: 0,
    maxErrorPct: { UR: 100, OBC: 100, EWS: 100, SC: 100, ST: 100, PwD: 100 },
    errorBase: 'attempted',
    noticeUrl: 'https://bssc.bihar.gov.in/',
    marking: 'speed-only',
    scheme:
      'The Inter Level typing notice of 18 June 2021, for the earlier cycle, set English at 350 words in 10 minutes, 35 words per minute, and Hindi at 300 words in 10 minutes, 30 words per minute. Hindi was Mangal on Remington Gail, and English was Times New Roman. That notice calls the speed mandatory. It does not publish an error limit, a mistake formula, or a backspace rule. The current Inter Level advertisement says the typing test follows the mains and that details will be published later. This mock uses the published speed and time, qualifies on exam net speed of 35 or 30, and shows errors without applying an unpublished percentage. Check the typing notice for the cycle you are sitting.',
    schemeHi:
      '18 जून 2021 की इंटर स्तरीय टाइपिंग सूचना: अंग्रेज़ी 10 मिनट में 350 शब्द, 35 शब्द प्रति मिनट; हिंदी 10 मिनट में 300 शब्द, 30 शब्द प्रति मिनट। हिंदी मंगल और रेमिंगटन गेल। गति अनिवार्य बताई गई। त्रुटि सीमा, गलती सूत्र और बैकस्पेस नियम उस सूचना में नहीं हैं। वर्तमान विज्ञापन कहता है कि टाइपिंग मुख्य परीक्षा के बाद होगी और विवरण बाद में आएगा। यह मॉक प्रकाशित गति और समय लेता है। अपने चक्र की टाइपिंग सूचना देखें।',
    schemeBrief: [
      '10 minutes · English or Hindi',
      'Pass: exam net speed of 35 words per minute in English, or 30 in Hindi',
      'English paper 350 words. Hindi paper 300 words, Mangal with Remington Gail',
      'The earlier typing notice does not publish an error limit, a mistake formula, or a backspace rule',
      'This mock qualifies on speed and still shows the error count',
      'Check the typing notice for the cycle you are sitting',
    ],
    schemeBriefHi: [
      '10 मिनट · अंग्रेज़ी या हिंदी',
      'उत्तीर्ण: परीक्षा नेट गति अंग्रेज़ी 35 या हिंदी 30 शब्द प्रति मिनट',
      'अंग्रेज़ी पत्र 350 शब्द। हिंदी पत्र 300 शब्द, मंगल और रेमिंगटन गेल',
      'पुरानी टाइपिंग सूचना में त्रुटि सीमा, गलती सूत्र और बैकस्पेस नियम नहीं हैं',
      'यह मॉक गति पर अर्हता देखता है और त्रुटि गिनती दिखाता है',
      'अपने चक्र की टाइपिंग सूचना देखें',
    ],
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
    marking: 'ssc-net',
    scheme:
      'Custom mock: you set the minutes, speed and error limit. Scoring uses exam net speed, full mistake 1 and half mistake 0.5.',
    schemeHi:
      'स्वयं निर्धारित मॉक: मिनट, गति और त्रुटि सीमा आप तय करते हैं। अंकन परीक्षा नेट गति से होता है।',
    schemeBrief: [
      'You set the minutes, language, speed and error limit',
      'Pass: exam net speed and error within the limit you set',
      'Full mistake counts 1. Half mistake counts 0.5',
      'Backspace follows the setting you chose',
    ],
    schemeBriefHi: [
      'मिनट, भाषा, गति और त्रुटि सीमा आप तय करते हैं',
      'उत्तीर्ण: परीक्षा नेट गति, और त्रुटि आपकी तय सीमा में',
      'पूर्ण गलती 1। आधी गलती 0.5',
      'बैकस्पेस आपकी चुनी सेटिंग पर चलता है',
    ],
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

export function wordsFor(preset: ExamPreset, language: ExamLangCode): number {
  if (language === 'hindi' && preset.targetWordsHindi) return preset.targetWordsHindi
  return preset.targetWords
}

export const EXAM_GROUPS: { id: string; label: string; labelHi: string; ids: ExamPresetId[] }[] = [
  {
    id: 'ssc',
    label: 'SSC',
    labelHi: 'एसएससी',
    ids: ['ssc-cgl-dest', 'ssc-chsl-ldc-en', 'ssc-chsl-ldc-hi', 'ssc-chsl-deo'],
  },
  {
    id: 'state',
    label: 'State exams',
    labelHi: 'राज्य परीक्षाएँ',
    ids: ['cpct-en', 'cpct-hi', 'upsssc-ja', 'rssb-clerk', 'bssc-ldc'],
  },
  {
    id: 'courts',
    label: 'Courts',
    labelHi: 'न्यायालय',
    ids: ['sci-jca', 'dhc-jja', 'allahabad-hc', 'patna-hc', 'dsssb-jja', 'high-court'],
  },
  {
    id: 'central',
    label: 'Railway, EPFO and Delhi',
    labelHi: 'रेलवे, ईपीएफओ और दिल्ली',
    ids: ['railway', 'epfo-ssa', 'dsssb-ja'],
  },
  { id: 'custom', label: 'Your own settings', labelHi: 'आपकी अपनी सेटिंग', ids: ['custom'] },
]

/**
 * Characters the real test gives, when untyped words are marked as omissions.
 * 0 means the passage may run longer than anyone can type.
 */
export function passageCharsFor(preset: ExamPreset, language: ExamLangCode): number {
  if (preset.id === 'custom' || preset.errorBase !== 'passage' || !['ssc-net', 'ssc-error'].includes(markingOf(preset))) {
    return 0
  }
  if (preset.targetKeyDepressions > 0) return preset.targetKeyDepressions
  const wpm = language === 'hindi' ? preset.wpmHindi : preset.wpmEnglish
  return wpm * 5 * preset.durationMin
}

export function markingOf(preset: ExamPreset): MarkingKind {
  return preset.marking ?? 'ssc-net'
}

export function briefSchemeOf(preset: ExamPreset, uiLang: 'en' | 'hi'): string[] {
  return uiLang === 'hi' ? preset.schemeBriefHi : preset.schemeBrief
}

export function customBriefScheme(
  custom: CustomExamSettings,
  uiLang: 'en' | 'hi',
): string[] {
  const lang =
    custom.language === 'hindi'
      ? uiLang === 'hi'
        ? 'हिंदी'
        : 'Hindi'
      : uiLang === 'hi'
        ? 'अंग्रेज़ी'
        : 'English'
  if (uiLang === 'hi') {
    return [
      `${custom.durationMin} मिनट · ${lang}`,
      `उत्तीर्ण: परीक्षा नेट गति कम से कम ${custom.wpmTarget} शब्द प्रति मिनट`,
      `त्रुटि सीमा ${custom.maxErrorPct}%`,
      'पूर्ण गलती 1। आधी गलती 0.5',
      custom.backspace ? 'बैकस्पेस चलता है' : 'बैकस्पेस बंद है',
      'मिनट, गति और त्रुटि सीमा आपने तय की हैं',
    ]
  }
  return [
    `${custom.durationMin} minutes · ${lang}`,
    `Pass: exam net speed of at least ${custom.wpmTarget} words per minute`,
    `Error limit ${custom.maxErrorPct}%`,
    'Full mistake counts 1. Half mistake counts 0.5',
    custom.backspace ? 'Backspace is allowed' : 'Backspace is off',
    'You set the minutes, speed and error limit',
  ]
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
