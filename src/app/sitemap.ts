import type { MetadataRoute } from 'next'
import { EXAM_PAGES, examPath } from '../data/examPages'
import { SITE } from '../lib/site'

/** Read on each request, because SITE_URL is set on the Worker and not during the build. */
export const dynamic = 'force-dynamic'

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    '',
    '/practice',
    '/exam',
    '/plan',
    '/analysis',
    '/contact',
    '/feedback',
    '/privacy',
    '/terms',
  ]
  const exams = EXAM_PAGES.flatMap((page) => {
    const en = `${SITE.url}${examPath(page.slug, 'en')}`
    const hi = `${SITE.url}${examPath(page.slug, 'hi')}`
    return [en, hi].map((url) => ({
      url,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
      alternates: { languages: { en, hi } },
    }))
  })
  return [
    ...paths.map((path) => ({
      url: `${SITE.url}${path || '/'}`,
      changeFrequency: path === '' ? ('weekly' as const) : ('monthly' as const),
      priority: path === '' ? 1 : 0.6,
    })),
    ...exams,
  ]
}
