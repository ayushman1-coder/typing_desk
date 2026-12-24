import type { Metadata } from 'next'
import { examPage, examPath } from '../data/examPages'

/** Title, description and canonical address for one page. */
export function pageMeta(path: string, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${title} · Typing Desk`,
      description,
      url: path,
      images: [{ url: '/og.png', width: 1200, height: 630, alt: 'Typing Desk' }],
    },
  }
}

/** An exam page exists in both languages, so each one names the other. */
export function examPageMeta(slug: string, lang: 'en' | 'hi'): Metadata {
  const page = examPage(slug)
  if (!page) return {}
  const meta = pageMeta(examPath(slug, lang), page[lang].h1, page[lang].about)
  return {
    ...meta,
    alternates: {
      canonical: examPath(slug, lang),
      languages: { en: examPath(slug, 'en'), hi: examPath(slug, 'hi'), 'x-default': examPath(slug, 'en') },
    },
  }
}
