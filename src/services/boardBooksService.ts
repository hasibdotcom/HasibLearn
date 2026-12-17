import {
  BookOpen,
  School,
  GraduationCap,
  Award,
  Layers,
  Sparkles,
  Bookmark,
  LucideIcon,
} from 'lucide-react';
import {
  boardClassesData,
  BoardClassItem,
  BoardBook,
  BoardBookChapter,
} from '../data/boardBooksData';
import { cmsService } from './cmsService';
import { toBengaliDigits } from '../utils/bengali';

export interface ManagedBoardChapter extends BoardBookChapter {
  summaryBn?: string;
  pdfUrl?: string;
  practiceFormatId?: string;
  isHidden?: boolean;
}

export interface ManagedBoardBook extends Omit<BoardBook, 'chapters'> {
  pdfUrl?: string;
  isHidden?: boolean;
  chapters: ManagedBoardChapter[];
}

export interface ManagedBoardClass extends Omit<BoardClassItem, 'books'> {
  iconName?: string;
  isHidden?: boolean;
  books: ManagedBoardBook[];
}

interface StoredBoardClass {
  id: string;
  classNumber: number;
  titleBn: string;
  titleEn: string;
  subtitleBn: string;
  categoryTagBn: string;
  booksCount: number;
  booksCountBn: string;
  iconName: string;
  themeColor: string;
  isHidden?: boolean;
  books: ManagedBoardBook[];
}

const STORAGE_KEY = 'hasiblearn_board_books_catalog_v1';
const CMS_PAGE_KEY = 'board_books';
const CMS_OVERRIDE_KEY = 'catalog';

const ICON_MAP: Record<string, LucideIcon> = {
  BookOpen,
  School,
  GraduationCap,
  Award,
  Layers,
  Sparkles,
  Bookmark,
};

function inferDefaultIconName(cls: Partial<BoardClassItem>): string {
  const num = Number(cls.classNumber || 1);
  if (num <= 5) return 'BookOpen';
  if (num <= 8) return 'School';
  if (num <= 10) return 'GraduationCap';
  return 'Award';
}

function resolveIconComponent(iconName?: string, fallbackClassNumber?: number): LucideIcon {
  if (iconName && ICON_MAP[iconName]) {
    return ICON_MAP[iconName];
  }
  const fallbackName = inferDefaultIconName({ classNumber: fallbackClassNumber });
  return ICON_MAP[fallbackName] || BookOpen;
}

function normalizeBook(raw: any, classId: string): ManagedBoardBook {
  const chaptersRaw: any[] = Array.isArray(raw?.chapters) ? raw.chapters : [];
  const chapters: ManagedBoardChapter[] = chaptersRaw.map((ch, idx) => ({
    id: String(ch?.id || `ch_${Date.now()}_${idx}`),
    number: Number(ch?.number ?? idx + 1),
    titleBn: String(ch?.titleBn || 'নতুন অধ্যায়'),
    pagesBn: ch?.pagesBn ? String(ch.pagesBn) : undefined,
    summaryBn: ch?.summaryBn ? String(ch.summaryBn) : undefined,
    pdfUrl: ch?.pdfUrl ? String(ch.pdfUrl) : undefined,
    practiceFormatId: ch?.practiceFormatId ? String(ch.practiceFormatId) : undefined,
    isHidden: Boolean(ch?.isHidden),
  }));

  const chaptersCount =
    typeof raw?.chaptersCount === 'number' && raw.chaptersCount > 0 && chapters.length === 0
      ? raw.chaptersCount
      : chapters.length || Number(raw?.chaptersCount || 0);
  const pagesCount = Number(raw?.pagesCount || 0);

  return {
    id: String(raw?.id || `bk_${Date.now()}`),
    classId,
    titleBn: String(raw?.titleBn || 'নতুন বই'),
    titleEn: String(raw?.titleEn || raw?.titleBn || 'Board Book'),
    subjectBn: String(raw?.subjectBn || 'সাধারণ'),
    coverBadgeBn: String(raw?.coverBadgeBn || 'NCTB অনুমোদিত'),
    pagesCount,
    pagesCountBn:
      raw?.pagesCountBn || (pagesCount > 0 ? `${toBengaliDigits(pagesCount)} পৃষ্ঠা` : 'ডিজিটাল সংস্করণ'),
    chaptersCount,
    chaptersCountBn:
      raw?.chaptersCountBn || `${toBengaliDigits(chaptersCount)}টি অধ্যায়`,
    editionBn: String(raw?.editionBn || '২০২৬ শিক্ষাবর্ষ'),
    accentColor: String(raw?.accentColor || 'text-emerald-600'),
    bgLightColor: String(raw?.bgLightColor || 'bg-emerald-50/70'),
    iconBgColor: String(raw?.iconBgColor || 'bg-emerald-100 text-emerald-700'),
    descriptionBn: String(raw?.descriptionBn || 'পাঠ্যপুস্তক ও অধ্যায়ভিত্তিক নির্দেশিকা'),
    pdfUrl: raw?.pdfUrl ? String(raw.pdfUrl) : undefined,
    isHidden: Boolean(raw?.isHidden),
    chapters,
  };
}

function normalizeClass(raw: any): ManagedBoardClass {
  const id = String(raw?.id || `bclass_${Date.now()}`);
  const booksRaw: any[] = Array.isArray(raw?.books) ? raw.books : [];
  const books = booksRaw.map((b) => normalizeBook(b, id));
  const iconName = String(raw?.iconName || inferDefaultIconName(raw));
  const visibleBooksCount = books.filter((b) => !b.isHidden).length || books.length;

  return {
    id,
    classNumber: Number(raw?.classNumber ?? 1),
    titleBn: String(raw?.titleBn || 'নতুন শ্রেণি'),
    titleEn: String(raw?.titleEn || raw?.titleBn || 'Class'),
    subtitleBn: String(raw?.subtitleBn || 'সকল পাঠ্যবই'),
    categoryTagBn: String(raw?.categoryTagBn || 'বোর্ড বই'),
    booksCount: books.length,
    booksCountBn:
      raw?.booksCountBn && books.length === 0
        ? String(raw.booksCountBn)
        : `${toBengaliDigits(visibleBooksCount)}টি বোর্ড বই`,
    iconName,
    icon: resolveIconComponent(iconName, Number(raw?.classNumber)),
    themeColor: String(raw?.themeColor || 'emerald'),
    isHidden: Boolean(raw?.isHidden),
    books,
  };
}

function serializeClasses(classes: ManagedBoardClass[]): StoredBoardClass[] {
  return classes.map((cls) => {
    const visibleBooksCount = cls.books.filter((b) => !b.isHidden).length;
    return {
      id: cls.id,
      classNumber: cls.classNumber,
      titleBn: cls.titleBn,
      titleEn: cls.titleEn,
      subtitleBn: cls.subtitleBn,
      categoryTagBn: cls.categoryTagBn,
      booksCount: cls.books.length,
      booksCountBn: `${toBengaliDigits(visibleBooksCount)}টি বোর্ড বই`,
      iconName: cls.iconName || inferDefaultIconName(cls),
      themeColor: cls.themeColor || 'emerald',
      isHidden: Boolean(cls.isHidden),
      books: cls.books.map((b) => ({
        ...b,
        chaptersCount: b.chapters.length,
        chaptersCountBn:
          b.chapters.length > 0
            ? `${toBengaliDigits(b.chapters.length)}টি অধ্যায়`
            : b.chaptersCountBn,
      })),
    };
  });
}

class BoardBooksService {
  private catalog: ManagedBoardClass[] = [];
  private listeners: Set<() => void> = new Set();
  private initializedFromRemote = false;

  constructor() {
    this.catalog = this.loadInitialCatalog();
    cmsService.subscribe((pageKey) => {
      if (pageKey === CMS_PAGE_KEY) {
        void this.syncFromCms(false);
      }
    });
  }

  private loadInitialCatalog(): ManagedBoardClass[] {
    try {
      if (typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed.map(normalizeClass);
          }
        }
      }
    } catch {}
    return boardClassesData.map((cls) => normalizeClass(cls));
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    if (!this.initializedFromRemote) {
      this.initializedFromRemote = true;
      void this.syncFromCms(false);
    }
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch {}
    });
  }

  public async syncFromCms(forceRefresh = false): Promise<void> {
    try {
      const cfg = await cmsService.getPageConfig(
        CMS_PAGE_KEY,
        {
          pageTitleBn: 'বোর্ড বই',
          pageType: 'board_books',
        },
        forceRefresh
      );
      const remoteCatalog = cfg?.overrides?.[CMS_OVERRIDE_KEY];
      if (Array.isArray(remoteCatalog) && remoteCatalog.length > 0) {
        this.catalog = remoteCatalog.map(normalizeClass);
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(serializeClasses(this.catalog)));
          }
        } catch {}
        this.notify();
      }
    } catch {}
  }

  private async persistCatalog(nextCatalog: ManagedBoardClass[]): Promise<void> {
    this.catalog = nextCatalog.map(normalizeClass);
    const serialized = serializeClasses(this.catalog);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(serialized));
      }
    } catch {}
    this.notify();

    try {
      await cmsService.savePageOverride(CMS_PAGE_KEY, CMS_OVERRIDE_KEY, serialized, {
        pageKey: CMS_PAGE_KEY,
        pageTitleBn: 'বোর্ড বই',
        pageType: 'board_books',
      });
    } catch {}
  }

  public getClasses(includeHidden = false): ManagedBoardClass[] {
    return this.catalog
      .filter((c) => includeHidden || !c.isHidden)
      .map((c) => ({
        ...c,
        books: c.books
          .filter((b) => includeHidden || !b.isHidden)
          .map((b) => ({
            ...b,
            chapters: b.chapters.filter((ch) => includeHidden || !ch.isHidden),
          })),
      }));
  }

  public getClassById(classId: string, includeHidden = false): ManagedBoardClass | undefined {
    return this.getClasses(includeHidden).find((c) => c.id === classId);
  }

  // ==================== CLASS CRUD ====================
  public async saveClass(input: {
    id?: string;
    classNumber: number;
    titleBn: string;
    titleEn?: string;
    subtitleBn: string;
    categoryTagBn: string;
    iconName?: string;
    isHidden?: boolean;
  }): Promise<ManagedBoardClass> {
    const existingIdx = input.id ? this.catalog.findIndex((c) => c.id === input.id) : -1;
    const next = [...this.catalog];

    if (existingIdx >= 0) {
      const existing = next[existingIdx];
      next[existingIdx] = normalizeClass({
        ...existing,
        classNumber: input.classNumber,
        titleBn: input.titleBn.trim(),
        titleEn: (input.titleEn || input.titleBn).trim(),
        subtitleBn: input.subtitleBn.trim(),
        categoryTagBn: input.categoryTagBn.trim() || 'বোর্ড বই',
        iconName: input.iconName || existing.iconName,
        isHidden: Boolean(input.isHidden),
      });
      await this.persistCatalog(next);
      return this.catalog[existingIdx];
    }

    const newId = input.id || `bclass_${Date.now()}`;
    const created = normalizeClass({
      id: newId,
      classNumber: input.classNumber,
      titleBn: input.titleBn.trim(),
      titleEn: (input.titleEn || input.titleBn).trim(),
      subtitleBn: input.subtitleBn.trim(),
      categoryTagBn: input.categoryTagBn.trim() || 'বোর্ড বই',
      iconName: input.iconName || inferDefaultIconName({ classNumber: input.classNumber }),
      themeColor: 'emerald',
      isHidden: Boolean(input.isHidden),
      books: [],
    });
    next.push(created);
    await this.persistCatalog(next);
    return this.catalog[this.catalog.length - 1];
  }

  public async deleteClass(classId: string): Promise<void> {
    const next = this.catalog.filter((c) => c.id !== classId);
    await this.persistCatalog(next);
  }

  public async toggleClassHidden(classId: string): Promise<void> {
    const next = this.catalog.map((c) =>
      c.id === classId ? { ...c, isHidden: !c.isHidden } : c
    );
    await this.persistCatalog(next);
  }

  public async moveClass(classId: string, direction: -1 | 1): Promise<void> {
    const idx = this.catalog.findIndex((c) => c.id === classId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= this.catalog.length) return;
    const next = [...this.catalog];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    await this.persistCatalog(next);
  }

  // ==================== BOOK CRUD ====================
  public async saveBook(
    classId: string,
    input: {
      id?: string;
      titleBn: string;
      titleEn?: string;
      subjectBn: string;
      coverBadgeBn?: string;
      editionBn?: string;
      pagesCount?: number;
      pagesCountBn?: string;
      descriptionBn?: string;
      pdfUrl?: string;
      isHidden?: boolean;
    }
  ): Promise<void> {
    const next = this.catalog.map((cls) => {
      if (cls.id !== classId) return cls;
      const books = [...cls.books];
      const existingIdx = input.id ? books.findIndex((b) => b.id === input.id) : -1;

      if (existingIdx >= 0) {
        const prev = books[existingIdx];
        books[existingIdx] = normalizeBook(
          {
            ...prev,
            titleBn: input.titleBn.trim(),
            titleEn: (input.titleEn || input.titleBn).trim(),
            subjectBn: input.subjectBn.trim() || 'সাধারণ',
            coverBadgeBn: input.coverBadgeBn?.trim() || 'NCTB অনুমোদিত',
            editionBn: input.editionBn?.trim() || '২০২৬ শিক্ষাবর্ষ',
            pagesCount: input.pagesCount ?? prev.pagesCount,
            pagesCountBn:
              input.pagesCountBn?.trim() ||
              (input.pagesCount ? `${toBengaliDigits(input.pagesCount)} পৃষ্ঠা` : prev.pagesCountBn),
            descriptionBn: input.descriptionBn?.trim() || prev.descriptionBn,
            pdfUrl: input.pdfUrl?.trim() || undefined,
            isHidden: Boolean(input.isHidden),
          },
          classId
        );
      } else {
        books.push(
          normalizeBook(
            {
              id: input.id || `bk_${classId}_${Date.now()}`,
              classId,
              titleBn: input.titleBn.trim(),
              titleEn: (input.titleEn || input.titleBn).trim(),
              subjectBn: input.subjectBn.trim() || 'সাধারণ',
              coverBadgeBn: input.coverBadgeBn?.trim() || 'NCTB অনুমোদিত',
              editionBn: input.editionBn?.trim() || '২০২৬ শিক্ষাবর্ষ',
              pagesCount: input.pagesCount || 100,
              pagesCountBn:
                input.pagesCountBn?.trim() ||
                `${toBengaliDigits(input.pagesCount || 100)} পৃষ্ঠা`,
              descriptionBn:
                input.descriptionBn?.trim() || 'পাঠ্যবই ও অধ্যায়ভিত্তিক পূর্ণাঙ্গ অনুশীলন',
              pdfUrl: input.pdfUrl?.trim() || undefined,
              isHidden: Boolean(input.isHidden),
              chapters: [],
            },
            classId
          )
        );
      }
      return { ...cls, books };
    });

    await this.persistCatalog(next);
  }

  public async deleteBook(classId: string, bookId: string): Promise<void> {
    const next = this.catalog.map((cls) =>
      cls.id === classId
        ? { ...cls, books: cls.books.filter((b) => b.id !== bookId) }
        : cls
    );
    await this.persistCatalog(next);
  }

  public async toggleBookHidden(classId: string, bookId: string): Promise<void> {
    const next = this.catalog.map((cls) =>
      cls.id === classId
        ? {
            ...cls,
            books: cls.books.map((b) =>
              b.id === bookId ? { ...b, isHidden: !b.isHidden } : b
            ),
          }
        : cls
    );
    await this.persistCatalog(next);
  }

  public async moveBook(classId: string, bookId: string, direction: -1 | 1): Promise<void> {
    const next = this.catalog.map((cls) => {
      if (cls.id !== classId) return cls;
      const books = [...cls.books];
      const idx = books.findIndex((b) => b.id === bookId);
      const targetIdx = idx + direction;
      if (idx < 0 || targetIdx < 0 || targetIdx >= books.length) return cls;
      const [moved] = books.splice(idx, 1);
      books.splice(targetIdx, 0, moved);
      return { ...cls, books };
    });
    await this.persistCatalog(next);
  }

  // ==================== CHAPTER CRUD ====================
  public async saveChapter(
    classId: string,
    bookId: string,
    input: {
      id?: string;
      number: number;
      titleBn: string;
      pagesBn?: string;
      summaryBn?: string;
      pdfUrl?: string;
      practiceFormatId?: string;
      isHidden?: boolean;
    }
  ): Promise<void> {
    const next = this.catalog.map((cls) => {
      if (cls.id !== classId) return cls;
      return {
        ...cls,
        books: cls.books.map((bk) => {
          if (bk.id !== bookId) return bk;
          const chapters = [...bk.chapters];
          const existingIdx = input.id ? chapters.findIndex((ch) => ch.id === input.id) : -1;
          const chapterObj: ManagedBoardChapter = {
            id: input.id || `ch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            number: Number(input.number || chapters.length + 1),
            titleBn: input.titleBn.trim(),
            pagesBn: input.pagesBn?.trim() || undefined,
            summaryBn: input.summaryBn?.trim() || undefined,
            pdfUrl: input.pdfUrl?.trim() || undefined,
            practiceFormatId: input.practiceFormatId?.trim() || undefined,
            isHidden: Boolean(input.isHidden),
          };
          if (existingIdx >= 0) {
            chapters[existingIdx] = chapterObj;
          } else {
            chapters.push(chapterObj);
          }
          return normalizeBook({ ...bk, chapters, chaptersCount: chapters.length }, classId);
        }),
      };
    });

    await this.persistCatalog(next);
  }

  public async deleteChapter(classId: string, bookId: string, chapterId: string): Promise<void> {
    const next = this.catalog.map((cls) => {
      if (cls.id !== classId) return cls;
      return {
        ...cls,
        books: cls.books.map((bk) => {
          if (bk.id !== bookId) return bk;
          const chapters = bk.chapters.filter((ch) => ch.id !== chapterId);
          return normalizeBook({ ...bk, chapters, chaptersCount: chapters.length }, classId);
        }),
      };
    });
    await this.persistCatalog(next);
  }

  public async moveChapter(
    classId: string,
    bookId: string,
    chapterId: string,
    direction: -1 | 1
  ): Promise<void> {
    const next = this.catalog.map((cls) => {
      if (cls.id !== classId) return cls;
      return {
        ...cls,
        books: cls.books.map((bk) => {
          if (bk.id !== bookId) return bk;
          const chapters = [...bk.chapters];
          const idx = chapters.findIndex((ch) => ch.id === chapterId);
          const targetIdx = idx + direction;
          if (idx < 0 || targetIdx < 0 || targetIdx >= chapters.length) return bk;
          const [moved] = chapters.splice(idx, 1);
          chapters.splice(targetIdx, 0, moved);
          return normalizeBook({ ...bk, chapters }, classId);
        }),
      };
    });
    await this.persistCatalog(next);
  }

  public async resetToDefaults(): Promise<void> {
    await this.persistCatalog(boardClassesData.map((c) => normalizeClass(c)));
  }
}

export const boardBooksService = new BoardBooksService();
