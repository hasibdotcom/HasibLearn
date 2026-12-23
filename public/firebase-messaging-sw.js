/* eslint-disable no-undef */
// Firebase Cloud Messaging (FCM) Service Worker for Hasib Learn
// Delivers push notifications strictly to the device/OS notification screen.
// Clicking a notification opens the phone's Email app on mobile, or the Web App on desktop/laptop.

importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyANQBsI-lH96bCnfq_oxWocKCY9MpG718U',
  authDomain: 'hasiblearnbd.firebaseapp.com',
  projectId: 'hasiblearnbd',
  storageBucket: 'hasiblearnbd.firebasestorage.app',
  messagingSenderId: '272822987530',
  appId: '1:272822987530:web:ab94951b04eb896b8628f3',
};

if (!firebase.apps.length) {
  firebase.initializeApp(FIREBASE_CONFIG);
}

const messaging = firebase.messaging();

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
    if (
      parsed.origin === origin &&
      (parsed.protocol === 'https:' || parsed.protocol === 'http:')
    ) {
      return parsed.toString();
    }
  } catch (_) {}
  return fallback;
}

messaging.onBackgroundMessage((payload) => {
  const notif = payload && payload.notification ? payload.notification : {};
  const data = payload && payload.data ? payload.data : {};

  const title = (notif.title || data.title || 'Hasib Learn').toString().trim();
  const body = (notif.body || data.body || data.message || '').toString().trim();
  if (!body) return;

  const targetScreen = typeof data.targetScreen === 'string' ? data.targetScreen : '';
  const notificationOptions = {
    body,
    icon: notif.icon || '/assets/branding/hasiblearn-logo-icon-192.png',
    badge: '/assets/branding/hasiblearn-logo-icon-64.png',
    tag: data.tag || data.noticeId || 'hasiblearn-fcm',
    renotify: true,
    vibrate: [160, 80, 160],
    data: {
      action: data.action || 'device_notification',
      isMobile: data.isMobile === 'true' || data.isMobile === true,
      webUrl: getSafeWebUrl(data.webUrl || data.url, targetScreen),
      targetScreen,
      inboxUrl: getSafeInboxUrl(data.inboxUrl),
      nativeAppUrl: getSafeNativeEmailUrl(data.nativeAppUrl),
      noticeId: typeof data.noticeId === 'string' ? data.noticeId : '',
    },
  };

  return self.registration.showNotification(title, notificationOptions);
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
            const opened = await self.clients.openWindow(nativeAppUrl);
            if (opened) return;
          } catch (_) {}
        }
        try {
          if (self.clients.openWindow) await self.clients.openWindow(inboxUrl);
        } catch (_) {}
        return;
      }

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
        if (self.clients.openWindow) await self.clients.openWindow(webUrl);
      } catch (_) {}
    })()
  );
});
