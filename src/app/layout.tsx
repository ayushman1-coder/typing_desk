import type { Metadata } from 'next'
import { connection } from 'next/server'
import Script from 'next/script'
import { headers } from 'next/headers'
import {
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  IBM_Plex_Sans_Devanagari,
} from 'next/font/google'
import { PwaRegister } from '../components/PwaRegister'
import './globals.css'

const plexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-sans',
  display: 'swap',
})

const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-mono',
  display: 'swap',
})

const plexDeva = IBM_Plex_Sans_Devanagari({
  subsets: ['devanagari', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-deva',
  display: 'swap',
})

const siteUrl = 'https://typing-desk.ayushmany845.workers.dev'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Typing Desk — SSC & CPCT typing practice',
    template: '%s · Typing Desk',
  },
  description:
    'Adaptive typing practice and real-exam mocks for SSC, CPCT, High Court, railway, DSSSB, EPFO, UPSSSC, RSSB and other typing exams. English and Hindi. Progress stays on this device.',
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
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${plexSans.variable} ${plexMono.variable} ${plexDeva.variable}`}
    >
      <head>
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
