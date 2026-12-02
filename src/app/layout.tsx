import type { Metadata } from 'next'
import { connection } from 'next/server'
import Script from 'next/script'
import { headers } from 'next/headers'
import { PwaRegister } from '../components/PwaRegister'
import './globals.css'

export const metadata: Metadata = {
  title: 'Meridian — SSC & CPCT typing practice',
  description:
    'Practice and real-exam mocks for SSC CGL DEST, CHSL, CPCT, High Court and railway typing tests. Local-only progress.',
  appleWebApp: {
    capable: true,
    title: 'Meridian',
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
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Noto+Sans+Devanagari:wght@500;700&family=Outfit:wght@400;500;600;700&family=Syne:wght@600;700;800&display=swap"
          rel="stylesheet"
        />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <Script src="/theme-boot.js" strategy="beforeInteractive" nonce={nonce} />
      </head>
      <body>
        <PwaRegister />
        {children}
      </body>
    </html>
  )
}
