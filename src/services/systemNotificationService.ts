import {
  isMobilePlatform,
  isSafeHttpsUrl,
  isSafeNativeEmailUrl,
  openDeviceEmailApp,
  resolveEmailInboxTarget,
  tryOpenNativeEmailApp,
} from '../utils/otpDeviceNotifier';

const SHOWN_SYSTEM_NOTIF_IDS_KEY = 'hasiblearn_shown_system_notifs_v1';
const MAX_SHOWN_IDS = 300;

export interface SystemNotificationPayload {
  title: string;
  body: string;
  tag?: string;
  dedupeKey?: string;
  targetScreen?: string;
  actionUrl?: string;
  emailHint?: string;
  requireInteraction?: boolean;
  priority?: 'urgent' | 'normal' | 'info';
}

export interface DeviceNotificationData {
  action: 'device_notification';
  isMobile: boolean;
  webUrl: string;
  targetScreen: string;
  inboxUrl: string;
  nativeAppUrl: string;
  noticeId: string;
}

export function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  try {
    const uaDataMobile = (navigator as any)?.userAgentData?.mobile;
    if (typeof uaDataMobile === 'boolean') return uaDataMobile;
  } catch {}
  return isMobilePlatform();
}

export function getNotificationPermissionState(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission;
}

export function readCurrentUserEmail(): string {
  try {
    if (typeof localStorage === 'undefined') return '';
    const raw = localStorage.getItem('hasiblearn_auth_user_v2');
    if (!raw) return '';
    const parsed = JSON.parse(raw);
    const email = typeof parsed?.email === 'string' ? parsed.email.trim() : '';
    return email;
  } catch {
    return '';
  }
}

function loadShownIds(): string[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(SHOWN_SYSTEM_NOTIF_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveShownIds(ids: string[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const trimmed = ids.slice(-MAX_SHOWN_IDS);
    localStorage.setItem(SHOWN_SYSTEM_NOTIF_IDS_KEY, JSON.stringify(trimmed));
  } catch {}
}

export function hasShownSystemNotification(dedupeKey: string): boolean {
  if (!dedupeKey) return false;
  return loadShownIds().includes(dedupeKey);
}

export function markSystemNotificationShown(dedupeKey: string): void {
  if (!dedupeKey) return;
  const ids = loadShownIds();
  if (!ids.includes(dedupeKey)) {
    ids.push(dedupeKey);
    saveShownIds(ids);
  }
}

export function extractTargetScreen(rawActionUrl?: string, explicitScreen?: string): string {
  const direct = String(explicitScreen || '').trim();
  if (direct && /^[a-z0-9_]+$/i.test(direct)) return direct;

  const raw = String(rawActionUrl || '').trim();
  if (!raw) return '';
  if (raw.toLowerCase().startsWith('screen:')) {
    const candidate = raw.slice(7).trim();
    if (/^[a-z0-9_]+$/i.test(candidate)) return candidate;
  }
  if (/^[a-z0-9_]+$/i.test(raw)) return raw;
  return '';
}

export function buildSafeWebUrl(rawActionUrl?: string, explicitScreen?: string): string {
  if (typeof window === 'undefined') return '/';
  const origin = window.location.origin;
  const targetScreen = extractTargetScreen(rawActionUrl, explicitScreen);

  if (targetScreen) {
    return `${origin}/?hl_screen=${encodeURIComponent(targetScreen)}`;
  }

  const raw = String(rawActionUrl || '').trim();
  if (raw) {
    if (raw.startsWith('/')) {
      return `${origin}${raw}`;
    }
    try {
      const parsed = new URL(raw);
      if (parsed.origin === origin && (parsed.protocol === 'https:' || parsed.protocol === 'http:')) {
        return parsed.toString();
      }
    } catch {}
  }

  return `${origin}/`;
}

export async function ensureServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return null;
  if (!('serviceWorker' in navigator)) return null;

  try {
    let reg = await navigator.serviceWorker.getRegistration('/').catch(() => undefined);
    if (!reg && typeof navigator.serviceWorker.register === 'function') {
      reg = await navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .catch(() => undefined);
    }
    if (reg) return reg;

    const readyPromise = navigator.serviceWorker.ready;
    const timeoutPromise = new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 2500));
    return (await Promise.race([readyPromise, timeoutPromise])) || null;
  } catch {
    return null;
  }
}

export async function requestDeviceNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }

  let permission: NotificationPermission = Notification.permission;
  if (permission === 'default' && typeof Notification.requestPermission === 'function') {
    permission = await Notification.requestPermission().catch(() => 'denied' as NotificationPermission);
  }

  if (permission === 'granted') {
    await ensureServiceWorkerRegistration();
  }
  return permission;
}

export function handleDeviceNotificationClickData(
  data: Partial<DeviceNotificationData>,
  onNavigateWeb?: (targetScreen: string, webUrl: string) => void
): void {
  if (typeof window === 'undefined') return;

  const isMobile = typeof data.isMobile === 'boolean' ? data.isMobile : isMobileDevice();

  // Phone / Mobile: open the phone's email app message directly
  if (isMobile) {
    const inboxUrl = typeof data.inboxUrl === 'string' && isSafeHttpsUrl(data.inboxUrl)
      ? data.inboxUrl
      : '';
    const nativeAppUrl = typeof data.nativeAppUrl === 'string' && isSafeNativeEmailUrl(data.nativeAppUrl)
      ? data.nativeAppUrl
      : '';

    if (tryOpenNativeEmailApp(inboxUrl || undefined)) return;

    if (nativeAppUrl) {
      try {
        window.location.href = nativeAppUrl;
        return;
      } catch {}
    }

    openDeviceEmailApp(readCurrentUserEmail(), nativeAppUrl || undefined);
    return;
  }

  // Desktop / Laptop: stay on / open the web app directly
  const targetScreen = typeof data.targetScreen === 'string' ? data.targetScreen.trim() : '';
  const safeWebUrl = buildSafeWebUrl(
    typeof data.webUrl === 'string' ? data.webUrl : undefined,
    targetScreen || undefined
  );

  try {
    window.focus();
  } catch {}

  if (onNavigateWeb) {
    onNavigateWeb(targetScreen, safeWebUrl);
    return;
  }

  try {
    if (safeWebUrl && safeWebUrl !== window.location.href) {
      window.location.href = safeWebUrl;
    }
  } catch {}
}

/**
 * Dispatches a notification STRICTLY to the device/OS notification shade (NEVER as an in-app popup/banner).
 * - Clicking on a Phone/Mobile opens the phone's email app directly.
 * - Clicking on a Desktop/Laptop opens the web app directly.
 */
export async function showSystemNotification(
  payload: SystemNotificationPayload,
  options?: { allowPrompt?: boolean }
): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  const title = String(payload.title || '').trim();
  const body = String(payload.body || '').trim();
  if (!title || !body) return false;

  if (payload.dedupeKey && hasShownSystemNotification(payload.dedupeKey)) {
    return false;
  }

  const isMobile = isMobileDevice();
  const emailHint = String(payload.emailHint || readCurrentUserEmail() || '').trim();
  const emailTarget = resolveEmailInboxTarget(emailHint);
  const targetScreen = extractTargetScreen(payload.actionUrl, payload.targetScreen);
  const webUrl = buildSafeWebUrl(payload.actionUrl, targetScreen || undefined);
  const tag = payload.tag || payload.dedupeKey || `hasiblearn-alert-${Date.now()}`;

  const data: DeviceNotificationData = {
    action: 'device_notification',
    isMobile,
    webUrl,
    targetScreen,
    inboxUrl: emailTarget.url,
    nativeAppUrl: emailTarget.nativeAppUrl,
    noticeId: payload.dedupeKey || tag,
  };

  // 1. Native Android APK WebView bridge (heads-up OS notification -> opens phone's email app)
  try {
    const bridge = (window as any)?.HasibSystemBar;
    if (bridge) {
      if (typeof bridge.showDeviceNotification === 'function') {
        bridge.showDeviceNotification(title, body, targetScreen, webUrl);
        if (payload.dedupeKey) markSystemNotificationShown(payload.dedupeKey);
        return true;
      }
      if (isMobile && typeof bridge.showEmailOtpAlertNotification === 'function') {
        bridge.showEmailOtpAlertNotification(title, body);
        if (payload.dedupeKey) markSystemNotificationShown(payload.dedupeKey);
        return true;
      }
    }
  } catch {}

  // 2. Web / PWA OS System Notification
  if (typeof Notification === 'undefined') return false;

  let permission: NotificationPermission = Notification.permission;
  if (permission === 'default' && options?.allowPrompt && typeof Notification.requestPermission === 'function') {
    permission = await Notification.requestPermission().catch(() => 'denied' as NotificationPermission);
  }
  if (permission !== 'granted') return false;

  try {
    const reg = await ensureServiceWorkerRegistration();
    if (reg && typeof reg.showNotification === 'function') {
      await reg.showNotification(title, {
        body,
        icon: '/assets/branding/hasiblearn-logo-icon-192.png',
        badge: '/assets/branding/hasiblearn-logo-icon-64.png',
        tag,
        renotify: true,
        requireInteraction: Boolean(payload.requireInteraction || payload.priority === 'urgent'),
        vibrate: payload.priority === 'urgent' ? [220, 100, 220, 100, 220] : [160, 80, 160],
        data,
      } as NotificationOptions);
      if (payload.dedupeKey) markSystemNotificationShown(payload.dedupeKey);
      return true;
    }
  } catch {}

  try {
    const notif = new Notification(title, {
      body,
      icon: '/assets/branding/hasiblearn-logo-icon-192.png',
      tag,
      requireInteraction: Boolean(payload.requireInteraction || payload.priority === 'urgent'),
      data,
    });
    notif.onclick = () => {
      notif.close();
      handleDeviceNotificationClickData(data);
    };
    if (payload.dedupeKey) markSystemNotificationShown(payload.dedupeKey);
    return true;
  } catch {
    return false;
  }
}
