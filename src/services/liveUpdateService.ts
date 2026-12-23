/**
 * HasibLearn — Automatic Live App Update & Real-Time Sync Service
 * 
 * Features:
 * 1. Zero-delay Over-The-Air (OTA) Live Content & CMS Sync via Server-Sent Events (SSE)
 * 2. Real-time Admin Notice broadcast directly to all active Android & Web apps
 * 3. Native App Version Management (Google Play / Official APK Update, Force vs Optional)
 * 4. Offline resilience with localStorage caching and seamless auto-reconnect
 * 5. Explains clearly to students: Content & CMS update live over the air without APK downloads
 */

import { safeApiFetch, getApiUrl } from './apiConfig';
import { cmsService } from './cmsService';
import { hasAnyActiveDraftOrInput } from '../utils/draftStorage';
import {
  markSystemNotificationShown,
  showSystemNotification,
} from './systemNotificationService';

export interface LiveAppNotice {
  id: string;
  titleBn: string;
  messageBn: string;
  priority: 'urgent' | 'normal' | 'info';
  targetGroup: 'all' | 'students';
  actionUrl?: string;
  bannerUrl?: string;
  createdAt: string;
  updatedAt: string;
  expiresAt?: string;
  active: boolean;
  publishedBy: string;
}

export interface AppVersionConfig {
  currentNativeVersion: string;
  latestNativeVersion: string;
  minRequiredVersion: string;
  forceUpdate: boolean;
  updateUrl: string;
  releaseNotesBn: string;
  lastUpdatedAt: string;
  contentSyncActive: boolean;
}

const STORAGE_NOTICES_KEY = 'hasiblearn_live_notices_cache';
const STORAGE_DISMISSED_NOTICES_KEY = 'hasiblearn_dismissed_notices';
const STORAGE_VERSION_CONFIG_KEY = 'hasiblearn_app_version_config';
const STORAGE_CONTENT_VERSION_KEY = 'hasiblearn_content_version';
const STORAGE_LAST_EVENT_ID_KEY = 'hasiblearn_live_last_event_id';
const STORAGE_LAST_REVISION_KEY = 'hasiblearn_live_last_revision';
const SESSION_RELOADED_WEB_BUILD_KEY = 'hasiblearn_reloaded_web_build';
const SESSION_LAST_WEB_RELOAD_AT_KEY = 'hasiblearn_last_web_reload_at';

class LiveUpdateService {
  private notices: LiveAppNotice[] = [];
  private dismissedNoticeIds: Set<string> = new Set();
  private versionConfig: AppVersionConfig = {
    currentNativeVersion: '1.2.0',
    latestNativeVersion: '1.2.0',
    minRequiredVersion: '1.0.0',
    forceUpdate: false,
    updateUrl: 'https://play.google.com/store/apps/details?id=com.hasiblearn.app',
    releaseNotesBn: 'অ্যাপের সকল কোর্স, পরীক্ষা এবং লাইভ ক্লাস স্বয়ংক্রিয়ভাবে আপডেট হচ্ছে।',
    lastUpdatedAt: new Date().toISOString(),
    contentSyncActive: true,
  };
  private contentVersion: string = 'v_initial';
  private loadedWebBuildId: string = '';
  private latestServerWebBuildId: string = '';
  private latestServerEntryAsset: string = '';
  private pendingWebUpdate: boolean = false;
  private isReloadingForWebBuild: boolean = false;
  private lastEventId: string = '';
  private lastRevision: number = 0;
  private processedEventIds: Set<string> = new Set();
  private eventSource: EventSource | null = null;
  private isConnectedToLiveStream: boolean = false;
  private noticeListeners: Set<(notices: LiveAppNotice[]) => void> = new Set();
  private versionListeners: Set<(version: AppVersionConfig) => void> = new Set();
  private contentUpdateListeners: Set<(event: { type: string; payload?: any }) => void> = new Set();
  private syncTimer: any = null;
  private reconnectTimer: any = null;

  constructor() {
    this.loadFromCache();
    this.setupNetworkListeners();
  }

  private loadFromCache(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        const cachedNotices = localStorage.getItem(STORAGE_NOTICES_KEY);
        if (cachedNotices) {
          const parsed = JSON.parse(cachedNotices);
          if (Array.isArray(parsed)) this.notices = parsed;
        }

        const dismissed = localStorage.getItem(STORAGE_DISMISSED_NOTICES_KEY);
        if (dismissed) {
          const parsed = JSON.parse(dismissed);
          if (Array.isArray(parsed)) this.dismissedNoticeIds = new Set(parsed);
        }

        const cachedVersion = localStorage.getItem(STORAGE_VERSION_CONFIG_KEY);
        if (cachedVersion) {
          this.versionConfig = { ...this.versionConfig, ...JSON.parse(cachedVersion) };
        }

        const cachedContentVer = localStorage.getItem(STORAGE_CONTENT_VERSION_KEY);
        if (cachedContentVer) {
          this.contentVersion = cachedContentVer;
        }

        const cachedLastEventId = localStorage.getItem(STORAGE_LAST_EVENT_ID_KEY);
        if (cachedLastEventId) {
          this.lastEventId = cachedLastEventId;
        }

        const cachedLastRev = localStorage.getItem(STORAGE_LAST_REVISION_KEY);
        if (cachedLastRev && !Number.isNaN(Number(cachedLastRev))) {
          this.lastRevision = Number(cachedLastRev);
        }
      }
    } catch (e) {
      console.warn('[LiveUpdateService] Warning loading from cache:', e);
    }
  }

  private saveSyncCursor(eventId?: string, revision?: number, contentVersion?: string): void {
    try {
      if (eventId) {
        this.lastEventId = eventId;
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(STORAGE_LAST_EVENT_ID_KEY, eventId);
        }
      }
      if (typeof revision === 'number' && revision > this.lastRevision) {
        this.lastRevision = revision;
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(STORAGE_LAST_REVISION_KEY, String(revision));
        }
      }
      if (contentVersion) {
        this.contentVersion = contentVersion;
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(STORAGE_CONTENT_VERSION_KEY, contentVersion);
        }
      }
    } catch {}
  }

  private saveNoticesToCache(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_NOTICES_KEY, JSON.stringify(this.notices));
      }
    } catch {}
  }

  private saveVersionConfigToCache(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_VERSION_CONFIG_KEY, JSON.stringify(this.versionConfig));
      }
    } catch {}
  }

  private setupNetworkListeners(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        console.log('[LiveUpdateService] Internet reconnected. Triggering sync...');
        this.performLiveSync();
        this.connectToEventStream();
      });

      // When mobile app returns from background / tab refocus
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          this.performLiveSync();
        }
      });
    }
  }

  private getRunningEntryAsset(): string {
    if (typeof document === 'undefined' || typeof window === 'undefined') return '';
    try {
      const scripts = Array.from(document.querySelectorAll('script[type="module"][src]'));
      for (const script of scripts) {
        const rawSrc = script.getAttribute('src') || '';
        if (!rawSrc) continue;
        try {
          const parsed = new URL(rawSrc, window.location.origin);
          if (parsed.pathname.startsWith('/assets/index-') && parsed.pathname.endsWith('.js')) {
            return parsed.pathname;
          }
        } catch {
          if (rawSrc.includes('/assets/index-')) return rawSrc;
        }
      }
    } catch {}
    return '';
  }

  private stripLiveQueryParamIfClean(): void {
    if (typeof window === 'undefined' || !window.history?.replaceState) return;
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('_live')) {
        url.searchParams.delete('_live');
        const cleaned = `${url.pathname}${url.search}${url.hash}`;
        window.history.replaceState(null, '', cleaned || '/');
      }
    } catch {}
  }

  private inspectServerWebBuild(webBuildId?: string, entryAsset?: string, autoReload = true): boolean {
    if (typeof window === 'undefined') return false;
    const cleanBuildId = typeof webBuildId === 'string' ? webBuildId.trim() : '';
    const cleanEntryAsset = typeof entryAsset === 'string' ? entryAsset.trim() : '';

    // Never auto-reload during local Vite dev mode
    if (!cleanBuildId || cleanBuildId.startsWith('dev_')) {
      return false;
    }

    const previousStoredBuildId = (() => {
      try {
        return typeof localStorage !== 'undefined' ? localStorage.getItem('hasiblearn_last_web_build_id') || '' : '';
      } catch {
        return '';
      }
    })();

    if (previousStoredBuildId && previousStoredBuildId !== cleanBuildId) {
      cmsService.invalidateAllCaches();
    }
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('hasiblearn_last_web_build_id', cleanBuildId);
      }
    } catch {}

    this.latestServerWebBuildId = cleanBuildId;
    if (cleanEntryAsset) {
      this.latestServerEntryAsset = cleanEntryAsset;
    }

    if (!this.loadedWebBuildId) {
      this.loadedWebBuildId = cleanBuildId;
    }

    const runningEntry = this.getRunningEntryAsset();
    const entryMismatch = Boolean(cleanEntryAsset && runningEntry && cleanEntryAsset !== runningEntry);
    const buildChangedMidSession = Boolean(this.loadedWebBuildId && this.loadedWebBuildId !== cleanBuildId);
    const hasNewBuild = entryMismatch || buildChangedMidSession;

    this.pendingWebUpdate = hasNewBuild;

    if (!hasNewBuild) {
      this.stripLiveQueryParamIfClean();
      return false;
    }

    if (autoReload && !this.isReloadingForWebBuild) {
      if (hasAnyActiveDraftOrInput()) {
        // Defer full-page reload while user is actively typing or holding drafts/OTP input
        return false;
      }
      void this.applyLatestWebBuild(cleanBuildId);
    }

    return true;
  }

  public async applyLatestWebBuild(targetBuildId?: string): Promise<boolean> {
    if (typeof window === 'undefined') return false;
    if (this.isReloadingForWebBuild) return false;

    const buildId = (targetBuildId || this.latestServerWebBuildId || String(Date.now())).trim();
    try {
      const lastBuild = sessionStorage.getItem(SESSION_RELOADED_WEB_BUILD_KEY) || '';
      const lastAt = Number(sessionStorage.getItem(SESSION_LAST_WEB_RELOAD_AT_KEY) || '0');
      if (lastBuild === buildId && Date.now() - lastAt < 45000) {
        return false;
      }
      sessionStorage.setItem(SESSION_RELOADED_WEB_BUILD_KEY, buildId);
      sessionStorage.setItem(SESSION_LAST_WEB_RELOAD_AT_KEY, String(Date.now()));
    } catch {}

    this.isReloadingForWebBuild = true;

    try {
      if (typeof caches !== 'undefined' && typeof caches.keys === 'function') {
        const cacheKeys = await caches.keys();
        await Promise.all(cacheKeys.map((key) => caches.delete(key).catch(() => false)));
      }
    } catch {}

    let nextUrl = window.location.href;
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('_live', buildId);
      nextUrl = url.toString();
    } catch {}

    try {
      const nativeBridge = (window as any)?.HasibSystemBar;
      if (nativeBridge && typeof nativeBridge.clearWebCache === 'function') {
        nativeBridge.clearWebCache(nextUrl);
        return true;
      }
    } catch {}

    window.location.replace(nextUrl);
    return true;
  }

  /**
   * Initialize live sync and real-time streaming
   */
  public startLiveSync(): void {
    // 1. Immediate cold-start sync
    this.performLiveSync();

    // 2. Connect to real-time SSE stream for instant push
    this.connectToEventStream();

    // 3. Periodic fallback polling every 90s in case SSE is interrupted by mobile OS sleep
    if (!this.syncTimer) {
      this.syncTimer = setInterval(() => {
        this.performLiveSync();
      }, 90000);
    }
  }

  /**
   * Connect to Server-Sent Events (SSE) for zero-delay instant updates
   */
  private connectToEventStream(): void {
    if (typeof window === 'undefined' || typeof EventSource === 'undefined') return;

    if (this.eventSource) {
      try {
        this.eventSource.close();
      } catch {}
    }

    try {
      const sseEndpoint = this.lastEventId
        ? `/api/app/live-stream?lastEventId=${encodeURIComponent(this.lastEventId)}`
        : '/api/app/live-stream';
      const sseUrl = getApiUrl(sseEndpoint);
      this.eventSource = new EventSource(sseUrl);

      this.eventSource.addEventListener('live_update', (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data);
          const eventId = event.lastEventId || data.eventId;
          this.handleIncomingLiveEvent({ ...data, eventId });
        } catch (err) {
          console.warn('[LiveUpdateService] Warning parsing live event:', err);
        }
      });

      this.eventSource.onopen = () => {
        this.isConnectedToLiveStream = true;
        console.log('[LiveUpdateService] Real-time live update stream connected.');
      };

      this.eventSource.onerror = () => {
        this.isConnectedToLiveStream = false;
        try {
          this.eventSource?.close();
        } catch {}
        this.eventSource = null;

        // Auto-reconnect after 8 seconds
        if (!this.reconnectTimer) {
          this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = null;
            this.connectToEventStream();
          }, 8000);
        }
      };
    } catch (e) {
      console.warn('[LiveUpdateService] SSE connection failed, relying on periodic sync:', e);
    }
  }

  /**
   * Handle real-time incoming push events from backend
   */
  private handleIncomingLiveEvent(event: {
    type: string;
    payload?: any;
    contentVersion?: string;
    webBuildId?: string;
    entryAsset?: string;
    eventId?: string;
    revision?: number;
    notices?: LiveAppNotice[];
    versionConfig?: AppVersionConfig;
  }): void {
    const isMutationEvent =
      event.type !== 'sync_state' && event.type !== 'full_refresh_required';

    // Deduplicate identical event IDs (replay / duplicate connection protection)
    if (isMutationEvent && event.eventId) {
      if (this.processedEventIds.has(event.eventId)) {
        return;
      }
      this.processedEventIds.add(event.eventId);
      if (this.processedEventIds.size > 500) {
        const oldest = this.processedEventIds.values().next().value;
        if (oldest) this.processedEventIds.delete(oldest);
      }
    }

    // Reject stale out-of-order mutation events
    if (isMutationEvent && typeof event.revision === 'number' && event.revision < this.lastRevision) {
      return;
    }

    const previousRevision = this.lastRevision;
    const previousContentVer = this.contentVersion;
    this.saveSyncCursor(event.eventId, event.revision, event.contentVersion);

    if (event.webBuildId || event.entryAsset) {
      const triggeredReload = this.inspectServerWebBuild(event.webBuildId, event.entryAsset, true);
      if (triggeredReload) return;
    }

    switch (event.type) {
      case 'sync_state': {
        const stateNotices = event.payload?.notices || event.notices;
        const stateVersionConfig = event.payload?.versionConfig || event.versionConfig;
        if (Array.isArray(stateNotices)) {
          this.notices = stateNotices;
          this.saveNoticesToCache();
          this.notifyNoticeListeners();
          this.dispatchRecentNoticesToDevice(stateNotices);
        }
        if (stateVersionConfig) {
          this.versionConfig = { ...this.versionConfig, ...stateVersionConfig };
          this.saveVersionConfigToCache();
          this.notifyVersionListeners();
        }
        if (
          (typeof event.revision === 'number' && event.revision > previousRevision && previousRevision > 0) ||
          (event.contentVersion && previousContentVer !== 'v_initial' && event.contentVersion !== previousContentVer)
        ) {
          cmsService.invalidateAllCaches();
          this.notifyContentUpdateListeners({ type: 'full_refresh', payload: event });
        }
        break;
      }

      case 'full_refresh_required':
        cmsService.invalidateAllCaches();
        this.performLiveSync().catch(() => {});
        this.notifyContentUpdateListeners({ type: 'full_refresh', payload: event });
        break;

      case 'notice_published':
        if (event.payload && event.payload.id) {
          const idx = this.notices.findIndex((n) => n.id === event.payload.id);
          if (idx >= 0) {
            this.notices[idx] = event.payload;
          } else {
            this.notices.unshift(event.payload);
          }
          this.saveNoticesToCache();
          this.notifyNoticeListeners();
          this.dispatchNoticeToDevice(event.payload);
        }
        break;

      case 'notice_deleted':
        if (event.payload?.id) {
          this.notices = this.notices.filter((n) => n.id !== event.payload.id);
          this.saveNoticesToCache();
          this.notifyNoticeListeners();
        }
        break;

      case 'app_version_updated':
        if (event.payload) {
          this.versionConfig = { ...this.versionConfig, ...event.payload };
          this.saveVersionConfigToCache();
          this.notifyVersionListeners();
        }
        break;

      case 'cms_updated':
        if (event.payload?.pageKey === 'global_formats') {
          cmsService.getDynamicFormats().catch(() => {});
        } else if (event.payload?.pageKey) {
          cmsService.refreshPage(event.payload.pageKey).catch(() => {});
        }
        this.notifyContentUpdateListeners(event);
        break;

      case 'content_updated':
        this.notifyContentUpdateListeners(event);
        break;
    }
  }

  /**
   * Perform HTTP live-sync check
   */
  public async performLiveSync(): Promise<void> {
    try {
      const res = await safeApiFetch(`/api/app/live-sync?_t=${Date.now()}`, { timeoutMs: 4500 });
      if (res.ok && res.data?.success) {
        const { notices, versionConfig, contentVersion, revision, lastEventId, webBuildId, entryAsset } = res.data;

        if (Array.isArray(notices)) {
          this.notices = notices;
          this.saveNoticesToCache();
          this.notifyNoticeListeners();
          this.dispatchRecentNoticesToDevice(notices);
        }

        if (versionConfig) {
          this.versionConfig = { ...this.versionConfig, ...versionConfig };
          this.saveVersionConfigToCache();
          this.notifyVersionListeners();
        }

        const hasNewRevision = typeof revision === 'number' && revision > this.lastRevision;
        const hasNewVersion = Boolean(contentVersion && contentVersion !== this.contentVersion);

        if (hasNewRevision || hasNewVersion) {
          const wasInitialized = this.contentVersion !== 'v_initial' || this.lastRevision > 0;
          this.saveSyncCursor(lastEventId || undefined, revision, contentVersion);
          if (wasInitialized) {
            cmsService.invalidateAllCaches();
          }
          this.notifyContentUpdateListeners({
            type: 'content_version_changed',
            payload: { contentVersion, revision },
          });
        } else if (lastEventId) {
          this.saveSyncCursor(lastEventId, revision, contentVersion);
        }

        this.inspectServerWebBuild(webBuildId, entryAsset, true);
      }
    } catch (e) {
      // Offline fallback: keep serving cached notices & configs seamlessly
    }
  }

  /**
   * Get active, unexpired, non-dismissed notices
   */
  public getActiveNotices(): LiveAppNotice[] {
    const nowIso = new Date().toISOString();
    return this.notices.filter(
      (n) => n.active && !this.dismissedNoticeIds.has(n.id) && (!n.expiresAt || n.expiresAt > nowIso)
    );
  }

  /**
   * Dismiss a notice locally on this device
   */
  public dismissNotice(noticeId: string): void {
    this.dismissedNoticeIds.add(noticeId);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_DISMISSED_NOTICES_KEY, JSON.stringify(Array.from(this.dismissedNoticeIds)));
      }
    } catch {}
    this.notifyNoticeListeners();
  }

  /**
   * Get latest app version configuration
   */
  public getVersionConfig(): AppVersionConfig {
    return { ...this.versionConfig };
  }

  /**
   * Check whether an update is available (for settings / about modal)
   */
  public async checkForLiveUpdates(): Promise<{
    hasNativeUpdate: boolean;
    hasWebUpdate: boolean;
    webBuildId: string;
    isForceUpdate: boolean;
    currentVersion: string;
    latestVersion: string;
    updateUrl: string;
    releaseNotesBn: string;
    contentSyncActive: boolean;
  }> {
    await this.performLiveSync();

    // Direct fresh version ping so Settings "আপডেট" check detects newly deployed Render bundles immediately
    try {
      const verRes = await safeApiFetch(`/api/app/version?_t=${Date.now()}`, { timeoutMs: 4000 });
      if (verRes.ok && verRes.data?.webBuildId) {
        this.inspectServerWebBuild(verRes.data.webBuildId, verRes.data.entryAsset, false);
      }
    } catch {}

    const current = this.versionConfig.currentNativeVersion || '1.2.0';
    const latest = this.versionConfig.latestNativeVersion || '1.2.0';
    const hasNativeUpdate = this.compareVersions(latest, current) > 0;
    const isForceUpdate = Boolean(this.versionConfig.forceUpdate && hasNativeUpdate);

    return {
      hasNativeUpdate,
      hasWebUpdate: Boolean(this.pendingWebUpdate),
      webBuildId: this.latestServerWebBuildId,
      isForceUpdate,
      currentVersion: current,
      latestVersion: latest,
      updateUrl: this.versionConfig.updateUrl || 'https://play.google.com/store/apps/details?id=com.hasiblearn.app',
      releaseNotesBn: this.versionConfig.releaseNotesBn,
      contentSyncActive: true,
    };
  }

  /**
   * Publish a notice (Admin only)
   */
  public async publishNotice(noticeData: {
    titleBn: string;
    messageBn: string;
    priority?: 'urgent' | 'normal' | 'info';
    targetGroup?: 'all' | 'students';
    actionUrl?: string;
    bannerUrl?: string;
    expiresAt?: string;
  }): Promise<{ success: boolean; notice?: LiveAppNotice; error?: string }> {
    try {
      const res = await safeApiFetch('/api/admin/app/publish-notice', {
        method: 'POST',
        body: JSON.stringify(noticeData),
      });

      if (res.ok && res.data?.success) {
        if (res.data.notice) {
          this.notices.unshift(res.data.notice);
          this.saveNoticesToCache();
          this.notifyNoticeListeners();
        }
        return { success: true, notice: res.data.notice };
      }
      return { success: false, error: res.data?.error || 'নোটিশ প্রকাশ করতে ব্যর্থ হয়েছে।' };
    } catch (e: any) {
      return { success: false, error: e.message || 'নোটিশ প্রকাশ করতে সমস্যা হয়েছে।' };
    }
  }

  /**
   * Delete or deactivate notice (Admin only)
   */
  public async deleteNotice(noticeId: string): Promise<boolean> {
    try {
      const res = await safeApiFetch(`/api/admin/app/notices/${encodeURIComponent(noticeId)}`, {
        method: 'DELETE',
      });
      if (res.ok && res.data?.success) {
        this.notices = this.notices.filter((n) => n.id !== noticeId);
        this.saveNoticesToCache();
        this.notifyNoticeListeners();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  /**
   * Update app native version & force update rules (Admin only)
   */
  public async updateVersionConfig(config: Partial<AppVersionConfig>): Promise<boolean> {
    try {
      const res = await safeApiFetch('/api/admin/app/version-config', {
        method: 'POST',
        body: JSON.stringify(config),
      });

      if (res.ok && res.data?.success) {
        this.versionConfig = { ...this.versionConfig, ...res.data.config };
        this.saveVersionConfigToCache();
        this.notifyVersionListeners();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  /**
   * Helper to compare semantic versions: returns >0 if a > b, <0 if a < b, 0 if equal
   */
  private compareVersions(a: string, b: string): number {
    const pa = a.split('.').map(Number);
    const pb = b.split('.').map(Number);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const na = pa[i] || 0;
      const nb = pb[i] || 0;
      if (na > nb) return 1;
      if (na < nb) return -1;
    }
    return 0;
  }

  // --- Subscriptions ---
  public subscribeToNotices(listener: (notices: LiveAppNotice[]) => void): () => void {
    this.noticeListeners.add(listener);
    listener(this.getActiveNotices());
    return () => this.noticeListeners.delete(listener);
  }

  public subscribeToVersion(listener: (version: AppVersionConfig) => void): () => void {
    this.versionListeners.add(listener);
    listener(this.getVersionConfig());
    return () => this.versionListeners.delete(listener);
  }

  public subscribeToContentUpdates(listener: (event: { type: string; payload?: any }) => void): () => void {
    this.contentUpdateListeners.add(listener);
    return () => this.contentUpdateListeners.delete(listener);
  }

  private dispatchNoticeToDevice(notice: LiveAppNotice): void {
    if (!notice || !notice.id || !notice.active) return;
    if (this.dismissedNoticeIds.has(notice.id)) return;
    const nowIso = new Date().toISOString();
    if (notice.expiresAt && notice.expiresAt <= nowIso) return;

    void showSystemNotification({
      title: notice.titleBn || 'Hasib Learn • নতুন নোটিশ',
      body: notice.messageBn || '',
      tag: `hasiblearn-notice-${notice.id}`,
      dedupeKey: `notice_${notice.id}_${notice.updatedAt || notice.createdAt || ''}`,
      actionUrl: notice.actionUrl,
      targetScreen: 'notifications',
      priority: notice.priority,
      requireInteraction: notice.priority === 'urgent',
    });
  }

  private dispatchRecentNoticesToDevice(notices: LiveAppNotice[]): void {
    if (!Array.isArray(notices) || notices.length === 0) return;
    const nowMs = Date.now();
    const maxAgeMs = 48 * 60 * 60 * 1000;
    const nowIso = new Date(nowMs).toISOString();

    for (const notice of notices) {
      if (!notice || !notice.id || !notice.active) continue;
      const dedupeKey = `notice_${notice.id}_${notice.updatedAt || notice.createdAt || ''}`;
      if (this.dismissedNoticeIds.has(notice.id) || (notice.expiresAt && notice.expiresAt <= nowIso)) {
        markSystemNotificationShown(dedupeKey);
        continue;
      }
      const ts = Date.parse(notice.updatedAt || notice.createdAt || '');
      if (Number.isFinite(ts) && nowMs - ts > maxAgeMs) {
        // Older historical notices: mark seen silently so reloads never spam the phone screen
        markSystemNotificationShown(dedupeKey);
        continue;
      }
      this.dispatchNoticeToDevice(notice);
    }
  }

  private notifyNoticeListeners(): void {
    const active = this.getActiveNotices();
    this.noticeListeners.forEach((fn) => {
      try {
        fn(active);
      } catch {}
    });
  }

  private notifyVersionListeners(): void {
    const config = this.getVersionConfig();
    this.versionListeners.forEach((fn) => {
      try {
        fn(config);
      } catch {}
    });
  }

  private notifyContentUpdateListeners(event: { type: string; payload?: any }): void {
    this.contentUpdateListeners.forEach((fn) => {
      try {
        fn(event);
      } catch {}
    });
  }
}

export const liveUpdateService = new LiveUpdateService();
