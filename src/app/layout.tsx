import type { Metadata, Viewport } from 'next'
import { connection } from 'next/server'
import Script from 'next/script'
import { headers } from 'next/headers'
import { Anek_Devanagari, Anek_Latin, Spline_Sans_Mono } from 'next/font/google'
import { BOOT_SCRIPT } from '../lib/bootScript'
import { SITE } from '../lib/site'
import { PwaRegister } from '../components/PwaRegister'
import './globals.css'

const anek = Anek_Latin({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-anek',
  display: 'swap',
})

/** Two weights only: each Hindi file is about 90 KB. It loads when a page shows Hindi. */
const anekDeva = Anek_Devanagari({
  subsets: ['devanagari'],
  weight: ['500', '800'],
  variable: '--font-anek-deva',
  display: 'swap',
  preload: false,
})

const splineMono = Spline_Sans_Mono({
  subsets: ['latin'],
  variable: '--font-spline-mono',
  display: 'swap',
})

const siteUrl = SITE.url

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

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0c0e2e' },
  ],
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
      className={`${anek.variable} ${splineMono.variable} ${anekDeva.variable}`}
    >
      <head>
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        {/* The browser hides the nonce from scripts, so React would see a difference. */}
        <script
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }}
        />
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
