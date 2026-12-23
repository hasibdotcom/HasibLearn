// Network-only Service Worker (Zero Asset Caching, Device-Specific Notification Routing)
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
    lower.startsWith('message://') ||
    lower.startsWith('mailto:')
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

function getSafeWebUrl(rawUrl, targetScreen) {
  const origin = self.location.origin;
  const fallback = `${origin}/`;
  if (typeof targetScreen === 'string' && /^[a-z0-9_]+$/i.test(targetScreen.trim())) {
    return `${origin}/?hl_screen=${encodeURIComponent(targetScreen.trim())}`;
  }
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return fallback;
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('/')) {
    return `${origin}${trimmed}`;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.origin === origin && (parsed.protocol === 'https:' || parsed.protocol === 'http:')) {
      return parsed.toString();
    }
  } catch (_) {}
  return fallback;
}

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (_) {
    try {
      payload = { body: event.data ? event.data.text() : '' };
    } catch (_) {
      payload = {};
    }
  }

  const title = typeof payload.title === 'string' && payload.title.trim()
    ? payload.title.trim()
    : 'Hasib Learn';
  const body = typeof payload.body === 'string' ? payload.body.trim() : '';
  if (!body) return;

  const targetScreen = typeof payload.targetScreen === 'string' ? payload.targetScreen : '';
  const data = {
    action: payload.action || 'device_notification',
    isMobile: Boolean(payload.isMobile),
    webUrl: getSafeWebUrl(payload.webUrl, targetScreen),
    targetScreen,
    inboxUrl: getSafeInboxUrl(payload.inboxUrl),
    nativeAppUrl: getSafeNativeEmailUrl(payload.nativeAppUrl),
    noticeId: typeof payload.noticeId === 'string' ? payload.noticeId : '',
  };

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/assets/branding/hasiblearn-logo-icon-192.png',
      badge: '/assets/branding/hasiblearn-logo-icon-64.png',
      tag: payload.tag || data.noticeId || 'hasiblearn-push',
      renotify: true,
      requireInteraction: Boolean(payload.requireInteraction),
      vibrate: [160, 80, 160],
      data,
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const isMobile = Boolean(data.isMobile);
  const inboxUrl = getSafeInboxUrl(data.inboxUrl);
  const nativeAppUrl = getSafeNativeEmailUrl(data.nativeAppUrl);
  const targetScreen = typeof data.targetScreen === 'string' ? data.targetScreen.trim() : '';
  const webUrl = getSafeWebUrl(data.webUrl, targetScreen);

  event.waitUntil(
    (async () => {
      const allClients = await self.clients
        .matchAll({ type: 'window', includeUncontrolled: true })
        .catch(() => []);

      // ── PHONE / MOBILE: Always open the phone's Email app message directly ──
      if (isMobile) {
        if (allClients && allClients.length > 0) {
          const client = allClients[0];
          try {
            if ('focus' in client) await client.focus();
          } catch (_) {}
          try {
            client.postMessage({
              type: 'hasib_open_email_app',
              inboxUrl,
              nativeAppUrl,
              isMobile: true,
            });
            return;
          } catch (_) {}
        }

        if (nativeAppUrl && self.clients.openWindow) {
          try {
            const openedNative = await self.clients.openWindow(nativeAppUrl);
            if (openedNative) return;
          } catch (_) {}
        }

        try {
          if (self.clients.openWindow) {
            await self.clients.openWindow(inboxUrl);
          }
        } catch (_) {}
        return;
      }

      // ── DESKTOP / LAPTOP: Always open / focus the Web App directly ──
      if (allClients && allClients.length > 0) {
        const client = allClients[0];
        try {
          if ('focus' in client) await client.focus();
        } catch (_) {}
        try {
          client.postMessage({
            type: 'hasib_open_web_app',
            url: webUrl,
            targetScreen,
          });
          return;
        } catch (_) {}
      }

      try {
        if (self.clients.openWindow) {
          await self.clients.openWindow(webUrl);
        }
      } catch (_) {}
    })()
  );
});
