import { NextResponse, type NextRequest } from 'next/server'

/**
 * Request proxy: API method guards + per-request CSP nonce so Next.js
 * can attach it to framework / hydration scripts (production otherwise
 * blocks those inline boots and leaves the typing box empty).
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (pathname.startsWith('/api/')) {
    const method = request.method.toUpperCase()
    const allowed = new Set(['GET', 'POST', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'])
    if (!allowed.has(method)) {
      return NextResponse.json(
        { error: 'method_not_allowed' },
        { status: 405, headers: { allow: 'GET, POST, PATCH, DELETE' } },
      )
    }

    if (method === 'OPTIONS') {
      return new NextResponse(null, {
        status: 204,
        headers: {
          allow: 'GET, POST, PATCH, DELETE, OPTIONS',
          'cache-control': 'no-store',
        },
      })
    }

    const apiResponse = NextResponse.next()
    apiResponse.headers.set('X-Content-Type-Options', 'nosniff')
    apiResponse.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
    apiResponse.headers.set('Cache-Control', 'no-store')
    return apiResponse
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
  const isDev = process.env.NODE_ENV === 'development'
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${
      isDev ? " 'unsafe-eval'" : ''
    } https://vercel.live`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https://lh3.googleusercontent.com https://*.googleusercontent.com",
    "connect-src 'self' https://accounts.google.com https://www.googleapis.com https://vercel.live wss://vercel.live",
    "object-src 'none'",
    "frame-src https://accounts.google.com https://vercel.live",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    ...(isDev ? [] : ['upgrade-insecure-requests']),
  ]
    .join('; ')
    .replace(/\s{2,}/g, ' ')
    .trim()

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-nonce', nonce)
  requestHeaders.set('Content-Security-Policy', csp)

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  })
  response.headers.set('Content-Security-Policy', csp)
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  )
  // Allow Google Sign-In popups while keeping opener isolation for other windows.
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups')
  response.headers.set('X-DNS-Prefetch-Control', 'off')
  return response
}

export const config = {
  matcher: [
    {
      source:
        '/((?!_next/static|_next/image|favicon.ico|icon.svg|icon-192.png|icon-512.png|sw.js|theme-boot.js|manifest.webmanifest).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
}
