const CACHE = 'hike-v2';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

const save = (request, response) => {
  if (response.ok) {
    const copy = response.clone();
    caches.open(CACHE).then((cache) => cache.put(request, copy));
  }
  return response;
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  // Messages always come from the server, never from the cache.
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    // Newest page first, so a deploy shows up straight away. Cached copy when offline.
    event.respondWith(
      fetch(request)
        .then((response) => save('/', response))
        .catch(() => caches.match('/').then((cached) => cached || Response.error()))
    );
  } else if (url.pathname.startsWith('/assets/')) {
    // Build files have a hash in their name, so they never change.
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request).then((r) => save(request, r)))
    );
  }
});
