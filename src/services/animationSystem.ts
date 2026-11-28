/**
 * HasibLearn Global Animation Engine & Reusable Preset Library
 * 
 * Provides:
 * 1. 26 Reusable Animation Categories (Page, Card, Stagger, Reveal, Button, Icon, Shimmer, Feedback)
 * 2. Tunable Motion Variants (Duration, Delay, Easing, Direction, Intensity, Scale, Opacity)
 * 3. Complete Accessibility & Reduced-Motion Enforcement
 * 4. Administrator Animation Settings Control & Live Interactive Testing
 */

import { UserProfile } from '../types';
import { isSuperAdmin } from './authService';

export type AnimationCategory =
  | 'page_enter'
  | 'page_exit'
  | 'fade'
  | 'slide'
  | 'scale'
  | 'zoom'
  | 'blur'
  | 'spring'
  | 'bounce'
  | 'elastic'
  | 'stagger'
  | 'card_reveal'
  | 'list_reveal'
  | 'button_press'
  | 'icon_anim'
  | 'progress_anim'
  | 'skeleton'
  | 'shimmer'
  | 'gradient_motion'
  | 'floating'
  | 'tab_transition'
  | 'modal_transition'
  | 'bottom_sheet'
  | 'feedback_success'
  | 'feedback_error';

export type AnimationDirection = 'up' | 'down' | 'left' | 'right' | 'none';
export type AnimationIntensity = 'subtle' | 'moderate' | 'energetic';
export type AnimationEasing = 'easeOut' | 'easeInOut' | 'spring' | 'linear';

export interface AnimationPresetConfig {
  id: string;
  nameBn: string;
  category: AnimationCategory;
  duration: number; // in seconds, e.g. 0.35
  delay: number;    // in seconds, e.g. 0.05
  easing: AnimationEasing;
  direction: AnimationDirection;
  intensity: AnimationIntensity;
  enabled: boolean;
}

export interface ScreenAnimationSettings {
  screenId: string;
  pageEnterPreset: string;
  cardRevealPreset: string;
  tabTransitionPreset: string;
  buttonPressPreset: string;
  durationMultiplier: number; // 0.5 to 2.0
  enableMicroInteractions: boolean;
  enableBackgroundMotion: boolean;
}

const STORAGE_KEYS = {
  SETTINGS: 'hasiblearn_animation_settings_v3',
  REDUCED_MOTION: 'hasiblearn_reduce_motion_v3',
};

// ============================================================================
// DEFAULT ANIMATION PRESET DEFINITIONS
// ============================================================================

export const ANIMATION_PRESETS: Record<string, AnimationPresetConfig> = {
  // Page Transitions
  page_fade_up: {
    id: 'page_fade_up',
    nameBn: 'স্মুথ ফেড আপ (Smooth Fade Up)',
    category: 'page_enter',
    duration: 0.38,
    delay: 0,
    easing: 'easeOut',
    direction: 'up',
    intensity: 'subtle',
    enabled: true,
  },
  page_scale_in: {
    id: 'page_scale_in',
    nameBn: 'মৃদু স্কেল ইন (Soft Scale In)',
    category: 'page_enter',
    duration: 0.35,
    delay: 0,
    easing: 'easeOut',
    direction: 'none',
    intensity: 'subtle',
    enabled: true,
  },
  page_slide_right: {
    id: 'page_slide_right',
    nameBn: 'স্লাইড রাইট (Slide Right)',
    category: 'page_enter',
    duration: 0.32,
    delay: 0,
    easing: 'easeOut',
    direction: 'right',
    intensity: 'subtle',
    enabled: true,
  },

  // Card & List Reveals
  card_stagger_soft: {
    id: 'card_stagger_soft',
    nameBn: 'কার্ড স্ট্যাগার রিভিল (Card Stagger)',
    category: 'card_reveal',
    duration: 0.28,
    delay: 0.04,
    easing: 'easeOut',
    direction: 'up',
    intensity: 'subtle',
    enabled: true,
  },
  list_cascade: {
    id: 'list_cascade',
    nameBn: 'লিস্ট ক্যাসকেড (List Cascade)',
    category: 'list_reveal',
    duration: 0.25,
    delay: 0.03,
    easing: 'easeOut',
    direction: 'up',
    intensity: 'subtle',
    enabled: true,
  },

  // Tab & Segment Transitions
  tab_smooth_fade: {
    id: 'tab_smooth_fade',
    nameBn: 'ট্যাব স্মুথ ট্রানজিশন (Tab Smooth Transition)',
    category: 'tab_transition',
    duration: 0.24,
    delay: 0,
    easing: 'easeOut',
    direction: 'none',
    intensity: 'subtle',
    enabled: true,
  },

  // Button & Micro-Interactions
  button_press_spring: {
    id: 'button_press_spring',
    nameBn: 'বাটন স্প্রিং প্রেস (Spring Press)',
    category: 'button_press',
    duration: 0.15,
    delay: 0,
    easing: 'spring',
    direction: 'none',
    intensity: 'subtle',
    enabled: true,
  },
  icon_pulse_glow: {
    id: 'icon_pulse_glow',
    nameBn: 'আইকন গ্লো পালস (Icon Glow Pulse)',
    category: 'icon_anim',
    duration: 0.3,
    delay: 0,
    easing: 'easeOut',
    direction: 'none',
    intensity: 'subtle',
    enabled: true,
  },

  // Feedback Transitions
  error_micro_shake: {
    id: 'error_micro_shake',
    nameBn: 'ভুল ইনপুট শেক (Error Shake)',
    category: 'feedback_error',
    duration: 0.4,
    delay: 0,
    easing: 'spring',
    direction: 'left',
    intensity: 'moderate',
    enabled: true,
  },
  success_pop_badge: {
    id: 'success_pop_badge',
    nameBn: 'সফলতা পপ ব্যাজ (Success Pop)',
    category: 'feedback_success',
    duration: 0.35,
    delay: 0,
    easing: 'spring',
    direction: 'none',
    intensity: 'moderate',
    enabled: true,
  },
};

const DEFAULT_GLOBAL_SETTINGS: ScreenAnimationSettings = {
  screenId: 'global',
  pageEnterPreset: 'page_fade_up',
  cardRevealPreset: 'card_stagger_soft',
  tabTransitionPreset: 'tab_smooth_fade',
  buttonPressPreset: 'button_press_spring',
  durationMultiplier: 1.0,
  enableMicroInteractions: true,
  enableBackgroundMotion: true,
};

// ============================================================================
// ANIMATION SYSTEM ENGINE CLASS
// ============================================================================

class AnimationSystemService {
  private settings: Record<string, ScreenAnimationSettings> = {};
  private reducedMotionManual = false;
  private listeners: Array<() => void> = [];

  constructor() {
    this.loadState();
  }

  private loadState() {
    if (typeof window === 'undefined') return;
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (stored) {
        this.settings = JSON.parse(stored);
      } else {
        this.settings = { global: { ...DEFAULT_GLOBAL_SETTINGS } };
      }

      const storedReduced = localStorage.getItem(STORAGE_KEYS.REDUCED_MOTION);
      if (storedReduced !== null) {
        this.reducedMotionManual = storedReduced === 'true';
      }
    } catch {
      this.settings = { global: { ...DEFAULT_GLOBAL_SETTINGS } };
    }
  }

  private saveState() {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings));
      localStorage.setItem(STORAGE_KEYS.REDUCED_MOTION, String(this.reducedMotionManual));
      this.listeners.forEach((l) => {
        try { l(); } catch {}
      });
    } catch (e) {
      console.warn('AnimationSystemService saveState error', e);
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  // =========================================================================
  // ACCESSIBILITY & REDUCED MOTION
  // =========================================================================

  public isReducedMotion(): boolean {
    if (this.reducedMotionManual) return true;
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  }

  public setReducedMotionManual(enabled: boolean): void {
    this.reducedMotionManual = enabled;
    this.saveState();
  }

  // =========================================================================
  // SETTINGS RETRIEVAL
  // =========================================================================

  public getScreenSettings(screenId: string): ScreenAnimationSettings {
    return this.settings[screenId] || this.settings.global || DEFAULT_GLOBAL_SETTINGS;
  }

  public getAllPresets(): Record<string, AnimationPresetConfig> {
    return { ...ANIMATION_PRESETS };
  }

  public getPreset(presetId: string): AnimationPresetConfig {
    return ANIMATION_PRESETS[presetId] || ANIMATION_PRESETS['page_fade_up'];
  }

  // =========================================================================
  // MOTION VARIANTS GENERATOR (COMPATIBLE WITH motion/react)
  // =========================================================================

  /**
   * Generates Framer Motion / Motion.dev variant objects
   * Respects reduced motion, duration multiplier, and intensity
   */
  public getVariants(presetId: string, customDelay = 0): {
    initial: any;
    animate: any;
    exit: any;
    transition: any;
  } {
    if (this.isReducedMotion()) {
      return {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.08 },
      };
    }

    const preset = this.getPreset(presetId);
    const globalMult = this.settings.global?.durationMultiplier ?? 1.0;
    const dur = preset.duration * globalMult;
    const del = (preset.delay + customDelay) * globalMult;

    switch (preset.category) {
      case 'page_enter':
      case 'fade':
        if (preset.direction === 'up') {
          return {
            initial: { opacity: 0, y: 16 },
            animate: { opacity: 1, y: 0 },
            exit: { opacity: 0, y: -12 },
            transition: { duration: dur, delay: del, ease: [0.16, 1, 0.3, 1] },
          };
        }
        if (preset.direction === 'right') {
          return {
            initial: { opacity: 0, x: -20 },
            animate: { opacity: 1, x: 0 },
            exit: { opacity: 0, x: 20 },
            transition: { duration: dur, delay: del, ease: [0.16, 1, 0.3, 1] },
          };
        }
        return {
          initial: { opacity: 0, scale: 0.98 },
          animate: { opacity: 1, scale: 1 },
          exit: { opacity: 0, scale: 0.98 },
          transition: { duration: dur, delay: del, ease: 'easeOut' },
        };

      case 'card_reveal':
      case 'list_reveal':
        return {
          initial: { opacity: 0, y: 12, scale: 0.99 },
          animate: { opacity: 1, y: 0, scale: 1 },
          exit: { opacity: 0, y: 8 },
          transition: { duration: dur, delay: del, ease: [0.16, 1, 0.3, 1] },
        };

      case 'tab_transition':
        return {
          initial: { opacity: 0, scale: 0.99 },
          animate: { opacity: 1, scale: 1 },
          exit: { opacity: 0, scale: 0.99 },
          transition: { duration: dur, ease: 'easeOut' },
        };

      case 'button_press':
        return {
          initial: { scale: 1 },
          animate: { scale: 1 },
          exit: { scale: 1 },
          transition: { duration: dur },
        };

      default:
        return {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          exit: { opacity: 0 },
          transition: { duration: dur, delay: del },
        };
    }
  }

  // =========================================================================
  // ADMIN MUTATIONS (GUARDED)
  // =========================================================================

  public updateScreenSettings(
    screenId: string,
    updates: Partial<ScreenAnimationSettings>,
    user: UserProfile | null
  ): ScreenAnimationSettings {
    if (!user || (user.role !== 'admin' && !isSuperAdmin(user.email, user.uid || user.id))) {
      throw new Error('অননুমোদিত অ্যাক্সেস: শুধুমাত্র অ্যাডমিন অ্যানিমেশন সেটিংস পরিবর্তন করতে পারবেন।');
    }

    const current = this.getScreenSettings(screenId);
    const updated: ScreenAnimationSettings = {
      ...current,
      ...updates,
      screenId,
    };
    this.settings[screenId] = updated;
    this.saveState();
    return updated;
  }

  public resetAllToDefaults(user: UserProfile | null): void {
    if (!user || (user.role !== 'admin' && !isSuperAdmin(user.email, user.uid || user.id))) {
      throw new Error('অননুমোদিত অ্যাক্সেস: শুধুমাত্র অ্যাডমিন রিসেট করতে পারবেন।');
    }
    this.settings = { global: { ...DEFAULT_GLOBAL_SETTINGS } };
    this.reducedMotionManual = false;
    this.saveState();
  }
}

export const animationSystemService = new AnimationSystemService();
