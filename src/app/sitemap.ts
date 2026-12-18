import type { MetadataRoute } from 'next'

/** Optional absolute origin for sitemap URLs (server env only — never NEXT_PUBLIC_). */
const SITE_URL = process.env.SITE_URL?.replace(/\/$/, '') ?? ''

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    '',
    '/practice',
    '/exam',
    '/guide',
    '/analysis',
    '/contact',
    '/privacy',
  ]
  const now = new Date()
  return paths.map((path) => ({
    url: SITE_URL ? `${SITE_URL}${path || '/'}` : path || '/',
    lastModified: now,
    changeFrequency: path === '' ? 'weekly' : 'monthly',
    priority: path === '' ? 1 : 0.6,
  }))
}
