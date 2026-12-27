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

// A message while Hike is closed. The page itself rings when it is open.
self.addEventListener('push', (event) => {
  const { chat, title, body, ring } = event.data ? event.data.json() : {};
  if (!title) return;
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((windows) => {
      // Safari stops sending if a message is ever kept quiet.
      const safari = /^((?!chrom|android).)*safari/i.test(self.navigator.userAgent);
      if (!safari && windows.some((page) => page.visibilityState === 'visible')) return undefined;
      return self.registration.showNotification(title, {
        body,
        icon: '/HikeLogo192x192.png',
        tag: chat,
        renotify: true,
        // A call stays until it is answered, or until "Missed call" takes its place.
        requireInteraction: !!ring,
        data: { chat },
      });
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const { chat } = event.notification.data || {};
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then(async ([page]) => {
      if (!page) return self.clients.openWindow(`/#chat=${encodeURIComponent(chat)}`);
      page.postMessage({ openChat: chat });
      return page.focus();
    })
  );
});
