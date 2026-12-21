const prefix = 'eck-abm-';
const cacheName = prefix + '__VERSION__';
const paths = new Set(__FILES__);

// Keep an existing demonstration on its current release until all windows close.
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const files = Array.from(paths);
    // Bound parallel requests on a cold mobile connection.
    for (let i = 0; i < files.length; i += 8) {
      await cache.addAll(files.slice(i, i + 8).map(path => new Request(path, {cache: 'no-cache'})));
    }
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Each release has one file per path. Preset queries stay on the document URL.
  const path = url.pathname === '/' ? '/index.html' : url.pathname;
  if (!paths.has(path)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(path) || fetch(request);
  })());
});
