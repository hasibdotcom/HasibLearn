/**
 * HasibLearn Centralized Settings & Preference Service
 * 
 * Manages persistent preferences:
 * - Dark / Light Theme (Deep Navy Dark vs Clean Light)
 * - Scalable UI Language (100+ languages support)
 * - Text Size (Small / Medium / Large)
 * - Granular Notification Preferences
 * - Privacy & Profile Visibility
 * - Study & Exam Goals
 * - Download Restrictions (Wi-Fi, Auto-download, Quality)
 * - Temporary Cache calculation & Safe cleanup
 * - Downloaded materials tracking
 * - App version & Update checks
 * - Reset Preferences safely
 */

import { liveUpdateService } from './liveUpdateService';
import { safeApiFetch } from './apiConfig';
import type { UserProfile } from '../types';

export type SocialPlatform =
  | 'facebook'
  | 'youtube'
  | 'instagram'
  | 'telegram'
  | 'whatsapp'
  | 'messenger'
  | 'website'
  | 'tiktok'
  | 'linkedin'
  | 'twitter'
  | 'email';

export interface SocialMediaLink {
  id: string;
  platform: SocialPlatform;
  labelBn: string;
  handleOrDescBn?: string;
  url: string;
  enabled: boolean;
  order: number;
}

export interface PublicAdminProfile {
  name: string;
  avatarUrl: string;
  titleBn: string;
  bio: string;
  institution: string;
  district: string;
  country: string;
  joinedDate: string;
  isVerified: boolean;
  socialLinks: SocialMediaLink[];
}

export const DEFAULT_PUBLIC_ADMIN_PROFILE: PublicAdminProfile = {
  name: 'Hasibur Rahman',
  avatarUrl: '',
  titleBn: 'Founder & Lead Admin — Hasib Learn',
  bio: 'শিক্ষার্থীদের জন্য সহজ, আধুনিক ও মানসম্মত ডিজিটাল শিক্ষা নিশ্চিত করতে Hasib Learn প্ল্যাটফর্ম পরিচালনা করছি।',
  institution: 'Hasib Learn',
  district: '',
  country: 'Bangladesh',
  joinedDate: '২০২৫',
  isVerified: true,
  socialLinks: [],
};

export type AppLanguage = string;
export type AppFontSize = 'small' | 'medium' | 'large';

export interface NotificationPreferences {
  classes: boolean;            // ক্লাস ও ভিডিও নোটিফিকেশন
  exams: boolean;              // পরীক্ষা নোটিফিকেশন
  modelTests: boolean;         // মডেল টেস্ট শিডিউল ও রেজাল্ট
  questions: boolean;          // নতুন প্রশ্ন নোটিফিকেশন
  booksAndNotes: boolean;      // নতুন বই ও অধ্যায় নোট
  announcements: boolean;      // জরুরি ঘোষণা ও অফিশিয়াল আপডেট
  liveReminders: boolean;      // লাইভ ক্লাস রিমাইন্ডার (১৫ মি. আগে)
  dailyQuizReminder: boolean;  // প্রতিদিনের লাইভ কুইজ রিমাইন্ডার
  studyReminders: boolean;     // স্টাডি রুটিন ও পড়ার রিমাইন্ডার

  // Aliases for compatibility with legacy calls
  examReminders?: boolean;
  classVideoUpdates?: boolean;
  examAlerts?: boolean;
  newQuestionsAlerts?: boolean;
  liveClassReminders?: boolean;
  liveQuizReminders?: boolean;
}

export interface PrivacySettings {
  profileVisibility: 'public' | 'friends' | 'private';
  showLeaderboardRank: boolean;
  showActivityStreak: boolean;
  privateDownloads: boolean;
}

export interface StudyPreferences {
  targetExam: string;
  focusSubjects: string[];
  dailyTargetMinutes: number;
  difficultyPreference: 'easy' | 'medium' | 'hard' | 'adaptive';
}

export interface DownloadSettings {
  wifiOnly: boolean;
  autoDownloadMaterials: boolean;
  quality: 'high' | 'standard' | 'compact';
  askBeforeMobileData: boolean;
}

export interface DownloadedItem {
  id: string;
  title: string;
  size: string;
  type: string;
  downloadedAt: string;
  fileUrl?: string;
}

export interface DownloadedMaterial {
  id: string;
  titleBn: string;
  subjectNameBn: string;
  fileSize: string;
  downloadedAt: string;
  localBlobUrl?: string;
  pagesCount: number;
}

export interface AppSettings {
  darkMode: boolean;
  eyeComfortMode: boolean;
  focusMode: boolean;
  reduceMotion: boolean;
  soundEffects: boolean;
  autoSaveExam: boolean;
  hapticFeedback: boolean;
  language: AppLanguage;
  fontSize: AppFontSize;
  wifiOnlyPdf: boolean;
  notifications: NotificationPreferences;
  privacy: PrivacySettings;
  study: StudyPreferences;
  downloads: DownloadSettings;
  appVersion: string;
  buildCode: string;
}

export interface AppGlobalConfig {
  appName: string;
  appTaglineBn: string;
  appVersion: string;
  releaseNotesBn: string;
  supportPhone: string;
  supportEmail: string;
  supportHoursBn: string;
  aboutVisionTitleBn: string;
  aboutVisionBn: string;
  aboutFooterBn: string;
  privacyBadgeBn: string;
  privacySummaryBn: string;
  defaults: {
    darkMode: boolean;
    language: string;
    fontSize: AppFontSize;
    wifiOnlyPdf: boolean;
    eyeComfortMode: boolean;
    focusMode: boolean;
    soundEffects: boolean;
    autoSaveExam: boolean;
    hapticFeedback: boolean;
    reduceMotion: boolean;
  };
  updatedAt?: string;
  updatedBy?: string;
}

export const DEFAULT_APP_GLOBAL_CONFIG: AppGlobalConfig = {
  appName: 'Hasib Learn',
  appTaglineBn: 'সবার জন্য মানসম্মত ও নির্ভরযোগ্য শিক্ষা প্রযুক্তি',
  appVersion: '1.2.0',
  releaseNotesBn: 'অ্যাপের পারফরম্যান্স বৃদ্ধি ও বাগ ফিক্স করা হয়েছে। সমস্ত কন্টেন্ট ও ক্লাস স্বয়ংক্রিয়ভাবে লাইভ আপডেট হচ্ছে।',
  supportPhone: '+880 1700-000000',
  supportEmail: 'hasiblearnsupport@gmail.com',
  supportHoursBn: 'সকাল ৯:০০ টা থেকে রাত ১০:০০ টা পর্যন্ত সাপোর্ট ওপেন',
  aboutVisionTitleBn: 'আমাদের ভিশন',
  aboutVisionBn: 'Hasib Learn বাংলাদেশের শিক্ষার্থীদের জন্য বোর্ড বই, প্রশ্নব্যাংক, বিষয়ভিত্তিক প্রস্তুতি, লাইভ স্টাডি রুম এবং মডেল টেস্টের সমন্বয়ে একটি সমন্বিত ডিজিটাল লার্নিং স্পেস প্রদান করে।',
  aboutFooterBn: '© 2026 Hasib Learn EduTech. সর্বস্বত্ব সংরক্ষিত।',
  privacyBadgeBn: 'Hasib Learn সম্পূর্ণভাবে শিক্ষার্থী-বান্ধব এবং কোনো ব্যবহারকারীর ব্যক্তিগত তথ্য অপব্যবহার বা বাণিজ্যিক উদ্দেশ্যে বিক্রয় করে না।',
  privacySummaryBn: 'আপনার অ্যাকাউন্ট, স্থায়ী রোল নম্বর ও পড়াশোনার রেকর্ড সর্বোচ্চ নিরাপত্তা ও এনক্রিপশনে সংরক্ষিত থাকে।',
  defaults: {
    darkMode: false,
    language: 'bn',
    fontSize: 'medium',
    wifiOnlyPdf: true,
    eyeComfortMode: false,
    focusMode: false,
    soundEffects: true,
    autoSaveExam: true,
    hapticFeedback: true,
    reduceMotion: false,
  },
};

const SETTINGS_STORAGE_KEY = 'hasiblearn_app_settings_v2';
const DOWNLOADS_STORAGE_KEY = 'hasiblearn_downloaded_materials_v1';
const FEEDBACKS_STORAGE_KEY = 'hasiblearn_user_feedbacks_v1';
const SOCIAL_LINKS_STORAGE_KEY = 'hasiblearn_social_links_v1';
const APP_GLOBAL_CONFIG_STORAGE_KEY = 'hasiblearn_app_global_config_v1';
const PUBLIC_ADMIN_PROFILE_STORAGE_KEY = 'hasiblearn_public_admin_profile_v1';

const DEFAULT_SETTINGS: AppSettings = {
  darkMode: false,
  eyeComfortMode: false,
  focusMode: false,
  reduceMotion: false,
  soundEffects: true,
  autoSaveExam: true,
  hapticFeedback: true,
  language: 'bn',
  fontSize: 'medium',
  wifiOnlyPdf: true,
  notifications: {
    classes: true,
    exams: true,
    modelTests: true,
    questions: true,
    booksAndNotes: true,
    announcements: true,
    liveReminders: true,
    dailyQuizReminder: true,
    studyReminders: true,
    examReminders: true,
    classVideoUpdates: true,
    examAlerts: true,
    newQuestionsAlerts: true,
    liveClassReminders: true,
    liveQuizReminders: true,
  },
  privacy: {
    profileVisibility: 'public',
    showLeaderboardRank: true,
    showActivityStreak: true,
    privateDownloads: false,
  },
  study: {
    targetExam: 'বিশ্ববিদ্যালয় ভর্তি',
    focusSubjects: ['পদার্থবিজ্ঞান', 'রসায়ন', 'উচ্চতর গণিত', 'বাংলা', 'English'],
    dailyTargetMinutes: 60,
    difficultyPreference: 'adaptive',
  },
  downloads: {
    wifiOnly: true,
    autoDownloadMaterials: false,
    quality: 'standard',
    askBeforeMobileData: true,
  },
  appVersion: '1.2.0',
  buildCode: '2026.09.BUILD_ANDROID_CAPACITOR',
};

class SettingsService {
  private settings: AppSettings = { ...DEFAULT_SETTINGS };
  private listeners: ((settings: AppSettings) => void)[] = [];
  private socialLinks: SocialMediaLink[] = [];
  private socialListeners: ((links: SocialMediaLink[]) => void)[] = [];
  private globalConfig: AppGlobalConfig = {
    ...DEFAULT_APP_GLOBAL_CONFIG,
    defaults: { ...DEFAULT_APP_GLOBAL_CONFIG.defaults },
  };
  private globalConfigListeners: ((cfg: AppGlobalConfig) => void)[] = [];
  private publicAdminProfile: PublicAdminProfile = {
    ...DEFAULT_PUBLIC_ADMIN_PROFILE,
    socialLinks: [],
  };
  private publicAdminProfileListeners: ((profile: PublicAdminProfile) => void)[] = [];

  constructor() {
    this.loadSettings();
    this.loadSocialLinksFromCache();
    this.loadGlobalConfigFromCache();
    this.loadPublicAdminProfileFromCache();
    this.applyDomSideEffects();
    liveUpdateService.subscribeToContentUpdates((event) => {
      if (
        event.type === 'full_refresh' ||
        event.type === 'content_version_changed' ||
        (event.type === 'content_updated' && event.payload?.entity === 'social_links')
      ) {
        this.fetchSocialLinks().catch(() => {});
        this.fetchPublicAdminProfile().catch(() => {});
      }
      if (
        event.type === 'full_refresh' ||
        event.type === 'content_version_changed' ||
        (event.type === 'content_updated' && event.payload?.entity === 'admin_profile')
      ) {
        this.fetchPublicAdminProfile().catch(() => {});
      }
      if (
        event.type === 'full_refresh' ||
        event.type === 'content_version_changed' ||
        (event.type === 'content_updated' && event.payload?.entity === 'app_config')
      ) {
        this.fetchAppGlobalConfig().catch(() => {});
      }
    });
  }

  private loadSettings() {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Normalize font size for backwards compatibility
        let fontSize: AppFontSize = parsed.fontSize || 'medium';
        if ((fontSize as any) === 'normal') fontSize = 'medium';

        this.settings = {
          ...DEFAULT_SETTINGS,
          ...parsed,
          fontSize,
          notifications: {
            ...DEFAULT_SETTINGS.notifications,
            ...(parsed.notifications || {}),
          },
          privacy: {
            ...DEFAULT_SETTINGS.privacy,
            ...(parsed.privacy || {}),
          },
          study: {
            ...DEFAULT_SETTINGS.study,
            ...(parsed.study || {}),
          },
          downloads: {
            ...DEFAULT_SETTINGS.downloads,
            ...(parsed.downloads || {}),
          },
        };
      }
    } catch (e) {
      console.warn('[SettingsService] Failed to parse saved settings, using defaults:', e);
      this.settings = { ...DEFAULT_SETTINGS };
    }
  }

  private saveSettings() {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(this.settings));
    } catch (e) {
      console.warn('[SettingsService] Failed to save settings to localStorage:', e);
    }
    this.applyDomSideEffects();
    this.notify();
  }

  /**
   * Applies CSS classes and attributes to HTML document root + syncs system status/nav bars
   */
  private applyDomSideEffects() {
    if (typeof document === 'undefined') return;

    const root = document.documentElement;
    const isDark = Boolean(this.settings.darkMode);

    // 1. Dark Mode
    if (isDark) {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }

    // 1b. Match browser theme-color, apple status bar, and Android Capacitor bridge
    const metaBarColor = isDark ? '#0D1520' : '#FFFFFF';
    const nativeStatusColor = isDark ? '#0D1520' : '#FFFFFF';
    const nativeNavColor = isDark ? '#0D1520' : '#FFFFFF';
    const rootSurface = isDark ? '#090D16' : '#F1F4F8';
    root.style.backgroundColor = rootSurface;
    if (document.body) {
      document.body.style.backgroundColor = rootSurface;
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', metaBarColor);
    }
    const appleStatusMeta = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
    if (appleStatusMeta) {
      appleStatusMeta.setAttribute('content', isDark ? 'black' : 'default');
    }
    try {
      const bridge = (window as any)?.HasibSystemBar;
      if (bridge && typeof bridge.setTheme === 'function') {
        bridge.setTheme(isDark, nativeStatusColor, nativeNavColor);
      }
    } catch {
      // Ignore outside native WebView
    }

    // 2. Font Size Scaling
    root.classList.remove('font-small', 'font-medium', 'font-large');
    root.classList.add(`font-${this.settings.fontSize}`);

    // Backward compatibility for existing large font CSS class
    if (this.settings.fontSize === 'large') {
      root.classList.add('font-large');
    }

    // 3. Language Attribute
    root.setAttribute('lang', this.settings.language);

    // 4. Eye-Comfort Warm Reading Tint
    root.classList.toggle('hl-eye-comfort', Boolean(this.settings.eyeComfortMode));

    // 5. Distraction-Free Focus Mode
    root.classList.toggle('hl-focus-mode', Boolean(this.settings.focusMode));

    // 6. Reduce Motion Accessibility Mode
    root.classList.toggle('hl-reduce-motion', Boolean(this.settings.reduceMotion));
  }

  private notify() {
    this.listeners.forEach((listener) => {
      try {
        listener(this.settings);
      } catch (err) {
        console.error('[SettingsService] Error in settings listener:', err);
      }
    });
  }

  public subscribe(listener: (settings: AppSettings) => void): () => void {
    this.listeners.push(listener);
    // Initial call
    listener(this.settings);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  public getSettings(): AppSettings {
    return { ...this.settings };
  }

  public setDarkMode(enabled: boolean) {
    this.settings.darkMode = enabled;
    this.saveSettings();
  }

  public setEyeComfortMode(enabled: boolean) {
    this.settings.eyeComfortMode = enabled;
    this.saveSettings();
  }

  public setFocusMode(enabled: boolean) {
    this.settings.focusMode = enabled;
    this.saveSettings();
  }

  public setReduceMotion(enabled: boolean) {
    this.settings.reduceMotion = enabled;
    this.saveSettings();
  }

  public setSoundEffects(enabled: boolean) {
    this.settings.soundEffects = enabled;
    this.saveSettings();
  }

  public setAutoSaveExam(enabled: boolean) {
    this.settings.autoSaveExam = enabled;
    this.saveSettings();
  }

  public setHapticFeedback(enabled: boolean) {
    this.settings.hapticFeedback = enabled;
    this.saveSettings();
    if (enabled) this.triggerHaptic(15);
  }

  public triggerHaptic(durationMs = 12) {
    if (!this.settings.hapticFeedback) return;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(durationMs);
      }
    } catch {
      // Ignore unsupported environments
    }
  }

  public exportUserBackup(user?: Partial<UserProfile> | null): { success: boolean; filename: string } {
    const safeDate = new Date().toISOString().slice(0, 10);
    const filename = `Hasib-Learn-Backup-${user?.rollNumber || 'student'}-${safeDate}.json`;
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'Hasib Learn',
      version: this.settings.appVersion,
      studentProfile: user
        ? {
            name: user.name || '',
            rollNumber: user.rollNumber || '',
            email: user.email || '',
            phone: user.phone || user.phoneNumber || '',
            classLevel: user.classLevel || '',
            targetExam: user.targetExam || '',
            institution: user.institution || '',
            department: user.department || '',
            preferredLanguage: user.preferredLanguage || '',
            learningGoal: user.learningGoal || '',
            preferredSubjects: user.preferredSubjects || [],
            dateOfBirth: user.dateOfBirth || '',
            gender: user.gender || '',
            upazila: user.upazila || '',
            district: user.district || '',
            division: user.division || '',
            capitalCity: user.capitalCity || '',
            country: user.country || '',
            address: user.address || '',
            bio: user.bio || '',
          }
        : null,
      preferences: this.settings,
      offlineDownloads: this.getDownloads(),
    };

    try {
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      return { success: true, filename };
    } catch (err) {
      console.warn('[SettingsService] Failed to export backup:', err);
      return { success: false, filename };
    }
  }

  public setLanguage(language: string) {
    this.settings.language = language;
    this.saveSettings();
  }

  public setFontSize(fontSize: AppFontSize) {
    this.settings.fontSize = fontSize;
    this.saveSettings();
  }

  public setWifiOnlyPdf(enabled: boolean) {
    this.settings.wifiOnlyPdf = enabled;
    this.settings.downloads.wifiOnly = enabled;
    this.saveSettings();
  }

  public setNotificationPref(key: keyof NotificationPreferences, enabled: boolean) {
    this.settings.notifications = {
      ...this.settings.notifications,
      [key]: enabled,
    };
    if (key === 'dailyQuizReminder') this.settings.notifications.examReminders = enabled;
    if (key === 'classes') this.settings.notifications.classVideoUpdates = enabled;
    if (key === 'exams') this.settings.notifications.examAlerts = enabled;
    if (key === 'questions') this.settings.notifications.newQuestionsAlerts = enabled;
    if (key === 'liveReminders') this.settings.notifications.liveClassReminders = enabled;
    this.saveSettings();
  }

  public updateNotificationPreferences(partial: Partial<NotificationPreferences>) {
    this.settings.notifications = {
      ...this.settings.notifications,
      ...partial,
    };
    this.saveSettings();
  }

  public updatePrivacySettings(partial: Partial<PrivacySettings>) {
    this.settings.privacy = {
      ...this.settings.privacy,
      ...partial,
    };
    this.saveSettings();
  }

  public updateStudyPreferences(partial: Partial<StudyPreferences>) {
    this.settings.study = {
      ...this.settings.study,
      ...partial,
    };
    this.saveSettings();
  }

  public updateDownloadSettings(partial: Partial<DownloadSettings>) {
    this.settings.downloads = {
      ...this.settings.downloads,
      ...partial,
    };
    if (partial.wifiOnly !== undefined) {
      this.settings.wifiOnlyPdf = partial.wifiOnly;
    }
    this.saveSettings();
  }

  /**
   * Resets all UI preferences to admin-configured global defaults without affecting
   * user account, questions, bookmarks, or test records.
   */
  public resetPreferences() {
    const defs = this.globalConfig.defaults || DEFAULT_APP_GLOBAL_CONFIG.defaults;
    this.settings = {
      ...DEFAULT_SETTINGS,
      darkMode: defs.darkMode,
      eyeComfortMode: defs.eyeComfortMode,
      focusMode: defs.focusMode,
      reduceMotion: defs.reduceMotion,
      soundEffects: defs.soundEffects,
      autoSaveExam: defs.autoSaveExam,
      hapticFeedback: defs.hapticFeedback,
      language: defs.language,
      fontSize: defs.fontSize,
      wifiOnlyPdf: defs.wifiOnlyPdf,
      downloads: {
        ...DEFAULT_SETTINGS.downloads,
        wifiOnly: defs.wifiOnlyPdf,
      },
      appVersion: this.globalConfig.appVersion || this.settings.appVersion,
      buildCode: this.settings.buildCode,
    };
    this.saveSettings();
  }

  /**
   * Check whether PDF download is allowed under current network restrictions
   */
  public canDownloadPdf(): { allowed: boolean; reason?: string; isMobileData?: boolean } {
    if (!this.settings.wifiOnlyPdf && !this.settings.downloads.wifiOnly) {
      return { allowed: true };
    }

    // Check navigator connection API if supported (Chrome, Android WebView, Edge)
    const navConn = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
    if (navConn) {
      const type = navConn.type; // 'wifi', 'cellular', 'ethernet', etc.
      
      if (type === 'cellular') {
        return {
          allowed: false,
          isMobileData: true,
          reason: 'শুধুমাত্র Wi-Fi তে PDF ডাউনলোড অপশন চালু আছে। আপনার ডিভাইস মোবাইল ডাটায় সংযুক্ত।',
        };
      }
    }

    return { allowed: true };
  }

  /**
   * Calculates approximate temporary cache size in Megabytes
   */
  public getCacheSize(): { formatted: string; bytes: number } {
    let bytes = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.includes('temp_') || key.includes('cache') || key.includes('session'))) {
          const val = localStorage.getItem(key) || '';
          bytes += (key.length + val.length) * 2;
        }
      }
    } catch {
      bytes = 0;
    }

    const mb = (bytes / (1024 * 1024)).toFixed(2);
    return {
      formatted: bytes === 0 ? '০ MB' : `${mb} MB`,
      bytes,
    };
  }

  public getCacheUsageEstimate(): string {
    return this.getCacheSize().formatted;
  }

  /**
   * Safely clears temporary cache data without deleting user accounts,
   * questions, bookmarks, results, or entitlements.
   */
  public clearCache(): { success: boolean; freedMB: string } {
    const { formatted } = this.getCacheSize();
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (
          key &&
          (key.startsWith('temp_') ||
            key.includes('_scratch_') ||
            key.includes('search_recent_') ||
            key.includes('preview_cache'))
        ) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));

      // Clear sessionStorage
      try {
        sessionStorage.clear();
      } catch {}

      return { success: true, freedMB: formatted };
    } catch (err) {
      console.warn('Cache clear error:', err);
      return { success: true, freedMB: formatted };
    }
  }

  /**
   * Manage downloaded offline files
   */
  public getDownloads(): DownloadedItem[] {
    try {
      const data = localStorage.getItem(DOWNLOADS_STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  public getDownloadedFiles(): DownloadedMaterial[] {
    try {
      const data = localStorage.getItem(DOWNLOADS_STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  public addDownload(item: { title: string; size?: string; type?: string; fileUrl?: string; id?: string }) {
    try {
      const existing = this.getDownloads();
      const newItem: DownloadedItem = {
        id: item.id || `dl_${Date.now()}`,
        title: item.title,
        size: item.size || '1.8 MB',
        type: item.type || 'pdf',
        downloadedAt: new Date().toISOString(),
        fileUrl: item.fileUrl,
      };
      const updated = [newItem, ...existing.filter((f) => f.title !== item.title)];
      localStorage.setItem(DOWNLOADS_STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.warn('Failed to add download record:', e);
    }
  }

  public addDownloadedFile(file: DownloadedMaterial) {
    try {
      this.addDownload({
        id: file.id,
        title: file.titleBn,
        size: file.fileSize,
        type: 'pdf',
        fileUrl: file.localBlobUrl,
      });
    } catch (e) {
      console.warn('Failed to save downloaded file record:', e);
    }
  }

  public removeDownload(fileId: string) {
    try {
      const existing = this.getDownloads();
      const updated = existing.filter((f) => f.id !== fileId);
      localStorage.setItem(DOWNLOADS_STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.warn('Failed to remove downloaded file record:', e);
    }
  }

  public removeDownloadedFile(fileId: string) {
    this.removeDownload(fileId);
  }

  public clearDownloads() {
    try {
      localStorage.removeItem(DOWNLOADS_STORAGE_KEY);
    } catch (e) {
      console.warn('Failed to clear downloads:', e);
    }
  }

  /**
   * Checks for app updates against build configuration
   */
  public async checkForUpdates(): Promise<{
    hasUpdate: boolean;
    hasWebUpdate?: boolean;
    webBuildId?: string;
    currentVersion: string;
    latestVersion: string;
    releaseNotes?: string;
    contentSyncActive?: boolean;
  }> {
    try {
      const updateData = await liveUpdateService.checkForLiveUpdates();
      return {
        hasUpdate: updateData.hasNativeUpdate,
        hasWebUpdate: updateData.hasWebUpdate,
        webBuildId: updateData.webBuildId,
        currentVersion: updateData.currentVersion,
        latestVersion: updateData.latestVersion,
        releaseNotes: updateData.hasWebUpdate
          ? 'নতুন লাইভ ভার্সন পাওয়া গেছে! এখনই স্বয়ংক্রিয়ভাবে লোড করা হচ্ছে...'
          : updateData.hasNativeUpdate
          ? updateData.releaseNotesBn
          : 'আপনি Hasib Learn-এর সর্বশেষ ভার্সন ব্যবহার করছেন। লাইভ কন্টেন্ট অটো-সিঙ্ক সক্রিয় রয়েছে—সকল ক্লাস ও পরীক্ষা স্বয়ংক্রিয়ভাবে আপডেট হচ্ছে।',
        contentSyncActive: true,
      };
    } catch {
      return {
        hasUpdate: false,
        hasWebUpdate: false,
        currentVersion: this.settings.appVersion,
        latestVersion: this.settings.appVersion,
        releaseNotes: 'আপনি Hasib Learn-এর সর্বশেষ ভার্সন ব্যবহার করছেন। সমস্ত কন্টেন্ট লাইভ সিঙ্ক হচ্ছে।',
        contentSyncActive: true,
      };
    }
  }

  /**
   * Submit user feedback or bug reports securely
   */
  public async submitFeedback(feedback: {
    category: 'suggestion' | 'bug' | 'content' | 'general';
    subject: string;
    message: string;
    rating: number;
    userEmail?: string;
    userName?: string;
  }): Promise<{ success: boolean; id: string }> {
    const id = `fb_${Date.now()}`;
    try {
      const existing = JSON.parse(localStorage.getItem(FEEDBACKS_STORAGE_KEY) || '[]');
      existing.unshift({
        ...feedback,
        id,
        createdAt: new Date().toISOString(),
      });
      localStorage.setItem(FEEDBACKS_STORAGE_KEY, JSON.stringify(existing.slice(0, 50)));
    } catch (e) {
      console.warn('Failed to save feedback locally:', e);
    }

    return { success: true, id };
  }

  public async saveFeedback(feedback: {
    category: 'suggestion' | 'bug' | 'content' | 'general';
    subject: string;
    message: string;
    rating: number;
    userEmail?: string;
  }): Promise<{ success: boolean; id: string }> {
    return this.submitFeedback(feedback);
  }

  // ===================== ADMIN-CONFIGURED SOCIAL MEDIA LINKS =====================

  private loadSocialLinksFromCache() {
    try {
      const saved = localStorage.getItem(SOCIAL_LINKS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          this.socialLinks = parsed;
        }
      }
    } catch {
      this.socialLinks = [];
    }
  }

  private notifySocialListeners() {
    try {
      localStorage.setItem(SOCIAL_LINKS_STORAGE_KEY, JSON.stringify(this.socialLinks));
    } catch {}
    const snapshot = [...this.socialLinks];
    this.socialListeners.forEach((fn) => {
      try {
        fn(snapshot);
      } catch {}
    });
  }

  public getSocialLinksSync(): SocialMediaLink[] {
    return [...this.socialLinks].sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  public subscribeSocialLinks(listener: (links: SocialMediaLink[]) => void): () => void {
    this.socialListeners.push(listener);
    listener(this.getSocialLinksSync());
    return () => {
      this.socialListeners = this.socialListeners.filter((l) => l !== listener);
    };
  }

  public async fetchSocialLinks(): Promise<SocialMediaLink[]> {
    try {
      const res = await safeApiFetch(`/api/settings/social-links?_t=${Date.now()}`, { timeoutMs: 4500 });
      if (res && res.ok && Array.isArray(res.data?.links)) {
        const incoming = res.data.links;
        if (incoming.length > 0 || res.data?.explicitlyCleared === true) {
          this.socialLinks = incoming;
          this.publicAdminProfile = {
            ...this.publicAdminProfile,
            socialLinks: this.getSocialLinksSync().filter((l) => l.enabled !== false && l.url),
          };
          this.notifySocialListeners();
          this.notifyPublicAdminProfileListeners();
        }
      }
    } catch {
      // keep cached links on transient failure
    }
    return this.getSocialLinksSync();
  }

  public async saveSocialLinksAdmin(links: SocialMediaLink[]): Promise<{ success: boolean; error?: string; links?: SocialMediaLink[] }> {
    try {
      const res = await safeApiFetch('/api/admin/settings/social-links', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ links }),
      });
      if (res && res.ok && Array.isArray(res.data?.links)) {
        this.socialLinks = res.data.links;
        this.publicAdminProfile = {
          ...this.publicAdminProfile,
          socialLinks: this.getSocialLinksSync().filter((l) => l.enabled !== false && l.url),
        };
        this.notifySocialListeners();
        this.notifyPublicAdminProfileListeners();
        this.fetchPublicAdminProfile().catch(() => {});
        return { success: true, links: this.getSocialLinksSync() };
      }
      return { success: false, error: res?.data?.error || 'সংরক্ষণ করতে সমস্যা হয়েছে।' };
    } catch (err: any) {
      return { success: false, error: err?.message || 'নেটওয়ার্ক ত্রুটি।' };
    }
  }

  // ===================== PUBLIC ADMIN PROFILE & SOCIAL SHOWCASE =====================

  private loadPublicAdminProfileFromCache() {
    try {
      const saved = localStorage.getItem(PUBLIC_ADMIN_PROFILE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          this.publicAdminProfile = {
            ...DEFAULT_PUBLIC_ADMIN_PROFILE,
            ...parsed,
            socialLinks: Array.isArray(parsed.socialLinks) ? parsed.socialLinks : [],
          };
        }
      }
    } catch {
      this.publicAdminProfile = { ...DEFAULT_PUBLIC_ADMIN_PROFILE, socialLinks: [] };
    }
  }

  private notifyPublicAdminProfileListeners() {
    try {
      localStorage.setItem(PUBLIC_ADMIN_PROFILE_STORAGE_KEY, JSON.stringify(this.publicAdminProfile));
    } catch {}
    const snapshot: PublicAdminProfile = {
      ...this.publicAdminProfile,
      socialLinks: [...this.publicAdminProfile.socialLinks],
    };
    this.publicAdminProfileListeners.forEach((fn) => {
      try {
        fn(snapshot);
      } catch {}
    });
  }

  public getPublicAdminProfileSync(): PublicAdminProfile {
    const enabledFromSocial = this.getSocialLinksSync().filter((l) => l.enabled !== false && l.url);
    const activeLinks =
      this.socialLinks.length > 0
        ? enabledFromSocial
        : this.publicAdminProfile.socialLinks;
    return {
      ...this.publicAdminProfile,
      socialLinks: [...activeLinks].sort((a, b) => (a.order || 0) - (b.order || 0)),
    };
  }

  public subscribePublicAdminProfile(listener: (profile: PublicAdminProfile) => void): () => void {
    this.publicAdminProfileListeners.push(listener);
    listener(this.getPublicAdminProfileSync());
    return () => {
      this.publicAdminProfileListeners = this.publicAdminProfileListeners.filter((l) => l !== listener);
    };
  }

  public async fetchPublicAdminProfile(): Promise<PublicAdminProfile> {
    try {
      const res = await safeApiFetch(`/api/public/admin-profile?_t=${Date.now()}`, { timeoutMs: 4500 });
      if (res && res.ok && res.data?.profile) {
        const p = res.data.profile;
        const incomingLinks = Array.isArray(p.socialLinks) ? p.socialLinks : [];
        this.publicAdminProfile = {
          ...DEFAULT_PUBLIC_ADMIN_PROFILE,
          ...p,
          socialLinks: incomingLinks,
        };
        if (this.socialLinks.length === 0 && incomingLinks.length > 0) {
          this.socialLinks = incomingLinks;
          this.notifySocialListeners();
        }
        this.notifyPublicAdminProfileListeners();
      }
    } catch {
      // keep cached profile on transient failure
    }
    return this.getPublicAdminProfileSync();
  }

  // ===================== ADMIN-CONFIGURED GLOBAL APP SETTINGS =====================

  private loadGlobalConfigFromCache() {
    try {
      const saved = localStorage.getItem(APP_GLOBAL_CONFIG_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          this.globalConfig = {
            ...DEFAULT_APP_GLOBAL_CONFIG,
            ...parsed,
            defaults: {
              ...DEFAULT_APP_GLOBAL_CONFIG.defaults,
              ...(parsed.defaults || {}),
            },
          };
          if (this.globalConfig.appVersion) {
            this.settings.appVersion = this.globalConfig.appVersion;
          }
        }
      }
    } catch {
      this.globalConfig = {
        ...DEFAULT_APP_GLOBAL_CONFIG,
        defaults: { ...DEFAULT_APP_GLOBAL_CONFIG.defaults },
      };
    }
  }

  private notifyGlobalConfigListeners() {
    try {
      localStorage.setItem(APP_GLOBAL_CONFIG_STORAGE_KEY, JSON.stringify(this.globalConfig));
    } catch {}
    if (this.globalConfig.appVersion && this.settings.appVersion !== this.globalConfig.appVersion) {
      this.settings.appVersion = this.globalConfig.appVersion;
      this.saveSettings();
    }
    const snapshot: AppGlobalConfig = {
      ...this.globalConfig,
      defaults: { ...this.globalConfig.defaults },
    };
    this.globalConfigListeners.forEach((fn) => {
      try {
        fn(snapshot);
      } catch {}
    });
  }

  public getAppGlobalConfigSync(): AppGlobalConfig {
    return {
      ...this.globalConfig,
      defaults: { ...this.globalConfig.defaults },
    };
  }

  public subscribeAppGlobalConfig(listener: (cfg: AppGlobalConfig) => void): () => void {
    this.globalConfigListeners.push(listener);
    listener(this.getAppGlobalConfigSync());
    return () => {
      this.globalConfigListeners = this.globalConfigListeners.filter((l) => l !== listener);
    };
  }

  public async fetchAppGlobalConfig(): Promise<AppGlobalConfig> {
    try {
      const res = await safeApiFetch('/api/settings/app-config', { timeoutMs: 4000 });
      if (res && res.ok && res.data?.config) {
        this.globalConfig = {
          ...DEFAULT_APP_GLOBAL_CONFIG,
          ...res.data.config,
          defaults: {
            ...DEFAULT_APP_GLOBAL_CONFIG.defaults,
            ...(res.data.config.defaults || {}),
          },
        };
        this.notifyGlobalConfigListeners();
      }
    } catch {
      // keep cached config on transient failure
    }
    return this.getAppGlobalConfigSync();
  }

  public async saveAppGlobalConfigAdmin(
    config: Partial<AppGlobalConfig>,
    applyDefaultsNow = false
  ): Promise<{ success: boolean; error?: string; config?: AppGlobalConfig }> {
    try {
      const payload: AppGlobalConfig = {
        ...this.globalConfig,
        ...config,
        defaults: {
          ...this.globalConfig.defaults,
          ...(config.defaults || {}),
        },
      };
      const res = await safeApiFetch('/api/admin/settings/app-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res && res.ok && res.data?.config) {
        this.globalConfig = {
          ...DEFAULT_APP_GLOBAL_CONFIG,
          ...res.data.config,
          defaults: {
            ...DEFAULT_APP_GLOBAL_CONFIG.defaults,
            ...(res.data.config.defaults || {}),
          },
        };
        this.notifyGlobalConfigListeners();
        if (applyDefaultsNow) {
          this.resetPreferences();
        }
        return { success: true, config: this.getAppGlobalConfigSync() };
      }
      return { success: false, error: res?.data?.error || 'কনফিগারেশন সংরক্ষণে সমস্যা হয়েছে।' };
    } catch (err: any) {
      return { success: false, error: err?.message || 'নেটওয়ার্ক ত্রুটি।' };
    }
  }
}

export const settingsService = new SettingsService();
