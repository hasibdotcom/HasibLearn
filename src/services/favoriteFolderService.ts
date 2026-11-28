import { MCQQuestion } from '../types';
import { questionBankService } from './questionBankService';
import { examPortalService } from './examPortalService';

export interface FavoriteFolderRecord {
  id: string;
  nameBn: string;
  descriptionBn?: string;
  questionIds: string[];
  isDefault?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ResolvedFavoriteFolder extends FavoriteFolderRecord {
  questions: MCQQuestion[];
  questionCount: number;
}

const STORAGE_PREFIX = 'hasiblearn_favorite_folders_v1_';
const DEFAULT_FOLDER_ID = 'default_bookmarks_folder';

class FavoriteFolderService {
  private listeners: Set<() => void> = new Set();

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify() {
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch (err) {
        console.error('[FavoriteFolderService listener error]', err);
      }
    });
  }

  private getKey(userId?: string): string {
    return `${STORAGE_PREFIX}${userId || 'guest'}`;
  }

  private readCustomFolders(userId?: string): FavoriteFolderRecord[] {
    try {
      if (typeof localStorage === 'undefined') return [];
      const raw = localStorage.getItem(this.getKey(userId));
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private writeCustomFolders(userId: string | undefined, folders: FavoriteFolderRecord[]) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(this.getKey(userId), JSON.stringify(folders));
      }
      this.notify();
    } catch (e) {
      console.error('Failed to save favorite folders:', e);
    }
  }

  public getFolders(userId?: string): ResolvedFavoriteFolder[] {
    const allQuestions = examPortalService.getAllRealQuestions();
    const questionMap = new Map<string, MCQQuestion>(allQuestions.map((q) => [q.id, q]));

    // 1. Default auto-synced folder from bookmarked questions
    const bookmarkedQuestions = allQuestions.filter((q) => questionBankService.isBookmarked(q.id));
    const defaultFolder: ResolvedFavoriteFolder = {
      id: DEFAULT_FOLDER_ID,
      nameBn: 'সংরক্ষিত প্রিয় প্রশ্ন (Bookmarks)',
      descriptionBn: 'প্রশ্নব্যাংক থেকে বুকমার্ক করা সকল প্রিয় প্রশ্ন',
      questionIds: bookmarkedQuestions.map((q) => q.id),
      isDefault: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: new Date().toISOString(),
      questions: bookmarkedQuestions,
      questionCount: bookmarkedQuestions.length,
    };

    // 2. User custom folders
    const customFolders = this.readCustomFolders(userId).map((folder) => {
      const resolved = (folder.questionIds || [])
        .map((id) => questionMap.get(id))
        .filter((q): q is MCQQuestion => Boolean(q));
      return {
        ...folder,
        questions: resolved,
        questionCount: resolved.length,
      };
    });

    return [defaultFolder, ...customFolders];
  }

  public getAllFavoriteQuestionIds(userId?: string): Set<string> {
    const set = new Set<string>();
    this.getFolders(userId).forEach((f) => {
      f.questions.forEach((q) => set.add(q.id));
    });
    return set;
  }

  public createFolder(
    userId: string | undefined,
    nameBn: string,
    descriptionBn?: string,
    initialQuestionIds: string[] = []
  ): FavoriteFolderRecord {
    const existing = this.readCustomFolders(userId);
    const now = new Date().toISOString();
    const newFolder: FavoriteFolderRecord = {
      id: `fav_folder_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      nameBn: nameBn.trim() || 'নতুন ফেভারিট ফোল্ডার',
      descriptionBn: descriptionBn?.trim() || 'কাস্টম প্রশ্ন সংগ্রহ ফোল্ডার',
      questionIds: Array.from(new Set(initialQuestionIds)),
      isDefault: false,
      createdAt: now,
      updatedAt: now,
    };
    this.writeCustomFolders(userId, [newFolder, ...existing]);
    return newFolder;
  }

  public renameFolder(userId: string | undefined, folderId: string, nameBn: string): void {
    if (folderId === DEFAULT_FOLDER_ID || !nameBn.trim()) return;
    const folders = this.readCustomFolders(userId).map((f) =>
      f.id === folderId ? { ...f, nameBn: nameBn.trim(), updatedAt: new Date().toISOString() } : f
    );
    this.writeCustomFolders(userId, folders);
  }

  public deleteFolder(userId: string | undefined, folderId: string): void {
    if (folderId === DEFAULT_FOLDER_ID) return;
    const folders = this.readCustomFolders(userId).filter((f) => f.id !== folderId);
    this.writeCustomFolders(userId, folders);
  }

  public addQuestionsToFolder(
    userId: string | undefined,
    folderId: string,
    questionIds: string[]
  ): void {
    if (questionIds.length === 0) return;

    if (folderId === DEFAULT_FOLDER_ID) {
      questionIds.forEach((id) => {
        if (!questionBankService.isBookmarked(id)) {
          questionBankService.toggleBookmark(id);
        }
      });
      this.notify();
      return;
    }

    const folders = this.readCustomFolders(userId).map((f) => {
      if (f.id !== folderId) return f;
      const merged = Array.from(new Set([...(f.questionIds || []), ...questionIds]));
      return {
        ...f,
        questionIds: merged,
        updatedAt: new Date().toISOString(),
      };
    });
    this.writeCustomFolders(userId, folders);
  }

  public removeQuestionFromFolder(
    userId: string | undefined,
    folderId: string,
    questionId: string
  ): void {
    if (folderId === DEFAULT_FOLDER_ID) {
      if (questionBankService.isBookmarked(questionId)) {
        questionBankService.toggleBookmark(questionId);
      }
      this.notify();
      return;
    }

    const folders = this.readCustomFolders(userId).map((f) => {
      if (f.id !== folderId) return f;
      return {
        ...f,
        questionIds: (f.questionIds || []).filter((id) => id !== questionId),
        updatedAt: new Date().toISOString(),
      };
    });
    this.writeCustomFolders(userId, folders);
  }

  public getQuestionsForFolders(userId: string | undefined, folderIds: string[]): MCQQuestion[] {
    const folders = this.getFolders(userId);
    const byId = new Map<string, MCQQuestion>();
    folders
      .filter((f) => folderIds.includes(f.id))
      .forEach((f) => {
        f.questions.forEach((q) => {
          if (!byId.has(q.id)) byId.set(q.id, q);
        });
      });
    return Array.from(byId.values());
  }
}

export const favoriteFolderService = new FavoriteFolderService();
