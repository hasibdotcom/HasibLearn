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

const getExactEmailHeading = (purpose: OtpNotificationPurpose): string => {
  if (purpose === 'forgot_password') return 'পাসওয়ার্ড রিসেট ওটিপি কোড';
  if (purpose === 'login') return 'লগইন ভেরিফিকেশন ওটিপি কোড';
  return 'অ্যাকাউন্ট ভেরিফিকেশন ওটিপি কোড';
};

const getExactEmailSubtitle = (purpose: OtpNotificationPurpose): string => {
  if (purpose === 'forgot_password') {
    return 'পাসওয়ার্ড পরিবর্তনের জন্য নিচের ৬ সংখ্যার ওটিপি কোডটি ব্যবহার করুন:';
  }
  if (purpose === 'login') {
    return 'নিরাপদ লগইনের জন্য নিচের ৬ সংখ্যার ওটিপি কোডটি ব্যবহার করুন:';
  }
  return 'অ্যাকাউন্ট ভেরিফাই করতে নিচের ৬ সংখ্যার ওটিপি কোডটি ব্যবহার করুন:';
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
    return 'এখনই';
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

  public pushOtpArrival(params: {
    channel: 'email' | 'phone';
    purpose: OtpNotificationPurpose;
    recipient: string;
    emailDelivery?: EmailOtpDeliveryMeta | null;
    serverMessage?: string;
  }): void {
    const { channel, purpose, recipient, emailDelivery } = params;
    const isEmail = channel === 'email';

    this.totalCount += 1;

    const headingText = isEmail
      ? emailDelivery?.headingText || getExactEmailHeading(purpose)
      : '৬ সংখ্যার ভেরিফিকেশন ওটিপি (OTP) কোড';

    const subtitleText = isEmail
      ? emailDelivery?.subtitleText || getExactEmailSubtitle(purpose)
      : 'মেয়াদ ৫ মিনিট। এটি কারো সাথে শেয়ার করবেন না।';

    const sentTimeDhaka = emailDelivery?.sentTimeDhaka || formatDhakaTimeNow();
    const referenceId = emailDelivery?.referenceId || '';
    const expiryText = emailDelivery?.expiryText || '৫ মিনিট';

    const item: OtpHeadsUpNotificationItem = {
      id: `otp_notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      channel,
      purpose,
      recipientEmail: isEmail ? (recipient || '').trim() : '',
      headingText,
      subtitleText,
      sentTimeDhaka,
      referenceId,
      expiryText,
      securityNoticeText:
        'নিরাপত্তা বার্তা: এই ওটিপি কোডটি কাউকে জানাবেন না। আপনি অনুরোধ না করলে দ্রুত পাসওয়ার্ড পরিবর্তন করুন।',
      footerText: `© ${new Date().getFullYear()} Hasib Learn · বাংলাদেশের আধুনিক শিক্ষা প্ল্যাটফর্ম`,
      createdAt: Date.now(),
      count: this.totalCount,
    };

    this.items = [item, ...this.items].slice(0, 3);
    this.emit();
    this.playSubtleChime();

    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      window.Notification.permission === 'granted'
    ) {
      try {
        new window.Notification(item.headingText, {
          body: item.subtitleText,
          icon: '/assets/branding/hasiblearn-logo-icon-64.png',
          tag: `hasiblearn-otp-${purpose}`,
        });
      } catch {}
    }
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
