const CACHE = 'typing-desk-v21'
const PRECACHE = [
  '/',
  '/learn',
  '/exam',
  '/plan',
  '/analysis',
  '/privacy',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  '/icon.svg',
]

function shouldCache(url) {
  if (url.pathname.startsWith('/api/')) return false
  if (/^\/(account|admin|feedback)/.test(url.pathname)) return false
  return true
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return
  if (!shouldCache(url)) return

  const isNav = req.mode === 'navigate'
  const isAsset =
    url.pathname.startsWith('/_next/') ||
    url.pathname.startsWith('/icon') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.woff2') ||
    url.pathname.endsWith('.webmanifest')

  event.respondWith(
    (async () => {
      const cached = await caches.match(req)
      if (cached && (isAsset || !isNav)) {
        fetch(req)
          .then((res) => {
            if (res.ok && shouldCache(url)) {
              const copy = res.clone()
              caches.open(CACHE).then((cache) => cache.put(req, copy))
            }
          })
          .catch(() => {})
        return cached
      }
      try {
        const res = await fetch(req)
        if (res.ok && shouldCache(url)) {
          const copy = res.clone()
          const cache = await caches.open(CACHE)
          await cache.put(req, copy)
        }
        return res
      } catch {
        if (cached) return cached
        if (isNav) {
          const home = await caches.match('/')
          if (home) return home
        }
        return new Response('Typing Desk is offline. Open the app once on a network to cache passages.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        })
      }
    })(),
  )
})
