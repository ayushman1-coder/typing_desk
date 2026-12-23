import type { Metadata } from 'next'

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
