import type { MetadataRoute } from 'next'
import { SITE } from '../lib/site'

/** Read on each request, because SITE_URL is set on the Worker and not during the build. */
export const dynamic = 'force-dynamic'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/account', '/admin'] },
    sitemap: `${SITE.url}/sitemap.xml`,
  }
}
