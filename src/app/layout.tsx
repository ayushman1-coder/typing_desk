import type { Metadata } from 'next'
import { connection } from 'next/server'
import Script from 'next/script'
import { headers } from 'next/headers'
import { PwaRegister } from '../components/PwaRegister'
import './globals.css'

const siteUrl = 'https://typing-desk.ayushmany845.workers.dev'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Typing Desk — SSC & CPCT typing practice',
    template: '%s · Typing Desk',
  },
  description:
    'Adaptive typing practice and real-exam mocks for SSC CGL DEST, CHSL, CPCT, High Court and railway exams. English and Hindi. Progress stays on this device.',
  applicationName: 'Typing Desk',
  keywords: [
    'typing practice',
    'SSC typing',
    'CPCT',
    'DEST',
    'CHSL',
    'Hindi typing',
    'Remington Gail',
    'InScript',
    'adaptive typing',
  ],
  authors: [{ name: 'Typing Desk' }],
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: siteUrl,
    siteName: 'Typing Desk',
    title: 'Typing Desk — SSC & CPCT typing practice',
    description:
      'Adaptive weak-key drills, chapter practice, and real-exam mocks for Indian government typing tests.',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'Typing Desk' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Typing Desk',
    description:
      'Adaptive typing practice and exam mocks for SSC, CPCT, High Court and railway.',
    images: ['/og.png'],
  },
  appleWebApp: {
    capable: true,
    title: 'Typing Desk',
    statusBarStyle: 'default',
  },
}

/** Nonce CSP requires a request; keep the shell dynamic so scripts receive it. */
export const dynamic = 'force-dynamic'

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await connection()
  const headerList = await headers()
  const nonce = headerList.get('x-nonce') ?? undefined

  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700;9..144,800&family=IBM+Plex+Mono:wght@400;500;600&family=Noto+Sans+Devanagari:wght@500;700&family=Source+Sans+3:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <Script src="/theme-boot.js" strategy="beforeInteractive" nonce={nonce} />
        <Script
          src="https://accounts.google.com/gsi/client"
          strategy="afterInteractive"
          nonce={nonce}
        />
      </head>
      <body>
        <PwaRegister />
        {children}
      </body>
    </html>
  )
}
