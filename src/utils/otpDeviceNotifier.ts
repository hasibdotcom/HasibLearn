export type OtpEmailDispatchPurpose =
  | 'signup'
  | 'login'
  | 'forgot_password'
  | 'social_verify'
  | 'admin_grant'
  | 'recovery';

export interface OtpEmailDispatchDetail {
  maskedEmail: string;
  purpose: OtpEmailDispatchPurpose;
  dispatchedAt: number;
}

export const OTP_EMAIL_DISPATCH_EVENT = 'hasib:otp-email-dispatched';

export function maskEmailForAlert(raw: string): string {
  const clean = String(raw || '').trim();
  if (!clean.includes('@')) return clean;
  const [local, domain] = clean.split('@');
  if (local.length <= 2) return `${local[0] || '*'}***@${domain}`;
  return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`;
}

export function openDeviceEmailApp(): void {
  if (typeof window === 'undefined') return;

  try {
    const bridge = (window as any).HasibSystemBar;
    if (bridge && typeof bridge.openEmailApp === 'function') {
      bridge.openEmailApp();
      return;
    }
  } catch {}

  try {
    const a = document.createElement('a');
    a.href = 'mailto:';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch {
    try {
      window.location.href = 'mailto:';
    } catch {}
  }
}

/**
 * Triggers a security-safe floating notification and native Android/Web heads-up alert
 * telling the active device that an OTP email was sent, WITHOUT ever transmitting or displaying
 * the 6-digit OTP code inside the app or notification payload.
 */
export async function notifyDeviceEmailOtpDispatched(params: {
  emailOrMasked: string;
  purpose: OtpEmailDispatchPurpose;
}): Promise<void> {
  if (typeof window === 'undefined') return;

  const maskedEmail = maskEmailForAlert(params.emailOrMasked);
  const title = 'Hasib Learn • নতুন ওটিপি ইমেইল';
  const body = maskedEmail
    ? `${maskedEmail}-এ ৬ সংখ্যার ভেরিফিকেশন ওটিপি পাঠানো হয়েছে। ইমেইল দেখতে ট্যাপ করুন।`
    : 'আপনার ইমেইলে ৬ সংখ্যার ভেরিফিকেশন ওটিপি পাঠানো হয়েছে। ইমেইল দেখতে ট্যাপ করুন।';

  // 1. Floating top heads-up screen banner inside active app window
  try {
    window.dispatchEvent(
      new CustomEvent<OtpEmailDispatchDetail>(OTP_EMAIL_DISPATCH_EVENT, {
        detail: {
          maskedEmail,
          purpose: params.purpose,
          dispatchedAt: Date.now(),
        },
      })
    );
  } catch {}

  // 2. Native Android IMPORTANCE_HIGH heads-up notification (tap launches Email app)
  try {
    const bridge = (window as any).HasibSystemBar;
    if (bridge && typeof bridge.showEmailOtpAlertNotification === 'function') {
      bridge.showEmailOtpAlertNotification(title, body);
      return;
    }
  } catch {}

  // 3. Web / PWA OS Screen Notification (strictly zero OTP digits)
  try {
    if (typeof Notification === 'undefined') return;
    let permission = Notification.permission;
    if (permission === 'default' && typeof Notification.requestPermission === 'function') {
      permission = await Notification.requestPermission().catch(() => 'denied' as NotificationPermission);
    }
    if (permission !== 'granted') return;

    if ('serviceWorker' in navigator && navigator.serviceWorker?.ready) {
      const reg = await navigator.serviceWorker.ready.catch(() => null);
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: '/assets/branding/hasiblearn-logo-icon-192.png',
          badge: '/assets/branding/hasiblearn-logo-icon-64.png',
          tag: 'hasiblearn-otp-email-alert',
          renotify: true,
          data: { action: 'open_email' },
        } as NotificationOptions);
        return;
      }
    }

    const notif = new Notification(title, {
      body,
      icon: '/assets/branding/hasiblearn-logo-icon-192.png',
      tag: 'hasiblearn-otp-email-alert',
    });
    notif.onclick = () => {
      try {
        window.focus();
      } catch {}
      notif.close();
      openDeviceEmailApp();
    };
  } catch {}
}
