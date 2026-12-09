export type OtpNotificationPurpose =
  | 'login'
  | 'signup'
  | 'forgot_password'
  | 'recovery'
  | 'phone_change'
  | 'email_verify';

export type OsNotificationStatus =
  | 'native_granted'
  | 'native_prompt'
  | 'granted'
  | 'default'
  | 'denied'
  | 'iframe_blocked'
  | 'unsupported';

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

interface NativeSystemBarBridge {
  requestNotificationPermission?: () => void;
  areNotificationsEnabled?: () => boolean;
  showNotification?: (title: string, body: string, tag?: string) => void;
  showNotificationWithAction?: (
    title: string,
    body: string,
    tag?: string,
    actionLabel?: string,
    inboxUrl?: string
  ) => void;
  openEmailApp?: () => void;
  openSmsApp?: () => void;
}

type Listener = (items: OtpHeadsUpNotificationItem[]) => void;
type StatusListener = (status: OsNotificationStatus) => void;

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
    return `We sent a 6-digit code to ${maskedRecipient}. Check your SMS notification or tap Open Messages.`;
  }
  if (purpose === 'forgot_password') {
    return `A 6-digit reset code arrived at ${maskedRecipient}. View it in your Email app notification or tap Open Email App.`;
  }
  if (purpose === 'login') {
    return `A 6-digit sign-in code arrived at ${maskedRecipient}. View it in your Email app notification or tap Open Email App.`;
  }
  return `A 6-digit verification code was sent to ${maskedRecipient}. View it in your Email app notification or tap Open Email App.`;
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

export const getNativeInboxLaunchHref = (
  channel: 'email' | 'phone',
  recipientEmail: string
): string => {
  if (channel === 'phone') {
    return 'sms:';
  }

  const webFallback = getSafeInboxHref(channel, recipientEmail);
  if (typeof navigator === 'undefined') return webFallback;

  const ua = navigator.userAgent || '';
  if (/android/i.test(ua)) {
    const clean = (recipientEmail || '').trim().toLowerCase();
    const domain = clean.includes('@') ? clean.split('@')[1] || '' : '';

    // Directly open Android's native Email app (Gmail or default Mail client), never Chrome webmail
    if (domain === 'gmail.com' || domain === 'googlemail.com') {
      return `intent:#Intent;package=com.google.android.gm;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;S.browser_fallback_url=${encodeURIComponent(
        webFallback
      )};end`;
    }

    return `intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.APP_EMAIL;S.browser_fallback_url=${encodeURIComponent(
      webFallback
    )};end`;
  }

  if (/iphone|ipad|ipod/i.test(ua)) {
    const clean = (recipientEmail || '').trim().toLowerCase();
    const domain = clean.includes('@') ? clean.split('@')[1] || '' : '';
    if (domain === 'gmail.com' || domain === 'googlemail.com') {
      return 'googlegmail://';
    }
    return 'message://';
  }

  return webFallback;
};

class OtpHeadsUpService {
  private items: OtpHeadsUpNotificationItem[] = [];
  private listeners: Listener[] = [];
  private statusListeners: StatusListener[] = [];
  private totalCount = 0;
  private lastOsItem: OtpHeadsUpNotificationItem | null = null;
  private focusSyncBound = false;
  private swInboxBound = false;

  constructor() {
    this.bindServiceWorkerInboxListener();
  }

  private getNativeBridge(): NativeSystemBarBridge | null {
    if (typeof window === 'undefined') return null;
    const bridge = (window as unknown as { HasibSystemBar?: NativeSystemBarBridge }).HasibSystemBar;
    if (
      bridge &&
      (typeof bridge.showNotificationWithAction === 'function' ||
        typeof bridge.showNotification === 'function' ||
        typeof bridge.areNotificationsEnabled === 'function' ||
        typeof bridge.openEmailApp === 'function')
    ) {
      return bridge;
    }
    return null;
  }

  private bindServiceWorkerInboxListener(): void {
    if (this.swInboxBound || typeof window === 'undefined') return;
    this.swInboxBound = true;

    try {
      if ('serviceWorker' in navigator && typeof navigator.serviceWorker.addEventListener === 'function') {
        navigator.serviceWorker.addEventListener('message', (event: MessageEvent) => {
          const msg = event.data;
          if (!msg || msg.type !== 'OPEN_NATIVE_INBOX') return;
          const channel: 'email' | 'phone' = msg.channel === 'phone' ? 'phone' : 'email';
          const recipientEmail = typeof msg.recipientEmail === 'string' ? msg.recipientEmail : '';
          if (this.items.length === 0 && this.lastOsItem) {
            this.items = [{ ...this.lastOsItem, createdAt: Date.now() }];
            this.emit();
          }
          this.launchNativeInbox(channel, recipientEmail);
        });
      }
    } catch {}

    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('openInbox') === '1') {
        const channelParam = params.get('channel') === 'phone' ? 'phone' : 'email';
        const targetParam = params.get('target') || '';
        window.setTimeout(() => {
          this.launchNativeInbox(channelParam, targetParam);
        }, 120);
      }
    } catch {}
  }

  public launchNativeInbox(channel: 'email' | 'phone', recipientEmail: string): boolean {
    if (typeof window === 'undefined') return false;

    const bridge = this.getNativeBridge();
    if (channel === 'email' && typeof bridge?.openEmailApp === 'function') {
      try {
        bridge.openEmailApp();
        return true;
      } catch {}
    }
    if (channel === 'phone' && typeof bridge?.openSmsApp === 'function') {
      try {
        bridge.openSmsApp();
        return true;
      } catch {}
    }

    const nativeHref = getNativeInboxLaunchHref(channel, recipientEmail);
    if (!nativeHref.startsWith('http://') && !nativeHref.startsWith('https://')) {
      try {
        window.location.assign(nativeHref);
        return true;
      } catch {}
    }

    return false;
  }

  private isEmbeddedIframe(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  }

  private bindFocusStatusSync(): void {
    if (this.focusSyncBound || typeof window === 'undefined') return;
    this.focusSyncBound = true;
    window.addEventListener('focus', () => {
      const next = this.getOsNotificationStatus();
      this.emitStatus(next);
      if ((next === 'native_granted' || next === 'granted') && this.lastOsItem) {
        void this.showOsLevelNotification(this.lastOsItem);
      }
    });
  }

  public getOsNotificationStatus(): OsNotificationStatus {
    if (typeof window === 'undefined') return 'unsupported';

    const bridge = this.getNativeBridge();
    if (bridge) {
      try {
        if (typeof bridge.areNotificationsEnabled === 'function') {
          return bridge.areNotificationsEnabled() ? 'native_granted' : 'native_prompt';
        }
        return 'native_granted';
      } catch {
        return 'native_prompt';
      }
    }

    if (!('Notification' in window)) {
      return 'unsupported';
    }

    const perm = window.Notification.permission;
    if (perm === 'granted') {
      return 'granted';
    }

    if (this.isEmbeddedIframe()) {
      return 'iframe_blocked';
    }

    return perm;
  }

  public subscribe(listener: Listener): () => void {
    this.bindServiceWorkerInboxListener();
    this.listeners.push(listener);
    listener([...this.items]);
    return () => {
      this.listeners = this.listeners.filter((cb) => cb !== listener);
    };
  }

  public subscribeStatus(listener: StatusListener): () => void {
    this.bindFocusStatusSync();
    this.statusListeners.push(listener);
    listener(this.getOsNotificationStatus());
    return () => {
      this.statusListeners = this.statusListeners.filter((cb) => cb !== listener);
    };
  }

  private emit() {
    const snapshot = [...this.items];
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  private emitStatus(status?: OsNotificationStatus) {
    const current = status || this.getOsNotificationStatus();
    for (const listener of this.statusListeners) {
      listener(current);
    }
  }

  /**
   * Must be triggered on a user gesture (submit / resend click) so mobile/desktop browsers
   * and Android 13+ native shell grant permission to show outside-the-app OS notifications.
   */
  public async requestNotificationPermissionSafely(): Promise<OsNotificationStatus> {
    if (typeof window === 'undefined') return 'unsupported';
    this.bindFocusStatusSync();
    this.bindServiceWorkerInboxListener();

    const bridge = this.getNativeBridge();
    if (bridge) {
      try {
        if (typeof bridge.requestNotificationPermission === 'function') {
          bridge.requestNotificationPermission();
        }
        await new Promise<void>((resolve) => window.setTimeout(resolve, 260));
      } catch {}
      const nativeStatus = this.getOsNotificationStatus();
      this.emitStatus(nativeStatus);
      return nativeStatus;
    }

    if (!('Notification' in window)) {
      this.emitStatus('unsupported');
      return 'unsupported';
    }

    if (window.Notification.permission === 'granted') {
      this.emitStatus('granted');
      return 'granted';
    }

    if (window.Notification.permission === 'denied') {
      this.emitStatus('denied');
      return 'denied';
    }

    const insideIframe = this.isEmbeddedIframe();
    try {
      const timeoutMs = insideIframe ? 1200 : 4000;
      const result = await Promise.race([
        window.Notification.requestPermission(),
        new Promise<NotificationPermission>((resolve) =>
          window.setTimeout(() => resolve(window.Notification.permission), timeoutMs)
        ),
      ]);

      const nextStatus: OsNotificationStatus =
        result === 'granted' ? 'granted' : insideIframe ? 'iframe_blocked' : result;
      this.emitStatus(nextStatus);

      if (nextStatus === 'granted' && this.lastOsItem) {
        void this.showOsLevelNotification(this.lastOsItem);
      }
      return nextStatus;
    } catch {
      const fallbackStatus: OsNotificationStatus = insideIframe
        ? 'iframe_blocked'
        : window.Notification?.permission || 'default';
      this.emitStatus(fallbackStatus);
      return fallbackStatus;
    }
  }

  public retriggerOsNotification(): void {
    if (this.lastOsItem) {
      void this.showOsLevelNotification(this.lastOsItem);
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

  private async getOrRegisterServiceWorker(): Promise<ServiceWorkerRegistration | null> {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return null;
    }

    try {
      let existing = await navigator.serviceWorker.getRegistration('/');
      if (!existing && typeof navigator.serviceWorker.register === 'function') {
        existing = await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
          updateViaCache: 'none',
        });
      }

      const readyReg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<ServiceWorkerRegistration | null>((resolve) =>
          window.setTimeout(() => resolve(existing || null), 1800)
        ),
      ]);

      return readyReg || existing || null;
    } catch {
      return null;
    }
  }

  private async showOsLevelNotification(item: OtpHeadsUpNotificationItem): Promise<void> {
    if (typeof window === 'undefined') return;

    this.lastOsItem = item;
    const inboxUrl = getSafeInboxHref(item.channel, item.recipientEmail);
    const nativeAppUrl = getNativeInboxLaunchHref(item.channel, item.recipientEmail);
    const actionLabel = item.channel === 'email' ? 'Open Email App' : 'Open Messages';
    const tag = `hasiblearn-otp-${item.purpose}`;

    // 1. Native Android APK Notification Channel (Appears outside app in phone notification shade & lockscreen)
    const bridge = this.getNativeBridge();
    if (bridge) {
      try {
        if (typeof bridge.showNotificationWithAction === 'function') {
          bridge.showNotificationWithAction(
            item.headingText,
            item.subtitleText,
            tag,
            actionLabel,
            inboxUrl
          );
          this.emitStatus();
          return;
        }
        if (typeof bridge.showNotification === 'function') {
          bridge.showNotification(item.headingText, item.subtitleText, tag);
          this.emitStatus();
          return;
        }
      } catch {}
    }

    // 2. Web / Mobile Chrome / PWA / Desktop OS Notification Drawer
    if (!('Notification' in window) || window.Notification.permission !== 'granted') {
      this.emitStatus();
      return;
    }

    const title = `Hasib Learn · ${item.headingText}`;
    const baseOptions: NotificationOptions & {
      vibrate?: number[];
      renotify?: boolean;
      actions?: Array<{ action: string; title: string }>;
    } = {
      body: item.subtitleText,
      icon: '/assets/branding/hasiblearn-logo-icon-192.png',
      badge: '/assets/branding/hasiblearn-logo-icon-64.png',
      tag,
      renotify: true,
      silent: false,
      vibrate: [120, 60, 120],
      data: {
        inboxUrl,
        nativeAppUrl,
        channel: item.channel,
        recipientEmail: item.recipientEmail,
      },
    };

    try {
      const reg = await this.getOrRegisterServiceWorker();
      if (reg && typeof reg.showNotification === 'function') {
        try {
          await reg.showNotification(title, {
            ...baseOptions,
            actions: [{ action: 'open-inbox', title: actionLabel }],
          } as NotificationOptions);
          this.emitStatus('granted');
          return;
        } catch {
          try {
            await reg.showNotification(title, baseOptions as NotificationOptions);
            this.emitStatus('granted');
            return;
          } catch {
            if (reg.active && typeof reg.active.postMessage === 'function') {
              reg.active.postMessage({
                type: 'SHOW_OTP_NOTIFICATION',
                title,
                options: baseOptions,
              });
              this.emitStatus('granted');
              return;
            }
          }
        }
      }
    } catch {
      // Fall through to standard Notification constructor
    }

    try {
      const notif = new window.Notification(title, baseOptions);
      notif.onclick = () => {
        try {
          window.focus();
          this.launchNativeInbox(item.channel, item.recipientEmail);
          notif.close();
        } catch {}
      };
      this.emitStatus('granted');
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
    this.emitStatus();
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
