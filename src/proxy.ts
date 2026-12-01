import { NextResponse, type NextRequest } from 'next/server'

/**
 * Request proxy: block unexpected methods on APIs and attach baseline headers.
 * Per-route rate limits + origin checks still run inside handlers (need identity).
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
  }

  const response = NextResponse.next()
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  return response
}

export const config = {
  matcher: ['/api/:path*'],
}
