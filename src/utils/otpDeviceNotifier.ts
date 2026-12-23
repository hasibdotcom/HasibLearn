export type OtpEmailDispatchPurpose =
  | 'signup'
  | 'login'
  | 'forgot_password'
  | 'social_verify'
  | 'admin_grant'
  | 'recovery';

export interface OtpEmailDispatchDetail {
  maskedEmail: string;
  inboxUrl: string;
  nativeAppUrl: string;
  inboxLabel: string;
  purpose: OtpEmailDispatchPurpose;
  referenceId?: string;
  sentTimeDhaka?: string;
  dispatchedAt: number;
}

export const OTP_EMAIL_DISPATCH_EVENT = 'hasib:otp-email-dispatched';

const ALLOWED_EMAIL_HOSTS = new Set([
  'mail.google.com',
  'outlook.live.com',
  'outlook.office.com',
  'mail.yahoo.com',
  'www.icloud.com',
  'mail.proton.me',
]);

const ALLOWED_NATIVE_SCHEMES = ['googlegmail:', 'ms-outlook:', 'ymail:', 'message:', 'mailto:', 'intent:'];

export function maskEmailForAlert(raw: string): string {
  const clean = String(raw || '').trim();
  if (!clean.includes('@')) return clean;
  const [local, domain] = clean.split('@');
  if (local.length <= 2) return `${local[0] || '*'}***@${domain}`;
  return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`;
}

export function isSafeHttpsUrl(rawUrl?: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' && ALLOWED_EMAIL_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function isSafeNativeEmailUrl(rawUrl?: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  const lower = trimmed.toLowerCase();
  if (ALLOWED_NATIVE_SCHEMES.some((scheme) => lower.startsWith(scheme))) {
    if (lower.startsWith('intent:')) {
      // Allow only our trusted email app intents
      return (
        lower.includes('package=com.google.android.gm') ||
        lower.includes('package=com.microsoft.office.outlook') ||
        lower.includes('package=com.yahoo.mobile.client.android.mail') ||
        lower.includes('category=android.intent.category.app_email')
      );
    }
    return true;
  }
  return false;
}

export function isMobilePlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  try {
    const uaDataMobile = (navigator as any)?.userAgentData?.mobile;
    if (typeof uaDataMobile === 'boolean') return uaDataMobile;
  } catch {}
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
}

export function isAndroidPlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent || '');
}

export function isIosPlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
}

export function resolveEmailInboxTarget(rawEmail?: string): {
  url: string;
  nativeAppUrl: string;
  label: string;
} {
  const clean = String(rawEmail || '').trim().toLowerCase();
  const domain = clean.includes('@') ? clean.split('@')[1] : '';
  const android = isAndroidPlatform();
  const ios = isIosPlatform();

  if (
    domain.includes('outlook') ||
    domain.includes('hotmail') ||
    domain.includes('live.com') ||
    domain.includes('msn.com')
  ) {
    const webUrl = 'https://outlook.live.com/mail/0/inbox';
    const nativeAppUrl = android
      ? `intent://outlook.live.com/mail/0/inbox#Intent;scheme=https;package=com.microsoft.office.outlook;S.browser_fallback_url=${encodeURIComponent(webUrl)};end`
      : ios
      ? 'ms-outlook://'
      : webUrl;
    return { url: webUrl, nativeAppUrl, label: 'Outlook অ্যাপ' };
  }

  if (domain.includes('yahoo') || domain.includes('ymail')) {
    const webUrl = 'https://mail.yahoo.com/';
    const nativeAppUrl = android
      ? `intent://mail.yahoo.com/#Intent;scheme=https;package=com.yahoo.mobile.client.android.mail;S.browser_fallback_url=${encodeURIComponent(webUrl)};end`
      : ios
      ? 'ymail://'
      : webUrl;
    return { url: webUrl, nativeAppUrl, label: 'Yahoo মেইল অ্যাপ' };
  }

  if (domain.includes('icloud') || domain.includes('me.com') || domain.includes('mac.com')) {
    const webUrl = 'https://www.icloud.com/mail/';
    const nativeAppUrl = android
      ? `intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.APP_EMAIL;S.browser_fallback_url=${encodeURIComponent(webUrl)};end`
      : ios
      ? 'message://'
      : webUrl;
    return { url: webUrl, nativeAppUrl, label: 'ফোনের মেইল অ্যাপ' };
  }

  if (domain.includes('proton')) {
    const webUrl = 'https://mail.proton.me/u/0/inbox';
    const nativeAppUrl = android
      ? `intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.APP_EMAIL;S.browser_fallback_url=${encodeURIComponent(webUrl)};end`
      : webUrl;
    return { url: webUrl, nativeAppUrl, label: 'ইমেইল অ্যাপ' };
  }

  if (!domain || domain.includes('gmail') || domain.includes('googlemail')) {
    const webUrl = 'https://mail.google.com/mail/';
    const nativeAppUrl = android
      ? `intent://mail.google.com/#Intent;scheme=https;package=com.google.android.gm;S.browser_fallback_url=${encodeURIComponent(webUrl)};end`
      : ios
      ? 'googlegmail://'
      : webUrl;
    return { url: webUrl, nativeAppUrl, label: 'Gmail অ্যাপ' };
  }

  // Custom domains: open the phone's default Email app inbox directly
  const webUrl = 'https://mail.google.com/mail/';
  const nativeAppUrl = android
    ? `intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.APP_EMAIL;S.browser_fallback_url=${encodeURIComponent(webUrl)};end`
    : ios
    ? 'message://'
    : webUrl;
  return { url: webUrl, nativeAppUrl, label: 'ফোনের ইমেইল অ্যাপ' };
}

export function getPreferredEmailLaunchHref(target: {
  url: string;
  nativeAppUrl: string;
}): string {
  if (isMobilePlatform() && isSafeNativeEmailUrl(target.nativeAppUrl)) {
    return target.nativeAppUrl;
  }
  if (isSafeHttpsUrl(target.url)) {
    return target.url;
  }
  return 'https://mail.google.com/mail/';
}

export function tryOpenNativeEmailApp(inboxUrl?: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const bridge = (window as any).HasibSystemBar;
    if (bridge && typeof bridge.openEmailApp === 'function') {
      bridge.openEmailApp();
      return true;
    }
    if (inboxUrl && isSafeHttpsUrl(inboxUrl) && bridge && typeof bridge.openInBrowser === 'function') {
      bridge.openInBrowser(inboxUrl);
      return true;
    }
  } catch {}
  return false;
}

export function openDeviceEmailApp(rawEmail?: string, directNativeUrl?: string): void {
  if (typeof window === 'undefined') return;

  const target = resolveEmailInboxTarget(rawEmail);
  if (tryOpenNativeEmailApp(target.url)) return;

  const candidate =
    directNativeUrl && isSafeNativeEmailUrl(directNativeUrl)
      ? directNativeUrl
      : getPreferredEmailLaunchHref(target);

  if (isSafeNativeEmailUrl(candidate)) {
    try {
      window.location.href = candidate;
      return;
    } catch {}
  }

  if (!isSafeHttpsUrl(target.url)) return;

  try {
    const a = document.createElement('a');
    a.href = target.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => {
      try {
        document.body.removeChild(a);
      } catch {}
    }, 100);
  } catch {
    try {
      window.location.href = target.url;
    } catch {}
  }
}

/**
 * Triggers a floating heads-up alert and OS notification when an OTP email is dispatched.
 * For account security, the 6-digit OTP code itself is NEVER returned from unauthenticated APIs;
 * instead, the email Subject & Preheader begin directly with the 6-digit code so the phone's own
 * email app notification displays the OTP right on the lock screen/notification shade on EVERY device
 * (including when signing in from a laptop or computer).
 * Tapping this alert on mobile launches the native phone Email/Gmail app directly.
 */
export async function notifyDeviceEmailOtpDispatched(params: {
  emailOrMasked: string;
  purpose: OtpEmailDispatchPurpose;
  referenceId?: string;
  sentTimeDhaka?: string;
}): Promise<void> {
  if (typeof window === 'undefined') return;

  const maskedEmail = maskEmailForAlert(params.emailOrMasked);
  const target = resolveEmailInboxTarget(params.emailOrMasked);
  const { url: inboxUrl, nativeAppUrl, label: inboxLabel } = target;
  const refSuffix = params.referenceId ? ` (#${params.referenceId})` : '';
  const title = `Hasib Learn • ইমেইলে ওটিপি পাঠানো হয়েছে${refSuffix}`;
  const isMobile = isMobilePlatform();
  const webUrl = `${window.location.origin}${window.location.pathname}${window.location.search}`;
  const body = isMobile
    ? maskedEmail
      ? `${maskedEmail}-এর ইমেইল নোটিফিকেশনে ৬ সংখ্যার কোডটি দেখা যাবে। সরাসরি ${inboxLabel} খুলতে ট্যাপ করুন।`
      : `আপনার ফোনের ইমেইল নোটিফিকেশনে ৬ সংখ্যার কোডটি দেখা যাবে। সরাসরি ${inboxLabel} খুলতে ট্যাপ করুন।`
    : maskedEmail
    ? `${maskedEmail}-এ ৬ সংখ্যার ভেরিফিকেশন কোড পাঠানো হয়েছে। ওয়েবে ফিরে আসতে ট্যাপ করুন।`
    : `আপনার ইমেইলে ৬ সংখ্যার ভেরিফিকেশন কোড পাঠানো হয়েছে। ওয়েবে ফিরে আসতে ট্যাপ করুন।`;

  // Note: Do NOT dispatch any in-app screen banner/popup. Notifications appear strictly on the device/OS screen.

  // 1. Native Android IMPORTANCE_HIGH heads-up notification (tap launches phone Email app inbox directly)
  try {
    const bridge = (window as any).HasibSystemBar;
    if (bridge && typeof bridge.showEmailOtpAlertNotification === 'function') {
      bridge.showEmailOtpAlertNotification(title, body);
      return;
    }
  } catch {}

  // 2. Web / PWA OS Screen Notification (mobile tap -> phone's Email app, desktop/laptop tap -> web app)
  try {
    if (typeof Notification === 'undefined') return;
    let permission = Notification.permission;
    if (permission === 'default' && typeof Notification.requestPermission === 'function') {
      permission = await Notification.requestPermission().catch(() => 'denied' as NotificationPermission);
    }
    if (permission !== 'granted') return;

    const notifData = {
      action: isMobile ? 'open_email' : 'open_web',
      inboxUrl,
      nativeAppUrl,
      webUrl,
      targetScreen: '',
      isMobile,
    };

    if ('serviceWorker' in navigator && navigator.serviceWorker?.ready) {
      const reg = await navigator.serviceWorker.ready.catch(() => null);
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: '/assets/branding/hasiblearn-logo-icon-192.png',
          badge: '/assets/branding/hasiblearn-logo-icon-64.png',
          tag: `hasiblearn-otp-email-${params.referenceId || 'latest'}`,
          renotify: true,
          requireInteraction: true,
          data: notifData,
        } as NotificationOptions);
        return;
      }
    }

    const notif = new Notification(title, {
      body,
      icon: '/assets/branding/hasiblearn-logo-icon-192.png',
      tag: `hasiblearn-otp-email-${params.referenceId || 'latest'}`,
      requireInteraction: true,
      data: notifData,
    });
    notif.onclick = () => {
      notif.close();
      if (isMobile) {
        openDeviceEmailApp(params.emailOrMasked, nativeAppUrl);
      } else {
        try {
          window.focus();
          if (webUrl && window.location.href !== webUrl) {
            window.location.href = webUrl;
          }
        } catch {}
      }
    };
  } catch {}
}
