/**
 * HasibLearn Digital Flashcard Management Service
 * 
 * Provides:
 * 1. Flashcard Set CRUD (Title, Category, Card Count, Premium, Status)
 * 2. Flashcard Item CRUD (Question, Answer, Explanation/Tip, Subject, Order)
 * 3. LocalStorage caching + Backend API synchronization
 * 4. Real-time subscription for live app updates across all student devices
 * 5. Strict role validation for admin operations
 */

import { safeApiFetch } from './apiConfig';
import { UserProfile } from '../types';
import { authService, isSuperAdmin } from './authService';
import { liveUpdateService } from './liveUpdateService';

export interface FlashcardSet {
  id: string;
  titleBn: string;
  category: string;
  totalCards: number;
  order: number;
  isPremium: boolean;
  status: 'published' | 'draft';
  createdAt: string;
  updatedAt: string;
}

export interface FlashcardItem {
  id: string;
  setId: string;
  subject: string;
  question: string;
  answer: string;
  tip?: string;
  order: number;
  status: 'published' | 'draft';
  isDeleted?: boolean;
  createdAt: string;
  updatedAt: string;
}

const STORAGE_SETS_KEY = 'hasiblearn_flashcard_sets_v1';
const STORAGE_CARDS_KEY = 'hasiblearn_flashcard_items_v1';

// Authentic high-yield seed data for Job Solution, BCS, and Teacher Recruitment
const SEED_FLASHCARD_SETS: FlashcardSet[] = [
  {
    id: 'set_bcs_bangladesh',
    titleBn: 'বিসিএস বাংলাদেশ বিষয়াবলি স্পেশাল',
    category: 'বাংলাদেশ বিষয়াবলি',
    totalCards: 5,
    order: 1,
    isPremium: false,
    status: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'set_bangla_grammar',
    titleBn: 'বাংলা ব্যাকরণ ও সাহিত্য রিভিশন',
    category: 'বাংলা ভাষা ও সাহিত্য',
    totalCards: 4,
    order: 2,
    isPremium: false,
    status: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'set_general_science',
    titleBn: 'সাধারণ বিজ্ঞান ও তথ্যপ্রযুক্তি',
    category: 'সাধারণ বিজ্ঞান ও প্রযুক্তি',
    totalCards: 4,
    order: 3,
    isPremium: false,
    status: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'set_international_affairs',
    titleBn: 'আন্তর্জাতিক সংস্থা ও সাম্প্রতিক চুক্তি',
    category: 'আন্তর্জাতিক বিষয়াবলি',
    totalCards: 3,
    order: 4,
    isPremium: false,
    status: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
];

const SEED_FLASHCARD_ITEMS: FlashcardItem[] = [
  // Set 1: Bangladesh Affairs
  {
    id: 'fc_bd_01',
    setId: 'set_bcs_bangladesh',
    subject: 'বাংলাদেশ বিষয়াবলি',
    question: 'মুজিবনগর সরকারের শপথ গ্রহণ অনুষ্ঠান কোথায় এবং কত তারিখে অনুষ্ঠিত হয়?',
    answer: 'মেহেরপুরের বৈদ্যনাথতলার ভবেরপাড়ায় (বর্তমান মুজিবনগর), ১৭ এপ্রিল ১৯৭১।',
    tip: '১০ এপ্রিল ১৯৭১ সরকার গঠিত হয় এবং ১৭ এপ্রিল আনুষ্ঠানিকভাবে শপথ গ্রহণ করে।',
    order: 1,
    status: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'fc_bd_02',
    setId: 'set_bcs_bangladesh',
    subject: 'বাংলাদেশ বিষয়াবলি',
    question: 'বাংলাদেশের সংবিধানের অভিভাবক ও ব্যাখ্যাকারক কে?',
    answer: 'বাংলাদেশ সুপ্রিম কোর্ট (Supreme Court of Bangladesh)।',
    tip: 'সংবিধানের অনুচ্ছেদ ১০২ অনুযায়ী সুপ্রিম কোর্ট মৌলিক অধিকার রক্ষায় রিট জারি করতে পারে।',
    order: 2,
    status: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'fc_bd_03',
    setId: 'set_bcs_bangladesh',
    subject: 'বাংলাদেশ বিষয়াবলি',
    question: 'ঐতিহাসিক ৭ই মার্চের ভাষণকে ইউনেস্কো কোন তালিকায় অন্তর্ভুক্ত করেছে?',
    answer: 'Memory of the World International Register (৩০ অক্টোবর ২০১৭)।',
    tip: 'এটি আন্তর্জাতিক ঐতিহাসিক প্রামাণ্য দলিল হিসেবে স্বীকৃতি পেয়েছে।',
    order: 3,
    status: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'fc_bd_04',
    setId: 'set_bcs_bangladesh',
    subject: 'বাংলাদেশ বিষয়াবলি',
    question: 'বাংলাদেশের বৃহত্তম স্থলবন্দর কোনটি?',
    answer: 'বেনাপোল স্থলবন্দর (শার্শা, যশোর)।',
    tip: 'ভারতের পেট্রাপোলের বিপরীতে অবস্থিত এবং এটি দিয়ে সবচেয়ে বেশি আমদানি-রপ্তানি হয়।',
    order: 4,
    status: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'fc_bd_05',
    setId: 'set_bcs_bangladesh',
    subject: 'বাংলাদেশ বিষয়াবলি',
    question: 'মুক্তিযুদ্ধে একমাত্র বিদেশি বীরপ্রতীক খেতাবপ্রাপ্ত মুক্তিযোদ্ধা কে?',
    answer: 'ডব্লিউ এ এস ওডারল্যান্ড (অস্ট্রেলিয়ার নাগরিক, নেদারল্যান্ডসে জন্ম)।',
    tip: 'বাটা সু কোম্পানির জেনারেল ম্যানেজার হিসেবে তিনি মুক্তিযোদ্ধাদের গোপনে অস্ত্র ও তথ্য দিতেন।',
    order: 5,
    status: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },

  // Set 2: Bangla
  {
    id: 'fc_bn_01',
    setId: 'set_bangla_grammar',
    subject: 'বাংলা ব্যাকরণ',
    question: 'বাংলা সাহিত্যের প্রাচীনতম নিদর্শন চর্যাপদ কে, কোথা থেকে আবিষ্কার করেন?',
    answer: 'মহামহোপাধ্যায় হরপ্রসাদ শাস্ত্রী, ১৯০৭ সালে নেপালের রাজদরবারের রয়েল লাইব্রেরি থেকে।',
    tip: '১৯১৬ সালে বঙ্গীয় সাহিত্য পরিষদ থেকে "হাজার বছরের পুরাণ বাঙ্গালা ভাষায় রচিত বৌদ্ধগান ও দোহা" নামে প্রকাশিত হয়।',
    order: 1,
    status: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'fc_bn_02',
    setId: 'set_bangla_grammar',
    subject: 'বাংলা ব্যাকরণ',
    question: 'বাংলা ব্যাকরণের প্রধান চারটি আলোচ্য বিষয় কী কী?',
    answer: 'ধ্বনিমূল/ধ্বনিবিজ্ঞান (Phonology), রূপমূল/শব্দতত্ত্ব (Morphology), বাক্যতত্ত্ব (Syntax), এবং অর্থতত্ত্ব (Semantics)।',
    tip: 'নতুন ব্যাকরণে ছন্দ ও অলংকারকেও আলোচনা করা হয়, তবে মূল ভিত্তি এই চারটি।',
    order: 2,
    status: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'fc_bn_03',
    setId: 'set_bangla_grammar',
    subject: 'বাংলা ব্যাকরণ',
    question: '"হাতাহাতি", "কানাকানি", "লাঠালাঠি" — কোন সমাসের উদাহরণ?',
    answer: 'ব্যতিহার বহুব্রীহি সমাস।',
    tip: 'একই জাতীয় ক্রিয়ার পারস্পরিক বিনিময় বোঝালে ব্যতিহার বহুব্রীহি হয়।',
    order: 3,
    status: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'fc_bn_04',
    setId: 'set_bangla_grammar',
    subject: 'বাংলা সাহিত্য',
    question: 'মাইকেল মধুসূদন দত্তের "মেঘনাদবধ কাব্য" কোন ছন্দে রচিত এবং এতে কয়টি সর্গ আছে?',
    answer: 'অমিত্রাক্ষর ছন্দ (অক্ষরবৃত্তের রূপভেদ), এতে মোট ৯টি সর্গ রয়েছে।',
    tip: '১৮৬১ সালে এটি প্রকাশিত হয়। এটি বাংলা সাহিত্যের প্রথম সার্থক মহাকাব্য।',
    order: 4,
    status: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },

  // Set 3: General Science
  {
    id: 'fc_sci_01',
    setId: 'set_general_science',
    subject: 'সাধারণ বিজ্ঞান',
    question: 'বায়ুমণ্ডলে সর্বাধিক পরিমাণে প্রাপ্ত নিষ্ক্রিয় গ্যাস কোনটি?',
    answer: 'আর্গন (Argon - Ar), পরিমাণ প্রায় ০.৯৩%।',
    tip: 'সামগ্রিকভাবে বায়ুমণ্ডলে সবচেয়ে বেশি গ্যাস নাইট্রোজেন (৭৮.০৮%)।',
    order: 1,
    status: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'fc_sci_02',
    setId: 'set_general_science',
    subject: 'তথ্যপ্রযুক্তি',
    question: 'কম্পিউটারের অস্থায়ী মেমোরি (Volatile Memory) কোনটি?',
    answer: 'RAM (Random Access Memory)। বিদ্যুৎ প্রবাহ বন্ধ হলে এর তথ্য মুছে যায়।',
    tip: 'ROM (Read Only Memory) হলো স্থায়ী বা Non-volatile মেমোরি।',
    order: 2,
    status: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'fc_sci_03',
    setId: 'set_general_science',
    subject: 'সাধারণ বিজ্ঞান',
    question: 'মানবদেহের রক্তচাপ পরিমাপক যন্ত্রের নাম কী?',
    answer: 'স্ফিগমোম্যানোমিটার (Sphygmomanometer)।',
    tip: 'স্বাভাবিক সুস্থ প্রাপ্তবয়স্ক মানুষের রক্তচাপ ১২০/৮০ মিমি পারদ।',
    order: 3,
    status: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'fc_sci_04',
    setId: 'set_general_science',
    subject: 'সাধারণ বিজ্ঞান',
    question: 'সবুজ উদ্ভিদে সালোকসংশ্লেষণ প্রক্রিয়ায় উৎপন্ন উপজাত (Byproduct) কোনটি?',
    answer: 'অক্সিজেন (O₂)।',
    tip: 'পানি (H₂O) বিয়োজনের ফলেই এই অক্সিজেন মুক্ত হয়।',
    order: 4,
    status: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },

  // Set 4: International Affairs
  {
    id: 'fc_intl_01',
    setId: 'set_international_affairs',
    subject: 'আন্তর্জাতিক বিষয়াবলি',
    question: 'জাতিসংঘের বর্তমান সদস্য সংখ্যা কত এবং সর্বশেষ সদস্য রাষ্ট্র কোনটি?',
    answer: '১৯৩টি রাষ্ট্র। সর্বশেষ সদস্য দক্ষিণ সুদান (১৪ জুলাই ২০১১)।',
    tip: 'জাতিসংঘের স্থায়ী পর্যবেক্ষক রাষ্ট্র ২টি: ভ্যাটিকান সিটি ও ফিলিস্তিন।',
    order: 1,
    status: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'fc_intl_02',
    setId: 'set_international_affairs',
    subject: 'আন্তর্জাতিক বিষয়াবলি',
    question: 'বিশ্ব বাণিজ্য সংস্থা (WTO)-এর সদর দপ্তর কোথায় অবস্থিত?',
    answer: 'জেনেভা, সুইজারল্যান্ড। এটি ১ জানুয়ারি ১৯৯৫ সালে প্রতিষ্ঠিত হয়।',
    tip: 'WTO-এর পূর্বসূরী সংস্থা ছিল GATT (General Agreement on Tariffs and Trade)।',
    order: 2,
    status: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'fc_intl_03',
    setId: 'set_international_affairs',
    subject: 'আন্তর্জাতিক বিষয়াবলি',
    question: 'আন্তর্জাতিক আদালত (ICJ)-এর সদর দপ্তর কোথায় এবং এতে বিচারক সংখ্যা কত?',
    answer: 'হেগ, নেদারল্যান্ডস। এতে ১৫ জন বিচারক ৯ বছর মেয়াদে নিযুক্ত হন।',
    tip: 'প্রতি ৩ বছর পর পর ৫ জন বিচারক অবসরে যান ও নতুন বিচারক নির্বাচিত হন।',
    order: 3,
    status: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
];

class FlashcardService {
  private sets: Map<string, FlashcardSet> = new Map();
  private cards: Map<string, FlashcardItem> = new Map();
  private listeners: Set<() => void> = new Set();
  private isLoaded: boolean = false;

  constructor() {
    this.initLocal();
    this.syncWithBackend();
    liveUpdateService.subscribeToContentUpdates((event) => {
      if (
        event.type === 'content_version_changed' ||
        event.type === 'full_refresh' ||
        (event.type === 'content_updated' &&
          (event.payload?.entity === 'flashcard_set' || event.payload?.entity === 'flashcard_card'))
      ) {
        this.syncWithBackend();
      }
    });
  }

  private initLocal(): void {
    try {
      SEED_FLASHCARD_SETS.forEach((s) => this.sets.set(s.id, { ...s }));
      SEED_FLASHCARD_ITEMS.forEach((c) => this.cards.set(c.id, { ...c }));

      if (typeof localStorage !== 'undefined') {
        const storedSets = localStorage.getItem(STORAGE_SETS_KEY);
        if (storedSets) {
          const parsed: FlashcardSet[] = JSON.parse(storedSets);
          if (Array.isArray(parsed) && parsed.length > 0) {
            parsed.forEach((s) => {
              if (s && s.id) this.sets.set(s.id, s);
            });
          }
        }

        const storedCards = localStorage.getItem(STORAGE_CARDS_KEY);
        if (storedCards) {
          const parsed: FlashcardItem[] = JSON.parse(storedCards);
          if (Array.isArray(parsed) && parsed.length > 0) {
            parsed.forEach((c) => {
              if (c && c.id) this.cards.set(c.id, c);
            });
          }
        }
      }
      this.recalculateAllSetCardCounts();
    } catch (e) {
      console.warn('[FlashcardService] Local init warning:', e);
    }
  }

  private recalculateAllSetCardCounts(): void {
    this.sets.forEach((set) => {
      const activeCards = Array.from(this.cards.values()).filter(
        (c) => c.setId === set.id && !c.isDeleted && c.status === 'published'
      );
      set.totalCards = activeCards.length;
    });
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    this.persistLocal();
    this.listeners.forEach((cb) => {
      try {
        cb();
      } catch (e) {
        console.error('[FlashcardService] notify error:', e);
      }
    });
  }

  private persistLocal(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_SETS_KEY, JSON.stringify(Array.from(this.sets.values())));
        localStorage.setItem(STORAGE_CARDS_KEY, JSON.stringify(Array.from(this.cards.values())));
      }
    } catch (e) {
      console.warn('[FlashcardService] persist warning:', e);
    }
  }

  public async syncWithBackend(): Promise<void> {
    try {
      const currentUser = authService.getCurrentUserSync();
      const userIsAdmin = this.isAdmin(currentUser);
      let res = userIsAdmin
        ? await safeApiFetch('/api/admin/flashcards', { timeoutMs: 3500 })
        : await safeApiFetch('/api/flashcards', { timeoutMs: 3500 });

      if (userIsAdmin && !res?.ok) {
        res = await safeApiFetch('/api/flashcards', { timeoutMs: 3500 });
      }

      if (res && res.ok && res.data) {
        const hiddenSetIds = new Set<string>(
          Array.isArray(res.data.hiddenSetIds)
            ? res.data.hiddenSetIds
            : Array.isArray(res.data.deletedSetIds)
              ? res.data.deletedSetIds
              : []
        );
        const hiddenCardIds = new Set<string>(
          Array.isArray(res.data.hiddenCardIds)
            ? res.data.hiddenCardIds
            : Array.isArray(res.data.deletedCardIds)
              ? res.data.deletedCardIds
              : []
        );

        const nextSets = new Map<string, FlashcardSet>();
        SEED_FLASHCARD_SETS.forEach((s) => {
          if (!hiddenSetIds.has(s.id)) {
            nextSets.set(s.id, { ...s });
          }
        });
        if (Array.isArray(res.data.sets)) {
          res.data.sets.forEach((s: FlashcardSet) => {
            if (s && s.id && !hiddenSetIds.has(s.id)) {
              if (userIsAdmin || s.status === 'published') {
                nextSets.set(s.id, s);
              } else {
                nextSets.delete(s.id);
              }
            }
          });
        }

        const nextCards = new Map<string, FlashcardItem>();
        SEED_FLASHCARD_ITEMS.forEach((c) => {
          if (!hiddenCardIds.has(c.id) && nextSets.has(c.setId)) {
            nextCards.set(c.id, { ...c });
          }
        });
        if (Array.isArray(res.data.cards)) {
          res.data.cards.forEach((c: FlashcardItem) => {
            if (c && c.id && !hiddenCardIds.has(c.id) && !c.isDeleted) {
              if (userIsAdmin || c.status === 'published') {
                nextCards.set(c.id, c);
              } else {
                nextCards.delete(c.id);
              }
            }
          });
        }

        this.sets = nextSets;
        this.cards = nextCards;
        this.recalculateAllSetCardCounts();
        this.isLoaded = true;
        this.notify();
      }
    } catch {
      // offline fallback
    }
  }

  public isAdmin(user: UserProfile | null | undefined): boolean {
    if (!user) return false;
    return user.role === 'admin' || isSuperAdmin(user.email, user.uid || user.id);
  }

  private assertAdmin(user: UserProfile | null | undefined): void {
    if (!this.isAdmin(user)) {
      throw new Error('অননুমোদিত অ্যাক্সেস: শুধুমাত্র অ্যাডমিনিস্ট্রেটর এই কাজটি করতে পারবেন।');
    }
  }

  // =========================================================================
  // SET METHODS
  // =========================================================================

  public getAllSets(includeDrafts = true): FlashcardSet[] {
    let list = Array.from(this.sets.values());
    if (!includeDrafts) {
      list = list.filter((s) => s.status === 'published');
    }
    return list.sort((a, b) => a.order - b.order);
  }

  public getSetById(id: string): FlashcardSet | undefined {
    return this.sets.get(id);
  }

  public async saveSet(data: Partial<FlashcardSet>, user: UserProfile | null): Promise<FlashcardSet> {
    this.assertAdmin(user);
    const id = data.id || `set_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`;
    const existing = this.sets.get(id);
    const order = data.order ?? existing?.order ?? this.sets.size + 1;

    const setObj: FlashcardSet = {
      id,
      titleBn: data.titleBn?.trim() || existing?.titleBn || 'নতুন ফ্ল্যাশ কার্ড সেট',
      category: data.category?.trim() || existing?.category || 'সাধারণ জ্ঞান',
      totalCards: existing?.totalCards || 0,
      order,
      isPremium: data.isPremium ?? existing?.isPremium ?? false,
      status: data.status || existing?.status || 'published',
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const res = await safeApiFetch('/api/admin/flashcards/set', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(setObj),
    });

    if (!res.ok) {
      throw new Error(res.data?.error || 'সেট সংরক্ষণ ব্যর্থ হয়েছে।');
    }

    const authoritativeSet = res.data?.set || setObj;
    this.sets.set(id, authoritativeSet);
    this.recalculateAllSetCardCounts();
    this.notify();

    return authoritativeSet;
  }

  public async deleteSet(id: string, user: UserProfile | null): Promise<boolean> {
    this.assertAdmin(user);
    if (!this.sets.has(id)) return false;

    const res = await safeApiFetch(`/api/admin/flashcards/set/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      throw new Error(res.data?.error || 'সেট মুছতে ব্যর্থ হয়েছে।');
    }

    this.sets.delete(id);
    this.cards.forEach((card) => {
      if (card.setId === id) card.isDeleted = true;
    });
    this.notify();

    return true;
  }

  // =========================================================================
  // CARD METHODS
  // =========================================================================

  public getCardsBySet(setId: string, includeDrafts = true): FlashcardItem[] {
    let list = Array.from(this.cards.values()).filter((c) => c.setId === setId && !c.isDeleted);
    if (!includeDrafts) {
      list = list.filter((c) => c.status === 'published');
    }
    return list.sort((a, b) => a.order - b.order);
  }

  public async saveCard(data: Partial<FlashcardItem>, user: UserProfile | null): Promise<FlashcardItem> {
    this.assertAdmin(user);
    if (!data.setId) throw new Error('সেট আইডি প্রদান করা আবশ্যক');

    const id = data.id || `fc_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`;
    const existing = this.cards.get(id);
    const existingSetCards = this.getCardsBySet(data.setId, true);
    const order = data.order ?? existing?.order ?? existingSetCards.length + 1;

    const cardObj: FlashcardItem = {
      id,
      setId: data.setId,
      subject: data.subject?.trim() || existing?.subject || 'সাধারণ বিষয়',
      question: data.question?.trim() || existing?.question || 'প্রশ্ন লিখুন...',
      answer: data.answer?.trim() || existing?.answer || 'সঠিক উত্তর লিখুন...',
      tip: data.tip?.trim() || existing?.tip || '',
      order,
      status: data.status || existing?.status || 'published',
      isDeleted: false,
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const res = await safeApiFetch('/api/admin/flashcards/card', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cardObj),
    });

    if (!res.ok) {
      throw new Error(res.data?.error || 'কার্ড সংরক্ষণ ব্যর্থ হয়েছে।');
    }

    const authoritativeCard = res.data?.card || cardObj;
    this.cards.set(id, authoritativeCard);
    this.recalculateAllSetCardCounts();
    this.notify();

    return authoritativeCard;
  }

  public async deleteCard(id: string, user: UserProfile | null): Promise<boolean> {
    this.assertAdmin(user);
    const existing = this.cards.get(id);
    if (!existing) return false;

    const res = await safeApiFetch(`/api/admin/flashcards/card/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      throw new Error(res.data?.error || 'কার্ড মুছতে ব্যর্থ হয়েছে।');
    }

    existing.isDeleted = true;
    existing.updatedAt = new Date().toISOString();
    this.recalculateAllSetCardCounts();
    this.notify();

    return true;
  }

  public async reorderCards(setId: string, orderedIds: string[], user: UserProfile | null): Promise<void> {
    this.assertAdmin(user);

    const res = await safeApiFetch('/api/admin/flashcards/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ setId, orderedIds }),
    });
    if (!res.ok) {
      throw new Error(res.data?.error || 'ক্রম বিন্যাস ব্যর্থ হয়েছে।');
    }

    orderedIds.forEach((id, idx) => {
      const card = this.cards.get(id);
      if (card && card.setId === setId) {
        card.order = idx + 1;
        card.updatedAt = new Date().toISOString();
      }
    });
    this.notify();
  }
}

export const flashcardService = new FlashcardService();
