export type OtpNotificationPurpose =
  | 'login'
  | 'signup'
  | 'forgot_password'
  | 'recovery'
  | 'phone_change'
  | 'email_verify';

export interface EmailOtpDeliveryMeta {
  channel?: 'email';
  purpose?: string;
  recipientMasked?: string;
  senderName?: string;
  senderEmail?: string;
  subject?: string;
  referenceId?: string;
  sentTimeDhaka?: string;
  headingText?: string;
  subtitleText?: string;
  expiryText?: string;
  provider?: string;
  messageId?: string;
  deliveredAt?: string;
}

export interface OtpHeadsUpNotificationItem {
  id: string;
  channel: 'email' | 'phone';
  purpose: OtpNotificationPurpose;
  recipientEmail: string;
  recipientMasked: string;
  headingText: string;
  subtitleText: string;
  sentTimeDhaka: string;
  referenceId: string;
  expiryText: string;
  securityNoticeText: string;
  footerText: string;
  createdAt: number;
  count: number;
}

type Listener = (items: OtpHeadsUpNotificationItem[]) => void;

export const maskRecipientForDisplay = (recipient: string): string => {
  const clean = (recipient || '').trim();
  if (!clean) return 'your inbox';
  if (clean.includes('@')) {
    const [local, domain] = clean.split('@');
    if (!local || !domain) return clean;
    if (local.length <= 2) return `${local[0]}***@${domain}`;
    return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`;
  }
  if (clean.length >= 8) {
    return `${clean.slice(0, 3)}****${clean.slice(-4)}`;
  }
  return clean;
};

const getEnglishHeading = (
  channel: 'email' | 'phone',
  purpose: OtpNotificationPurpose
): string => {
  if (channel === 'phone') {
    return '6-Digit SMS OTP Sent';
  }
  if (purpose === 'forgot_password') return 'Password Reset OTP Sent to Email';
  if (purpose === 'login') return 'Login OTP Sent to Your Email';
  return 'Verification OTP Sent to Your Email';
};

const getEnglishSubtitle = (
  channel: 'email' | 'phone',
  purpose: OtpNotificationPurpose,
  maskedRecipient: string
): string => {
  if (channel === 'phone') {
    return `We sent a 6-digit verification code to ${maskedRecipient}. Check your SMS inbox.`;
  }
  if (purpose === 'forgot_password') {
    return `We sent a 6-digit reset code to ${maskedRecipient}. Check your Inbox or Spam folder.`;
  }
  if (purpose === 'login') {
    return `A 6-digit sign-in code arrived at ${maskedRecipient}. Check your Inbox or Spam folder.`;
  }
  return `A 6-digit verification code was sent to ${maskedRecipient}. Check your Inbox or Spam folder.`;
};

const formatDhakaTimeNow = (): string => {
  try {
    return new Date().toLocaleTimeString('en-US', {
      timeZone: 'Asia/Dhaka',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return 'Just now';
  }
};

export const getSafeInboxHref = (channel: 'email' | 'phone', recipientEmail: string): string => {
  if (channel === 'phone') {
    return 'sms:';
  }
  const clean = (recipientEmail || '').trim().toLowerCase();
  const domain = clean.includes('@') ? clean.split('@')[1] || '' : '';

  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    return 'https://mail.google.com/mail/u/0/#inbox';
  }
  if (
    domain === 'outlook.com' ||
    domain === 'hotmail.com' ||
    domain === 'live.com' ||
    domain === 'msn.com'
  ) {
    return 'https://outlook.live.com/mail/0/inbox';
  }
  if (domain === 'yahoo.com' || domain === 'ymail.com') {
    return 'https://mail.yahoo.com/';
  }
  return 'https://mail.google.com/';
};

class OtpHeadsUpService {
  private items: OtpHeadsUpNotificationItem[] = [];
  private listeners: Listener[] = [];
  private totalCount = 0;

  public subscribe(listener: Listener): () => void {
    this.listeners.push(listener);
    listener([...this.items]);
    return () => {
      this.listeners = this.listeners.filter((cb) => cb !== listener);
    };
  }

  private emit() {
    const snapshot = [...this.items];
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  /**
   * Must be triggered on a user gesture (submit button click) so mobile/desktop browsers
   * allow showing real system-tray OTP notifications when emails arrive.
   */
  public async requestNotificationPermissionSafely(): Promise<NotificationPermission | 'unsupported'> {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    try {
      if (window.Notification.permission === 'granted' || window.Notification.permission === 'denied') {
        return window.Notification.permission;
      }
      return await window.Notification.requestPermission();
    } catch {
      return window.Notification?.permission || 'default';
    }
  }

  private playSubtleChime() {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(659.25, now);
      osc1.frequency.exponentialRampToValueAtTime(880, now + 0.09);
      gain1.gain.setValueAtTime(0.001, now);
      gain1.gain.exponentialRampToValueAtTime(0.045, now + 0.02);
      gain1.gain.exponentialRampToValueAtTime(0.0008, now + 0.22);

      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.24);
      window.setTimeout(() => {
        ctx.close().catch(() => {});
      }, 350);
    } catch {
      // Ignore audio restriction if muted
    }
  }

  private triggerMobileHaptics() {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate([90, 45, 90]);
      } catch {}
    }
  }

  private async showOsLevelNotification(item: OtpHeadsUpNotificationItem): Promise<void> {
    if (typeof window === 'undefined') return;

    const inboxUrl = getSafeInboxHref(item.channel, item.recipientEmail);

    // Optional native Android WebView notification bridge if available
    try {
      const bridge = (window as unknown as {
        HasibSystemBar?: {
          showNotification?: (title: string, body: string, tag?: string) => void;
        };
      }).HasibSystemBar;
      if (typeof bridge?.showNotification === 'function') {
        bridge.showNotification(item.headingText, item.subtitleText, `hasiblearn-otp-${item.purpose}`);
      }
    } catch {}

    if (!('Notification' in window) || window.Notification.permission !== 'granted') {
      return;
    }

    const title = `Hasib Learn · ${item.headingText}`;
    const options: NotificationOptions & { vibrate?: number[] } = {
      body: item.subtitleText,
      icon: '/assets/branding/hasiblearn-logo-icon-192.png',
      badge: '/assets/branding/hasiblearn-logo-icon-64.png',
      tag: `hasiblearn-otp-${item.purpose}`,
      vibrate: [100, 50, 100],
      data: { inboxUrl },
    };

    try {
      if ('serviceWorker' in navigator && navigator.serviceWorker.ready) {
        const reg = await Promise.race([
          navigator.serviceWorker.ready,
          new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 900)),
        ]);
        if (reg && typeof reg.showNotification === 'function') {
          await reg.showNotification(title, options);
          return;
        }
      }
    } catch {
      // Fall through to standard Notification constructor
    }

    try {
      new window.Notification(title, options);
    } catch {
      // Ignore environments where window.Notification constructor is disallowed
    }
  }

  public pushOtpArrival(params: {
    channel: 'email' | 'phone';
    purpose: OtpNotificationPurpose;
    recipient: string;
    emailDelivery?: EmailOtpDeliveryMeta | null;
    serverMessage?: string;
  }): void {
    const { channel, purpose, recipient, emailDelivery } = params;
    const isEmail = channel === 'email';
    const maskedRecipient =
      emailDelivery?.recipientMasked || maskRecipientForDisplay(recipient);

    this.totalCount += 1;

    const headingText = getEnglishHeading(channel, purpose);
    const subtitleText = getEnglishSubtitle(channel, purpose, maskedRecipient);
    const sentTimeDhaka = emailDelivery?.sentTimeDhaka || formatDhakaTimeNow();
    const referenceId = emailDelivery?.referenceId || '';
    const expiryText = '5 min';

    const item: OtpHeadsUpNotificationItem = {
      id: `otp_notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      channel,
      purpose,
      recipientEmail: isEmail ? (recipient || '').trim() : '',
      recipientMasked: maskedRecipient,
      headingText,
      subtitleText,
      sentTimeDhaka,
      referenceId,
      expiryText,
      securityNoticeText: 'Never share this 6-digit verification code with anyone.',
      footerText: `Hasib Learn · Valid for ${expiryText}`,
      createdAt: Date.now(),
      count: this.totalCount,
    };

    this.items = [item, ...this.items].slice(0, 2);
    this.emit();
    this.playSubtleChime();
    this.triggerMobileHaptics();
    void this.showOsLevelNotification(item);
  }

  public dismiss(id: string): void {
    const next = this.items.filter((item) => item.id !== id);
    if (next.length !== this.items.length) {
      this.items = next;
      if (next.length === 0) {
        this.totalCount = 0;
      }
      this.emit();
    }
  }

  public dismissAll(): void {
    if (this.items.length === 0) return;
    this.items = [];
    this.totalCount = 0;
    this.emit();
  }
}

export const otpHeadsUpService = new OtpHeadsUpService();
