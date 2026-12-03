import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Typing Desk',
    short_name: 'Typing Desk',
    description:
      'SSC, CPCT, High Court and railway typing desk — real-exam scoring, works offline after the first visit.',
    start_url: '/',
    display: 'standalone',
    background_color: '#dfe4dc',
    theme_color: '#1f5c4a',
    lang: 'en',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
