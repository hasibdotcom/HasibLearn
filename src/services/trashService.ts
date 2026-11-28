import { TrashItem, UserProfile } from '../types';
import { auth, db, isFirebaseConfigured, doc, setDoc, deleteDoc, collection, getDocs } from './firebase';
import { adminService } from './adminService';
import { teamPermissionService } from './teamPermissionService';
import { authService } from './authService';

const STORAGE_KEY = 'hasiblearn_trash_items_v1';

class TrashService {
  private trashItems: TrashItem[] = [];
  private listeners: (() => void)[] = [];

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.trashItems = JSON.parse(stored);
      } else {
        this.trashItems = [];
      }
    } catch {
      this.trashItems = [];
    }

    if (isFirebaseConfigured && db) {
      this.syncFromFirestore();
    }
  }

  private async syncFromFirestore() {
    if (!db || !auth?.currentUser) return;
    const currentUser = authService.getCurrentUserSync();
    if (!currentUser || (currentUser.role !== 'admin' && !authService.isSuperAdmin(currentUser.uid, currentUser.email))) {
      return;
    }
    try {
      const colRef = collection(db, 'trash');
      const snap = await getDocs(colRef);
      if (!snap.empty) {
        const list: TrashItem[] = [];
        snap.forEach((docSnap) => {
          list.push({ id: docSnap.id, ...docSnap.data() } as TrashItem);
        });
        this.trashItems = list;
        this.persist();
      }
    } catch (e: any) {
      const code = e?.code || '';
      const msg = String(e?.message || '');
      if (code === 'permission-denied' || code === 'resource-exhausted' || msg.includes('Missing or insufficient permissions')) {
        return;
      }
      console.warn('Firestore trash sync note:', e);
    }
  }

  private persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.trashItems));
    } catch {}
    this.notify();
  }

  public getTrashItems(): TrashItem[] {
    return [...this.trashItems].sort(
      (a, b) => new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime()
    );
  }

  public getTrashCount(): number {
    return this.trashItems.length;
  }

  /**
   * Move item to Trash (Soft Delete)
   */
  public async moveToTrash(
    contentType: TrashItem['contentType'],
    contentId: string,
    titleBn: string,
    originalData: any,
    currentUser: UserProfile,
    reason?: string
  ): Promise<TrashItem> {
    const item: TrashItem = {
      id: `trash_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      contentType,
      contentId,
      titleBn: titleBn || 'অজ্ঞাত কন্টেন্ট',
      deletedByUserId: currentUser.id,
      deletedByUserName: currentUser.name,
      deletedByUserEmail: currentUser.email,
      deletedAt: new Date().toISOString(),
      originalData,
      reason,
    };

    this.trashItems.unshift(item);
    this.persist();

    if (isFirebaseConfigured && db && auth?.currentUser) {
      try {
        await setDoc(doc(db, 'trash', item.id), item);
      } catch (e: any) {
        if (e?.code !== 'permission-denied' && e?.code !== 'resource-exhausted') {
          console.warn('Firestore trash write note:', e);
        }
      }
    }

    adminService.logAction(
      currentUser.id,
      currentUser.name,
      'question_deleted',
      contentType === 'question' ? 'question' : contentType === 'exam' ? 'exam' : 'course',
      contentId,
      `কন্টেন্ট রিসাইকেল বিন / ট্র্যাশে স্থানান্তর করা হয়েছে: "${titleBn}" (${contentType})`,
      titleBn
    );

    teamPermissionService.recordActivity(currentUser, `Deleted ${contentType} to Trash: ${titleBn}`);

    return item;
  }

  /**
   * Restore an item from Trash
   */
  public async restoreItem(trashId: string, currentUser: UserProfile): Promise<TrashItem | null> {
    const item = this.trashItems.find((t) => t.id === trashId);
    if (!item) return null;

    this.trashItems = this.trashItems.filter((t) => t.id !== trashId);
    this.persist();

    if (isFirebaseConfigured && db && auth?.currentUser) {
      try {
        await deleteDoc(doc(db, 'trash', trashId));
      } catch (e: any) {
        if (e?.code !== 'permission-denied' && e?.code !== 'resource-exhausted') {
          console.warn('Firestore trash remove note:', e);
        }
      }
    }

    adminService.logAction(
      currentUser.id,
      currentUser.name,
      'settings_updated',
      item.contentType === 'question' ? 'question' : 'course',
      item.contentId,
      `ট্র্যাশ থেকে কন্টেন্ট পুনরুদ্ধার (Restored) করা হয়েছে: "${item.titleBn}"`,
      item.titleBn
    );

    teamPermissionService.recordActivity(currentUser, `Restored ${item.contentType}: ${item.titleBn}`);

    return item;
  }

  /**
   * Permanently Delete an item (OWNER ONLY!)
   */
  public async permanentlyDeleteItem(trashId: string, currentUser: UserProfile): Promise<boolean> {
    if (!teamPermissionService.isOwner(currentUser)) {
      throw new Error('অননুমোদিত অ্যাকশন: স্থায়ীভাবে ডিলিট করার অধিকার শুধুমাত্র Owner-এর রয়েছে।');
    }

    const item = this.trashItems.find((t) => t.id === trashId);
    if (!item) return false;

    this.trashItems = this.trashItems.filter((t) => t.id !== trashId);
    this.persist();

    if (isFirebaseConfigured && db && auth?.currentUser) {
      try {
        await deleteDoc(doc(db, 'trash', trashId));
      } catch (e: any) {
        if (e?.code !== 'permission-denied' && e?.code !== 'resource-exhausted') {
          console.warn('Firestore trash perm-delete note:', e);
        }
      }
    }

    adminService.logAction(
      currentUser.id,
      currentUser.name,
      'question_deleted',
      item.contentType === 'question' ? 'question' : 'course',
      item.contentId,
      `কন্টেন্ট স্থায়ীভাবে অপসারিত (Permanently Deleted by Owner): "${item.titleBn}"`,
      item.titleBn
    );

    return true;
  }

  /**
   * Empty Entire Trash (OWNER ONLY!)
   */
  public async emptyTrash(currentUser: UserProfile): Promise<boolean> {
    if (!teamPermissionService.isOwner(currentUser)) {
      throw new Error('অননুমোদিত অ্যাকশন: সম্পূর্ণ ট্র্যাশ খালি করার অধিকার শুধুমাত্র Owner-এর রয়েছে।');
    }

    const count = this.trashItems.length;
    this.trashItems = [];
    this.persist();

    adminService.logAction(
      currentUser.id,
      currentUser.name,
      'settings_updated',
      'settings',
      'trash_all',
      `রিসাইকেল বিন সম্পূর্ণ পরিষ্কার (Emptied) করা হয়েছে (মোট ${count}টি আইটেম অপসারিত)`
    );

    return true;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l());
  }
}

export const trashService = new TrashService();
