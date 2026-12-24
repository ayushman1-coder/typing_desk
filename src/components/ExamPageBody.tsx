'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Fragment, useEffect } from 'react'
import { EXAM_PAGES, examPath, type ExamPage } from '../data/examPages'
import { EXAM_GROUPS, getPreset } from '../data/examPresets'
import { saveUiLang } from '../lib/examStorage'
import { t, type UiLang } from '../lib/i18n'
import { SiteFooter } from './SiteFooter'
import { TopBar } from './TopBar'

const TEXT = {
  en: {
    minutes: 'minutes',
    wpm: 'words a minute',
    wpmEnglish: 'words a minute in English',
    wpmHindi: 'words a minute in Hindi',
    start: 'Start the mock',
    startEnglish: 'Start in English',
    startHindi: 'Start in Hindi',
    keyboard: 'Best on a computer with a keyboard. Free, no account.',
    rules: 'The rules',
    time: 'Time',
    passage: 'Passage',
    pass: 'To pass',
    mistakes: 'Mistakes',
    backspace: 'Backspace',
    backspaceOn: 'Allowed',
    backspaceOff: 'Not allowed',
    backspaceWord: 'Only inside the word you are typing',
    layout: 'Hindi typing',
    marking: 'How it is marked',
    notes: 'Before your exam',
    notice: 'Read the official notice',
    original: 'The passages in the mock were written for this site.',
    others: 'Other typing tests',
    plan: 'Make a daily practice plan',
  },
  hi: {
    minutes: 'मिनट',
    wpm: 'शब्द प्रति मिनट',
    wpmEnglish: 'शब्द प्रति मिनट, अंग्रेज़ी में',
    wpmHindi: 'शब्द प्रति मिनट, हिंदी में',
    start: 'मॉक शुरू करें',
    startEnglish: 'अंग्रेज़ी में शुरू करें',
    startHindi: 'हिंदी में शुरू करें',
    keyboard: 'कीबोर्ड वाले कंप्यूटर पर सबसे अच्छा चलता है। मुफ़्त, बिना खाते के।',
    rules: 'नियम',
    time: 'समय',
    passage: 'अनुच्छेद',
    pass: 'उत्तीर्ण होने के लिए',
    mistakes: 'गलतियाँ',
    backspace: 'बैकस्पेस',
    backspaceOn: 'चलता है',
    backspaceOff: 'नहीं चलता',
    backspaceWord: 'केवल उसी शब्द में जो आप टाइप कर रहे हैं',
    layout: 'हिंदी टाइपिंग',
    marking: 'अंकन कैसे होता है',
    notes: 'परीक्षा से पहले',
    notice: 'आधिकारिक सूचना पढ़ें',
    original: 'मॉक के अनुच्छेद इसी साइट के लिए लिखे गए हैं।',
    others: 'दूसरे टाइपिंग टेस्ट',
    plan: 'रोज़ के अभ्यास की योजना बनाएँ',
  },
} satisfies Record<UiLang, unknown>

export function ExamPageBody({ page, lang }: { page: ExamPage; lang: UiLang }) {
  const router = useRouter()
  const c = TEXT[lang]
  const copy = page[lang]
  const preset = getPreset(page.mocks[0].preset)
  const two = page.mocks.length > 1

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const facts: [string, string][] = [
    [c.time, `${preset.durationMin} ${c.minutes}`],
    [c.passage, copy.passage],
    [c.pass, copy.pass],
    [c.mistakes, copy.mistakes],
    [
      c.backspace,
      preset.backspaceCurrentWord ? c.backspaceWord : preset.backspace ? c.backspaceOn : c.backspaceOff,
    ],
    ...(copy.layout ? [[c.layout, copy.layout] as [string, string]] : []),
  ]

  return (
    <div className="pb-24 md:pb-10" lang={lang}>
      <TopBar
        uiLang={lang}
        onLang={(next) => {
          saveUiLang(next)
          router.push(examPath(page.slug, next))
        }}
      />
      <main className="mx-auto max-w-6xl px-4 pt-6 text-[1.0625rem] sm:px-6 sm:pt-10">
        <div className="grid items-start gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div>
            <h1 className="title text-4xl text-ink sm:text-5xl">
              {headingParts(copy.h1).map((part, i) => (
                <Fragment key={part}>
                  {i > 0 && ' '}
                  <span className="inline-block">{part}</span>
                </Fragment>
              ))}
            </h1>
            <p className="mt-4 max-w-2xl text-xl text-ink-soft">{copy.intro}</p>
          </div>

          <section className="sun-block rounded-[2rem] p-6 sm:p-8 lg:sticky lg:top-6 lg:row-span-2">
            <p className="flex items-baseline gap-1.5">
              <span className="big-number text-6xl">{preset.durationMin}</span>
              <span className="font-semibold">{c.minutes}</span>
            </p>
            {page.limit && (
              <p className="mt-2 flex flex-wrap items-baseline gap-x-1.5">
                <span className="big-number text-6xl">{page.limit.value}</span>
                <span className="font-semibold">{page.limit[lang]}</span>
              </p>
            )}
            {page.wpm.length > 0 && (
              <p className="mt-2 flex flex-wrap items-baseline gap-x-1.5">
                <span className="big-number text-6xl">{page.wpm[0]}</span>
                <span className="font-semibold">
                  {two ? c.wpmEnglish : c.wpm}
                </span>
              </p>
            )}
            {page.wpm.length > 1 && (
              <p className="mt-2 flex flex-wrap items-baseline gap-x-1.5">
                <span className="big-number text-6xl">{page.wpm[1]}</span>
                <span className="font-semibold">
                  {c.wpmHindi}
                </span>
              </p>
            )}
            <div className="mt-6 grid gap-3">
              {page.mocks.map((m) => (
                <Link
                  key={m.language}
                  href={`/exam?preset=${m.preset}&lang=${m.language}`}
                  onClick={() => saveUiLang(lang)}
                  className="btn btn-main text-lg"
                >
                  {two ? (m.language === 'hindi' ? c.startHindi : c.startEnglish) : c.start}
                </Link>
              ))}
            </div>
            <p className="mt-4 text-base">{c.keyboard}</p>
          </section>

          <section>
            <h2 className="title text-2xl text-ink sm:text-3xl">{c.rules}</h2>
            <dl className="mt-4 grid max-w-2xl gap-x-8 sm:grid-cols-[10rem_minmax(0,1fr)]">
              {facts.map(([name, value]) => (
                <div key={name} className="py-2 sm:col-span-2 sm:grid sm:grid-cols-subgrid">
                  <dt className="font-bold text-ink">{name}</dt>
                  <dd className="text-ink">{value}</dd>
                </div>
              ))}
            </dl>

            <h2 className="title mt-10 text-2xl text-ink sm:text-3xl">{c.marking}</h2>
            <p className="mt-4 max-w-2xl leading-relaxed text-ink">{copy.marking}</p>
            <p className="desk-panel mt-4 max-w-2xl px-5 py-4 font-semibold text-ink">{copy.example}</p>

            <h2 className="title mt-10 text-2xl text-ink sm:text-3xl">{c.notes}</h2>
            <ul className="mt-4 max-w-2xl list-disc space-y-2 pl-5 leading-relaxed text-ink">
              {copy.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
              <li>{c.original}</li>
            </ul>
            <p className="mt-5 flex flex-wrap gap-x-8">
              <a href={preset.noticeUrl} target="_blank" rel="noreferrer" className="link inline-flex min-h-11 items-center">
                {c.notice}
              </a>
              <Link href="/plan" onClick={() => saveUiLang(lang)} className="link inline-flex min-h-11 items-center">
                {c.plan}
              </Link>
            </p>
          </section>
        </div>

        <div className="mt-14">
          <ExamPageLinks lang={lang} title={c.others} skip={page.slug} />
        </div>
        <p className="mt-10 max-w-3xl text-base text-ink-soft">{t(lang).independent}</p>
      </main>
      <SiteFooter lang={lang} />
    </div>
  )
}

/** A long heading breaks between the exam and the test, not in the middle of a name. */
function headingParts(h1: string): string[] {
  const at = [/ for /, /(?<=टेस्ट,) /, / (?=typing test)/, / (?=टाइपिंग टेस्ट)/, / (?=skill test)/, / (?=कौशल परीक्षा)/]
    .map((r) => h1.search(r))
    .find((i) => i > 0)
  return at ? [h1.slice(0, at), h1.slice(at + 1)] : [h1]
}

/** Links to every exam page, in the same groups as the exam list. */
export function ExamPageLinks({ lang, title, skip }: { lang: UiLang; title: string; skip?: string }) {
  return (
    <section>
      <h2 className="title text-2xl text-ink sm:text-3xl">{title}</h2>
      <div className="mt-5 grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
        {EXAM_GROUPS.filter((g) => g.id !== 'custom').map((group) => (
          <div key={group.id}>
            <h3 className="font-bold text-ink-soft">{lang === 'hi' ? group.labelHi : group.label}</h3>
            <ul className="mt-1">
              {EXAM_PAGES.filter((p) => p.group === group.id && p.slug !== skip).map((p) => (
                <li key={p.slug}>
                  <Link href={examPath(p.slug, lang)} className="link inline-flex min-h-11 items-center py-1 leading-snug">
                    {SHORT[p.slug][lang]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}

const SHORT: Record<string, Record<UiLang, string>> = {
  'ssc-cgl': { en: 'SSC CGL (DEST)', hi: 'एसएससी सीजीएल (DEST)' },
  'ssc-chsl': { en: 'SSC CHSL, LDC and JSA', hi: 'एसएससी सीएचएसएल, एलडीसी और जेएसए' },
  'ssc-chsl-deo': { en: 'SSC CHSL, DEO', hi: 'एसएससी सीएचएसएल, डीईओ' },
  cpct: { en: 'CPCT, Madhya Pradesh', hi: 'सीपीसीटी, मध्य प्रदेश' },
  'upsssc-junior-assistant': { en: 'UPSSSC Junior Assistant', hi: 'यूपीएसएसएससी कनिष्ठ सहायक' },
  'rssb-clerk': { en: 'RSSB Clerk, Rajasthan', hi: 'आरएसएसबी लिपिक, राजस्थान' },
  'bssc-inter-level': { en: 'BSSC Inter Level, Bihar', hi: 'बीएसएससी इंटर स्तरीय, बिहार' },
  'supreme-court-jca': { en: 'Supreme Court JCA', hi: 'उच्चतम न्यायालय जेसीए' },
  'delhi-high-court-jja': { en: 'Delhi High Court JJA', hi: 'दिल्ली उच्च न्यायालय जेजेए' },
  'allahabad-high-court-ro-aro': { en: 'Allahabad High Court RO and ARO', hi: 'इलाहाबाद उच्च न्यायालय आरओ और एआरओ' },
  'patna-high-court': { en: 'Patna High Court Computer Operator', hi: 'पटना उच्च न्यायालय कंप्यूटर ऑपरेटर' },
  'dsssb-jja': { en: 'DSSSB Junior Judicial Assistant', hi: 'डीएसएसएसबी कनिष्ठ न्यायिक सहायक' },
  'high-court-clerk': { en: 'Any other High Court', hi: 'कोई और उच्च न्यायालय' },
  'railway-ntpc': { en: 'Railway NTPC', hi: 'रेलवे एनटीपीसी' },
  'epfo-ssa': { en: 'EPFO SSA', hi: 'ईपीएफओ एसएसए' },
  'dsssb-junior-assistant': { en: 'DSSSB Junior Assistant and LDC', hi: 'डीएसएसएसबी कनिष्ठ सहायक और एलडीसी' },
}
