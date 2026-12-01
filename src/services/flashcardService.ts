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

const SEED_FLASHCARD_SETS: FlashcardSet[] = [];

const SEED_FLASHCARD_ITEMS: FlashcardItem[] = [];

const LEGACY_SEED_SET_IDS = new Set([
  'set_bcs_bangladesh',
  'set_bangla_grammar',
  'set_general_science',
  'set_international_affairs',
]);

const LEGACY_SEED_CARD_IDS = new Set([
  'fc_bd_01',
  'fc_bd_02',
  'fc_bd_03',
  'fc_bd_04',
  'fc_bd_05',
  'fc_bn_01',
  'fc_bn_02',
  'fc_bn_03',
  'fc_bn_04',
  'fc_sci_01',
  'fc_sci_02',
  'fc_sci_03',
  'fc_sci_04',
  'fc_intl_01',
  'fc_intl_02',
  'fc_intl_03',
]);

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
              if (s && s.id && !LEGACY_SEED_SET_IDS.has(s.id)) this.sets.set(s.id, s);
            });
          }
        }

        const storedCards = localStorage.getItem(STORAGE_CARDS_KEY);
        if (storedCards) {
          const parsed: FlashcardItem[] = JSON.parse(storedCards);
          if (Array.isArray(parsed) && parsed.length > 0) {
            parsed.forEach((c) => {
              if (c && c.id && !LEGACY_SEED_CARD_IDS.has(c.id)) this.cards.set(c.id, c);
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
