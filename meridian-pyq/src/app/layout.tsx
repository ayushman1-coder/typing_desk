import type { Metadata } from 'next'
import { GuestProvider } from '@/components/GuestProvider'
import { PyqNav } from '@/components/PyqNav'
import './globals.css'

export const metadata: Metadata = {
  title: 'Meridian PYQ — JEE Main practice',
  description:
    'Practice JEE Main previous year questions by year, chapter, or custom filters. Guest mode — no login required.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700;9..144,800&family=IBM+Plex+Mono:wght@400;500;600&family=Source+Sans+3:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
      </head>
      <body>
        <GuestProvider>
          <div className="pyq-shell">
            <PyqNav />
            <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
              {children}
            </main>
          </div>
        </GuestProvider>
      </body>
    </html>
  )
}
