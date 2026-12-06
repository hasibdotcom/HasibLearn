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
  provider?: string;
  messageId?: string;
  deliveredAt?: string;
}

export interface OtpHeadsUpNotificationItem {
  id: string;
  channel: 'email' | 'phone';
  purpose: OtpNotificationPurpose;
  title: string;
  senderName: string;
  senderAddress: string;
  recipient: string;
  recipientMasked: string;
  previewText: string;
  subject: string;
  referenceId: string;
  sentTimeLabel: string;
  providerLabel: string;
  createdAt: number;
  count: number;
}

type Listener = (items: OtpHeadsUpNotificationItem[]) => void;

const maskRecipientForDisplay = (raw: string): string => {
  const clean = (raw || '').trim();
  if (!clean) return '';
  if (clean.includes('@')) {
    const [local, domain] = clean.split('@');
    if (!local) return clean;
    if (local.length <= 2) return `${local[0]}***@${domain}`;
    return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`;
  }
  if (clean.length >= 7) {
    return `${clean.slice(0, 3)}****${clean.slice(-3)}`;
  }
  return clean;
};

const getPurposeLabelBn = (purpose: OtpNotificationPurpose): string => {
  switch (purpose) {
    case 'login':
      return 'লগইন ভেরিফিকেশন';
    case 'signup':
      return 'সাইন আপ ভেরিফিকেশন';
    case 'forgot_password':
      return 'পাসওয়ার্ড রিসেট';
    case 'recovery':
      return 'রোল পুনরুদ্ধার';
    case 'phone_change':
      return 'ফোন পরিবর্তন';
    case 'email_verify':
      return 'ইমেইল ভেরিফিকেশন';
    default:
      return 'নিরাপত্তা যাচাই';
  }
};

const formatProviderLabel = (provider?: string): string => {
  if (!provider) return 'ইমেইল সার্ভার';
  if (provider.includes('brevo')) return 'HasibLearn Secure Mail';
  if (provider.includes('smtp')) return 'SMTP Mail Server';
  if (provider.includes('resend')) return 'HasibLearn Mail Relay';
  if (provider.includes('sendgrid')) return 'HasibLearn Cloud Mail';
  return 'ইমেইল সার্ভার';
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
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(659.25, now); // E5
      osc1.frequency.exponentialRampToValueAtTime(880, now + 0.09); // A5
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
      // Ignore audio restriction if user hasn't interacted or muted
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
    const recipientMasked = emailDelivery?.recipientMasked || maskRecipientForDisplay(recipient);
    const purposeBn = getPurposeLabelBn(purpose);
    const refTag = emailDelivery?.referenceId ? ` (#${emailDelivery.referenceId})` : '';
    const isEmail = channel === 'email';

    this.totalCount += 1;

    const item: OtpHeadsUpNotificationItem = {
      id: `otp_notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      channel,
      purpose,
      title: isEmail ? 'ই-মেইল ওটিপি এসেছে' : 'এসএমএস ওটিপি পাঠানো হয়েছে',
      senderName: emailDelivery?.senderName || 'HasibLearn',
      senderAddress: isEmail
        ? emailDelivery?.senderEmail || 'hasiblearnsupport@gmail.com'
        : 'HasibLearn SMS',
      recipient: recipient || recipientMasked,
      recipientMasked,
      previewText: isEmail
        ? `আপনার ${recipientMasked} ইমেইলে ৬ সংখ্যার ${purposeBn} ওটিপি কোড এসেছে${refTag}। অনুগ্রহ করে ইনবক্স দেখুন।`
        : `আপনার ${recipientMasked} নম্বরে ৬ সংখ্যার ${purposeBn} ওটিপি কোড পাঠানো হয়েছে।`,
      subject:
        emailDelivery?.subject ||
        (isEmail ? `HasibLearn — ${purposeBn} ওটিপি কোড` : `HasibLearn — ${purposeBn} SMS`),
      referenceId: emailDelivery?.referenceId || '',
      sentTimeLabel: emailDelivery?.sentTimeDhaka || 'এখনই',
      providerLabel: isEmail ? formatProviderLabel(emailDelivery?.provider) : 'SMS Gateway',
      createdAt: Date.now(),
      count: this.totalCount,
    };

    // Keep latest 3 heads-up notification cards stacked cleanly (matches Android shade style)
    this.items = [item, ...this.items].slice(0, 3);
    this.emit();
    this.playSubtleChime();

    // Optional browser notification if already permitted (never prompts unsolicited)
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      window.Notification.permission === 'granted'
    ) {
      try {
        new window.Notification(item.title, {
          body: item.previewText,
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
