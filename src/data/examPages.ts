import type { ExamLangCode, ExamPresetId } from './examPresets'

type Copy = {
  /** Page heading. */
  h1: string
  /** Search result description. */
  about: string
  intro: string
  passage: string
  pass: string
  mistakes: string
  /** Missing when the test has no Hindi paper. */
  layout?: string
  marking: string
  example: string
  /** What differs between years or posts, or is not in the notice. */
  notes: string[]
}

export type ExamPage = {
  slug: string
  group: 'ssc' | 'state' | 'courts' | 'central'
  mocks: { preset: ExamPresetId; language: ExamLangCode }[]
  /** Net or minimum speed shown large on the start card, one per mock. */
  wpm: number[]
  /** Shown instead when the exam sets no speed. */
  limit?: { value: string; en: string; hi: string }
  en: Copy
  hi: Copy
}

export const EXAM_PAGES: ExamPage[] = [
  {
    slug: 'ssc-cgl',
    group: 'ssc',
    mocks: [{ preset: 'ssc-cgl-dest', language: 'english' }],
    wpm: [],
    limit: { value: '20%', en: 'error limit, unreserved', hi: 'त्रुटि सीमा, अनारक्षित' },
    en: {
      h1: 'SSC CGL typing test (DEST)',
      about: 'Free SSC CGL DEST mock: about 2,000 key depressions in 15 minutes, with the 20% error limit explained.',
      intro: 'DEST is the Data Entry Speed Test in Tier II. You copy one English passage, and your error percentage decides the result.',
      passage: 'About 2,000 key depressions, in English',
      pass: 'Error within 20% for unreserved, 25% for OBC and EWS, 30% for the others',
      mistakes: 'Full mistake 1, half mistake 0.5. Words left untyped are full mistakes',
      marking: 'SSC adds the full mistakes and half of the half mistakes, then divides by the number of words in the passage. There is no separate speed to reach, but a slow typist leaves words untyped and each one is a mistake.',
      example: 'In a passage of 340 words, 20% is 68 mistakes.',
      notes: [
        'Posts that need a higher standard, such as Tax Assistant, had a stricter limit in the 2025 cycle: 5% for unreserved, 7% for OBC, EWS, SC and ST, and 10% for PwBD.',
        'This mock checks the 20% limit. If you want a higher-standard post, aim for 5%.',
      ],
    },
    hi: {
      h1: 'एसएससी सीजीएल टाइपिंग टेस्ट (DEST)',
      about: 'मुफ़्त एसएससी सीजीएल DEST मॉक: 15 मिनट में लगभग 2,000 की-डिप्रेशन, और 20% त्रुटि सीमा की पूरी जानकारी।',
      intro: 'DEST टियर II की डाटा एंट्री स्पीड टेस्ट है। आप अंग्रेज़ी का एक अनुच्छेद टाइप करते हैं, और परिणाम आपके त्रुटि प्रतिशत से तय होता है।',
      passage: 'लगभग 2,000 की-डिप्रेशन, अंग्रेज़ी में',
      pass: 'त्रुटि अनारक्षित के लिए 20%, ओबीसी और ईडब्ल्यूएस के लिए 25%, अन्य के लिए 30% तक',
      mistakes: 'पूर्ण गलती 1, आधी गलती 0.5। जो शब्द टाइप नहीं हुए, वे पूर्ण गलती हैं',
      marking: 'एसएससी पूर्ण गलतियों में आधी गलतियों का आधा जोड़ता है और अनुच्छेद के शब्दों से भाग देता है। अलग से कोई गति तय नहीं है, पर धीमा टाइप करने पर शब्द छूट जाते हैं और हर छूटा शब्द गलती है।',
      example: '340 शब्दों के अनुच्छेद में 20% यानी 68 गलतियाँ।',
      notes: [
        'टैक्स असिस्टेंट जैसे ऊँचे मानक वाले पदों पर 2025 में सीमा कड़ी थी: अनारक्षित 5%, ओबीसी, ईडब्ल्यूएस, एससी और एसटी 7%, और पीडब्ल्यूबीडी 10%।',
        'यह मॉक 20% सीमा जाँचता है। ऊँचे मानक वाला पद चाहिए तो 5% का लक्ष्य रखें।',
      ],
    },
  },
  {
    slug: 'ssc-chsl',
    group: 'ssc',
    mocks: [
      { preset: 'ssc-chsl-ldc-en', language: 'english' },
      { preset: 'ssc-chsl-ldc-hi', language: 'hindi' },
    ],
    wpm: [35, 30],
    en: {
      h1: 'SSC CHSL typing test for LDC and JSA',
      about: 'Free SSC CHSL typing test for LDC and JSA: 35 WPM in English or 30 WPM in Hindi, 10 minutes, with the error limit explained.',
      intro: 'LDC and JSA posts need a 10-minute typing test. You choose English or Hindi in the application form.',
      passage: 'About 1,750 key depressions in English, or 1,500 in Hindi',
      pass: 'Error within 7% for unreserved, 10% for the others',
      mistakes: 'Full mistake 1, half mistake 0.5. Words left untyped are full mistakes',
      layout: 'Mangal font. The mock works with InScript or Remington Gail',
      marking: 'The passage is exactly as long as the required speed, so finishing it means you reached 35 or 30 words a minute. After that only the error percentage matters: mistakes divided by the words in the passage.',
      example: 'In a passage of 300 words, 7% is 21 mistakes.',
      notes: [
        'The 2026 notice does not print the error limit. SSC used 7% and 10% in the last result, and it can change them.',
        'The test is qualifying. Its marks are not added to your rank.',
      ],
    },
    hi: {
      h1: 'एसएससी सीएचएसएल टाइपिंग टेस्ट, एलडीसी और जेएसए',
      about: 'मुफ़्त एसएससी सीएचएसएल टाइपिंग टेस्ट: अंग्रेज़ी 35 या हिंदी 30 शब्द प्रति मिनट, 10 मिनट, और त्रुटि सीमा की जानकारी।',
      intro: 'एलडीसी और जेएसए पदों के लिए 10 मिनट का टाइपिंग टेस्ट होता है। अंग्रेज़ी या हिंदी आप आवेदन फ़ॉर्म में चुनते हैं।',
      passage: 'अंग्रेज़ी में लगभग 1,750 या हिंदी में 1,500 की-डिप्रेशन',
      pass: 'त्रुटि अनारक्षित के लिए 7%, अन्य के लिए 10% तक',
      mistakes: 'पूर्ण गलती 1, आधी गलती 0.5। जो शब्द टाइप नहीं हुए, वे पूर्ण गलती हैं',
      layout: 'मंगल फ़ॉन्ट। मॉक इनस्क्रिप्ट और रेमिंगटन गेल दोनों पर चलता है',
      marking: 'अनुच्छेद उतना ही लंबा है जितनी गति चाहिए, इसलिए उसे पूरा करने का मतलब है कि आप 35 या 30 शब्द प्रति मिनट तक पहुँच गए। उसके बाद केवल त्रुटि प्रतिशत देखा जाता है: गलतियाँ भाग अनुच्छेद के शब्द।',
      example: '300 शब्दों के अनुच्छेद में 7% यानी 21 गलतियाँ।',
      notes: [
        '2026 की अधिसूचना में त्रुटि सीमा नहीं छपी है। एसएससी ने पिछले परिणाम में 7% और 10% रखी थी, और वह इसे बदल सकता है।',
        'परीक्षा अर्हकारी है। इसके अंक आपकी रैंक में नहीं जुड़ते।',
      ],
    },
  },
  {
    slug: 'ssc-chsl-deo',
    group: 'ssc',
    mocks: [{ preset: 'ssc-chsl-deo', language: 'english' }],
    wpm: [],
    limit: { value: '5%', en: 'error limit, unreserved', hi: 'त्रुटि सीमा, अनारक्षित' },
    en: {
      h1: 'SSC CHSL DEO skill test',
      about: 'Free SSC CHSL DEO skill test: 8,000 key depressions an hour, 15 minutes, with the 5% error limit explained.',
      intro: 'Data Entry Operator posts have their own 15-minute test in English. It is measured in key depressions, not words.',
      passage: 'About 2,000 key depressions, in English',
      pass: 'Error within 5% for unreserved, 7% for the others',
      mistakes: 'Full mistake 1, half mistake 0.5. Words left untyped are full mistakes',
      marking: 'Every letter, space and punctuation mark is one key depression. 2,000 of them in 15 minutes is 8,000 an hour, about 27 words a minute. The speed is easy to reach, so most of your practice should go into accuracy.',
      example: 'In a passage of 340 words, 5% is 17 mistakes.',
      notes: [
        'DEO posts in the departments named in para 8.1 of the notice need 15,000 key depressions an hour, with a passage of about 3,700 to 4,000. This mock does not cover that paper.',
        'SSC fixes the error limit with the result. 5% and 7% are from the last one.',
      ],
    },
    hi: {
      h1: 'एसएससी सीएचएसएल डीईओ कौशल परीक्षा',
      about: 'मुफ़्त एसएससी सीएचएसएल डीईओ मॉक: 8,000 की-डिप्रेशन प्रति घंटा, 15 मिनट, और 5% त्रुटि सीमा की जानकारी।',
      intro: 'डाटा एंट्री ऑपरेटर पदों की अपनी 15 मिनट की परीक्षा अंग्रेज़ी में होती है। इसमें शब्द नहीं, की-डिप्रेशन गिने जाते हैं।',
      passage: 'लगभग 2,000 की-डिप्रेशन, अंग्रेज़ी में',
      pass: 'त्रुटि अनारक्षित के लिए 5%, अन्य के लिए 7% तक',
      mistakes: 'पूर्ण गलती 1, आधी गलती 0.5। जो शब्द टाइप नहीं हुए, वे पूर्ण गलती हैं',
      marking: 'हर अक्षर, स्पेस और विराम चिह्न एक की-डिप्रेशन है। 15 मिनट में 2,000 यानी 8,000 प्रति घंटा, लगभग 27 शब्द प्रति मिनट। यह गति पाना आसान है, इसलिए अभ्यास में ज़्यादा ध्यान शुद्धता पर दें।',
      example: '340 शब्दों के अनुच्छेद में 5% यानी 17 गलतियाँ।',
      notes: [
        'अधिसूचना के पैरा 8.1 वाले विभागों में 15,000 की-डिप्रेशन प्रति घंटा चाहिए, और अनुच्छेद लगभग 3,700 से 4,000 का होता है। वह पत्र इस मॉक में नहीं है।',
        'त्रुटि सीमा एसएससी परिणाम के साथ तय करता है। 5% और 7% पिछले परिणाम के हैं।',
      ],
    },
  },
  {
    slug: 'cpct',
    group: 'state',
    mocks: [
      { preset: 'cpct-en', language: 'english' },
      { preset: 'cpct-hi', language: 'hindi' },
    ],
    wpm: [30, 20],
    en: {
      h1: 'CPCT typing test for Madhya Pradesh',
      about: 'Free CPCT typing test: 30 net WPM in English and 20 in Hindi, 15 minutes each, with InScript or Remington Gail.',
      intro: 'CPCT has a typing test in English and another in Hindi, 15 minutes each. Practise them one at a time here.',
      passage: 'Longer than most people can finish',
      pass: '30 net words a minute in English, and 20 in Hindi',
      mistakes: 'A wrong word is not counted. There is no other penalty',
      layout: 'Unicode, with InScript or Remington Gail',
      marking: 'Net speed is your correct words divided by the minutes. For 15 minutes that means 450 correct words in English, or 300 in Hindi.',
      example: 'If you type 480 words in English and 20 are wrong, 460 are correct. That is 30 net words a minute, a pass.',
      notes: [
        'The score card shows English and Hindi separately, and it is valid for 7 years.',
        'Differently abled candidates get 20 minutes for each language. This mock runs for 15.',
      ],
    },
    hi: {
      h1: 'मध्य प्रदेश सीपीसीटी टाइपिंग टेस्ट',
      about: 'मुफ़्त सीपीसीटी टाइपिंग टेस्ट: अंग्रेज़ी 30 और हिंदी 20 नेट शब्द प्रति मिनट, 15-15 मिनट, इनस्क्रिप्ट या रेमिंगटन गेल पर।',
      intro: 'सीपीसीटी में अंग्रेज़ी और हिंदी के अलग-अलग टाइपिंग टेस्ट होते हैं, 15-15 मिनट के। यहाँ एक-एक करके अभ्यास करें।',
      passage: 'इतना लंबा कि ज़्यादातर लोग पूरा नहीं कर पाते',
      pass: 'अंग्रेज़ी में 30 और हिंदी में 20 नेट शब्द प्रति मिनट',
      mistakes: 'गलत शब्द नहीं गिना जाता। और कोई कटौती नहीं है',
      layout: 'यूनिकोड, इनस्क्रिप्ट या रेमिंगटन गेल पर',
      marking: 'नेट गति यानी आपके सही शब्द भाग मिनट। 15 मिनट के लिए अंग्रेज़ी में 450 या हिंदी में 300 सही शब्द चाहिए।',
      example: 'अंग्रेज़ी में 480 शब्द टाइप किए और 20 गलत हुए, तो 460 सही हैं। यह 30 नेट शब्द प्रति मिनट है, यानी उत्तीर्ण।',
      notes: [
        'स्कोर कार्ड में अंग्रेज़ी और हिंदी अलग-अलग दिखती हैं, और वह 7 साल तक मान्य है।',
        'दिव्यांग उम्मीदवारों को हर भाषा के लिए 20 मिनट मिलते हैं। यह मॉक 15 मिनट का है।',
      ],
    },
  },
  {
    slug: 'upsssc-junior-assistant',
    group: 'state',
    mocks: [
      { preset: 'upsssc-ja', language: 'english' },
      { preset: 'upsssc-ja', language: 'hindi' },
    ],
    wpm: [30, 25],
    en: {
      h1: 'UPSSSC Junior Assistant typing test',
      about: 'Free UPSSSC Junior Assistant typing test: 30 WPM in English and 25 in Hindi, 5 minutes each, first 5 mistakes free.',
      intro: 'Uttar Pradesh asks for both languages: 25 words a minute in Hindi and 30 in English. You have to pass both.',
      passage: 'Longer than you can type in 5 minutes',
      pass: '30 net words a minute in English, and 25 in Hindi',
      mistakes: 'The first 5 are free. Each one after that removes 5 words',
      layout: 'Mangal with InScript, or Kruti Dev. The mock works with InScript or Remington Gail',
      marking: 'Take the words you typed, remove 5 words for every mistake after the fifth, and divide by 5 minutes. In a test this short, one bad line can cost you the result.',
      example: 'If you type 160 words in English with 7 mistakes, 2 are charged and 10 words go. 150 words in 5 minutes is 30, a pass.',
      notes: [
        'Advertisement 12-Exam/2024 gives the speeds but not the minutes. The 5 minutes and the marking come from copies of the UPSSSC typing instructions.',
        'The test is qualifying.',
      ],
    },
    hi: {
      h1: 'यूपीएसएसएससी कनिष्ठ सहायक टाइपिंग टेस्ट',
      about: 'मुफ़्त यूपीएसएसएससी कनिष्ठ सहायक टाइपिंग टेस्ट: हिंदी 25 और अंग्रेज़ी 30 शब्द प्रति मिनट, 5-5 मिनट, पहली 5 गलतियाँ माफ़।',
      intro: 'उत्तर प्रदेश में दोनों भाषाएँ चाहिए: हिंदी में 25 और अंग्रेज़ी में 30 शब्द प्रति मिनट। दोनों में उत्तीर्ण होना ज़रूरी है।',
      passage: '5 मिनट में जितना टाइप हो सके, उससे लंबा',
      pass: 'अंग्रेज़ी में 30 और हिंदी में 25 नेट शब्द प्रति मिनट',
      mistakes: 'पहली 5 माफ़। उसके बाद हर गलती पर 5 शब्द कटते हैं',
      layout: 'मंगल और इनस्क्रिप्ट, या कृतिदेव। मॉक इनस्क्रिप्ट और रेमिंगटन गेल पर चलता है',
      marking: 'टाइप किए शब्दों में से पाँचवीं के बाद की हर गलती पर 5 शब्द घटाएँ और 5 मिनट से भाग दें। इतनी छोटी परीक्षा में एक खराब पंक्ति भी परिणाम बदल सकती है।',
      example: 'अंग्रेज़ी में 160 शब्द और 7 गलतियाँ हों, तो 2 गलतियों पर 10 शब्द कटते हैं। 5 मिनट में 150 शब्द यानी 30, उत्तीर्ण।',
      notes: [
        'विज्ञापन 12-परीक्षा/2024 में गति दी है, मिनट नहीं। 5 मिनट और अंकन यूपीएसएसएससी टाइपिंग निर्देशों की प्रतियों से हैं।',
        'परीक्षा अर्हकारी है।',
      ],
    },
  },
  {
    slug: 'rssb-clerk',
    group: 'state',
    mocks: [
      { preset: 'rssb-clerk', language: 'english' },
      { preset: 'rssb-clerk', language: 'hindi' },
    ],
    wpm: [],
    limit: { value: '9', en: 'marks out of 25 to pass', hi: 'अंक, 25 में से, उत्तीर्ण होने के लिए' },
    en: {
      h1: 'RSSB Clerk Grade II typing test',
      about: 'Free RSSB Clerk Grade II and Junior Assistant speed test for Rajasthan: 10 minutes, 25 marks, pass at 9.',
      intro: 'The Rajasthan clerk exam gives marks for every correct word. This mock is the 10-minute speed paper for Clerk Grade II and Junior Assistant.',
      passage: '500 words in English, or 400 in Hindi',
      pass: '9 marks out of 25',
      mistakes: 'A wrong word earns nothing. No negative marking',
      layout: 'DevLys 010 in the exam. The mock types the same text in Unicode, with InScript or Remington Gail',
      marking: 'Each correct word earns 0.05 mark in English or 0.0625 in Hindi. A letter, space, capital or punctuation mark out of place loses the whole word.',
      example: '9 marks need 180 correct words in English, or 144 in Hindi.',
      notes: [
        'Backspace works only inside the word you are typing. After Space, that word is final. The mock does the same.',
        'The exam also has efficiency papers in Word and Excel. They are not in this mock.',
        'SC and ST candidates get a relaxation in the minimum marks. This mock checks 9.',
      ],
    },
    hi: {
      h1: 'आरएसएसबी लिपिक ग्रेड II टाइपिंग टेस्ट',
      about: 'मुफ़्त आरएसएसबी लिपिक ग्रेड II और कनिष्ठ सहायक गति परीक्षा, राजस्थान: 10 मिनट, 25 अंक, उत्तीर्ण 9 पर।',
      intro: 'राजस्थान लिपिक परीक्षा में हर सही शब्द पर अंक मिलते हैं। यह मॉक लिपिक ग्रेड II और कनिष्ठ सहायक का 10 मिनट का गति पत्र है।',
      passage: 'अंग्रेज़ी में 500 या हिंदी में 400 शब्द',
      pass: '25 में से 9 अंक',
      mistakes: 'गलत शब्द पर अंक नहीं। ऋणात्मक अंकन नहीं',
      layout: 'परीक्षा में DevLys 010। मॉक वही पाठ यूनिकोड में, इनस्क्रिप्ट या रेमिंगटन गेल पर लेता है',
      marking: 'हर सही शब्द पर अंग्रेज़ी में 0.05 या हिंदी में 0.0625 अंक मिलता है। एक अक्षर, स्पेस, बड़ा-छोटा अक्षर या विराम गलत हो तो पूरा शब्द जाता है।',
      example: '9 अंकों के लिए अंग्रेज़ी में 180 या हिंदी में 144 सही शब्द चाहिए।',
      notes: [
        'बैकस्पेस केवल उसी शब्द में चलता है जो आप टाइप कर रहे हैं। स्पेस के बाद वह शब्द अंतिम है। मॉक में भी ऐसा ही है।',
        'परीक्षा में वर्ड और एक्सेल के दक्षता पत्र भी होते हैं। वे इस मॉक में नहीं हैं।',
        'एससी और एसटी को न्यूनतम अंकों में छूट मिलती है। यह मॉक 9 अंक जाँचता है।',
      ],
    },
  },
  {
    slug: 'bssc-inter-level',
    group: 'state',
    mocks: [
      { preset: 'bssc-ldc', language: 'english' },
      { preset: 'bssc-ldc', language: 'hindi' },
    ],
    wpm: [35, 30],
    en: {
      h1: 'BSSC Inter Level typing test',
      about: 'Free BSSC Inter Level clerk typing test for Bihar: 35 WPM in English or 30 in Hindi, 10 minutes, Mangal with Remington Gail.',
      intro: 'Bihar’s Inter Level clerk posts have a typing test after the mains. The mock uses the last typing notice BSSC published.',
      passage: '350 words in English, or 300 in Hindi',
      pass: '35 words a minute in English, or 30 in Hindi',
      mistakes: 'The notice gives no limit. The mock takes each mistake off your speed',
      layout: 'Mangal with Remington Gail',
      marking: 'The passage matches the speed: 350 words in 10 minutes is 35 a minute. The notice calls the speed mandatory and says nothing about mistakes, so type cleanly and try to finish early.',
      example: 'If you finish the 350 words in 9 minutes with 10 mistakes, the mock gives you 38 words a minute.',
      notes: [
        'These rules are from the notice of 18 June 2021, for the earlier cycle.',
        'For the current cycle, BSSC says it will publish the typing details after the mains. Read that notice before your test.',
      ],
    },
    hi: {
      h1: 'बीएसएससी इंटर स्तरीय टाइपिंग टेस्ट',
      about: 'मुफ़्त बीएसएससी इंटर स्तरीय लिपिक टाइपिंग टेस्ट, बिहार: अंग्रेज़ी 35 या हिंदी 30 शब्द प्रति मिनट, 10 मिनट, मंगल और रेमिंगटन गेल।',
      intro: 'बिहार के इंटर स्तरीय लिपिक पदों में मुख्य परीक्षा के बाद टाइपिंग टेस्ट होता है। यह मॉक बीएसएससी की पिछली टाइपिंग सूचना पर बना है।',
      passage: 'अंग्रेज़ी में 350 या हिंदी में 300 शब्द',
      pass: 'अंग्रेज़ी में 35 या हिंदी में 30 शब्द प्रति मिनट',
      mistakes: 'सूचना में सीमा नहीं है। मॉक हर गलती को गति से घटाता है',
      layout: 'मंगल और रेमिंगटन गेल',
      marking: 'अनुच्छेद गति के बराबर है: 10 मिनट में 350 शब्द यानी 35 प्रति मिनट। सूचना में गति अनिवार्य है और गलतियों पर कुछ नहीं लिखा, इसलिए साफ़ टाइप करें और थोड़ा पहले पूरा करने की कोशिश करें।',
      example: '350 शब्द 9 मिनट में 10 गलतियों के साथ पूरे करें, तो मॉक 38 शब्द प्रति मिनट देता है।',
      notes: [
        'ये नियम पिछले चक्र की 18 जून 2021 की सूचना से हैं।',
        'वर्तमान चक्र के लिए बीएसएससी टाइपिंग की जानकारी मुख्य परीक्षा के बाद देगा। परीक्षा से पहले वह सूचना ज़रूर पढ़ें।',
      ],
    },
  },
  {
    slug: 'supreme-court-jca',
    group: 'courts',
    mocks: [{ preset: 'sci-jca', language: 'english' }],
    wpm: [35],
    en: {
      h1: 'Supreme Court Junior Court Assistant typing test',
      about: 'Free Supreme Court Junior Court Assistant typing test: 35 WPM in English, 10 minutes, mistakes within 3%.',
      intro: 'The Junior Court Assistant exam has a 10-minute English typing test. Your descriptive paper is marked only if you pass it.',
      passage: 'English. Longer than you need to type',
      pass: '35 words a minute, with mistakes within 3% of the words you type',
      mistakes: 'Wrong word or figure 1. Wrong capital or punctuation 0.5',
      marking: 'Two things are checked: your speed before any deduction, and your mistakes as a share of what you typed. Typing more words also raises the number of mistakes you are allowed.',
      example: 'If you type 360 words, 3% is 10.8, so 10 full mistakes pass and 11 do not.',
      notes: [
        'The test carries 50 marks and you need 25. The advertisement does not say how speed and mistakes turn into those marks, so the mock checks the speed and the 3% limit only.',
      ],
    },
    hi: {
      h1: 'उच्चतम न्यायालय कनिष्ठ न्यायालय सहायक टाइपिंग टेस्ट',
      about: 'मुफ़्त सुप्रीम कोर्ट जेसीए टाइपिंग टेस्ट: अंग्रेज़ी में 35 शब्द प्रति मिनट, 10 मिनट, गलतियाँ 3% तक।',
      intro: 'सुप्रीम कोर्ट जेसीए परीक्षा में 10 मिनट का अंग्रेज़ी टाइपिंग टेस्ट होता है। इसमें उत्तीर्ण होने पर ही आपका वर्णनात्मक पत्र जाँचा जाता है।',
      passage: 'अंग्रेज़ी में, आपकी ज़रूरत से लंबा',
      pass: '35 शब्द प्रति मिनट, और गलतियाँ टाइप किए शब्दों के 3% तक',
      mistakes: 'गलत शब्द या अंक 1। गलत बड़ा-छोटा अक्षर या विराम 0.5',
      marking: 'दो बातें देखी जाती हैं: बिना कटौती की आपकी गति, और टाइप किए शब्दों में गलतियों का हिस्सा। ज़्यादा शब्द टाइप करने पर गलतियों की छूट भी बढ़ती है।',
      example: '360 शब्द टाइप किए तो 3% यानी 10.8। 10 पूर्ण गलतियों पर उत्तीर्ण, 11 पर नहीं।',
      notes: [
        'परीक्षा 50 अंकों की है और 25 चाहिए। विज्ञापन में नहीं लिखा कि गति और गलतियों से अंक कैसे बनते हैं, इसलिए मॉक केवल गति और 3% सीमा जाँचता है।',
      ],
    },
  },
  {
    slug: 'delhi-high-court-jja',
    group: 'courts',
    mocks: [{ preset: 'dhc-jja', language: 'english' }],
    wpm: [35],
    en: {
      h1: 'Delhi High Court JJA typing test',
      about: 'Free Delhi High Court JJA typing test: 35 WPM in English, 10 minutes, mistakes within 3%, with the court’s rounding rule.',
      intro: 'Typing is Stage III for Junior Judicial Assistant and Restorer posts. It is qualifying, in English only.',
      passage: 'English. Longer than you need to type',
      pass: '35 words a minute, with mistakes within 3% of the words you type',
      mistakes: 'The mock counts a wrong word 1, and a wrong capital, space or punctuation mark 0.5',
      marking: 'Speed is counted from the characters you type, spaces included. The court also rounds the 3% figure in your favour: a fraction up to 0.49 becomes 0.5, and a fraction from 0.51 becomes 1.',
      example: 'If you type 370 words, 3% is 11.1. It is rounded to 11.5 mistakes.',
      notes: ['The notice does not list full and half mistakes. The weights above are the mock’s own.'],
    },
    hi: {
      h1: 'दिल्ली उच्च न्यायालय जेजेए टाइपिंग टेस्ट',
      about: 'मुफ़्त दिल्ली हाई कोर्ट जेजेए टाइपिंग टेस्ट: अंग्रेज़ी में 35 शब्द प्रति मिनट, 10 मिनट, गलतियाँ 3% तक।',
      intro: 'कनिष्ठ न्यायिक सहायक और रेस्टोरर पदों में टाइपिंग तीसरा चरण है। यह अर्हकारी है और केवल अंग्रेज़ी में होता है।',
      passage: 'अंग्रेज़ी में, आपकी ज़रूरत से लंबा',
      pass: '35 शब्द प्रति मिनट, और गलतियाँ टाइप किए शब्दों के 3% तक',
      mistakes: 'मॉक गलत शब्द को 1, और गलत बड़े-छोटे अक्षर, स्पेस या विराम को 0.5 गिनता है',
      marking: 'गति आपके टाइप किए अक्षरों से गिनी जाती है, स्पेस सहित। 3% की संख्या आपके पक्ष में पूर्णांकित होती है: 0.49 तक की भिन्न 0.5 हो जाती है, और 0.51 से ऊपर की 1।',
      example: '370 शब्द टाइप किए तो 3% यानी 11.1। यह 11.5 गलतियाँ मानी जाती हैं।',
      notes: ['सूचना में पूर्ण और आधी गलती की सूची नहीं है। ऊपर का भार मॉक का अपना है।'],
    },
  },
  {
    slug: 'allahabad-high-court-ro-aro',
    group: 'courts',
    mocks: [{ preset: 'allahabad-hc', language: 'english' }],
    wpm: [25],
    en: {
      h1: 'Allahabad High Court RO and ARO typing test',
      about: 'Free Allahabad High Court RO, ARO and Computer Assistant typing test: 500 words in 20 minutes, 50 marks, pass at 25.',
      intro: 'Stage III for Review Officer, Assistant Review Officer and Computer Assistant is a typing test that adds to your merit.',
      passage: 'About 500 words of English, typed in the same format',
      pass: '25 marks out of 50, and 25 words a minute',
      mistakes: '0.1 mark for each full mistake. The mock takes 0.05 for a half mistake',
      marking: 'You start with 50 marks and lose 0.1 for each mistake. Words you leave out are mistakes too. Clean typing matters even after you are sure to pass, because these marks are added to your mains marks.',
      example: 'If you finish the passage with 20 full mistakes, you lose 2 marks and score 48.',
      notes: [
        'Copy the layout as well. Paragraph breaks are part of the passage.',
        'The notice does not mention half mistakes.',
      ],
    },
    hi: {
      h1: 'इलाहाबाद उच्च न्यायालय आरओ और एआरओ टाइपिंग टेस्ट',
      about: 'मुफ़्त इलाहाबाद हाई कोर्ट आरओ, एआरओ और कंप्यूटर सहायक टाइपिंग टेस्ट: 20 मिनट में 500 शब्द, 50 अंक, उत्तीर्ण 25 पर।',
      intro: 'समीक्षा अधिकारी, सहायक समीक्षा अधिकारी और कंप्यूटर सहायक का तीसरा चरण टाइपिंग टेस्ट है, और इसके अंक मेरिट में जुड़ते हैं।',
      passage: 'अंग्रेज़ी के लगभग 500 शब्द, उसी रूप में',
      pass: '50 में से 25 अंक, और 25 शब्द प्रति मिनट',
      mistakes: 'हर पूर्ण गलती पर 0.1 अंक। मॉक आधी गलती पर 0.05 काटता है',
      marking: 'आप 50 अंकों से शुरू करते हैं और हर गलती पर 0.1 अंक कटता है। छूटे शब्द भी गलती हैं। उत्तीर्ण होना पक्का हो, तब भी साफ़ टाइप करें, क्योंकि ये अंक मुख्य परीक्षा के अंकों में जुड़ते हैं।',
      example: 'अनुच्छेद 20 पूर्ण गलतियों के साथ पूरा किया, तो 2 अंक कटे और 48 मिले।',
      notes: [
        'रूप भी वैसा ही रखें। पैराग्राफ़ का बदलना भी पाठ का हिस्सा है।',
        'सूचना में आधी गलती का ज़िक्र नहीं है।',
      ],
    },
  },
  {
    slug: 'patna-high-court',
    group: 'courts',
    mocks: [
      { preset: 'patna-hc', language: 'english' },
      { preset: 'patna-hc', language: 'hindi' },
    ],
    wpm: [40, 30],
    en: {
      h1: 'Patna High Court Computer Operator typing test',
      about: 'Free Patna High Court Computer Operator-cum-Typist typing test: 40 WPM in English and 30 in Hindi, with 90 and 85 marks to pass.',
      intro: 'Computer Operator-cum-Typist posts need both papers: English at 40 words a minute and Hindi at 30.',
      passage: '400 words in English, and 300 in Hindi',
      pass: '40 words a minute and 90 marks in English, 30 words a minute and 85 marks in Hindi',
      mistakes: 'The mock counts a wrong, missing or extra word 1, and a wrong capital, space or punctuation mark 0.5',
      layout: 'Mangal with Remington Gail',
      marking: 'Your accuracy percentage is your marks out of 100. 40 words a minute is a high target, so reach the speed first and then work on accuracy.',
      example: 'If you type all 400 English words, 40 mistakes leave you at 90 marks, the minimum.',
      notes: ['The advertisement does not say how much each kind of mistake counts. The weights above are the mock’s own.'],
    },
    hi: {
      h1: 'पटना उच्च न्यायालय कंप्यूटर ऑपरेटर टाइपिंग टेस्ट',
      about: 'मुफ़्त पटना हाई कोर्ट कंप्यूटर ऑपरेटर-सह-टाइपिस्ट टाइपिंग टेस्ट: अंग्रेज़ी 40 और हिंदी 30 शब्द प्रति मिनट, न्यूनतम 90 और 85 अंक।',
      intro: 'कंप्यूटर ऑपरेटर-सह-टाइपिस्ट पदों में दोनों पत्र चाहिए: अंग्रेज़ी 40 और हिंदी 30 शब्द प्रति मिनट।',
      passage: 'अंग्रेज़ी में 400 और हिंदी में 300 शब्द',
      pass: 'अंग्रेज़ी में 40 शब्द प्रति मिनट और 90 अंक, हिंदी में 30 शब्द प्रति मिनट और 85 अंक',
      mistakes: 'मॉक गलत, छूटे या अतिरिक्त शब्द को 1, और गलत बड़े-छोटे अक्षर, स्पेस या विराम को 0.5 गिनता है',
      layout: 'मंगल और रेमिंगटन गेल',
      marking: 'आपका शुद्धता प्रतिशत ही 100 में से अंक है। 40 शब्द प्रति मिनट ऊँचा लक्ष्य है, इसलिए पहले गति तक पहुँचें, फिर शुद्धता पर काम करें।',
      example: 'अंग्रेज़ी के सभी 400 शब्द टाइप किए, तो 40 गलतियों पर 90 अंक बचते हैं, जो न्यूनतम है।',
      notes: ['विज्ञापन में नहीं लिखा कि किस गलती का कितना भार है। ऊपर का भार मॉक का अपना है।'],
    },
  },
  {
    slug: 'dsssb-jja',
    group: 'courts',
    mocks: [{ preset: 'dsssb-jja', language: 'english' }],
    wpm: [40],
    en: {
      h1: 'DSSSB Junior Judicial Assistant typing test',
      about: 'Free DSSSB Junior Judicial Assistant typing test for Delhi district courts: 40 WPM in English, 10 minutes, mistakes within 3%.',
      intro: 'Delhi’s district courts recruit Junior Judicial Assistants through DSSSB. You need at least 40 words a minute in English.',
      passage: 'English. Longer than you need to type',
      pass: '40 words a minute, with mistakes within 3% of the words you type',
      mistakes: 'Wrong word or figure 1. Wrong capital or punctuation 0.5',
      marking: 'Speed comes from the characters you type, spaces included, before any deduction. Mistakes are then compared with 3% of the words you typed.',
      example: 'If you type 420 words, 3% is 12.6, so 12 full mistakes pass and 13 do not.',
      notes: [
        'Advertisement 04/2026 asks for 40 words a minute but does not give the minutes or the mistake limit.',
        'The 10 minutes and 3% come from the previous cycle, post code 802/24. Read the skill-test instructions for your own post code.',
      ],
    },
    hi: {
      h1: 'डीएसएसएसबी कनिष्ठ न्यायिक सहायक टाइपिंग टेस्ट',
      about: 'मुफ़्त डीएसएसएसबी जेजेए टाइपिंग टेस्ट, दिल्ली जिला न्यायालय: अंग्रेज़ी में 40 शब्द प्रति मिनट, 10 मिनट, गलतियाँ 3% तक।',
      intro: 'दिल्ली के जिला न्यायालय कनिष्ठ न्यायिक सहायक की भर्ती डीएसएसएसबी से करते हैं। अंग्रेज़ी में कम से कम 40 शब्द प्रति मिनट चाहिए।',
      passage: 'अंग्रेज़ी में, आपकी ज़रूरत से लंबा',
      pass: '40 शब्द प्रति मिनट, और गलतियाँ टाइप किए शब्दों के 3% तक',
      mistakes: 'गलत शब्द या अंक 1। गलत बड़ा-छोटा अक्षर या विराम 0.5',
      marking: 'गति आपके टाइप किए अक्षरों से निकलती है, स्पेस सहित, बिना कटौती के। फिर गलतियों की तुलना टाइप किए शब्दों के 3% से होती है।',
      example: '420 शब्द टाइप किए तो 3% यानी 12.6। 12 पूर्ण गलतियों पर उत्तीर्ण, 13 पर नहीं।',
      notes: [
        'विज्ञापन 04/2026 में 40 शब्द प्रति मिनट लिखा है, पर मिनट और गलती सीमा नहीं।',
        '10 मिनट और 3% पिछले चक्र, पद कूट 802/24 से हैं। अपने पद कूट के कौशल परीक्षा निर्देश ज़रूर पढ़ें।',
      ],
    },
  },
  {
    slug: 'high-court-clerk',
    group: 'courts',
    mocks: [
      { preset: 'high-court', language: 'english' },
      { preset: 'high-court', language: 'hindi' },
    ],
    wpm: [30, 25],
    en: {
      h1: 'High Court clerk typing test',
      about: 'Free High Court clerk typing test: 30 WPM in English or 25 in Hindi, 10 minutes. General practice for courts without their own mock here.',
      intro: 'Every High Court writes its own typing rule. Use this general mock if your court does not have its own page here.',
      passage: '10 minutes at the pass speed: about 1,500 key depressions in English, or 1,250 in Hindi',
      pass: '30 words a minute in English or 25 in Hindi, with error within 8%',
      mistakes: 'Full mistake 1, half mistake 0.5. Words left untyped are full mistakes',
      layout: 'InScript or Remington Gail',
      marking: 'The mock takes your mistakes off your speed and also checks the error percentage. These numbers are a middle path between several courts, not the rule of any one court.',
      example: 'In a passage of 250 words, 8% is 20 mistakes.',
      notes: [
        'Find the minutes, the speed and the mistake limit in your court’s notice. If they differ, choose Custom on the Exam page and set your own numbers.',
      ],
    },
    hi: {
      h1: 'उच्च न्यायालय लिपिक टाइपिंग टेस्ट',
      about: 'मुफ़्त हाई कोर्ट लिपिक टाइपिंग टेस्ट: अंग्रेज़ी 30 या हिंदी 25 शब्द प्रति मिनट, 10 मिनट। उन न्यायालयों के लिए जिनका अलग मॉक यहाँ नहीं है।',
      intro: 'हर उच्च न्यायालय का टाइपिंग नियम अलग होता है। अगर आपके न्यायालय का अलग पेज यहाँ नहीं है, तो यह सामान्य मॉक लें।',
      passage: 'उत्तीर्ण गति पर 10 मिनट का पाठ: अंग्रेज़ी में लगभग 1,500 या हिंदी में 1,250 की-डिप्रेशन',
      pass: 'अंग्रेज़ी में 30 या हिंदी में 25 शब्द प्रति मिनट, और त्रुटि 8% तक',
      mistakes: 'पूर्ण गलती 1, आधी गलती 0.5। जो शब्द टाइप नहीं हुए, वे पूर्ण गलती हैं',
      layout: 'इनस्क्रिप्ट या रेमिंगटन गेल',
      marking: 'मॉक गलतियों को गति से घटाता है और त्रुटि प्रतिशत भी देखता है। ये संख्याएँ कई न्यायालयों के बीच की हैं, किसी एक न्यायालय का नियम नहीं।',
      example: '250 शब्दों के अनुच्छेद में 8% यानी 20 गलतियाँ।',
      notes: [
        'अपने न्यायालय की सूचना में मिनट, गति और गलती सीमा देखें। अलग हों तो परीक्षा पेज पर "स्वयं निर्धारित" चुनकर अपनी संख्याएँ रखें।',
      ],
    },
  },
  {
    slug: 'railway-ntpc',
    group: 'central',
    mocks: [
      { preset: 'railway', language: 'english' },
      { preset: 'railway', language: 'hindi' },
    ],
    wpm: [30, 25],
    en: {
      h1: 'Railway NTPC typing test',
      about: 'Free RRB NTPC typing skill test: 30 WPM in English or 25 in Hindi, 10 minutes, no Backspace, 5% of mistakes ignored.',
      intro: 'NTPC posts such as Junior Clerk and Senior Clerk need a typing skill test. You type in English or Hindi, and you cannot correct what you have typed.',
      passage: 'At least 300 words in English, or 250 in Hindi',
      pass: '30 net words a minute in English, or 25 in Hindi',
      mistakes: 'Up to 5% of the words you type are ignored. Each one after that takes away 10 words',
      layout: 'Kruti Dev or Mangal in the exam. The mock works with InScript or Remington Gail',
      marking: 'The first few mistakes cost nothing, and then every mistake is expensive. Without Backspace, a steady pace is safer than a fast one.',
      example: 'If you type 340 words with 20 mistakes, 17 are ignored and 3 take away 30 words. 310 words in 10 minutes is 31, a pass. With 25 mistakes it falls to 26.',
      notes: [
        'The mock switches Backspace off, as in the exam.',
        'The test is qualifying. Read the typing instructions for your own CEN number.',
      ],
    },
    hi: {
      h1: 'रेलवे एनटीपीसी टाइपिंग टेस्ट',
      about: 'मुफ़्त आरआरबी एनटीपीसी टाइपिंग टेस्ट: अंग्रेज़ी 30 या हिंदी 25 शब्द प्रति मिनट, 10 मिनट, बिना बैकस्पेस, 5% गलतियाँ माफ़।',
      intro: 'जूनियर क्लर्क और सीनियर क्लर्क जैसे एनटीपीसी पदों में टाइपिंग कौशल परीक्षा होती है। आप अंग्रेज़ी या हिंदी में टाइप करते हैं, और टाइप किया हुआ सुधार नहीं सकते।',
      passage: 'अंग्रेज़ी में कम से कम 300 या हिंदी में 250 शब्द',
      pass: 'अंग्रेज़ी में 30 या हिंदी में 25 नेट शब्द प्रति मिनट',
      mistakes: 'टाइप किए शब्दों के 5% तक गलतियाँ माफ़। उसके बाद हर गलती पर 10 शब्द कटते हैं',
      layout: 'परीक्षा में कृतिदेव या मंगल। मॉक इनस्क्रिप्ट और रेमिंगटन गेल पर चलता है',
      marking: 'पहली कुछ गलतियों का नुकसान नहीं होता, पर उसके बाद हर गलती महँगी है। बैकस्पेस नहीं है, इसलिए तेज़ी से ज़्यादा एक जैसी गति काम आती है।',
      example: '340 शब्द और 20 गलतियाँ हों, तो 17 माफ़ हैं और 3 पर 30 शब्द कटते हैं। 10 मिनट में 310 शब्द यानी 31, उत्तीर्ण। 25 गलतियों पर यह 26 रह जाता है।',
      notes: [
        'मॉक में बैकस्पेस बंद रहता है, जैसे परीक्षा में।',
        'परीक्षा अर्हकारी है। अपने CEN नंबर के टाइपिंग निर्देश ज़रूर पढ़ें।',
      ],
    },
  },
  {
    slug: 'epfo-ssa',
    group: 'central',
    mocks: [
      { preset: 'epfo-ssa', language: 'english' },
      { preset: 'epfo-ssa', language: 'hindi' },
    ],
    wpm: [35, 30],
    en: {
      h1: 'EPFO SSA typing test',
      about: 'Free EPFO Social Security Assistant typing test: 35 WPM in English or 30 in Hindi, 10 minutes, only correct words count.',
      intro: 'The Social Security Assistant skill test counts only the words you type correctly. You take it in English or Hindi.',
      passage: 'Longer than you need to type',
      pass: '35 correct words a minute in English, or 30 in Hindi',
      mistakes: 'A word with any mistake in it is not counted',
      layout: 'Mangal with InScript',
      marking: 'Speed is correct words divided by 10 minutes. You may correct your text at any time, but the clock keeps running, so fix a mistake at once or leave it.',
      example: 'You need 350 correct words in English, or 300 in Hindi.',
      notes: [
        'The instructions do not give an error percentage, so the mock shows your mistakes but does not fail you for them.',
        'The test is qualifying. Its marks are not added to merit.',
      ],
    },
    hi: {
      h1: 'ईपीएफओ एसएसए टाइपिंग टेस्ट',
      about: 'मुफ़्त ईपीएफओ सामाजिक सुरक्षा सहायक टाइपिंग टेस्ट: अंग्रेज़ी 35 या हिंदी 30 शब्द प्रति मिनट, 10 मिनट, केवल सही शब्द गिने जाते हैं।',
      intro: 'सामाजिक सुरक्षा सहायक की कौशल परीक्षा में केवल सही टाइप किए शब्द गिने जाते हैं। आप इसे अंग्रेज़ी या हिंदी में देते हैं।',
      passage: 'आपकी ज़रूरत से लंबा',
      pass: 'अंग्रेज़ी में 35 या हिंदी में 30 सही शब्द प्रति मिनट',
      mistakes: 'जिस शब्द में कोई भी गलती हो, वह नहीं गिना जाता',
      layout: 'मंगल और इनस्क्रिप्ट',
      marking: 'गति यानी सही शब्द भाग 10 मिनट। आप कभी भी सुधार सकते हैं, पर घड़ी चलती रहती है। इसलिए गलती तुरंत ठीक करें या छोड़ दें।',
      example: 'अंग्रेज़ी में 350 या हिंदी में 300 सही शब्द चाहिए।',
      notes: [
        'निर्देशों में त्रुटि प्रतिशत नहीं है, इसलिए मॉक गलतियाँ दिखाता है पर उनके कारण अनुत्तीर्ण नहीं करता।',
        'परीक्षा अर्हकारी है। इसके अंक मेरिट में नहीं जुड़ते।',
      ],
    },
  },
  {
    slug: 'dsssb-junior-assistant',
    group: 'central',
    mocks: [
      { preset: 'dsssb-ja', language: 'english' },
      { preset: 'dsssb-ja', language: 'hindi' },
    ],
    wpm: [35, 30],
    en: {
      h1: 'DSSSB Junior Assistant and LDC typing test',
      about: 'Free DSSSB Junior Assistant and LDC typing test: 35 WPM in English or 30 in Hindi, 10 minutes.',
      intro: 'Delhi’s Junior Assistant and LDC posts need one typing test, in English or Hindi. You choose the language before the test.',
      passage: 'Longer than you need to type',
      pass: '35 words a minute in English, or 30 in Hindi',
      mistakes: 'The instructions give no limit. The mock takes each mistake off your speed',
      layout: 'Kruti Dev or Mangal in the exam. The mock works with InScript or Remington Gail',
      marking: 'The mock removes one word for a full mistake and half a word for a half mistake, then divides by 10 minutes. DSSSB has not published its own formula, so leave yourself a margin.',
      example: 'If you type 370 words in English with 20 mistakes, 350 remain. That is 35 words a minute, just enough.',
      notes: [
        'The rules are from advertisement 05/2023 and the July 2026 instructions for post code 802/23.',
        'Eligible PwBD candidates get 15 minutes. The test is qualifying.',
      ],
    },
    hi: {
      h1: 'डीएसएसएसबी कनिष्ठ सहायक और एलडीसी टाइपिंग टेस्ट',
      about: 'मुफ़्त डीएसएसएसबी कनिष्ठ सहायक और एलडीसी टाइपिंग टेस्ट: अंग्रेज़ी 35 या हिंदी 30 शब्द प्रति मिनट, 10 मिनट।',
      intro: 'दिल्ली के कनिष्ठ सहायक और एलडीसी पदों में एक टाइपिंग टेस्ट होता है, अंग्रेज़ी या हिंदी में। भाषा परीक्षा से पहले चुनी जाती है।',
      passage: 'आपकी ज़रूरत से लंबा',
      pass: 'अंग्रेज़ी में 35 या हिंदी में 30 शब्द प्रति मिनट',
      mistakes: 'निर्देशों में सीमा नहीं है। मॉक हर गलती को गति से घटाता है',
      layout: 'परीक्षा में कृतिदेव या मंगल। मॉक इनस्क्रिप्ट और रेमिंगटन गेल पर चलता है',
      marking: 'मॉक पूर्ण गलती पर एक और आधी गलती पर आधा शब्द घटाता है, फिर 10 मिनट से भाग देता है। डीएसएसएसबी ने अपना सूत्र नहीं छापा है, इसलिए थोड़ी अतिरिक्त गति रखें।',
      example: 'अंग्रेज़ी में 370 शब्द और 20 गलतियाँ हों, तो 350 बचते हैं। यह 35 शब्द प्रति मिनट है, बस उतना ही जितना चाहिए।',
      notes: [
        'नियम विज्ञापन 05/2023 और पद कूट 802/23 के जुलाई 2026 के निर्देशों से हैं।',
        'पात्र पीडब्ल्यूबीडी उम्मीदवारों को 15 मिनट मिलते हैं। परीक्षा अर्हकारी है।',
      ],
    },
  },
]

export function examPage(slug: string): ExamPage | undefined {
  return EXAM_PAGES.find((p) => p.slug === slug)
}

/** The page that explains a mock. Custom has none. */
export function pageForPreset(id: ExamPresetId): ExamPage | undefined {
  return EXAM_PAGES.find((p) => p.mocks.some((m) => m.preset === id))
}

export function examPath(slug: string, lang: 'en' | 'hi'): string {
  return `${lang === 'hi' ? '/hi' : ''}/exam/${slug}`
}
