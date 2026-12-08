import { NoteItem, ClassItem } from '../types';
import { courseService } from './courseService';
import { safeApiFetch } from './apiConfig';
import { authService } from './authService';
import { liveUpdateService } from './liveUpdateService';

const STORAGE_KEY = 'hasiblearn_content_notes_v2';

const LEGACY_SEED_NOTE_IDS = new Set([
  'note_math_01',
  'note_gk_01',
  'note_ict_01',
  'note_eng_01',
]);

class ContentService {
  private notes: NoteItem[] = [];
  private listeners: (() => void)[] = [];
  private syncInProgress = false;

  constructor() {
    this.initNotes();
    setTimeout(() => {
      this.syncFromBackend().catch(() => {});
    }, 0);
    liveUpdateService.subscribeToContentUpdates((event) => {
      if (
        event.type === 'content_version_changed' ||
        event.type === 'full_refresh' ||
        (event.type === 'content_updated' && event.payload?.entity === 'notes_pdf')
      ) {
        this.syncFromBackend().catch(() => {});
      }
    });
  }

  private initNotes() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        this.notes = Array.isArray(parsed)
          ? parsed.filter((n: NoteItem) => n?.id && !LEGACY_SEED_NOTE_IDS.has(n.id))
          : [];
      } else {
        this.notes = [];
      }
    } catch {
      this.notes = [];
    }
  }

  private saveNotes() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.notes));
      this.notify();
    } catch (e) {
      console.warn('Failed to save content notes:', e);
    }
  }

  public async syncFromBackend(): Promise<NoteItem[]> {
    if (this.syncInProgress) return this.getAllNotes();
    this.syncInProgress = true;
    try {
      const user = authService.getCurrentUserSync();
      const isAdmin = authService.isVerifiedAdmin(user);
      let res = await safeApiFetch(isAdmin ? '/api/admin/notes-pdf' : '/api/notes-pdf', { timeoutMs: 4000 });
      if (isAdmin && !res.ok) {
        res = await safeApiFetch('/api/notes-pdf', { timeoutMs: 4000 });
      }
      if (res.ok && res.data?.success && Array.isArray(res.data.notes)) {
        this.notes = res.data.notes.filter((n: NoteItem) => n?.id && !LEGACY_SEED_NOTE_IDS.has(n.id));
        this.saveNotes();
      }
    } catch {
      // keep cached notes
    } finally {
      this.syncInProgress = false;
    }
    return this.getAllNotes();
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  private notify() {
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch (err) {
        console.error('ContentService listener error:', err);
      }
    });
  }

  // ===================== BOOKS & STUDY NOTES REPOSITORY =====================

  public getAllNotes(): NoteItem[] {
    return [...this.notes];
  }

  public getNoteById(id: string): NoteItem | undefined {
    return this.notes.find((n) => n.id === id);
  }

  public async createNoteAsync(
    data: Omit<NoteItem, 'id'> & { id?: string },
    adminName: string = 'Admin',
    adminId: string = 'admin'
  ): Promise<NoteItem> {
    const snapshot: NoteItem[] = JSON.parse(JSON.stringify(this.notes));
    const newNote: NoteItem = {
      ...data,
      id: data.id || `book_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      downloadsCount: data.downloadsCount || 0,
      pagesCount: data.pagesCount || 10,
      readTimeMinutes: data.readTimeMinutes || 15,
      isBookmarked: false,
    };
    this.notes.unshift(newNote);
    this.saveNotes();

    const res = await safeApiFetch('/api/admin/notes-pdf', {
      method: 'POST',
      body: JSON.stringify({
        ...newNote,
        createdBy: adminName,
        createdById: adminId,
      }),
    });

    if (!res.ok || !res.data?.success) {
      this.notes = snapshot;
      this.saveNotes();
      throw new Error(res.data?.error || 'নোট সার্ভারে সংরক্ষণ ব্যর্থ হয়েছে।');
    }

    if (res.data.note?.id) {
      const idx = this.notes.findIndex((n) => n.id === newNote.id);
      if (idx >= 0) this.notes[idx] = res.data.note;
      this.saveNotes();
      return res.data.note;
    }
    return newNote;
  }

  public createNote(
    data: Omit<NoteItem, 'id'> & { id?: string },
    adminName: string = 'Admin',
    adminId: string = 'admin',
    skipRemote: boolean = false
  ): NoteItem {
    const snapshot: NoteItem[] = JSON.parse(JSON.stringify(this.notes));
    const newNote: NoteItem = {
      ...data,
      id: data.id || `book_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      downloadsCount: data.downloadsCount || 0,
      pagesCount: data.pagesCount || 10,
      readTimeMinutes: data.readTimeMinutes || 15,
      isBookmarked: false,
    };

    this.notes.unshift(newNote);
    this.saveNotes();

    if (!skipRemote) {
      safeApiFetch('/api/admin/notes-pdf', {
        method: 'POST',
        body: JSON.stringify({
          ...newNote,
          createdBy: adminName,
          createdById: adminId,
        }),
      })
        .then((res) => {
          if (!res.ok || !res.data?.success) {
            this.notes = snapshot;
            this.saveNotes();
          } else if (res.data.note) {
            const idx = this.notes.findIndex((n) => n.id === newNote.id);
            if (idx >= 0) {
              this.notes[idx] = res.data.note;
              this.saveNotes();
            }
          }
        })
        .catch(() => {
          this.notes = snapshot;
          this.saveNotes();
        });
    }

    return newNote;
  }

  public async updateNoteAsync(id: string, updates: Partial<NoteItem>): Promise<NoteItem> {
    const idx = this.notes.findIndex((n) => n.id === id);
    if (idx === -1) throw new Error('কনটেন্টটি পাওয়া যায়নি।');
    const snapshot: NoteItem[] = JSON.parse(JSON.stringify(this.notes));
    const updated: NoteItem = {
      ...this.notes[idx],
      ...updates,
    };
    this.notes[idx] = updated;
    this.saveNotes();

    const res = await safeApiFetch('/api/admin/notes-pdf', {
      method: 'POST',
      body: JSON.stringify(updated),
    });
    if (!res.ok || !res.data?.success) {
      this.notes = snapshot;
      this.saveNotes();
      throw new Error(res.data?.error || 'নোট সার্ভারে আপডেট ব্যর্থ হয়েছে।');
    }
    if (res.data.note) {
      const nIdx = this.notes.findIndex((n) => n.id === id);
      if (nIdx >= 0) this.notes[nIdx] = res.data.note;
      this.saveNotes();
      return res.data.note;
    }
    return updated;
  }

  public updateNote(id: string, updates: Partial<NoteItem>, skipRemote: boolean = false): NoteItem {
    const idx = this.notes.findIndex((n) => n.id === id);
    if (idx === -1) throw new Error('কনটেন্টটি পাওয়া যায়নি।');

    const snapshot: NoteItem[] = JSON.parse(JSON.stringify(this.notes));
    const updated: NoteItem = {
      ...this.notes[idx],
      ...updates,
    };

    this.notes[idx] = updated;
    this.saveNotes();

    if (!skipRemote) {
      safeApiFetch('/api/admin/notes-pdf', {
        method: 'POST',
        body: JSON.stringify(updated),
      })
        .then((res) => {
          if (!res.ok || !res.data?.success) {
            this.notes = snapshot;
            this.saveNotes();
          }
        })
        .catch(() => {
          this.notes = snapshot;
          this.saveNotes();
        });
    }

    return updated;
  }

  public async deleteNoteAsync(id: string): Promise<boolean> {
    const snapshot: NoteItem[] = JSON.parse(JSON.stringify(this.notes));
    const initialLen = this.notes.length;
    this.notes = this.notes.filter((n) => n.id !== id);
    if (this.notes.length >= initialLen) return false;
    this.saveNotes();

    const res = await safeApiFetch(`/api/admin/notes-pdf/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok || !res.data?.success) {
      this.notes = snapshot;
      this.saveNotes();
      throw new Error(res.data?.error || 'নোট মুছে ফেলতে ব্যর্থ হয়েছে।');
    }
    return true;
  }

  public deleteNote(id: string, skipRemote: boolean = false): boolean {
    const snapshot: NoteItem[] = JSON.parse(JSON.stringify(this.notes));
    const initialLen = this.notes.length;
    this.notes = this.notes.filter((n) => n.id !== id);
    if (this.notes.length < initialLen) {
      this.saveNotes();
      if (!skipRemote) {
        safeApiFetch(`/api/admin/notes-pdf/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        })
          .then((res) => {
            if (!res.ok || !res.data?.success) {
              this.notes = snapshot;
              this.saveNotes();
            }
          })
          .catch(() => {
            this.notes = snapshot;
            this.saveNotes();
          });
      }
      return true;
    }
    return false;
  }

  // ===================== VIDEO CLASSES MANAGEMENT =====================

  public getAllVideoClasses(): ClassItem[] {
    const allCourses = courseService.getAllCourses();
    const allClasses: ClassItem[] = [];
    allCourses.forEach((c) => {
      const classes = courseService.getClassesByCourse(c.id);
      allClasses.push(...classes);
    });
    return allClasses;
  }

  public addClass(data: Partial<ClassItem> & { courseId: string; titleBn: string }): ClassItem {
    return courseService.addClassToCourse(data);
  }

  public async addClassAsync(data: Partial<ClassItem> & { courseId: string; titleBn: string }): Promise<ClassItem> {
    return courseService.addClassToCourseAsync(data);
  }

  public updateClass(classId: string, updates: Partial<ClassItem>): ClassItem | undefined {
    return courseService.updateClass(classId, updates);
  }

  public async updateClassAsync(classId: string, updates: Partial<ClassItem>): Promise<ClassItem | undefined> {
    return courseService.updateClassAsync(classId, updates);
  }

  public deleteClass(classId: string): boolean {
    return courseService.deleteClass(classId);
  }

  public async deleteClassAsync(classId: string): Promise<boolean> {
    return courseService.deleteClassAsync(classId);
  }

  // ===================== CONTENT ANALYTICS =====================

  public getContentStats() {
    const totalNotes = this.notes.length;
    const totalBooks = this.notes.filter((n) => n.titleBn.toLowerCase().includes('বই') || n.titleBn.toLowerCase().includes('বুক') || (n.pagesCount && n.pagesCount > 50)).length;
    const totalPdfs = this.notes.filter((n) => n.pdfDownloadUrl || n.titleBn.includes('PDF') || n.titleBn.includes('শিট')).length;
    const totalDownloads = this.notes.reduce((sum, n) => sum + (n.downloadsCount || 0), 0);
    const premiumNotes = this.notes.filter((n) => n.isPremium).length;
    const totalVideoClasses = this.getAllVideoClasses().length;

    return {
      totalNotes,
      totalBooks,
      totalPdfs,
      totalDownloads,
      premiumNotes,
      totalVideoClasses,
    };
  }
}

export const contentService = new ContentService();
