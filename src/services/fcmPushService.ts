import { getMessaging, getToken, isSupported, onMessage, Messaging } from 'firebase/messaging';
import { app, isFirebaseConfigured } from './firebase';
import { progressGamificationService } from './progressGamificationService';
import { isMobilePlatform } from '../utils/otpDeviceNotifier';

const FCM_TOKEN_STORAGE_KEY = 'hasiblearn_fcm_token_v1';
const FCM_PROMPTED_SESSION_KEY = 'hasiblearn_fcm_prompted_session_v1';
const FCM_SW_SCOPE = '/firebase-cloud-messaging-push-scope';

// Web Push certificate (VAPID public key)
export const FCM_VAPID_KEY =
  (import.meta.env.VITE_FIREBASE_VAPID_KEY as string | undefined)?.trim() ||
  'BMgjhy0SyeaksG-yAB7qVQyQVDPssEfV2VYKFkuCXUaYUnXDTyExTn3_63gtl97x0f4fPLsPz-2NGXnMlYFppJ0';

let cachedMessaging: Messaging | null = null;
let foregroundListenerAttached = false;

async function getMessagingInstance(): Promise<Messaging | null> {
  if (typeof window === 'undefined' || !isFirebaseConfigured || !app) return null;
  if (cachedMessaging) return cachedMessaging;

  try {
    const supported = await isSupported();
    if (!supported) return null;
    cachedMessaging = getMessaging(app);
    return cachedMessaging;
  } catch {
    return null;
  }
}

export async function registerFcmServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return null;
  if (!('serviceWorker' in navigator)) return null;

  try {
    const existing = await navigator.serviceWorker
      .getRegistration(FCM_SW_SCOPE)
      .catch(() => undefined);
    if (existing) return existing;

    return await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
      scope: FCM_SW_SCOPE,
      updateViaCache: 'none',
    });
  } catch {
    return null;
  }
}

export function getStoredFcmToken(): string | null {
  try {
    return localStorage.getItem(FCM_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

async function persistFcmToken(token: string): Promise<void> {
  try {
    localStorage.setItem(FCM_TOKEN_STORAGE_KEY, token);
  } catch {}

  try {
    await progressGamificationService.updatePreferences({
      fcmEnabled: true,
      fcmToken: token,
    });
  } catch {}
}

function attachForegroundOsNotificationHandler(
  messaging: Messaging,
  swReg: ServiceWorkerRegistration | null
): void {
  if (foregroundListenerAttached) return;
  foregroundListenerAttached = true;

  onMessage(messaging, (payload) => {
    // Deliver strictly to the OS/device notification screen (never as an in-app popup/toast)
    const notif = payload?.notification;
    const data = payload?.data || {};
    const title = (notif?.title || data.title || 'Hasib Learn').toString().trim();
    const body = (notif?.body || data.body || data.message || '').toString().trim();
    if (!body) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;

    const options: NotificationOptions & { vibrate?: number[]; renotify?: boolean } = {
      body,
      icon: notif?.icon || '/assets/branding/hasiblearn-logo-icon-192.png',
      badge: '/assets/branding/hasiblearn-logo-icon-64.png',
      tag: data.tag || data.noticeId || 'hasiblearn-fcm',
      renotify: true,
      vibrate: [160, 80, 160],
      data: {
        action: data.action || 'device_notification',
        isMobile: isMobilePlatform(),
        targetScreen: typeof data.targetScreen === 'string' ? data.targetScreen : '',
        webUrl: typeof data.webUrl === 'string' ? data.webUrl : window.location.origin + '/',
        inboxUrl: typeof data.inboxUrl === 'string' ? data.inboxUrl : 'https://mail.google.com/mail/',
        nativeAppUrl: typeof data.nativeAppUrl === 'string' ? data.nativeAppUrl : '',
      },
    };

    if (swReg && typeof swReg.showNotification === 'function') {
      swReg.showNotification(title, options).catch(() => {
        try {
          new Notification(title, options);
        } catch {}
      });
    } else {
      try {
        new Notification(title, options);
      } catch {}
    }
  });
}

export interface FcmRegistrationResult {
  permission: NotificationPermission | 'unsupported';
  token: string | null;
  error?: string;
}

/**
 * Requests notification permission, registers /firebase-messaging-sw.js,
 * generates an FCM Web Push token using the project VAPID key, and saves it.
 */
export async function requestAndRegisterFcmToken(
  options?: { skipPromptIfAlreadyAsked?: boolean }
): Promise<FcmRegistrationResult> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return { permission: 'unsupported', token: null };
  }

  let permission: NotificationPermission = Notification.permission;

  if (permission === 'default') {
    if (options?.skipPromptIfAlreadyAsked) {
      try {
        if (sessionStorage.getItem(FCM_PROMPTED_SESSION_KEY) === '1') {
          return { permission: 'default', token: null };
        }
        sessionStorage.setItem(FCM_PROMPTED_SESSION_KEY, '1');
      } catch {}
    }

    try {
      permission = await Notification.requestPermission();
    } catch {
      return { permission: 'denied', token: null };
    }
  }

  if (permission !== 'granted') {
    return { permission, token: null };
  }

  try {
    const swReg = await registerFcmServiceWorker();
    const messaging = await getMessagingInstance();
    if (!messaging) {
      return { permission: 'granted', token: null, error: 'messaging_unsupported' };
    }

    attachForegroundOsNotificationHandler(messaging, swReg);

    const token = await getToken(messaging, {
      vapidKey: FCM_VAPID_KEY,
      ...(swReg ? { serviceWorkerRegistration: swReg } : {}),
    });

    if (token) {
      await persistFcmToken(token);
      console.info('[HasibLearn FCM] Push token generated and saved.');
      return { permission: 'granted', token };
    }

    return { permission: 'granted', token: null };
  } catch (err) {
    console.warn('[HasibLearn FCM] Could not generate push token:', err);
    return {
      permission: 'granted',
      token: null,
      error: err instanceof Error ? err.message : 'token_failed',
    };
  }
}

/**
 * Call once when the app opens (or user signs in).
 * Requests permission cleanly and generates/refreshes the FCM Web Push token.
 */
export async function initFcmPushOnAppOpen(): Promise<void> {
  await requestAndRegisterFcmToken({ skipPromptIfAlreadyAsked: true });
}
