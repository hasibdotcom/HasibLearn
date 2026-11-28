/**
 * HasibLearn Centralized App Control Center Service
 * 
 * Reusable architecture for configuring, styling, ordering, and publishing
 * any user-facing component across Home, Job Solution, Subject Prep, Chapter Prep, etc.
 * 
 * SAFETY POLICY:
 * - NO arbitrary JavaScript/HTML code execution. All dynamic fields are structured and sanitized.
 * - Guarded by authorized admin checks (isSuperAdmin or role === 'admin').
 * - Supports Draft vs Published states with live interactive preview.
 * - Features Safe Delete (with child dependency warning) and Version History with Rollback.
 */

import { UserProfile } from '../types';
import { isSuperAdmin } from './authService';

export type ComponentVisibility = 'published' | 'draft' | 'hidden' | 'archived';
export type LayoutPreset = 'two_col_grid' | 'three_col_grid' | 'vertical_list' | 'compact_cards' | 'banner';

export interface DynamicSection {
  id: string;
  screenId: string;       // e.g. 'home', 'job_solution'
  titleBn: string;        // e.g. 'জব সমাধান'
  titleEn?: string;
  subtitleBn?: string;
  iconName: string;       // Lucide icon name, e.g. 'Briefcase'
  badgeTextBn?: string;
  order: number;
  visibility: ComponentVisibility;
  isLocked: boolean;
  themeId?: string;       // e.g. 'blue', 'emerald'
  animationPreset?: string;
  layout: LayoutPreset;
  expandedDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DynamicItem {
  id: string;
  sectionId: string;      // Links to DynamicSection.id
  parentId?: string;      // Hierarchy support (e.g. Teacher Recruitment -> Secondary Assistant)
  titleBn: string;
  titleEn?: string;
  subtitleBn?: string;
  descriptionBn?: string;
  iconName: string;
  badgeBn?: string;
  questionCount: number;  // Default 0 (Strict Authentic: No fake count)
  questionCountBn: string;// e.g. 'মোট প্রশ্ন : ০ টি'
  order: number;
  visibility: ComponentVisibility;
  isLocked: boolean;
  themeId?: string;       // Inherited from parent or overridden
  actionScreen?: string;  // ScreenType to navigate
  targetParams?: Record<string, any>;
  leftTabTitle?: string;  // 'সাল ভিত্তিক' or 'অধ্যায় ভিত্তিক'
  rightTabTitle?: string; // 'পরীক্ষা ভিত্তিক' or 'আপডেট প্রশ্ন'
  createdAt: string;
  updatedAt: string;
}

export interface DynamicBanner {
  id: string;
  screenId: string;
  titleBn: string;
  subtitleBn: string;
  badgeBn?: string;
  buttonTextBn: string;
  actionScreen: string;
  gradient: string;
  visibility: ComponentVisibility;
  order: number;
}

export interface AppControlVersion {
  version: number;
  timestamp: string;
  publishedBy: string;
  changeSummary: string;
  sections: DynamicSection[];
  items: DynamicItem[];
  banners: DynamicBanner[];
}

const STORAGE_KEYS = {
  PUBLISHED_SECTIONS: 'hasiblearn_ctrl_sections_pub_v3',
  PUBLISHED_ITEMS: 'hasiblearn_ctrl_items_pub_v3',
  PUBLISHED_BANNERS: 'hasiblearn_ctrl_banners_pub_v3',
  DRAFT_SECTIONS: 'hasiblearn_ctrl_sections_draft_v3',
  DRAFT_ITEMS: 'hasiblearn_ctrl_items_draft_v3',
  DRAFT_BANNERS: 'hasiblearn_ctrl_banners_draft_v3',
  HISTORY: 'hasiblearn_ctrl_history_v3',
};

// ============================================================================
// INITIAL SEED ARCHITECTURE
// ============================================================================

const SEED_SECTIONS: DynamicSection[] = [
  {
    id: 'sec_job_solution',
    screenId: 'home',
    titleBn: 'জব সমাধান',
    titleEn: 'Job Solution',
    subtitleBn: 'বিসিএস, ব্যাংক, প্রাথমিক শিক্ষক ও সরকারি নিয়োগ',
    iconName: 'Briefcase',
    order: 1,
    visibility: 'published',
    isLocked: false,
    themeId: 'blue',
    animationPreset: 'card_stagger_soft',
    layout: 'two_col_grid',
    expandedDefault: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'sec_subject_prep',
    screenId: 'home',
    titleBn: 'বিষয়ভিত্তিক প্রস্তুতি',
    titleEn: 'Subject Preparation',
    subtitleBn: '১১টি বিষয়ের সুবিন্যস্ত প্রশ্ন ও প্রস্তুতি',
    iconName: 'BookOpen',
    order: 2,
    visibility: 'published',
    isLocked: false,
    themeId: 'indigo',
    animationPreset: 'card_stagger_soft',
    layout: 'two_col_grid',
    expandedDefault: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'sec_chapter_prep',
    screenId: 'home',
    titleBn: 'অধ্যায় ভিত্তিক প্রস্তুতি',
    titleEn: 'Chapter Preparation',
    subtitleBn: 'অধ্যায় অনুযায়ী নিয়মিত প্রস্তুতি ও আপডেট প্রশ্ন',
    iconName: 'Bookmark',
    order: 3,
    visibility: 'published',
    isLocked: false,
    themeId: 'teal',
    animationPreset: 'card_stagger_soft',
    layout: 'two_col_grid',
    expandedDefault: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

// 7 Job Solution Categories (Authentic 0 question count)
const SEED_JOB_ITEMS: DynamicItem[] = [
  {
    id: 'job_bcs_preli',
    sectionId: 'sec_job_solution',
    titleBn: 'বিসিএস প্রিলিমিনারি',
    subtitleBn: '১০ম থেকে ৫০তম বিসিএস প্রিলিমিনারি',
    iconName: 'Award',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    order: 1,
    visibility: 'published',
    isLocked: false,
    themeId: 'blue',
    leftTabTitle: 'সাল ভিত্তিক',
    rightTabTitle: 'পরীক্ষা ভিত্তিক',
    actionScreen: 'category_hub',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'job_teacher_recruit',
    sectionId: 'sec_job_solution',
    titleBn: 'শিক্ষক নিয়োগ',
    subtitleBn: 'মাধ্যমিক বিদ্যালয়, প্রাথমিক সহকারী ও এনটিআরসিএ',
    iconName: 'School',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    order: 2,
    visibility: 'published',
    isLocked: false,
    themeId: 'emerald',
    leftTabTitle: 'সাল ভিত্তিক',
    rightTabTitle: 'পরীক্ষা ভিত্তিক',
    actionScreen: 'category_hub',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'job_bank_jobs',
    sectionId: 'sec_job_solution',
    titleBn: 'ব্যাংক জবস',
    subtitleBn: 'বাংলাদেশ ব্যাংক ও সমন্বিত সরকারি ব্যাংক',
    iconName: 'Landmark',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    order: 3,
    visibility: 'published',
    isLocked: false,
    themeId: 'cyan',
    leftTabTitle: 'সাল ভিত্তিক',
    rightTabTitle: 'পরীক্ষা ভিত্তিক',
    actionScreen: 'category_hub',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'job_ministries',
    sectionId: 'sec_job_solution',
    titleBn: 'বিভিন্ন মন্ত্রণালয়',
    subtitleBn: 'নন-ক্যাডার বিভিন্ন গ্রেডের নিয়োগ',
    iconName: 'Building2',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    order: 4,
    visibility: 'published',
    isLocked: false,
    themeId: 'sky',
    leftTabTitle: 'সাল ভিত্তিক',
    rightTabTitle: 'পরীক্ষা ভিত্তিক',
    actionScreen: 'category_hub',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'job_edu_officer',
    sectionId: 'sec_job_solution',
    titleBn: 'শিক্ষা অফিসার',
    subtitleBn: 'উপজেলা শিক্ষা অফিসার ও শিক্ষা ক্যাডার',
    iconName: 'GraduationCap',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    order: 5,
    visibility: 'published',
    isLocked: false,
    themeId: 'purple',
    leftTabTitle: 'সাল ভিত্তিক',
    rightTabTitle: 'পরীক্ষা ভিত্তিক',
    actionScreen: 'category_hub',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'job_judicial',
    sectionId: 'sec_job_solution',
    titleBn: 'জুডিসিয়াল সার্ভিস',
    subtitleBn: 'সহকারী জজ ও জুডিসিয়াল পরীক্ষা',
    iconName: 'Scale',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    order: 6,
    visibility: 'published',
    isLocked: false,
    themeId: 'amber',
    leftTabTitle: 'সাল ভিত্তিক',
    rightTabTitle: 'পরীক্ষা ভিত্তিক',
    actionScreen: 'category_hub',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'job_admission',
    sectionId: 'sec_job_solution',
    titleBn: 'ভর্তি পরীক্ষা',
    subtitleBn: 'বিশ্ববিদ্যালয় ও মেডিকেল ভর্তি বিগত প্রশ্ন',
    iconName: 'BookOpen',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    order: 7,
    visibility: 'published',
    isLocked: false,
    themeId: 'rose',
    leftTabTitle: 'সাল ভিত্তিক',
    rightTabTitle: 'পরীক্ষা ভিত্তিক',
    actionScreen: 'category_hub',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

// 11 Subject-wise items
const SEED_SUBJECT_ITEMS: DynamicItem[] = [
  'বাংলা ভাষা ও সাহিত্য',
  'ইংরেজি ভাষা',
  'গাণিতিক যুক্তি',
  'বাংলাদেশ বিষয়াবলী',
  'আন্তর্জাতিক বিষয়াবলী',
  'সাধারণ জ্ঞান',
  'কম্পিউটার ও তথ্য প্রযুক্তি',
  'নৈতিকতা মূল্যবোধ',
  'ভূগোল ও পরিবেশ',
  'মানসিক দক্ষতা',
  'আইন',
].map((titleBn, idx) => ({
  id: `subj_prep_${idx + 1}`,
  sectionId: 'sec_subject_prep',
  titleBn,
  subtitleBn: 'পূর্ণাঙ্গ বিষয়ভিত্তিক প্রস্তুতি',
  iconName: 'BookOpen',
  questionCount: 0,
  questionCountBn: 'মোট প্রশ্ন : ০ টি',
  order: idx + 1,
  visibility: 'published',
  isLocked: false,
  themeId: 'indigo',
  leftTabTitle: 'অধ্যায় ভিত্তিক',
  rightTabTitle: 'পরীক্ষা ভিত্তিক',
  actionScreen: 'category_hub',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}));

// 11 Chapter-wise items
const SEED_CHAPTER_ITEMS: DynamicItem[] = [
  'বাংলা ভাষা ও সাহিত্য',
  'ইংরেজি ভাষা',
  'গাণিতিক যুক্তি',
  'বাংলাদেশ বিষয়াবলী',
  'আন্তর্জাতিক বিষয়াবলী',
  'সাধারণ জ্ঞান',
  'কম্পিউটার ও তথ্য প্রযুক্তি',
  'নৈতিকতা মূল্যবোধ',
  'ভূগোল ও পরিবেশ',
  'মানসিক দক্ষতা',
  'সাম্প্রতিক বিষয়াবলী',
].map((titleBn, idx) => ({
  id: `chap_prep_${idx + 1}`,
  sectionId: 'sec_chapter_prep',
  titleBn,
  subtitleBn: 'অধ্যায়ভিত্তিক পূর্ণাঙ্গ অনুশীলন',
  iconName: 'Layers',
  questionCount: 0,
  questionCountBn: 'মোট প্রশ্ন : ০ টি',
  order: idx + 1,
  visibility: 'published',
  isLocked: false,
  themeId: 'teal',
  leftTabTitle: 'অধ্যায় ভিত্তিক',
  rightTabTitle: 'আপডেট প্রশ্ন',
  actionScreen: 'category_hub',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}));

// ============================================================================
// APP CONTROL SERVICE CLASS
// ============================================================================

class AppControlService {
  private publishedSections: DynamicSection[] = [];
  private publishedItems: DynamicItem[] = [];
  private publishedBanners: DynamicBanner[] = [];

  private draftSections: DynamicSection[] = [];
  private draftItems: DynamicItem[] = [];
  private draftBanners: DynamicBanner[] = [];

  private history: AppControlVersion[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.loadState();
  }

  private loadState() {
    if (typeof window === 'undefined') return;
    try {
      const pubSec = localStorage.getItem(STORAGE_KEYS.PUBLISHED_SECTIONS);
      if (pubSec) {
        this.publishedSections = JSON.parse(pubSec);
      } else {
        this.publishedSections = [...SEED_SECTIONS];
      }

      const pubItems = localStorage.getItem(STORAGE_KEYS.PUBLISHED_ITEMS);
      if (pubItems) {
        this.publishedItems = JSON.parse(pubItems);
      } else {
        this.publishedItems = [
          ...SEED_JOB_ITEMS,
          ...SEED_SUBJECT_ITEMS,
          ...SEED_CHAPTER_ITEMS,
        ];
      }

      const pubBanners = localStorage.getItem(STORAGE_KEYS.PUBLISHED_BANNERS);
      if (pubBanners) {
        this.publishedBanners = JSON.parse(pubBanners);
      } else {
        this.publishedBanners = [
          {
            id: 'banner_live_pro',
            screenId: 'home',
            titleBn: 'Hasib Learn প্রো মেম্বারশিপ',
            subtitleBn: 'সকল বিগত প্রশ্ন সমাধান ও লাইভ মডেল টেস্ট এক্সেস করুন',
            badgeBn: 'প্রস্তুতি পোর্টাল',
            buttonTextBn: 'বিস্তারিত দেখুন',
            actionScreen: 'premium',
            gradient: 'from-blue-600 via-indigo-600 to-cyan-500',
            visibility: 'published',
            order: 1,
          },
        ];
      }

      // Initialize Draft from Published if empty
      const draftSec = localStorage.getItem(STORAGE_KEYS.DRAFT_SECTIONS);
      this.draftSections = draftSec ? JSON.parse(draftSec) : JSON.parse(JSON.stringify(this.publishedSections));

      const draftItm = localStorage.getItem(STORAGE_KEYS.DRAFT_ITEMS);
      this.draftItems = draftItm ? JSON.parse(draftItm) : JSON.parse(JSON.stringify(this.publishedItems));

      const draftBan = localStorage.getItem(STORAGE_KEYS.DRAFT_BANNERS);
      this.draftBanners = draftBan ? JSON.parse(draftBan) : JSON.parse(JSON.stringify(this.publishedBanners));

      const hist = localStorage.getItem(STORAGE_KEYS.HISTORY);
      if (hist) {
        this.history = JSON.parse(hist);
      } else {
        this.history = [
          {
            version: 1,
            timestamp: new Date().toISOString(),
            publishedBy: 'System',
            changeSummary: 'প্রাথমিক বেস কনফিগারেশন তৈরি করা হয়েছে',
            sections: JSON.parse(JSON.stringify(this.publishedSections)),
            items: JSON.parse(JSON.stringify(this.publishedItems)),
            banners: JSON.parse(JSON.stringify(this.publishedBanners)),
          },
        ];
      }
    } catch {
      this.publishedSections = [...SEED_SECTIONS];
      this.publishedItems = [...SEED_JOB_ITEMS, ...SEED_SUBJECT_ITEMS, ...SEED_CHAPTER_ITEMS];
      this.draftSections = JSON.parse(JSON.stringify(this.publishedSections));
      this.draftItems = JSON.parse(JSON.stringify(this.publishedItems));
    }
  }

  private saveDraft() {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEYS.DRAFT_SECTIONS, JSON.stringify(this.draftSections));
      localStorage.setItem(STORAGE_KEYS.DRAFT_ITEMS, JSON.stringify(this.draftItems));
      localStorage.setItem(STORAGE_KEYS.DRAFT_BANNERS, JSON.stringify(this.draftBanners));
      this.notifyListeners();
    } catch (e) {
      console.warn('AppControlService: saveDraft failed', e);
    }
  }

  private savePublished(publishedBy: string, summary: string) {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEYS.PUBLISHED_SECTIONS, JSON.stringify(this.publishedSections));
      localStorage.setItem(STORAGE_KEYS.PUBLISHED_ITEMS, JSON.stringify(this.publishedItems));
      localStorage.setItem(STORAGE_KEYS.PUBLISHED_BANNERS, JSON.stringify(this.publishedBanners));

      // Append to history
      const newVersion = (this.history[0]?.version || 0) + 1;
      const historyEntry: AppControlVersion = {
        version: newVersion,
        timestamp: new Date().toISOString(),
        publishedBy,
        changeSummary: summary,
        sections: JSON.parse(JSON.stringify(this.publishedSections)),
        items: JSON.parse(JSON.stringify(this.publishedItems)),
        banners: JSON.parse(JSON.stringify(this.publishedBanners)),
      };

      this.history = [historyEntry, ...this.history.slice(0, 19)];
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(this.history));
      this.notifyListeners();
    } catch (e) {
      console.warn('AppControlService: savePublished failed', e);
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
      try { l(); } catch {}
    });
  }

  public isAdmin(user: UserProfile | null | undefined): boolean {
    if (!user) return false;
    return user.role === 'admin' || isSuperAdmin(user.email, user.uid || user.id);
  }

  private assertAdmin(user: UserProfile | null | undefined) {
    if (!this.isAdmin(user)) {
      throw new Error('অননুমোদিত অ্যাক্সেস: শুধুমাত্র প্ল্যাটফর্ম অ্যাডমিন এই কাজটি সম্পাদন করতে পারেন।');
    }
  }

  // =========================================================================
  // CONSUMPTION APIS (USER APP ONLY ACCESSES PUBLISHED ITEMS)
  // =========================================================================

  /**
   * For the live user app: returns only PUBLISHED items and sections
   */
  public getSections(screenId = 'home', isPreview = false): DynamicSection[] {
    const list = isPreview ? this.draftSections : this.publishedSections;
    return list
      .filter((s) => s.screenId === screenId && (isPreview || s.visibility === 'published'))
      .sort((a, b) => a.order - b.order);
  }

  public getItemsBySection(sectionId: string, isPreview = false): DynamicItem[] {
    const list = isPreview ? this.draftItems : this.publishedItems;
    return list
      .filter((i) => i.sectionId === sectionId && (isPreview || i.visibility === 'published'))
      .sort((a, b) => a.order - b.order);
  }

  public getItemById(itemId: string, isPreview = false): DynamicItem | undefined {
    const list = isPreview ? this.draftItems : this.publishedItems;
    return list.find((i) => i.id === itemId);
  }

  public getBanners(screenId = 'home', isPreview = false): DynamicBanner[] {
    const list = isPreview ? this.draftBanners : this.publishedBanners;
    return list
      .filter((b) => b.screenId === screenId && (isPreview || b.visibility === 'published'))
      .sort((a, b) => a.order - b.order);
  }

  // =========================================================================
  // CONTROL CENTER CRUD & REORDER (MUTATES DRAFT)
  // =========================================================================

  public createSection(
    sectionData: Omit<DynamicSection, 'id' | 'createdAt' | 'updatedAt'>,
    user: UserProfile | null
  ): DynamicSection {
    this.assertAdmin(user);
    const newSection: DynamicSection = {
      ...sectionData,
      id: `sec_${Date.now()}`,
      order: this.draftSections.length + 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.draftSections.push(newSection);
    this.saveDraft();
    return newSection;
  }

  public updateSection(
    id: string,
    updates: Partial<DynamicSection>,
    user: UserProfile | null
  ): DynamicSection {
    this.assertAdmin(user);
    const idx = this.draftSections.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('সেকশন খুঁজে পাওয়া যায়নি');
    this.draftSections[idx] = {
      ...this.draftSections[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.saveDraft();
    return this.draftSections[idx];
  }

  public deleteSection(id: string, user: UserProfile | null): { success: boolean; childCount: number } {
    this.assertAdmin(user);
    const childItems = this.draftItems.filter((i) => i.sectionId === id);
    if (childItems.length > 0) {
      // Soft-archive children
      childItems.forEach((child) => {
        child.visibility = 'archived';
      });
    }
    this.draftSections = this.draftSections.filter((s) => s.id !== id);
    this.saveDraft();
    return { success: true, childCount: childItems.length };
  }

  public reorderSections(orderedIds: string[], user: UserProfile | null): void {
    this.assertAdmin(user);
    orderedIds.forEach((id, index) => {
      const s = this.draftSections.find((sec) => sec.id === id);
      if (s) {
        s.order = index + 1;
        s.updatedAt = new Date().toISOString();
      }
    });
    this.saveDraft();
  }

  public createItem(
    itemData: Omit<DynamicItem, 'id' | 'createdAt' | 'updatedAt'>,
    user: UserProfile | null
  ): DynamicItem {
    this.assertAdmin(user);
    const newItem: DynamicItem = {
      ...itemData,
      id: `item_${Date.now()}`,
      questionCount: 0, // Strict authentic: 0
      questionCountBn: 'মোট প্রশ্ন : ০ টি',
      order: this.draftItems.filter((i) => i.sectionId === itemData.sectionId).length + 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.draftItems.push(newItem);
    this.saveDraft();
    return newItem;
  }

  public updateItem(
    id: string,
    updates: Partial<DynamicItem>,
    user: UserProfile | null
  ): DynamicItem {
    this.assertAdmin(user);
    const idx = this.draftItems.findIndex((i) => i.id === id);
    if (idx === -1) throw new Error('আইটেম খুঁজে পাওয়া যায়নি');
    this.draftItems[idx] = {
      ...this.draftItems[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.saveDraft();
    return this.draftItems[idx];
  }

  public deleteItem(id: string, user: UserProfile | null): boolean {
    this.assertAdmin(user);
    const before = this.draftItems.length;
    this.draftItems = this.draftItems.filter((i) => i.id !== id);
    this.saveDraft();
    return this.draftItems.length < before;
  }

  public reorderItems(orderedIds: string[], user: UserProfile | null): void {
    this.assertAdmin(user);
    orderedIds.forEach((id, index) => {
      const itm = this.draftItems.find((i) => i.id === id);
      if (itm) {
        itm.order = index + 1;
        itm.updatedAt = new Date().toISOString();
      }
    });
    this.saveDraft();
  }

  // =========================================================================
  // PUBLISH & ROLLBACK APIS
  // =========================================================================

  /**
   * Has pending uncommitted changes in draft
   */
  public hasDraftChanges(): boolean {
    return (
      JSON.stringify(this.draftSections) !== JSON.stringify(this.publishedSections) ||
      JSON.stringify(this.draftItems) !== JSON.stringify(this.publishedItems) ||
      JSON.stringify(this.draftBanners) !== JSON.stringify(this.publishedBanners)
    );
  }

  /**
   * Publish all draft changes to live user-facing view
   */
  public publishChanges(user: UserProfile | null, summary?: string): void {
    this.assertAdmin(user);
    this.publishedSections = JSON.parse(JSON.stringify(this.draftSections));
    this.publishedItems = JSON.parse(JSON.stringify(this.draftItems));
    this.publishedBanners = JSON.parse(JSON.stringify(this.draftBanners));

    this.savePublished(
      user?.email || 'Admin',
      summary || 'অ্যাডমিন কন্ট্রোল সেন্টার থেকে লাইভ পরিবর্তন প্রকাশ করা হয়েছে'
    );
  }

  /**
   * Discard draft and revert back to currently published configuration
   */
  public discardDraft(user: UserProfile | null): void {
    this.assertAdmin(user);
    this.draftSections = JSON.parse(JSON.stringify(this.publishedSections));
    this.draftItems = JSON.parse(JSON.stringify(this.publishedItems));
    this.draftBanners = JSON.parse(JSON.stringify(this.publishedBanners));
    this.saveDraft();
  }

  public getHistory(): AppControlVersion[] {
    return [...this.history];
  }

  /**
   * 1-Click Rollback to any past published configuration version
   */
  public rollbackToVersion(versionNumber: number, user: UserProfile | null): boolean {
    this.assertAdmin(user);
    const target = this.history.find((h) => h.version === versionNumber);
    if (!target) return false;

    this.publishedSections = JSON.parse(JSON.stringify(target.sections));
    this.publishedItems = JSON.parse(JSON.stringify(target.items));
    this.publishedBanners = JSON.parse(JSON.stringify(target.banners));

    this.draftSections = JSON.parse(JSON.stringify(target.sections));
    this.draftItems = JSON.parse(JSON.stringify(target.items));
    this.draftBanners = JSON.parse(JSON.stringify(target.banners));

    this.saveDraft();
    this.savePublished(user?.email || 'Admin', `ভার্সন #${versionNumber}-এ রোলব্যাক সম্পন্ন`);
    return true;
  }
}

export const appControlService = new AppControlService();
