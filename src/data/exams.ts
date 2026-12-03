export type ExamLang = 'english' | 'hindi' | 'mixed'

export type ExamPassage = {
  id: string
  title: string
  text: string
}

/**
 * Long, dense exam paragraphs - book-like continuous prose.
 * Numbers only (42, 3.14, 09:42) - no maths operators or functions (+, =, ÷, ×, ≥, x²...).
 */
const ENGLISH: ExamPassage[] = [
  {
    id: 'en-precision',
    title: 'Precision paper',
    text: 'Throughout the examination the candidate must show conscience as well as strength. A strange phenomenon appears when a typist rushes: the clusters th, str, and ght collapse, and words such as necessary, throughout, and conscience lose a letter. At 09:42 the invigilator wrote, "Start now!" Room 42 held 58 candidates, and the sheet listed 100 questions with a sample value of 3.14 beside item 31. Thought, thorough checking, and a steady rhythm matter more than a frantic sprint. The committee asked, "Is this your own work?" and the candidate answered, "Yes - I typed every line." Remember the hyphen in well-known, the apostrophe in the student\'s paper, and the ampersand in Smith & Jones. A straight posture keeps the wrists quiet while the fingers reach for capitals at the start of each sentence. Pause inside a word and the letters drift; pause with a purpose, then land the next stroke cleanly. The brightest scores belong to typists who can hold accuracy while the clock is still moving, not to those who sprint for ten seconds and then unravel. Read the punctuation before you strike it: the question mark lifts, the comma rests, and the full stop closes the idea. Later pages thicken with longer sentences that refuse to break into neat practice lines. You will meet strength beside thorough, then necessary beside conscience, and you must keep each cluster intact even when the paragraph scrolls past the fold. Numbers return without warning - 17, 42, 3.14, 100 - and so do the marks that surround them: commas, quotes, hyphens, and the occasional exclamation. Type what is printed, nothing smoother and nothing shorter, until the timer ends.',
  },
  {
    id: 'en-phenomenon',
    title: 'Observation drill',
    text: 'Scientists described the phenomenon with care, because a careless sentence can hide a necessary fact. Throughout the night the instruments recorded 42 samples, and the mean drifted from 3.14 to 3.18 after one faulty sensor was removed. The board wrote: "Record every digit - 25, then 5 - and do not invent a figure!" Strength of evidence is not the same as strength of opinion. Conscience requires you to mark the outlier instead of forcing it into the story. Mrs. Rao & Mr. Singh signed the sheet at 18:07, then added, "Keep the 100 and the 4 exactly as printed." Straight quotation marks, the apostrophe in it\'s versus its, and the hyphen in long-term all change the meaning a reader receives. The brightest students were not the fastest at the start; they were the ones who stayed accurate when the passage turned toward thought, throughout, and necessary. Keep your eyes one word ahead, but do not let your fingers invent a letter that was never printed. A book-length paragraph does not pause for you. Capitals arrive at sentence starts and on proper nouns - London, Delhi, Newton - while consonant clusters demand the same finger path every time: th, str, ght, tion. When the page climbs beyond the window, keep typing; the caret will follow. Exam conditions reward the typist who treats every comma as load-bearing and every number as sacred, even when fatigue suggests otherwise.',
  },
  {
    id: 'en-schedule',
    title: 'Timed briefing',
    text: 'The briefing began at 07:30 sharp. "You have a fixed window," said the proctor, "and the window will not stretch because you feel rushed." Each paragraph mixes capitals, clusters such as str and ght, and words that punish a sloppy hand: phenomenon, conscience, throughout, necessary, strength, and thought. Watch the figures as printed: 19, 23, 42, then 3.14, 2, 6.28, and later 81 beside 9. A well-known trap is the apostrophe in the candidates\' forms, sitting beside Smith & Co. on the letterhead. Type the exclamation when you see it - Ready! - and the question when you see it: "Shall we proceed?" The straight path is to trust the text. If a word looks odd, it is probably odd on purpose. Bright light, a quiet room, and a straight back will do more for your score than another hour of panicked repetition. Finish the line you can see, then let the page move; the next sentence is already waiting with its capitals, its commas, and its numbers intact. Competition papers are written like short chapters: dense, continuous, and unwilling to offer generous blank space between ideas. Your job is not to rearrange the prose into something friendlier. Your job is to reproduce it under a countdown, with net WPM counted from correct strokes only, so that a hurried miss never looks like honest speed.',
  },
]

const HINDI: ExamPassage[] = [
  {
    id: 'hi-pariksha',
    title: 'परीक्षा अनुच्छेद',
    text: 'प्रतियोगी परीक्षा में केवल गति पर्याप्त नहीं है, सटीकता आवश्यक है। जब अभ्यर्थी बिना विवेक के उँगलियाँ चलाता है, तब एक अजीब घटना होती है: मात्रा गिर जाती है और पूरे वाक्य का अर्थ बदल जाता है। केंद्र में 42 विद्यार्थी उपस्थित थे। पहले प्रश्न में 3.14 लिखा था, और पंक्ति में 31.4 भी था। दूसरे प्रश्न में 16 और 4 जैसे अंक थे। निरीक्षक ने 09:42 बजे कहा, "समय शुरू!" अभ्यर्थी ने उत्तर दिया, "हाँ - मैं प्रत्येक पंक्ति ध्यान से लिखूँगा।" मज़बूत अभ्यास, शांत मन और लगातार परिश्रम ही वास्तविक तैयारी है। आवश्यक, विवेक, घटना और परिश्रम जैसे शब्द बार-बार आएँगे, इसलिए सही उँगली का स्थान न छोड़ें। अल्पविराम पर रुकें, पूर्ण विराम पर वाक्य समाप्त करें, और प्रश्नवाचक चिह्न को प्रश्न की तरह ही टाइप करें। संख्याएँ पाठ का हिस्सा हैं; उन्हें छोड़ना त्रुटि है। जो विद्यार्थी जल्दी करने के बजाय शुद्धता रखता है, वही समय समाप्त होने पर बेहतर परिणाम ले जाता है। लंबा अनुच्छेद पुस्तक की तरह घना होता है - बीच में खाली पंक्तियाँ नहीं, केवल लगातार वाक्य। जब पाठ स्क्रीन से नीचे जाता है, तब भी टाइप करना जारी रखें; संकेतक स्वयं आगे बढ़ेगा। परीक्षा की घड़ी शून्य पर आकर रुकती है, इसलिए अंतिम क्षण में भी अक्षर अधूरा न छोड़ें।',
  },
  {
    id: 'hi-lekhan',
    title: 'लेखन अभ्यास',
    text: 'अच्छे लेखन की शुरुआत शांत बैठक से होती है। कंधे ढीले हों, कलाई सीधी हो, और दृष्टि पंक्ति पर टिकी हो। परीक्षा कक्ष में 18 अभ्यर्थियों ने एक ही अनुच्छेद दो बार लिखा। पहली बार औसत 3.14 मिनट प्रति परिच्छेद रहा, दूसरी बार सुधार हुआ। प्रश्नपत्र में यह वाक्य था: "अंक 9 और अंक 42 को ठीक-ठीक लिखें।" अध्यापक ने पूछा, "क्या आपने विराम-चिह्न देखे?" विद्यार्थी ने कहा, "हाँ, मैंने देखा।" घटना यह है कि जल्दी में लोग अर्धविराम, योजक और उद्धरण चिह्न छोड़ देते हैं। विवेक इसी बात में है कि जो छपा है वही उतरे, न कम और न अधिक। आवश्यक सूचना को अपने शब्दों में बदलना इस परीक्षा में अनुमति नहीं है। पूरे समय तक एक ही गति रखें। जब अनुच्छेद लंबा हो, तो पंक्ति अपने आप आगे बढ़ेगी; आपको केवल अगला अक्षर देखना है। परिश्रम दिखावटी गति से अधिक मूल्यवान है। पुस्तक जैसी घनता का अर्थ है कि वाक्य एक-दूसरे से चिपके रहें, ताकि अभ्यास छोटे ड्रिल जैसा न लगे। संख्याएँ और लंबे शब्द एक ही प्रवाह में आते हैं - 42, 3.14, 100 - और उँगली का नक्शा याद रखना आवश्यक है।',
  },
  {
    id: 'hi-anushasan',
    title: 'अनुशासन',
    text: 'अनुशासन एक दिन में नहीं बनता। रोज़ थोड़ा अभ्यास, और हर अभ्यास में शुद्धता, यही मार्ग है। समिति ने लिखा: "42 अंक शुद्धता के लिए सुरक्षित हैं, गति अलग जोड़ी जाएगी।" एक प्रयोग में 3.14 और 22 तथा 7 को मिलाकर न लिखें, क्योंकि प्रश्न में 3.14 ही छपा था। अगली पंक्ति में 144 और 12 दिए गए थे। पर्यवेक्षक ने 16:05 बजे चेतावनी दी, "अब पाँच मिनट शेष हैं!" कमरे में खामोशी थी। विवेक रखें, घटना को बहाना न बनाएँ, और आवश्यक शब्द को अधूरा न छोड़ें। उद्धरण के अंदर के शब्द भी उसी तरह टाइप हों जैसे बाहर के होते हैं। यदि कोई वाक्य प्रश्न है, तो अंत में प्रश्नवाचक चिह्न अवश्य आए। बड़ी शुरुआत वाले वाक्य को पहचानें और पहला अक्षर वैसा ही रखें जैसा पत्र पर है। लंबा अनुच्छेद डराने के लिए नहीं है; वह यह जाँचता है कि थकने पर भी उँगली सही कुंजी पर जाती है या नहीं। प्रतियोगिता की तरह घड़ी गिनती करती है, और समाप्त होते ही नेट गति तथा शुद्धता स्थिर हो जाती है। बीच में रूककर औसत सुधारने का कोई लाभ नहीं - निष्क्रियता शीघ्र ही रन बंद कर देती है।',
  },
]

const MIXED: ExamPassage[] = [
  {
    id: 'mx-hall',
    title: 'Hinglish paper',
    text: 'The phenomenon of a mixed paper is now necessary throughout competitive halls. भारत में 42 candidates ने एक ही seating में English और हिंदी दोनों paragraphs type किए। Conscience says you should not skip the hard cluster: strength, thought, throughout, necessary. निरीक्षक ने 09:42 पर कहा, "Start now - और विराम मत छोड़ना!" The sheet listed 3.14, then 10, then 31.4, and later 100 beside 25 - plain numbers only. Smith & Jones की रिपोर्ट में लिखा था, "well-known traps include the apostrophe in the student\'s sheet." जो विद्यार्थी केवल speed चलाता है, वह th, str और ght पर टूटता है। Read the Hindi matra as carefully as you read a capital letter at the start of an English sentence. A straight back, a quiet room, and a thorough second look will beat a frantic sprint. जब clock शून्य के करीब हो, तब भी accuracy छोड़ना महँगा पड़ता है। Type the ampersand, the hyphen, the question mark, and the exclamation exactly: Ready? Yes! Mixed papers are written like short textbook chapters - dense English, dense Hindi, almost no blank breathing room between clauses - so the scroll follows your caret while the timer keeps exam time honest.',
  },
  {
    id: 'mx-lab',
    title: 'Lab note',
    text: 'Lab note 7 begins with a warning: "Do not round 3.14 into 3, and keep every digit as printed." The phenomenon was small, yet the conscience of the record keeper made it necessary to keep every digit throughout the log. सुबह 07:15 बजे 42 samples register हुए। The board listed 4, then 2 - numbers only, no formulas. Rao & Iyer wrote, "It\'s a long-term study, not a one-day sprint." विद्यार्थियों से कहा गया कि strength of the method matters more than a bright guess। Thoughtful typing means the comma in the English line and the दंड or पूर्ण विराम in the Hindi line both survive. Necessary words - phenomenon, conscience, throughout - are printed in full so you cannot abbreviate them. Figures 81 and 9 appear later, और 19 तथा 23 के साथ 42 भी। Ask yourself, "Did I type the capital, the cluster, and the number?" If the answer is no, the speed on the clock is not a real score. शांत रहें, पंक्ति पढ़ें, और अगला अक्षर उसी उँगली से दबाएँ जो उस कुंजी की है। Keep going past the fold; a competition paragraph does not stop politely at the bottom of the screen.',
  },
  {
    id: 'mx-brief',
    title: 'Desk brief',
    text: 'Desk brief for the evening shift: capitals at every sentence, clusters inside the long words, and numbers left untouched. Throughout this passage you will meet thought, strength, necessary, conscience, and phenomenon - none of them optional. हिंदी पंक्ति भी उसी नियम से चलेगी: जो दिखे वही लिखें। At 18:42 the clerk stamped 42 files and noted 3.14 hours of overtime. The chalkboard showed 9 beside 64 and later 8 - digits only. "Shall we file Smith & Co. under the long-term drawer?" asked Mehta. The reply was short: "Yes - tonight!" A well-known mistake is to smooth an odd sentence into nicer English, or to drop a matra because the finger is tired. Do not. The straight instruction is the kindest one: type the ink, including the apostrophe in it\'s, the hyphen, the ampersand, and the question mark. जब अनुच्छेद स्क्रीन से लंबा हो, तो वह नीचे खिसकेगा; आप टाइप करते रहें। Accuracy held for the whole window is the only number this exam respects. Book-style density means fewer visual gaps and longer continuous stretches, so your hands learn competition rhythm instead of toy drills.',
  },
]

const BANKS: Record<ExamLang, ExamPassage[]> = {
  english: ENGLISH,
  hindi: HINDI,
  mixed: MIXED,
}

export function examCount(lang: ExamLang): number {
  return BANKS[lang].length
}

export function examPassage(lang: ExamLang, index: number): ExamPassage {
  const bank = BANKS[lang]
  const i = ((index % bank.length) + bank.length) % bank.length
  return bank[i]
}

/** Suggested word count from exam minutes (~40 wpm competition pace). */
export function suggestedExamWords(minutes: number): number {
  const m = Math.min(60, Math.max(1, Math.round(minutes)))
  return Math.min(2500, Math.max(40, m * 40))
}

/**
 * Build a continuous exam paragraph of about `targetWords` by stitching bank
 * passages (longer time / more words → longer text).
 */
export function buildExamText(
  lang: ExamLang,
  startIndex: number,
  targetWords: number,
): { text: string; source: string; wordCount: number } {
  const bank = BANKS[lang]
  const want = Math.min(2500, Math.max(20, Math.round(targetWords)))
  const words: string[] = []
  const titles: string[] = []
  let i = ((startIndex % bank.length) + bank.length) % bank.length
  let guard = 0

  while (words.length < want && guard < 80) {
    const passage = bank[i % bank.length]
    if (!titles.includes(passage.title)) titles.push(passage.title)
    const chunk = passage.text.split(/\s+/).filter(Boolean)
    for (const w of chunk) {
      words.push(w)
      if (words.length >= want) break
    }
    i += 1
    guard += 1
  }

  const text = words.slice(0, want).join(' ')
  const source =
    titles.length <= 1
      ? titles[0] ?? 'Exam'
      : `${titles[0]} +${titles.length - 1} more`
  return { text, source, wordCount: words.slice(0, want).length }
}
