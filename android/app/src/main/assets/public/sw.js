// Self-unregistering cleanup Service Worker to remove any stale PWA caches on client browsers/phones
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map((name) => caches.delete(name)));
      } catch (_) {}

      try {
        await self.registration.unregister();
      } catch (_) {}

      try {
        const windowClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (const client of windowClients) {
          if ('navigate' in client && client.url) {
            client.navigate(client.url).catch(() => {});
          }
        }
      } catch (_) {}
    })()
  );
});
