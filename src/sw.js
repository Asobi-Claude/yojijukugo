const CACHE = 'yoji-__BUILD_ID__';
const FILES = __FILES__;

self.addEventListener('install', (e) => {
  const base = self.registration.scope;
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(['./', ...FILES].map((f) => new Request(new URL(f, base).href, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('yoji-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request))
  );
});
