// ════════════════════════════════════════════════════════════
// ARIA Service Worker — Offline-first PWA
// ════════════════════════════════════════════════════════════

const CACHE_NAME = 'aria-v1';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/aios.css',
  '/aios.js',
  '/manifest.json',
  'https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700;800&family=Instrument+Serif:ital@0;1&family=DM+Mono:wght@300;400;500&display=swap',
];

// Install — cache all static assets
self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return Promise.allSettled(
        STATIC_ASSETS.map(url => cache.add(url).catch(() => {}))
      );
    })
  );
});

// Activate — clean old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Fetch — network first, fallback to cache
self.addEventListener('fetch', event => {
  const { request } = event;

  // Skip non-GET and chrome-extension requests
  if (request.method !== 'GET' || request.url.startsWith('chrome-extension')) return;

  // For API/YouTube/external — network only, don't cache
  if (request.url.includes('youtube') || request.url.includes('googleapis.com/css') === false && request.url.includes('googleapis') || request.url.includes('cdn.') || request.url.includes('unsplash')) {
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(async cache => {
      try {
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      } catch {
        const cached = await cache.match(request);
        if (cached) return cached;
        // Offline fallback for HTML
        if (request.headers.get('accept')?.includes('text/html')) {
          return cache.match('/index.html');
        }
        return new Response('Offline', { status: 503 });
      }
    })
  );
});

// Background sync for logged data
self.addEventListener('sync', event => {
  if (event.tag === 'sync-fitness-data') {
    // Future: sync to server
    console.log('[SW] Background sync triggered');
  }
});

// Push notifications (future)
self.addEventListener('push', event => {
  if (!event.data) return;
  const data = event.data.json();
  self.registration.showNotification(data.title || 'ARIA', {
    body: data.body || 'Time to log your workout!',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-96.png',
    vibrate: [100, 50, 100],
    data: { url: data.url || '/' }
  });
});
