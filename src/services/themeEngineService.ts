/**
 * HasibLearn Global Theme Engine & Automatic Color System
 * 
 * Provides:
 * 1. Automatic Palette Generation from any Primary Color (Primary, Dark, Light, BG Tint, Surface, Border, Text Accent)
 * 2. Section and Category Theme Mapping with Inheritance (Parent Theme -> Child Theme, with optional override)
 * 3. Centralized Design Tokens (Radius, Elevation, Typography, Spacing)
 * 4. Administrator Theme Customization with Rollback History
 */

import { UserProfile } from '../types';
import { isSuperAdmin } from './authService';
import { safeApiFetch } from './apiConfig';
import { liveUpdateService } from './liveUpdateService';

export interface ColorPalette {
  primary: string;         // e.g. #059669
  primaryDark: string;     // e.g. #047857
  primaryLight: string;    // e.g. #34D399
  bgTint: string;          // e.g. #ECFDF5 (50)
  surfaceTint: string;     // e.g. #F0FDF4 (card/container light tint)
  borderColor: string;     // e.g. #A7F3D0 (200)
  borderDark: string;      // e.g. #065F46
  accent: string;          // e.g. #10B981
  textAccent: string;      // e.g. #064E3B (900)
  textMuted: string;       // e.g. #047857 (700)
  selectedBg: string;      // e.g. #059669
  selectedText: string;    // e.g. #FFFFFF
  hoverBg: string;         // e.g. #D1FAE5
  ringColor: string;       // e.g. rgba(5, 150, 105, 0.4)
}

export interface DesignTokens {
  radiusPreset: 'compact' | 'modern' | 'rounded'; // 12px, 16px, 24px
  shadowPreset: 'subtle' | 'soft' | 'depth';
  fontScale: 'normal' | 'comfortable' | 'compact';
  density: 'comfortable' | 'compact';
}

export interface SectionThemeConfig {
  id: string;               // e.g. 'job_solution', 'job_teacher_recruit'
  nameBn: string;           // e.g. 'শিক্ষক নিয়োগ'
  primaryHex: string;       // e.g. '#059669'
  palette: ColorPalette;
  overrideParent?: boolean; // if false, inherits parent section theme
  parentId?: string;
  updatedAt: string;
}

export interface ThemeHistoryEntry {
  version: number;
  timestamp: string;
  updatedBy: string;
  summary: string;
  themes: Record<string, SectionThemeConfig>;
  tokens: DesignTokens;
}

const STORAGE_KEYS = {
  THEMES: 'hasiblearn_themes_v3',
  TOKENS: 'hasiblearn_design_tokens_v3',
  HISTORY: 'hasiblearn_theme_history_v3',
};

// ============================================================================
// COLOR MATH HELPER FUNCTIONS (PURE ALGORITHMIC - ZERO EXTERNAL DEPS)
// ============================================================================

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  let cleaned = hex.replace('#', '').trim();
  if (cleaned.length === 3) {
    cleaned = cleaned.split('').map((c) => c + c).join('');
  }
  const num = parseInt(cleaned, 16);
  if (isNaN(num)) return { r: 37, g: 99, b: 235 }; // fallback blue
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (val: number) => Math.max(0, Math.min(255, Math.round(val)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

// Lighten or darken color by percentage (-1 to +1)
export function adjustBrightness(hex: string, percent: number): string {
  const { r, g, b } = hexToRgb(hex);
  const factor = 1 + percent;
  return rgbToHex(r * factor, g * factor, b * factor);
}

// Blend color with white or black (ratio 0 to 1)
export function blendWithWhite(hex: string, ratio: number): string {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex(r + (255 - r) * ratio, g + (255 - g) * ratio, b + (255 - b) * ratio);
}

export function blendWithBlack(hex: string, ratio: number): string {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex(r * (1 - ratio), g * (1 - ratio), b * (1 - ratio));
}

/**
 * AUTOMATIC COLOR SYSTEM:
 * Derive full 14-token harmonic palette from a single primary hex color
 */
export function generateHarmonicPalette(primaryHex: string): ColorPalette {
  const rgb = hexToRgb(primaryHex);

  const primaryDark = blendWithBlack(primaryHex, 0.22);
  const primaryLight = blendWithWhite(primaryHex, 0.28);
  const bgTint = blendWithWhite(primaryHex, 0.94);
  const surfaceTint = blendWithWhite(primaryHex, 0.97);
  const borderColor = blendWithWhite(primaryHex, 0.72);
  const borderDark = blendWithBlack(primaryHex, 0.45);
  const accent = adjustBrightness(primaryHex, 0.12);
  const textAccent = blendWithBlack(primaryHex, 0.65);
  const textMuted = blendWithBlack(primaryHex, 0.35);
  const selectedBg = primaryHex;
  const selectedText = '#FFFFFF';
  const hoverBg = blendWithWhite(primaryHex, 0.85);
  const ringColor = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.35)`;

  return {
    primary: primaryHex,
    primaryDark,
    primaryLight,
    bgTint,
    surfaceTint,
    borderColor,
    borderDark,
    accent,
    textAccent,
    textMuted,
    selectedBg,
    selectedText,
    hoverBg,
    ringColor,
  };
}

// ============================================================================
// INITIAL SEED THEMES
// ============================================================================

export const PRESET_THEME_PALETTES: Record<string, { nameBn: string; hex: string }> = {
  emerald: { nameBn: 'পান্না সবুজ (Emerald)', hex: '#059669' },
  blue: { nameBn: 'রাজকীয় নীল (Royal Blue)', hex: '#2563EB' },
  indigo: { nameBn: 'নীলমনি (Indigo)', hex: '#4F46E5' },
  teal: { nameBn: 'টিয়াল সবুজ (Teal)', hex: '#0D9488' },
  cyan: { nameBn: 'আকাশি সায়ান (Cyan)', hex: '#0891B2' },
  sky: { nameBn: 'হালকা আকাশী (Sky)', hex: '#0284C7' },
  purple: { nameBn: 'বেগুনি (Purple)', hex: '#7C3AED' },
  amber: { nameBn: 'অ্যাম্বার সোনা (Amber)', hex: '#D97706' },
  rose: { nameBn: 'গোলাপ লাল (Rose)', hex: '#E11D48' },
  violet: { nameBn: 'ভায়োলেট (Violet)', hex: '#8B5CF6' },
  slate: { nameBn: 'স্লেট কাঠকয়লা (Slate)', hex: '#475569' },
};

const DEFAULT_SECTION_THEMES: Record<string, SectionThemeConfig> = {
  // Main Hubs
  job_solution: {
    id: 'job_solution',
    nameBn: 'জব সমাধান',
    primaryHex: '#2563EB', // Blue
    palette: generateHarmonicPalette('#2563EB'),
    updatedAt: new Date().toISOString(),
  },
  subject_prep: {
    id: 'subject_prep',
    nameBn: 'বিষয়ভিত্তিক প্রস্তুতি',
    primaryHex: '#4F46E5', // Indigo
    palette: generateHarmonicPalette('#4F46E5'),
    updatedAt: new Date().toISOString(),
  },
  chapter_prep: {
    id: 'chapter_prep',
    nameBn: 'অধ্যায় ভিত্তিক প্রস্তুতি',
    primaryHex: '#0D9488', // Teal
    palette: generateHarmonicPalette('#0D9488'),
    updatedAt: new Date().toISOString(),
  },

  // Job Solution Categories (Inherits or Specific Overrides)
  job_bcs_preli: {
    id: 'job_bcs_preli',
    nameBn: 'বিসিএস প্রিলিমিনারি',
    primaryHex: '#1D4ED8', // Royal Blue
    palette: generateHarmonicPalette('#1D4ED8'),
    parentId: 'job_solution',
    overrideParent: true,
    updatedAt: new Date().toISOString(),
  },
  job_teacher_recruit: {
    id: 'job_teacher_recruit',
    nameBn: 'শিক্ষক নিয়োগ',
    primaryHex: '#059669', // Emerald Green
    palette: generateHarmonicPalette('#059669'),
    parentId: 'job_solution',
    overrideParent: true,
    updatedAt: new Date().toISOString(),
  },
  job_bank_jobs: {
    id: 'job_bank_jobs',
    nameBn: 'ব্যাংক জবস',
    primaryHex: '#0891B2', // Cyan
    palette: generateHarmonicPalette('#0891B2'),
    parentId: 'job_solution',
    overrideParent: true,
    updatedAt: new Date().toISOString(),
  },
  job_ministries: {
    id: 'job_ministries',
    nameBn: 'বিভিন্ন মন্ত্রণালয়',
    primaryHex: '#0284C7', // Sky Blue
    palette: generateHarmonicPalette('#0284C7'),
    parentId: 'job_solution',
    overrideParent: true,
    updatedAt: new Date().toISOString(),
  },
  job_edu_officer: {
    id: 'job_edu_officer',
    nameBn: 'শিক্ষা অফিসার',
    primaryHex: '#7C3AED', // Purple
    palette: generateHarmonicPalette('#7C3AED'),
    parentId: 'job_solution',
    overrideParent: true,
    updatedAt: new Date().toISOString(),
  },
  job_judicial: {
    id: 'job_judicial',
    nameBn: 'জুডিসিয়াল সার্ভিস',
    primaryHex: '#D97706', // Amber
    palette: generateHarmonicPalette('#D97706'),
    parentId: 'job_solution',
    overrideParent: true,
    updatedAt: new Date().toISOString(),
  },
  job_admission: {
    id: 'job_admission',
    nameBn: 'ভর্তি পরীক্ষা',
    primaryHex: '#E11D48', // Rose Red
    palette: generateHarmonicPalette('#E11D48'),
    parentId: 'job_solution',
    overrideParent: true,
    updatedAt: new Date().toISOString(),
  },
};

const DEFAULT_TOKENS: DesignTokens = {
  radiusPreset: 'modern',
  shadowPreset: 'soft',
  fontScale: 'normal',
  density: 'comfortable',
};

// ============================================================================
// THEME ENGINE SERVICE CLASS
// ============================================================================

class ThemeEngineService {
  private themes: Record<string, SectionThemeConfig> = {};
  private tokens: DesignTokens = DEFAULT_TOKENS;
  private history: ThemeHistoryEntry[] = [];
  private listeners: Array<() => void> = [];
  private syncInProgress = false;

  constructor() {
    this.loadState();
    setTimeout(() => {
      this.syncFromBackend().catch(() => {});
    }, 0);
    liveUpdateService.subscribeToContentUpdates((event) => {
      if (
        event.type === 'content_version_changed' ||
        event.type === 'full_refresh' ||
        (event.type === 'content_updated' && event.payload?.entity === 'theme_engine')
      ) {
        this.syncFromBackend().catch(() => {});
      }
    });
  }

  private createSnapshot() {
    return {
      themes: JSON.parse(JSON.stringify(this.themes)) as Record<string, SectionThemeConfig>,
      tokens: JSON.parse(JSON.stringify(this.tokens)) as DesignTokens,
      history: JSON.parse(JSON.stringify(this.history)) as ThemeHistoryEntry[],
    };
  }

  private restoreSnapshot(snap: {
    themes: Record<string, SectionThemeConfig>;
    tokens: DesignTokens;
    history: ThemeHistoryEntry[];
  }) {
    this.themes = snap.themes;
    this.tokens = snap.tokens;
    this.history = snap.history;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(STORAGE_KEYS.THEMES, JSON.stringify(this.themes));
        localStorage.setItem(STORAGE_KEYS.TOKENS, JSON.stringify(this.tokens));
        localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(this.history));
      } catch {}
    }
    this.notifyListeners();
  }

  public async syncFromBackend(): Promise<void> {
    if (this.syncInProgress) return;
    this.syncInProgress = true;
    try {
      const res = await safeApiFetch('/api/theme-engine', { timeoutMs: 4500 });
      if (res.ok && res.data?.success && res.data.initialized) {
        if (Array.isArray(res.data.themes)) {
          const map: Record<string, SectionThemeConfig> = {};
          res.data.themes.forEach((t: SectionThemeConfig) => {
            if (t?.id) map[t.id] = t;
          });
          if (Object.keys(map).length > 0) this.themes = map;
        } else if (res.data.themes && typeof res.data.themes === 'object' && Object.keys(res.data.themes).length > 0) {
          this.themes = res.data.themes;
        }
        if (res.data.tokens && typeof res.data.tokens === 'object' && !Array.isArray(res.data.tokens)) {
          this.tokens = { ...DEFAULT_TOKENS, ...res.data.tokens };
        }
        if (Array.isArray(res.data.history)) {
          this.history = res.data.history;
        }
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(STORAGE_KEYS.THEMES, JSON.stringify(this.themes));
            localStorage.setItem(STORAGE_KEYS.TOKENS, JSON.stringify(this.tokens));
            localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(this.history));
          } catch {}
        }
        this.notifyListeners();
      }
    } catch {
      // Offline fallback retains cached themes
    } finally {
      this.syncInProgress = false;
    }
  }

  private async persistToBackend(snapshot: ReturnType<ThemeEngineService['createSnapshot']>): Promise<void> {
    const res = await safeApiFetch('/api/admin/theme-engine', {
      method: 'PUT',
      body: JSON.stringify({
        themes: this.themes,
        tokens: this.tokens,
        history: this.history,
      }),
    });
    if (!res.ok || !res.data?.success) {
      this.restoreSnapshot(snapshot);
      throw new Error(res.data?.error || 'থিম ও ডিজাইন টোকেন সার্ভারে সংরক্ষণ ব্যর্থ হয়েছে।');
    }
  }

  private loadState() {
    if (typeof window === 'undefined') return;
    try {
      const storedThemes = localStorage.getItem(STORAGE_KEYS.THEMES);
      if (storedThemes) {
        this.themes = JSON.parse(storedThemes);
      } else {
        this.themes = { ...DEFAULT_SECTION_THEMES };
      }

      const storedTokens = localStorage.getItem(STORAGE_KEYS.TOKENS);
      if (storedTokens) {
        this.tokens = JSON.parse(storedTokens);
      } else {
        this.tokens = { ...DEFAULT_TOKENS };
      }

      const storedHistory = localStorage.getItem(STORAGE_KEYS.HISTORY);
      if (storedHistory) {
        this.history = JSON.parse(storedHistory);
      } else {
        this.history = [
          {
            version: 1,
            timestamp: new Date().toISOString(),
            updatedBy: 'System Initializer',
            summary: 'Hasib Learn প্রাতিষ্ঠানিক থিম ও প্যালেট ইনিশিয়ালাইজেশন',
            themes: { ...this.themes },
            tokens: { ...this.tokens },
          },
        ];
      }
    } catch {
      this.themes = { ...DEFAULT_SECTION_THEMES };
      this.tokens = { ...DEFAULT_TOKENS };
    }
  }

  private saveState(updatedBy = 'Admin', summary = 'থিম পরিবর্তন') {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEYS.THEMES, JSON.stringify(this.themes));
      localStorage.setItem(STORAGE_KEYS.TOKENS, JSON.stringify(this.tokens));

      // Append history record (keep last 20 versions)
      const newVersion = (this.history[0]?.version || 0) + 1;
      const historyEntry: ThemeHistoryEntry = {
        version: newVersion,
        timestamp: new Date().toISOString(),
        updatedBy,
        summary,
        themes: JSON.parse(JSON.stringify(this.themes)),
        tokens: JSON.parse(JSON.stringify(this.tokens)),
      };

      this.history = [historyEntry, ...this.history.slice(0, 19)];
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(this.history));
      this.notifyListeners();
    } catch (e) {
      console.warn('ThemeEngineService: saveState error', e);
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notifyListeners() {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch {}
    });
  }

  public isAdmin(user: UserProfile | null | undefined): boolean {
    if (!user) return false;
    return user.role === 'admin' || isSuperAdmin(user.email, user.uid || user.id);
  }

  private assertAdmin(user: UserProfile | null | undefined) {
    if (!this.isAdmin(user)) {
      throw new Error('অননুমোদিত অ্যাক্সেস: শুধুমাত্র অ্যাডমিনিস্ট্রেটর থিম পরিবর্তন করতে পারবেন।');
    }
  }

  // =========================================================================
  // THEME RETRIEVAL WITH AUTOMATIC INHERITANCE
  // =========================================================================

  /**
   * Get theme for a section or category with automatic parent inheritance.
   * If sectionId is 'job_teacher_recruit', and has overrideParent=true, uses its own palette.
   * If overrideParent=false, inherits from parentId ('job_solution').
   */
  public getTheme(sectionOrCategoryId: string): SectionThemeConfig {
    const config = this.themes[sectionOrCategoryId];
    if (config) {
      if (config.overrideParent === false && config.parentId && this.themes[config.parentId]) {
        return this.themes[config.parentId];
      }
      return config;
    }

    // Fallback: check if matches section type
    if (this.themes[sectionOrCategoryId]) {
      return this.themes[sectionOrCategoryId];
    }

    // Default to Hasib Learn Blue
    return this.themes['job_solution'] || DEFAULT_SECTION_THEMES['job_solution'];
  }

  public getAllThemes(): Record<string, SectionThemeConfig> {
    return { ...this.themes };
  }

  public getDesignTokens(): DesignTokens {
    return { ...this.tokens };
  }

  public getHistory(): ThemeHistoryEntry[] {
    return [...this.history];
  }

  // =========================================================================
  // THEME MUTATIONS (ADMIN ONLY)
  // =========================================================================

  public updateSectionTheme(
    sectionId: string,
    primaryHex: string,
    overrideParent = true,
    user: UserProfile | null,
    summary?: string
  ): SectionThemeConfig {
    this.assertAdmin(user);
    const snapshot = this.createSnapshot();

    const existing = this.themes[sectionId] || {
      id: sectionId,
      nameBn: sectionId,
      primaryHex,
      palette: generateHarmonicPalette(primaryHex),
      overrideParent,
      updatedAt: new Date().toISOString(),
    };

    const newPalette = generateHarmonicPalette(primaryHex);
    const updated: SectionThemeConfig = {
      ...existing,
      primaryHex,
      palette: newPalette,
      overrideParent,
      updatedAt: new Date().toISOString(),
    };

    this.themes[sectionId] = updated;
    this.saveState(
      user?.email || 'Admin',
      summary || `${existing.nameBn || sectionId}-এর থিম রঙ পরিবর্তন করা হয়েছে`
    );
    this.persistToBackend(snapshot).catch(() => {});
    return updated;
  }

  public async updateSectionThemeAsync(
    sectionId: string,
    primaryHex: string,
    overrideParent = true,
    user: UserProfile | null,
    summary?: string
  ): Promise<SectionThemeConfig> {
    this.assertAdmin(user);
    const snapshot = this.createSnapshot();

    const existing = this.themes[sectionId] || {
      id: sectionId,
      nameBn: sectionId,
      primaryHex,
      palette: generateHarmonicPalette(primaryHex),
      overrideParent,
      updatedAt: new Date().toISOString(),
    };

    const newPalette = generateHarmonicPalette(primaryHex);
    const updated: SectionThemeConfig = {
      ...existing,
      primaryHex,
      palette: newPalette,
      overrideParent,
      updatedAt: new Date().toISOString(),
    };

    this.themes[sectionId] = updated;
    this.saveState(
      user?.email || 'Admin',
      summary || `${existing.nameBn || sectionId}-এর থিম রঙ পরিবর্তন করা হয়েছে`
    );
    await this.persistToBackend(snapshot);
    return updated;
  }

  public updateDesignTokens(
    newTokens: Partial<DesignTokens>,
    user: UserProfile | null
  ): DesignTokens {
    this.assertAdmin(user);
    const snapshot = this.createSnapshot();
    this.tokens = { ...this.tokens, ...newTokens };
    this.saveState(user?.email || 'Admin', 'ডিজাইন টোকেন হালনাগাদ করা হয়েছে');
    this.persistToBackend(snapshot).catch(() => {});
    return this.tokens;
  }

  public async updateDesignTokensAsync(
    newTokens: Partial<DesignTokens>,
    user: UserProfile | null
  ): Promise<DesignTokens> {
    this.assertAdmin(user);
    const snapshot = this.createSnapshot();
    this.tokens = { ...this.tokens, ...newTokens };
    this.saveState(user?.email || 'Admin', 'ডিজাইন টোকেন হালনাগাদ করা হয়েছে');
    await this.persistToBackend(snapshot);
    return this.tokens;
  }

  /**
   * 1-Click Rollback to a specific historical version
   */
  public rollbackToVersion(versionNumber: number, user: UserProfile | null): boolean {
    this.assertAdmin(user);
    const target = this.history.find((h) => h.version === versionNumber);
    if (!target) return false;
    const snapshot = this.createSnapshot();

    this.themes = JSON.parse(JSON.stringify(target.themes));
    this.tokens = JSON.parse(JSON.stringify(target.tokens));
    this.saveState(user?.email || 'Admin', `ভার্সন #${versionNumber}-এ রোলব্যাক সম্পন্ন`);
    this.persistToBackend(snapshot).catch(() => {});
    return true;
  }

  public async rollbackToVersionAsync(versionNumber: number, user: UserProfile | null): Promise<boolean> {
    this.assertAdmin(user);
    const target = this.history.find((h) => h.version === versionNumber);
    if (!target) return false;
    const snapshot = this.createSnapshot();

    this.themes = JSON.parse(JSON.stringify(target.themes));
    this.tokens = JSON.parse(JSON.stringify(target.tokens));
    this.saveState(user?.email || 'Admin', `ভার্সন #${versionNumber}-এ রোলব্যাক সম্পন্ন`);
    await this.persistToBackend(snapshot);
    return true;
  }

  /**
   * Reset all themes to authoritative default
   */
  public resetToDefaults(user: UserProfile | null): void {
    this.assertAdmin(user);
    const snapshot = this.createSnapshot();
    this.themes = JSON.parse(JSON.stringify(DEFAULT_SECTION_THEMES));
    this.tokens = { ...DEFAULT_TOKENS };
    this.saveState(user?.email || 'Admin', 'ফ্যাক্টরি ডিফল্ট থিমে রিসেট করা হয়েছে');
    this.persistToBackend(snapshot).catch(() => {});
  }

  public async resetToDefaultsAsync(user: UserProfile | null): Promise<void> {
    this.assertAdmin(user);
    const snapshot = this.createSnapshot();
    this.themes = JSON.parse(JSON.stringify(DEFAULT_SECTION_THEMES));
    this.tokens = { ...DEFAULT_TOKENS };
    this.saveState(user?.email || 'Admin', 'ফ্যাক্টরি ডিফল্ট থিমে রিসেট করা হয়েছে');
    await this.persistToBackend(snapshot);
  }
}

export const themeEngineService = new ThemeEngineService();
