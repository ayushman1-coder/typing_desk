import type { Metadata, Viewport } from 'next'
import { connection } from 'next/server'
import { headers } from 'next/headers'
import { Geist, Geist_Mono, IBM_Plex_Sans_Devanagari } from 'next/font/google'
import { BOOT_SCRIPT } from '../lib/bootScript'
import { SITE } from '../lib/site'
import { PwaRegister } from '../components/PwaRegister'
import './globals.css'

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist',
  display: 'swap',
})

/** Geist has no Hindi letters. Two weights only: each file is about 80 KB, loaded when a page shows Hindi. */
const plexDeva = IBM_Plex_Sans_Devanagari({
  subsets: ['devanagari'],
  weight: ['400', '500'],
  variable: '--font-plex-deva',
  display: 'swap',
  preload: false,
})

const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
  display: 'swap',
})

const siteUrl = SITE.url

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Learn typing and prepare for typing exams · Typing Desk',
    template: '%s · Typing Desk',
  },
  description:
    'Learn to type step by step, practise words and code, or take full mock tests for SSC, CPCT, railway, High Court and other typing exams. Free, in English and Hindi, no account needed.',
  applicationName: 'Typing Desk',
  keywords: [
    'learn typing',
    'typing practice',
    'touch typing',
    'typing speed',
    'coding typing practice',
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
    title: 'Learn typing and prepare for typing exams · Typing Desk',
    description:
      'Learn to type from a few keys, practise words and code, or prepare for an Indian typing exam with full mocks.',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'Typing Desk' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Typing Desk',
    description:
      'Learn to type, practise words and code, or prepare for a typing exam.',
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
  themeColor: '#111111',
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
      lang={headerList.get('x-page-lang') === 'hi' ? 'hi' : 'en'}
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`dark ${geist.variable} ${geistMono.variable} ${plexDeva.variable}`}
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
      </head>
      <body>
        <PwaRegister />
        {children}
      </body>
    </html>
  )
}
