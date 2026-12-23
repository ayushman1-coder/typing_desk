import type { MetadataRoute } from 'next'
import { SITE } from '../lib/site'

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
  return paths.map((path) => ({
    url: `${SITE.url}${path || '/'}`,
    changeFrequency: path === '' ? 'weekly' : 'monthly',
    priority: path === '' ? 1 : 0.6,
  }))
}
