import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Meridian typing',
    short_name: 'Meridian',
    description:
      'SSC, CPCT, High Court and railway typing practice with real-exam scoring. Works offline after the first visit.',
    start_url: '/',
    display: 'standalone',
    background_color: '#e8f4f1',
    theme_color: '#0d9488',
    lang: 'en',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
