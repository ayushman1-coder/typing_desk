'use client'

import Link from 'next/link'
import type { UiLang } from '../lib/i18n'
import { PolicyPage, type Policy } from './PolicyPage'

/** The times below are kept by src/lib/housekeeping.ts and src/lib/session.ts. Change them together. */
const TEXT: Record<UiLang, Policy> = {
  en: {
    title: 'Privacy',
    lead: 'You can use Typing Desk without an account, and then nothing you do here is sent to us. No ads, no trackers, no selling of data.',
    updated: 'Last changed on 25 December 2026',
    sections: [
      {
        id: 'guest',
        title: 'Without an account',
        text: 'Your practice history, mocks, plan and settings stay in your own browser. We cannot see them. To remove them, open Analysis and choose Clear all data.',
      },
      {
        id: 'account',
        title: 'If you sign in',
        points: [
          'From Google we get your account number, name and email address. We never get your password, contacts or mail.',
          'We save your practice results: date, type of test, speed, accuracy and the keys you missed. We also save how often and how fast you press each key.',
          'We do not save the sentences you type. Exam mocks stay in your browser.',
          'We use this only to show you your own progress on any device. The email address tells you which account you are in.',
          'One cookie keeps you signed in. A second one is used for a few minutes while Google checks you. Neither follows you to other sites.',
        ],
      },
      {
        id: 'feedback',
        title: 'If you send feedback',
        text: 'We save your message, its type and the date. We save your email address only if you write it. If you are signed in, we also note that the message came from your account. We use this to fix the problem and to answer you.',
      },
      {
        id: 'others',
        title: 'Who else handles the data',
        points: [
          'Cloudflare runs our site and database, and sends us an alert when feedback arrives. Its servers can be outside India. Like any web host, it sees the internet address of each visit. We use that address only to stop floods of requests and do not save it.',
          'Google checks who you are when you sign in. Its button loads only after you tick the box on the Account page.',
          'We give your data to nobody else, unless a law makes us.',
        ],
      },
      {
        id: 'retention',
        title: 'How long we keep it',
        points: [
          'Account, results and key counts: until you delete the account, or until it has not been used for 3 years. Only your newest 1000 results are kept.',
          'Being signed in: it ends after 14 days without a visit, and after 30 days in any case.',
          'Feedback: 1 year after the report is closed. An email address you wrote there goes after 90 days.',
          'Old data is removed the next time someone signs in or sends feedback after its date.',
          'Deleted data can stay in the database’s automatic backups for up to 30 days.',
        ],
      },
      {
        id: 'deletion',
        title: 'Deleting your account',
        text: 'Open Account and press Delete my account. We ask you to sign in once more, so that nobody else can do it. Your account, results and key counts are then deleted at once. Feedback you sent stays without your name and email, so that the problem can still be fixed. Practice in your browser stays until you clear it.',
      },
      {
        id: 'rights',
        title: 'What you can ask for',
        points: [
          'See and download everything we keep about you: on the Account page.',
          'Correct your name: on the Account page. The email address comes from Google.',
          'Stop: delete your account. That also takes back your agreement.',
          'Ask or complain: write to us from the Feedback page and choose Something else. We answer within 90 days at the latest. If you are not satisfied, you can go to the Data Protection Board of India.',
        ],
      },
      {
        id: 'children',
        title: 'Under 18',
        text: 'Accounts are for people who are 18 or older. If you are younger, please use the site without an account. Everything works, and nothing is sent to us.',
      },
      {
        id: 'security',
        title: 'How we protect it',
        points: [
          'Everything travels over an encrypted connection, and Cloudflare encrypts the database.',
          'Every request for saved data is checked against the signed-in account, so you see only your own.',
          'No website is perfectly safe. If your data is ever exposed, we will tell the people affected without delay: what happened, what it can mean for you and what to do.',
        ],
      },
    ],
  },
  hi: {
    title: 'गोपनीयता',
    lead: 'टाइपिंग डेस्क बिना खाते के चलता है, और तब आपका कुछ भी हमारे पास नहीं आता। कोई विज्ञापन नहीं, कोई ट्रैकर नहीं, डेटा की बिक्री नहीं।',
    updated: 'आखिरी बदलाव: 25 दिसंबर 2026',
    sections: [
      {
        id: 'guest',
        title: 'बिना खाते के',
        text: 'आपका अभ्यास, मॉक, योजना और सेटिंग आपके अपने ब्राउज़र में रहती हैं। हम उन्हें नहीं देख सकते। उन्हें हटाने के लिए विश्लेषण खोलें और "सभी डेटा साफ़ करें" चुनें।',
      },
      {
        id: 'account',
        title: 'साइन इन करने पर',
        points: [
          'Google से हमें आपका खाता नंबर, नाम और ईमेल पता मिलता है। पासवर्ड, संपर्क या मेल हमें कभी नहीं मिलते।',
          'हम आपके अभ्यास के परिणाम सहेजते हैं: तारीख, टेस्ट का प्रकार, गति, शुद्धता और वे कुंजियाँ जिनमें गलती हुई। हर कुंजी कितनी बार और कितनी तेज़ी से दबी, यह भी सहेजते हैं।',
          'आप जो वाक्य टाइप करते हैं, उन्हें हम नहीं सहेजते। परीक्षा के मॉक आपके ब्राउज़र में रहते हैं।',
          'इसका इस्तेमाल सिर्फ़ इतना है कि आप अपनी प्रगति किसी भी उपकरण पर देख सकें। ईमेल पते से आपको पता चलता है कि आप किस खाते में हैं।',
          'एक कुकी आपको साइन इन रखती है। दूसरी कुकी कुछ मिनट के लिए होती है, जब Google आपकी पहचान जाँचता है। दोनों किसी और साइट पर आपका पीछा नहीं करतीं।',
        ],
      },
      {
        id: 'feedback',
        title: 'सुझाव भेजने पर',
        text: 'हम आपका संदेश, उसका प्रकार और तारीख सहेजते हैं। ईमेल पता तभी सहेजते हैं जब आप उसे लिखें। अगर आपने साइन इन किया है, तो यह भी दर्ज होता है कि संदेश आपके खाते से आया। इससे हम समस्या ठीक करते हैं और आपको जवाब देते हैं।',
      },
      {
        id: 'others',
        title: 'डेटा और कौन सँभालता है',
        points: [
          'Cloudflare हमारी साइट और डेटाबेस चलाता है, और सुझाव आने पर हमें सूचना भेजता है। उसके सर्वर भारत से बाहर भी हो सकते हैं। हर वेब होस्ट की तरह उसे हर विज़िट का इंटरनेट पता दिखता है। हम उस पते का इस्तेमाल सिर्फ़ अनुरोधों की बाढ़ रोकने के लिए करते हैं और उसे सहेजते नहीं।',
          'साइन इन करते समय Google आपकी पहचान जाँचता है। उसका बटन तभी खुलता है जब आप खाता पेज पर बॉक्स पर निशान लगाते हैं।',
          'हम आपका डेटा और किसी को नहीं देते, जब तक कोई कानून हमें मजबूर न करे।',
        ],
      },
      {
        id: 'retention',
        title: 'हम इसे कितने समय तक रखते हैं',
        points: [
          'खाता, परिणाम और कुंजी आँकड़े: जब तक आप खाता न हटाएँ, या जब तक 3 साल तक उसका इस्तेमाल न हो। सिर्फ़ आपके सबसे नए 1000 परिणाम रखे जाते हैं।',
          'साइन इन: 14 दिन तक न आने पर, और हर हाल में 30 दिन बाद अपने आप खत्म हो जाता है।',
          'सुझाव: मामला बंद होने के 1 साल बाद तक। उसमें लिखा ईमेल पता 90 दिन बाद हटा दिया जाता है।',
          'तारीख निकल जाने के बाद जब अगली बार कोई साइन इन करता है या सुझाव भेजता है, तब पुराना डेटा हटता है।',
          'हटाया गया डेटा डेटाबेस के अपने आप बनने वाले बैकअप में 30 दिन तक रह सकता है।',
        ],
      },
      {
        id: 'deletion',
        title: 'खाता हटाना',
        text: 'खाता पेज खोलें और "मेरा खाता हटाएँ" दबाएँ। हम एक बार फिर साइन इन करने को कहते हैं, ताकि कोई और यह न कर सके। इसके बाद आपका खाता, परिणाम और कुंजी आँकड़े तुरंत हट जाते हैं। आपके भेजे सुझाव आपके नाम और ईमेल के बिना रहते हैं, ताकि समस्या ठीक हो सके। ब्राउज़र का अभ्यास तब तक रहता है जब तक आप उसे साफ़ न करें।',
      },
      {
        id: 'rights',
        title: 'आप क्या माँग सकते हैं',
        points: [
          'आपके बारे में हम जो कुछ रखते हैं, उसे देखना और डाउनलोड करना: खाता पेज पर।',
          'अपना नाम ठीक करना: खाता पेज पर। ईमेल पता Google से आता है।',
          'बंद करना: अपना खाता हटाएँ। इससे आपकी सहमति भी वापस हो जाती है।',
          'सवाल या शिकायत: सुझाव पेज पर "कुछ और" चुनकर हमें लिखें। हम ज़्यादा से ज़्यादा 90 दिन में जवाब देते हैं। संतुष्ट न हों तो आप भारतीय डेटा संरक्षण बोर्ड के पास जा सकते हैं।',
        ],
      },
      {
        id: 'children',
        title: '18 साल से कम उम्र',
        text: 'खाता 18 साल या उससे ज़्यादा उम्र के लोगों के लिए है। आपकी उम्र कम है तो कृपया बिना खाते के साइट चलाएँ। सब कुछ चलता है, और हमारे पास कुछ नहीं आता।',
      },
      {
        id: 'security',
        title: 'हम इसे कैसे सुरक्षित रखते हैं',
        points: [
          'सब कुछ एन्क्रिप्ट किए गए कनेक्शन से आता-जाता है, और Cloudflare डेटाबेस को एन्क्रिप्ट करके रखता है।',
          'सहेजे डेटा के हर अनुरोध को साइन इन किए खाते से मिलाया जाता है, इसलिए आपको सिर्फ़ अपना डेटा दिखता है।',
          'कोई भी वेबसाइट पूरी तरह सुरक्षित नहीं होती। अगर कभी आपका डेटा गलत हाथों में गया, तो हम प्रभावित लोगों को बिना देर किए बताएँगे: क्या हुआ, आप पर क्या असर हो सकता है और क्या करना चाहिए।',
        ],
      },
    ],
  },
}

const LINKS: Record<UiLang, [string, string][]> = {
  en: [
    ['/account', 'Account'],
    ['/feedback', 'Feedback'],
    ['/terms', 'Terms'],
  ],
  hi: [
    ['/account', 'खाता'],
    ['/feedback', 'सुझाव'],
    ['/terms', 'शर्तें'],
  ],
}

export function PrivacyBody() {
  return (
    <PolicyPage
      text={TEXT}
      after={(lang) => (
        <p className="mt-10 flex flex-wrap gap-x-6 gap-y-2">
          {LINKS[lang].map(([href, label]) => (
            <Link key={href} href={href} className="link">
              {label}
            </Link>
          ))}
        </p>
      )}
    />
  )
}
