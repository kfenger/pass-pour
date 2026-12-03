/* Vorstid service worker: makes the app load offline after the first visit.
 * - Page navigations: network first, fall back to the cached app shell.
 * - Same-origin assets (hashed JS/CSS, icons, fonts): cache first, refreshed in the background.
 * Cross-origin requests (e.g. the realtime server) are never touched. */
const CACHE = 'vorstid-v1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './logo.svg', './icons/icon-192.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // the owner's dashboard and the stats API are never cached
  if (url.pathname.startsWith('/admin') || url.pathname.startsWith('/api/')) return;
  // audio is streamed with range requests (iPhone needs real 206 answers): never from the cache
  if (req.headers.has('range') || url.pathname.endsWith('.mp3')) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          if (res.ok) caches.open(CACHE).then((c) => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html')),
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((hit) => {
      const network = fetch(req)
        .then((res) => {
          if (res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => hit);
      return hit || network;
    }),
  );
});
