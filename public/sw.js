// Network-only Service Worker (Zero Asset Caching, Security-Safe Notification Handling)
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
  event.notification.close();
  const inboxUrl = (event.notification.data && event.notification.data.inboxUrl) || 'https://mail.google.com/mail/u/0/#inbox';
  event.waitUntil(
    (async () => {
      try {
        const allClients = await self.clients.matchAll({
          type: 'window',
          includeUncontrolled: true,
        });
        if (allClients && allClients.length > 0) {
          const client = allClients[0];
          if ('focus' in client) {
            await client.focus();
          }
          client.postMessage({ type: 'hasib_open_email_app', inboxUrl });
          return;
        }
        if (self.clients.openWindow) {
          await self.clients.openWindow(inboxUrl);
        }
      } catch (_) {}
    })()
  );
});
