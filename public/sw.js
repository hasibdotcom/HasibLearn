// Network-only Service Worker (Zero Asset Caching, Security-Safe Native Email Launch)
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

const ALLOWED_EMAIL_HOSTS = new Set([
  'mail.google.com',
  'outlook.live.com',
  'outlook.office.com',
  'mail.yahoo.com',
  'www.icloud.com',
  'mail.proton.me',
]);

function getSafeInboxUrl(rawUrl) {
  const fallback = 'https://mail.google.com/mail/';
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return fallback;
  try {
    const parsed = new URL(rawUrl.trim());
    if (
      parsed.protocol === 'https:' &&
      ALLOWED_EMAIL_HOSTS.has(parsed.hostname.toLowerCase())
    ) {
      return parsed.toString();
    }
  } catch (_) {}
  return fallback;
}

function getSafeNativeEmailUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return '';
  const trimmed = rawUrl.trim();
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('googlegmail://') ||
    lower.startsWith('ms-outlook://') ||
    lower.startsWith('ymail://') ||
    lower.startsWith('message://')
  ) {
    return trimmed;
  }
  if (lower.startsWith('intent://')) {
    if (
      lower.includes('package=com.google.android.gm') ||
      lower.includes('package=com.microsoft.office.outlook') ||
      lower.includes('package=com.yahoo.mobile.client.android.mail') ||
      lower.includes('category=android.intent.category.app_email')
    ) {
      return trimmed;
    }
  }
  return '';
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const inboxUrl = getSafeInboxUrl(data.inboxUrl);
  const nativeAppUrl = getSafeNativeEmailUrl(data.nativeAppUrl);
  const preferNative = Boolean(data.isMobile && nativeAppUrl);

  event.waitUntil(
    (async () => {
      // On mobile, prioritize launching the native Email/Gmail app directly instead of a web tab
      if (preferNative && self.clients.openWindow) {
        try {
          const openedNative = await self.clients.openWindow(nativeAppUrl);
          if (openedNative) return;
        } catch (_) {}
      }

      // If an active app client exists (e.g. Android WebView APK with HasibSystemBar bridge), let it launch native mail app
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
          client.postMessage({
            type: 'hasib_open_email_app',
            inboxUrl,
            nativeAppUrl: preferNative ? nativeAppUrl : '',
          });
          return;
        }
      } catch (_) {}

      // Desktop or no active client fallback: open verified email inbox
      try {
        if (self.clients.openWindow) {
          await self.clients.openWindow(inboxUrl);
        }
      } catch (_) {}
    })()
  );
});
