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

function getSafeInboxUrl(rawUrl) {
  const fallback = 'https://mail.google.com/mail/';
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return fallback;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === 'https:') return parsed.toString();
  } catch (_) {}
  return fallback;
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const inboxUrl = getSafeInboxUrl(
    event.notification.data && event.notification.data.inboxUrl
  );
  event.waitUntil(
    (async () => {
      // Open external inbox directly inside notificationclick so the OS treats it as a trusted tap gesture
      try {
        if (self.clients.openWindow) {
          const opened = await self.clients.openWindow(inboxUrl);
          if (opened) return;
        }
      } catch (_) {}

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
        }
      } catch (_) {}
    })()
  );
});
