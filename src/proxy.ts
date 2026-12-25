import { NextResponse, type NextRequest } from 'next/server'
import { SECURITY_HEADERS } from './lib/securityHeaders'

const API_METHODS = ['GET', 'POST', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']

/**
 * Pages get a fresh nonce on every request, so only scripts this server wrote can run.
 * Next.js reads the nonce from the request header and adds it to its own scripts.
 * accounts.google.com is for signing in, challenges.cloudflare.com for the check on the feedback form.
 */
function contentPolicy(nonce: string): string {
  const dev = process.env.NODE_ENV === 'development'
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://accounts.google.com/gsi/client${
      dev ? " 'unsafe-eval'" : ''
    }`,
    "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
    "font-src 'self'",
    "img-src 'self' data: blob:",
    "connect-src 'self' https://accounts.google.com/gsi/",
    'frame-src https://accounts.google.com/gsi/ https://challenges.cloudflare.com',
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "worker-src 'self'",
    "manifest-src 'self'",
    ...(dev ? [] : ['upgrade-insecure-requests']),
  ].join('; ')
}

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/api/')) {
    const allow = API_METHODS.join(', ')
    if (!API_METHODS.includes(request.method)) {
      return NextResponse.json({ error: 'method_not_allowed' }, { status: 405, headers: { allow } })
    }
    if (request.method === 'OPTIONS') {
      return new NextResponse(null, { status: 204, headers: { allow, 'cache-control': 'no-store' } })
    }
    const response = NextResponse.next()
    response.headers.set('Cache-Control', 'no-store')
    return response
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
  const policy = contentPolicy(nonce)
  const headers = new Headers(request.headers)
  headers.set('x-nonce', nonce)
  headers.set('Content-Security-Policy', policy)
  headers.set('x-page-lang', request.nextUrl.pathname.startsWith('/hi/') ? 'hi' : 'en')

  const response = NextResponse.next({ request: { headers } })
  response.headers.set('Content-Security-Policy', policy)
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) response.headers.set(key, value)
  return response
}

export const config = {
  matcher: [
    {
      source:
        '/((?!_next/static|_next/image|favicon.ico|icon.svg|icon-192.png|icon-512.png|sw.js|manifest.webmanifest).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
}
