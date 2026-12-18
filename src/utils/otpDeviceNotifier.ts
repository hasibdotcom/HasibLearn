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
  inboxLabel: string;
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

export function resolveEmailInboxTarget(rawEmail?: string): { url: string; label: string } {
  const clean = String(rawEmail || '').trim().toLowerCase();
  const domain = clean.includes('@') ? clean.split('@')[1] : '';

  if (domain.includes('outlook') || domain.includes('hotmail') || domain.includes('live.com') || domain.includes('msn.com')) {
    return { url: 'https://outlook.live.com/mail/0/inbox', label: 'Outlook ইনবক্স' };
  }
  if (domain.includes('yahoo') || domain.includes('ymail')) {
    return { url: 'https://mail.yahoo.com/', label: 'Yahoo ইনবক্স' };
  }
  if (domain.includes('icloud') || domain.includes('me.com') || domain.includes('mac.com')) {
    return { url: 'https://www.icloud.com/mail/', label: 'iCloud মেইল' };
  }
  if (domain.includes('proton')) {
    return { url: 'https://mail.proton.me/u/0/inbox', label: 'Proton ইনবক্স' };
  }
  // Gmail App Links on Android open Gmail app inbox directly, and web browsers open Gmail inbox
  return { url: 'https://mail.google.com/mail/u/0/#inbox', label: 'Gmail ইনবক্স' };
}

export function openDeviceEmailApp(rawEmail?: string): void {
  if (typeof window === 'undefined') return;

  try {
    const bridge = (window as any).HasibSystemBar;
    if (bridge && typeof bridge.openEmailApp === 'function') {
      bridge.openEmailApp();
      return;
    }
  } catch {}

  const { url } = resolveEmailInboxTarget(rawEmail);

  try {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch {
    try {
      window.location.href = url;
    } catch {}
  }
}

/**
 * Triggers a floating heads-up alert and OS notification when an OTP email is dispatched.
 * For account security, the 6-digit OTP code itself is NEVER returned to the web client;
 * instead, the email Subject begins directly with the 6-digit code so the phone's own
 * Gmail/Email notification displays the OTP directly on screen where that email is logged in.
 */
export async function notifyDeviceEmailOtpDispatched(params: {
  emailOrMasked: string;
  purpose: OtpEmailDispatchPurpose;
}): Promise<void> {
  if (typeof window === 'undefined') return;

  const maskedEmail = maskEmailForAlert(params.emailOrMasked);
  const { url: inboxUrl, label: inboxLabel } = resolveEmailInboxTarget(params.emailOrMasked);
  const title = 'Hasib Learn • ওটিপি ইমেইল পাঠানো হয়েছে';
  const body = maskedEmail
    ? `${maskedEmail}-এর ইনবক্সে ৬ সংখ্যার ওটিপি পাঠানো হয়েছে। ফোনের ইমেইল নোটিফিকেশনে কোডটি সরাসরি দেখা যাবে — ইনবক্স খুলতে ট্যাপ করুন।`
    : 'আপনার ইমেইলে ৬ সংখ্যার ওটিপি পাঠানো হয়েছে। ইনবক্স খুলতে ট্যাপ করুন।';

  // 1. Floating top heads-up screen banner inside active app window
  try {
    window.dispatchEvent(
      new CustomEvent<OtpEmailDispatchDetail>(OTP_EMAIL_DISPATCH_EVENT, {
        detail: {
          maskedEmail,
          inboxUrl,
          inboxLabel,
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

  // 3. Web / PWA OS Screen Notification (tap opens real Email Inbox)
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
          data: { action: 'open_email', inboxUrl },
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
      openDeviceEmailApp(params.emailOrMasked);
    };
  } catch {}
}
