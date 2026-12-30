// service-worker.js
const CACHE_NAME = 'connect5-v8';

// Only files that actually exist. Remove any that you don't ship.
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './app.js',
  './pwa.js',
  // './move-sound.mp3',
  // './win-sound.mp3',
  // './draw-sound.mp3',

  './icons/icon-512.png',
  './icons/icon-384.png',
  './icons/icon-256.png',
  './icons/icon-192.png',
  './icons/icon-180.png',
  './icons/favicon-32.png',
  './icons/favicon-16.png',
  './icons/favicon.ico',

  './splash/iphone-1290x2796.png',
  './splash/iphone-1179x2556.png',
  './splash/iphone-1170x2532.png',
  './splash/iphone-1125x2436.png',
  './splash/iphone-1242x2688.png',
  './splash/iphone-828x1792.png',
  './splash/iphone-750x1334.png',
  './splash/iphone-640x1136.png',
  './splash/ipad-2048x2732.png',
  './splash/ipad-1668x2388.png',
  './splash/ipad-1620x2160.png',
  './splash/ipad-1536x2048.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((c) =>
      // Use allSettled so a missing file does NOT break the whole install
      Promise.allSettled(
        ASSETS.map((url) =>
          c.add(url).catch((e) => console.warn('[SW] skip asset', url, e))
        )
      )
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((k) => (k === CACHE_NAME ? null : caches.delete(k)))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Same-origin → cache-first with network fallback
  if (url.origin === location.origin) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        }).catch(() => {
          // Offline fallback for navigations
          if (req.mode === 'navigate') {
            return caches.match('./index.html') || caches.match('./');
          }
          return Response.error();
        });
      })
    );
    return;
  }

  // Cross-origin → network-first, cache fallback
  event.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok && (res.type === 'basic' || res.type === 'cors')) {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(req).then((c) => c || Response.error()))
  );
});