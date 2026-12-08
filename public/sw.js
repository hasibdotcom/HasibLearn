// Network-only Service Worker for OS Notification Drawer support (Zero Asset Caching)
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
        await self.clients.claim();
      } catch (_) {}
    })()
  );
});

self.addEventListener('notificationclick', (event) => {
  const notification = event.notification;
  const action = event.action;
  const data = (notification && notification.data) || {};
  notification.close();

  event.waitUntil(
    (async () => {
      if (action === 'open-inbox' && typeof data.inboxUrl === 'string' && data.inboxUrl) {
        try {
          await self.clients.openWindow(data.inboxUrl);
          return;
        } catch (_) {}
      }

      try {
        const windowClients = await self.clients.matchAll({
          type: 'window',
          includeUncontrolled: true,
        });
        for (const client of windowClients) {
          if ('focus' in client) {
            await client.focus();
            return;
          }
        }
        await self.clients.openWindow('/');
      } catch (_) {}
    })()
  );
});
