const CACHE = 'mazu-checkin-v13';
const CACHE_PREFIX = 'mazu-checkin-';
const ASSETS = [
  './', './index.html', './journey-store.js', './journey-ui.js', './journey.css', './pilgrimage.js', './update-manager.js', './passport.js', './passport.css', './passport-cover.css', './passport-cover-image.css', './version.json',
  './temple_data.json', './manifest.webmanifest', './icons/mazu-q-192.png',
  './icons/mazu-q-512.png', './images/flag.jpg', './images/passport-cover.png', './images/stamps/placeholder.svg',
  './images/stamps/stamp-manifest.json'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  if (new URL(event.request.url).pathname.endsWith('/version.json')) return;
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request)));
});
