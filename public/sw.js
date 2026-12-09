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

self.addEventListener('message', (event) => {
  const payload = event.data;
  if (!payload || payload.type !== 'SHOW_OTP_NOTIFICATION' || !payload.title) return;

  const title = String(payload.title);
  const options = payload.options && typeof payload.options === 'object' ? payload.options : {};

  event.waitUntil(
    (async () => {
      try {
        await self.registration.showNotification(title, options);
      } catch (_) {
        try {
          const fallbackOptions = Object.assign({}, options);
          delete fallbackOptions.actions;
          await self.registration.showNotification(title, fallbackOptions);
        } catch (_) {}
      }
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
      const nativeAppUrl = typeof data.nativeAppUrl === 'string' ? data.nativeAppUrl : '';
      const webInboxUrl = typeof data.inboxUrl === 'string' ? data.inboxUrl : '';
      const isNativeMobileTarget =
        Boolean(nativeAppUrl) &&
        !nativeAppUrl.startsWith('http://') &&
        !nativeAppUrl.startsWith('https://');

      // Desktop browsers where target is webmail: clicking "Open Email App" opens webmail directly
      if (!isNativeMobileTarget && action === 'open-inbox' && webInboxUrl) {
        try {
          await self.clients.openWindow(webInboxUrl);
          return;
        } catch (_) {}
      }

      // Mobile (Android/iOS): focus app client and signal it to launch the phone's native Email/SMS app
      try {
        const windowClients = await self.clients.matchAll({
          type: 'window',
          includeUncontrolled: true,
        });
        for (const client of windowClients) {
          if ('postMessage' in client) {
            client.postMessage({
              type: 'OPEN_NATIVE_INBOX',
              channel: data.channel || 'email',
              recipientEmail: data.recipientEmail || '',
              nativeAppUrl: nativeAppUrl,
              inboxUrl: webInboxUrl,
            });
          }
          if ('focus' in client) {
            await client.focus();
            return;
          }
        }
        const channelParam = encodeURIComponent(data.channel || 'email');
        const targetParam = encodeURIComponent(data.recipientEmail || '');
        await self.clients.openWindow(`/?openInbox=1&channel=${channelParam}&target=${targetParam}`);
      } catch (_) {}
    })()
  );
});
