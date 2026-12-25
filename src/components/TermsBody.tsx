'use client'

import { t, type UiLang } from '../lib/i18n'
import { PolicyPage, type Policy } from './PolicyPage'

const TEXT: Record<UiLang, Policy> = {
  en: {
    title: 'Terms',
    lead: 'The rules for using Typing Desk. By using the site you accept them.',
    updated: 'Last changed on 25 December 2026',
    sections: [
      {
        id: 'site',
        title: 'What this site is',
        text: `${t('en').independent} The site is free.`,
      },
      {
        id: 'marks',
        title: 'Marks and exam rules',
        text: 'We follow the published rules as closely as we can, but our marks are only for practice. Exam bodies change their rules, and their own notice is always right. Check it before your exam.',
      },
      {
        id: 'account',
        title: 'Your account',
        points: [
          'You do not need one. It is for people who are 18 or older.',
          'Use your own Google account, and sign out on shared computers.',
          'You can delete the account at any time on the Account page.',
          'We can suspend an account that harms the site or other people.',
        ],
      },
      {
        id: 'use',
        title: 'Please do not',
        points: [
          'try to reach other people’s data, or get around the limits of the site',
          'overload the site or send it automatic requests',
          'send spam, threats or other people’s private details in the feedback form',
        ],
      },
      {
        id: 'code',
        title: 'The code',
        text: 'The code of this site is open under the MIT licence, which is in the GitHub project. The feedback you send may be used to improve the site.',
      },
      {
        id: 'risk',
        title: 'No guarantee',
        text: 'The site comes as it is. It can have mistakes, be offline or lose saved results, so do not rely on it as your only record. As far as the law allows, we are not responsible for losses from using it, such as an exam result.',
      },
      {
        id: 'changes',
        title: 'Changes and law',
        text: 'If these rules change, the date at the top changes too. If you have an account, we ask you again when a change matters to you. The laws of India apply.',
      },
    ],
  },
  hi: {
    title: 'शर्तें',
    lead: 'टाइपिंग डेस्क चलाने के नियम। साइट चलाने का मतलब है कि आप इन्हें मानते हैं।',
    updated: 'आखिरी बदलाव: 25 दिसंबर 2026',
    sections: [
      {
        id: 'site',
        title: 'यह साइट क्या है',
        text: `${t('hi').independent} यह साइट मुफ़्त है।`,
      },
      {
        id: 'marks',
        title: 'अंक और परीक्षा के नियम',
        text: 'हम प्रकाशित नियमों का जितना हो सके उतना पालन करते हैं, लेकिन हमारे अंक सिर्फ़ अभ्यास के लिए हैं। परीक्षा संस्थाएँ नियम बदलती रहती हैं, और हमेशा उनकी अपनी सूचना ही सही मानी जाती है। परीक्षा से पहले उसे देख लें।',
      },
      {
        id: 'account',
        title: 'आपका खाता',
        points: [
          'खाता ज़रूरी नहीं है। यह 18 साल या उससे ज़्यादा उम्र के लोगों के लिए है।',
          'अपने ही Google खाते का इस्तेमाल करें, और साझा कंप्यूटर पर साइन आउट करें।',
          'आप खाता पेज से कभी भी अपना खाता हटा सकते हैं।',
          'जो खाता साइट या दूसरे लोगों को नुकसान पहुँचाए, उसे हम रोक सकते हैं।',
        ],
      },
      {
        id: 'use',
        title: 'कृपया ऐसा न करें',
        points: [
          'दूसरों के डेटा तक पहुँचने या साइट की सीमाओं से बचने की कोशिश',
          'साइट पर बहुत ज़्यादा या अपने आप चलने वाले अनुरोध भेजना',
          'सुझाव फ़ॉर्म में स्पैम, धमकी या दूसरों की निजी जानकारी भेजना',
        ],
      },
      {
        id: 'code',
        title: 'कोड',
        text: 'इस साइट का कोड MIT लाइसेंस के तहत खुला है, जो GitHub प्रोजेक्ट में है। आपके भेजे सुझावों का इस्तेमाल साइट सुधारने में हो सकता है।',
      },
      {
        id: 'risk',
        title: 'कोई गारंटी नहीं',
        text: 'साइट जैसी है वैसी दी जाती है। इसमें गलतियाँ हो सकती हैं, यह बंद हो सकती है या सहेजे परिणाम खो सकते हैं, इसलिए इसे अपना अकेला रिकॉर्ड न मानें। कानून जहाँ तक इजाज़त देता है, इसे चलाने से हुए नुकसान, जैसे परीक्षा का परिणाम, के लिए हम ज़िम्मेदार नहीं हैं।',
      },
      {
        id: 'changes',
        title: 'बदलाव और कानून',
        text: 'ये नियम बदलते हैं तो ऊपर की तारीख भी बदलती है। आपका खाता है और बदलाव आपके लिए मायने रखता है, तो हम आपसे दोबारा पूछते हैं। भारत के कानून लागू होते हैं।',
      },
    ],
  },
}

export function TermsBody() {
  return <PolicyPage text={TEXT} />
}
