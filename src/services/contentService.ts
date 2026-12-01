import { NoteItem, ClassItem } from '../types';
import { notesData } from '../data/mockData';
import { courseService } from './courseService';
import { isFirebaseConfigured, db } from './firebase';
import { collection, getDocs, doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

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

  constructor() {
    this.initNotes();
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
        this.saveNotes();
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

  public createNote(
    data: Omit<NoteItem, 'id'> & { id?: string },
    adminName: string = 'Admin',
    adminId: string = 'admin'
  ): NoteItem {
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

    // Firestore async sync
    if (isFirebaseConfigured && db) {
      try {
        setDoc(doc(db, 'booksAndNotes', newNote.id), {
          ...newNote,
          createdBy: adminName,
          createdById: adminId,
          createdAt: new Date().toISOString(),
        }).catch((err) => console.warn('Firestore sync note error:', err));
      } catch (e) {
        console.warn('Firestore set note error:', e);
      }
    }

    return newNote;
  }

  public updateNote(id: string, updates: Partial<NoteItem>): NoteItem {
    const idx = this.notes.findIndex((n) => n.id === id);
    if (idx === -1) throw new Error('কনটেন্টটি পাওয়া যায়নি।');

    const updated: NoteItem = {
      ...this.notes[idx],
      ...updates,
    };

    this.notes[idx] = updated;
    this.saveNotes();

    if (isFirebaseConfigured && db) {
      try {
        updateDoc(doc(db, 'booksAndNotes', id), {
          ...updates,
          updatedAt: new Date().toISOString(),
        }).catch((err) => console.warn('Firestore update note error:', err));
      } catch (e) {
        console.warn('Firestore update note error:', e);
      }
    }

    return updated;
  }

  public deleteNote(id: string): boolean {
    const initialLen = this.notes.length;
    this.notes = this.notes.filter((n) => n.id !== id);
    if (this.notes.length < initialLen) {
      this.saveNotes();

      if (isFirebaseConfigured && db) {
        try {
          deleteDoc(doc(db, 'booksAndNotes', id)).catch((err) =>
            console.warn('Firestore delete note error:', err)
          );
        } catch (e) {
          console.warn('Firestore delete note error:', e);
        }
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

  public updateClass(classId: string, updates: Partial<ClassItem>): ClassItem | undefined {
    return courseService.updateClass(classId, updates);
  }

  public deleteClass(classId: string): boolean {
    return courseService.deleteClass(classId);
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
