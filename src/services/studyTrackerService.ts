import {
  ClassItem,
  Course,
  NoteItem,
  StudyContentType,
  StudyItem,
  StudyItemStatus,
  StudyProgressRecord,
  StudySessionLog,
  UserProfile,
} from '../types';
import { UniversalFormatRecord } from '../types/universalFormat';
import { authService } from './authService';
import { safeApiFetch } from './apiConfig';
import { progressGamificationService } from './progressGamificationService';
import { contentService } from './contentService';
import { courseService } from './courseService';
import { hierarchyService } from './hierarchyService';
import { universalFormatService } from './universalFormatService';
import { bcsPreliminaryService } from './bcsPreliminaryService';

export interface StudyTrackerClientState {
  userId: string;
  items: Record<string, StudyProgressRecord>;
  dailyGoalMinutes: number;
  dailyMinutesByDate: Record<string, number>;
  sessions: StudySessionLog[];
  lastReadId: string | null;
  totalStudySeconds: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  updatedAt: string;
}

export type StudyStatusFilter =
  | 'all'
  | 'currently_reading'
  | 'recently_read'
  | 'in_progress'
  | 'completed'
  | 're_reading'
  | 'bookmarked'
  | 'favorites';

export type StudyDateFilter = 'all' | 'today' | 'last_7_days' | 'last_30_days' | string;
export type StudyProgressFilter = 'all' | '1_25' | '26_50' | '51_75' | '76_99' | '100';

export type StudySortOption =
  | 'recent'
  | 'progress_desc'
  | 'progress_asc'
  | 'title_asc'
  | 'title_desc';

export interface StudyFilterOptions {
  search?: string;
  status?: StudyStatusFilter;
  className?: string;
  courseName?: string;
  subjectName?: string;
  chapterName?: string;
  contentType?: StudyContentType | 'all';
  readingDate?: StudyDateFilter;
  progressRange?: StudyProgressFilter;
  sortBy?: StudySortOption;
}

const LOCAL_STORAGE_KEY_PREFIX = 'hasiblearn_study_tracker_v1_';

const CONTENT_TYPE_LABELS_BN: Record<StudyContentType, string> = {
  book: 'বই',
  pdf: 'PDF',
  note: 'নোট',
  video: 'ভিডিও ক্লাস',
  course: 'কোর্স',
  chapter: 'অধ্যায়',
  topic: 'টপিক',
  question_set: 'প্রশ্ন সেট',
};

const STATUS_LABELS_BN: Record<StudyItemStatus, string> = {
  just_started: 'নতুন শুরু',
  in_progress: 'বর্তমানে পড়ছি',
  incomplete: 'অসম্পূর্ণ',
  completed: 'সম্পূর্ণ পড়েছি',
  re_reading: 'আবার পড়ছি',
  reset: 'রিসেট',
};

function getTodayIso(): string {
  return new Date().toISOString().split('T')[0];
}

function getYesterdayIso(): string {
  return new Date(Date.now() - 86400000).toISOString().split('T')[0];
}

export function formatStudyDurationBn(totalSeconds: number): string {
  const sec = Math.max(0, Math.round(totalSeconds));
  if (sec < 60) return `${sec} সেকেন্ড`;
  const mins = Math.floor(sec / 60);
  if (mins < 60) return `${mins} মিনিট`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs} ঘণ্টা ${remMins} মি.` : `${hrs} ঘণ্টা`;
}

export function formatRelativeTimeBn(iso?: string): string {
  if (!iso) return 'এখনো শুরু হয়নি';
  const diffMs = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 0) return 'এইমাত্র';
  const sec = Math.floor(diffMs / 1000);
  if (sec < 60) return 'এইমাত্র';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} মিনিট আগে`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} ঘণ্টা আগে`;
  const days = Math.floor(hr / 24);
  if (days < 30) return `${days} দিন আগে`;
  return new Date(iso).toLocaleDateString('bn-BD');
}

export function formatReadingDateBn(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  try {
    return d.toLocaleDateString('bn-BD', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return d.toISOString().split('T')[0];
  }
}

function deriveStatus(
  completedUnits: number,
  totalUnits: number,
  startedAt?: string,
  prevStatus?: StudyItemStatus
): StudyItemStatus {
  const safeTotal = Math.max(1, totalUnits);
  if (completedUnits >= safeTotal) return 'completed';
  if (prevStatus === 'reset' && completedUnits <= 0) return 'reset';
  if (prevStatus === 're_reading') return 're_reading';
  if (completedUnits <= 0) return 'in_progress';
  const pct = (completedUnits / safeTotal) * 100;
  if (startedAt) {
    const ageMs = Date.now() - new Date(startedAt).getTime();
    if (ageMs <= 24 * 60 * 60 * 1000 && pct < 25) return 'just_started';
  }
  return 'in_progress';
}

function getCategoryClassLabel(fmt: UniversalFormatRecord): string {
  const metaClass = fmt.metadata?.classNameBn || fmt.metadata?.classLevel;
  if (typeof metaClass === 'string' && metaClass.trim()) return metaClass.trim();
  switch (fmt.categoryGroup) {
    case 'board_books':
      return fmt.titleBn || 'বোর্ড বই';
    case 'job_solution':
      return 'বিসিএস ও চাকরি প্রস্তুতি';
    case 'subject_prep':
      return 'বিষয়ভিত্তিক প্রস্তুতি';
    case 'chapter_prep':
      return 'অধ্যায়ভিত্তিক প্রস্তুতি';
    case 'academic':
      return 'একাডেমিক ও সিলেবাস';
    case 'recent_affairs':
      return 'সাম্প্রতিক ও স্পেশাল';
    case 'study_room':
      return 'অনলাইন স্টাডি রুম';
    default:
      return 'সাধারণ প্রস্তুতি';
  }
}

function getFormatContentType(fmt: UniversalFormatRecord): { type: StudyContentType; unitLabel: string } {
  if (fmt.categoryGroup === 'board_books') return { type: 'book', unitLabel: 'অধ্যায় / প্রশ্ন' };
  if (fmt.categoryGroup === 'chapter_prep') return { type: 'chapter', unitLabel: 'প্রশ্ন' };
  if (fmt.categoryGroup === 'subject_prep') return { type: 'topic', unitLabel: 'প্রশ্ন' };
  if (fmt.categoryGroup === 'recent_affairs') return { type: 'note', unitLabel: 'টপিক' };
  if (fmt.categoryGroup === 'academic') return { type: 'topic', unitLabel: 'অধ্যায়' };
  return { type: 'question_set', unitLabel: 'প্রশ্ন' };
}

class StudyTrackerService {
  private listeners: Set<() => void> = new Set();
  private stateCache: Map<string, StudyTrackerClientState> = new Map();
  private syncedUids: Set<string> = new Set();
  private syncInFlight: Set<string> = new Set();

  private getUid(user?: UserProfile | null): string {
    const active = user || authService.getCurrentUserSync();
    return active?.uid || active?.id || 'guest';
  }

  private getStorageKey(uid: string): string {
    return `${LOCAL_STORAGE_KEY_PREFIX}${uid}`;
  }

  private createEmptyState(uid: string): StudyTrackerClientState {
    return {
      userId: uid,
      items: {},
      dailyGoalMinutes: 30,
      dailyMinutesByDate: {},
      sessions: [],
      lastReadId: null,
      totalStudySeconds: 0,
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: null,
      updatedAt: new Date().toISOString(),
    };
  }

  public getStateSync(user?: UserProfile | null): StudyTrackerClientState {
    const uid = this.getUid(user);
    const cached = this.stateCache.get(uid);
    if (cached) return cached;
    try {
      const raw = localStorage.getItem(this.getStorageKey(uid));
      if (raw) {
        const parsed = JSON.parse(raw) as StudyTrackerClientState;
        if (parsed && typeof parsed === 'object') {
          const normalized: StudyTrackerClientState = {
            ...this.createEmptyState(uid),
            ...parsed,
            items: parsed.items || {},
            dailyMinutesByDate: parsed.dailyMinutesByDate || {},
            sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
          };
          this.stateCache.set(uid, normalized);
          return normalized;
        }
      }
    } catch {}
    const empty = this.createEmptyState(uid);
    this.stateCache.set(uid, empty);
    return empty;
  }

  private saveLocalState(uid: string, state: StudyTrackerClientState) {
    this.stateCache.set(uid, state);
    try {
      localStorage.setItem(this.getStorageKey(uid), JSON.stringify(state));
    } catch {}
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch {}
    });
  }

  public async syncWithBackend(user?: UserProfile | null, force = false): Promise<StudyTrackerClientState> {
    const uid = this.getUid(user);
    const localState = this.getStateSync(user);
    if (uid === 'guest') return localState;
    if (!force && (this.syncedUids.has(uid) || this.syncInFlight.has(uid))) {
      return localState;
    }
    this.syncInFlight.add(uid);
    try {
      const res = await safeApiFetch('/api/study-tracker', { timeoutMs: 4500 });
      if (res.ok && res.data?.state) {
        const serverState = res.data.state as StudyTrackerClientState;
        const mergedItems: Record<string, StudyProgressRecord> = { ...(serverState.items || {}) };
        Object.entries(localState.items || {}).forEach(([id, localItem]) => {
          const srvItem = mergedItems[id];
          if (!srvItem || new Date(localItem.lastActivityAt).getTime() > new Date(srvItem.lastActivityAt).getTime()) {
            mergedItems[id] = localItem;
          }
        });
        const merged: StudyTrackerClientState = {
          ...serverState,
          items: mergedItems,
          dailyGoalMinutes: serverState.dailyGoalMinutes || localState.dailyGoalMinutes || 30,
          totalStudySeconds: Math.max(serverState.totalStudySeconds || 0, localState.totalStudySeconds || 0),
          currentStreak: Math.max(serverState.currentStreak || 0, localState.currentStreak || 0),
          longestStreak: Math.max(serverState.longestStreak || 0, localState.longestStreak || 0),
        };
        this.syncedUids.add(uid);
        this.saveLocalState(uid, merged);
        return merged;
      }
    } catch {} finally {
      this.syncInFlight.delete(uid);
    }
    return localState;
  }

  /**
   * Reading Eligibility Check:
   * - Never include un-started/unread content (completedUnits === 0 && timeSpentSeconds < 5)
   * - Never include items with status === 'reset' until the user starts reading again
   * - Mere modal opening without real progress or >=5s reading time is excluded
   */
  public isRecordEligible(rec?: StudyProgressRecord, bcsReadCount = 0): boolean {
    if (rec) {
      if (rec.status === 'reset') return false;
      if (rec.completedUnits > 0) return true;
      if (rec.status === 'completed' || rec.status === 're_reading') return true;
      if (rec.timeSpentSeconds >= 5) return true;
      return bcsReadCount > 0;
    }
    return bcsReadCount > 0;
  }

  private buildCatalogItems(user?: UserProfile | null): {
    items: StudyItem[];
    bcsReadCounts: Record<string, number>;
  } {
    const activeUser = user || authService.getCurrentUserSync();
    const isAdmin = authService.isVerifiedAdmin(activeUser);
    const isPremium = Boolean(activeUser?.isPremium || isAdmin);
    const state = this.getStateSync(activeUser);
    const bcsReadProgress = bcsPreliminaryService.getCachedReadingProgress();
    const bcsReadCounts: Record<string, number> = {};
    const items: StudyItem[] = [];
    const seenIds = new Set<string>();

    const pushCatalog = (
      base: Omit<
        StudyItem,
        | 'completedUnits'
        | 'percentage'
        | 'remainingUnits'
        | 'status'
        | 'statusLabelBn'
        | 'isBookmarked'
        | 'isFavorite'
        | 'personalNote'
        | 'timeSpentSeconds'
        | 'startedAt'
        | 'lastActivityAt'
        | 'lastUnitLabel'
        | 'resetCount'
        | 'completedCount'
      >,
      bcsSeedCount = 0
    ) => {
      if (!base.id || seenIds.has(base.id)) return;
      seenIds.add(base.id);
      bcsReadCounts[base.id] = bcsSeedCount;

      const safeTotal = Math.max(1, base.totalUnits);
      const saved = state.items[base.id];
      const hasBcsSeed = bcsSeedCount > 0 && (!saved || (saved.status !== 'reset' && saved.completedUnits < bcsSeedCount));
      const completedUnits = saved
        ? Math.min(safeTotal, Math.max(0, hasBcsSeed ? bcsSeedCount : saved.completedUnits))
        : Math.min(safeTotal, Math.max(0, bcsSeedCount));

      const percentage = Math.min(100, Math.max(0, Math.round((completedUnits / safeTotal) * 100)));
      const remainingUnits = Math.max(0, safeTotal - completedUnits);
      const status: StudyItemStatus = saved
        ? deriveStatus(completedUnits, safeTotal, saved.startedAt, saved.status)
        : bcsSeedCount > 0
          ? deriveStatus(completedUnits, safeTotal, new Date().toISOString())
          : 'incomplete';

      items.push({
        ...base,
        totalUnits: safeTotal,
        completedUnits,
        percentage,
        remainingUnits,
        status,
        statusLabelBn: STATUS_LABELS_BN[status],
        isBookmarked: saved?.isBookmarked ?? false,
        isFavorite: saved?.isFavorite ?? false,
        personalNote: saved?.personalNote ?? '',
        timeSpentSeconds: saved?.timeSpentSeconds ?? 0,
        startedAt: saved?.startedAt ?? (bcsSeedCount > 0 ? new Date().toISOString() : undefined),
        lastActivityAt: saved?.lastActivityAt ?? (bcsSeedCount > 0 ? new Date().toISOString() : undefined),
        lastUnitLabel: saved?.lastUnitLabel,
        resetCount: saved?.resetCount ?? 0,
        completedCount: saved?.completedCount ?? (status === 'completed' ? 1 : 0),
      });
    };

    // 1. Notes, Books & PDFs
    contentService.getAllNotes().forEach((n) => {
      const isPdf = Boolean(n.pdfDownloadUrl && n.pdfDownloadUrl !== '#');
      const cType: StudyContentType = isPdf ? 'pdf' : 'note';
      pushCatalog({
        id: `note:${n.id}`,
        sourceType: 'note',
        sourceId: n.id,
        titleBn: n.titleBn,
        subtitleBn: n.summaryBn,
        contentType: cType,
        contentTypeLabelBn: CONTENT_TYPE_LABELS_BN[cType],
        classNameBn: n.subjectNameBn || 'হ্যান্ডনোট ও বই',
        subjectNameBn: n.subjectNameBn,
        chapterNameBn: n.chapterNameBn || n.topicNameBn,
        unitLabelBn: 'পৃষ্ঠা',
        totalUnits: Math.max(1, n.pagesCount || 10),
        pdfUrl: n.pdfDownloadUrl,
        contentMarkdownBn: n.contentMarkdownBn,
        subjectId: n.subjectId,
        accessLevel: n.isPremium && !isPremium ? 'locked' : 'free',
        tags: [n.authorBn, n.fileSize].filter(Boolean),
      });
    });

    // 2. Courses & Video Classes (NEVER use fake seed progress — only real saved state!)
    const role = isAdmin ? 'admin' : 'student';
    courseService.getAllCourses(role).forEach((c) => {
      const classes = courseService.getClassesByCourse(c.id);
      const totalUnits = Math.max(1, classes.length || c.totalClasses || 10);
      const isLocked = c.isPremium && !isPremium && !courseService.isEnrolled(c.id);

      pushCatalog({
        id: `course:${c.id}`,
        sourceType: 'course',
        sourceId: c.id,
        titleBn: c.titleBn,
        titleEn: c.titleEn,
        subtitleBn: c.descriptionBn,
        contentType: 'course',
        contentTypeLabelBn: CONTENT_TYPE_LABELS_BN.course,
        classNameBn: c.category,
        courseNameBn: c.titleBn,
        subjectNameBn: c.subjectNameBn,
        chapterNameBn: c.topicNameBn,
        unitLabelBn: 'ক্লাস',
        totalUnits,
        courseId: c.id,
        subjectId: c.subjectId,
        thumbnailUrl: c.thumbnailUrl,
        accessLevel: isLocked ? 'locked' : c.isPremium ? 'premium' : 'free',
        tags: [c.teacherNameBn, c.scheduleBn].filter(Boolean),
      });

      classes.forEach((cls) => {
        const durMins = Math.max(1, cls.durationMinutes || 30);
        pushCatalog({
          id: `class:${cls.id}`,
          sourceType: 'class',
          sourceId: cls.id,
          titleBn: cls.titleBn,
          subtitleBn: cls.descriptionBn,
          contentType: 'video',
          contentTypeLabelBn: CONTENT_TYPE_LABELS_BN.video,
          classNameBn: c.category,
          courseNameBn: c.titleBn,
          subjectNameBn: cls.subjectNameBn || c.subjectNameBn,
          chapterNameBn: cls.topicNameBn || c.topicNameBn,
          unitLabelBn: 'মিনিট',
          totalUnits: durMins,
          videoUrl: cls.videoUrl,
          pdfUrl: cls.pdfUrl,
          courseId: c.id,
          subjectId: cls.subjectId,
          thumbnailUrl: cls.thumbnailUrl || c.thumbnailUrl,
          accessLevel: cls.isPremium && !isPremium && !courseService.isEnrolled(c.id) ? 'locked' : 'free',
        });
      });
    });

    // 3. Universal Formats (books, chapters, subjects, BCS/job sets, embedded PDFs/videos)
    universalFormatService.getAllFormats(isAdmin).forEach((fmt) => {
      if (!isAdmin && (fmt.accessLevel === 'locked' || (fmt.accessLevel === 'premium' && !isPremium))) {
        return;
      }
      const { type, unitLabel } = getFormatContentType(fmt);
      const activeQuestions = (fmt.questions || []).filter((q) => !q.isDeleted && (isAdmin || q.status === 'published'));
      const totalUnits = Math.max(
        1,
        activeQuestions.length ||
          Number(fmt.metadata?.totalQuestions) ||
          (fmt.pdfs?.length || 0) + (fmt.videos?.length || 0) ||
          10
      );
      const readIds = bcsReadProgress[fmt.id] || [];
      const readCount = Array.isArray(readIds) ? readIds.length : 0;

      pushCatalog(
        {
          id: `fmt:${fmt.id}`,
          sourceType: 'universal_format',
          sourceId: fmt.id,
          formatId: fmt.id,
          titleBn: fmt.titleBn,
          titleEn: fmt.titleEn,
          subtitleBn: fmt.subtitleBn || fmt.descriptionBn,
          contentType: type,
          contentTypeLabelBn: CONTENT_TYPE_LABELS_BN[type],
          classNameBn: getCategoryClassLabel(fmt),
          subjectNameBn: fmt.metadata?.subjectNameBn || (fmt.categoryGroup === 'subject_prep' ? fmt.titleBn : undefined),
          chapterNameBn: fmt.metadata?.chapterNameBn || (fmt.categoryGroup === 'chapter_prep' ? fmt.titleBn : undefined),
          unitLabelBn: unitLabel,
          totalUnits,
          accessLevel: fmt.accessLevel,
          tags: Array.isArray(fmt.metadata?.tags) ? fmt.metadata.tags : [],
        },
        readCount
      );

      (fmt.pdfs || [])
        .filter((p) => !p.isDeleted && (isAdmin || p.status === 'published'))
        .forEach((pdf) => {
          if (!isAdmin && pdf.isPremium && !isPremium) return;
          pushCatalog({
            id: `fmt_pdf:${pdf.id}`,
            sourceType: 'universal_format',
            sourceId: fmt.id,
            formatId: fmt.id,
            titleBn: pdf.titleBn,
            titleEn: pdf.titleEn,
            subtitleBn: pdf.descriptionBn || fmt.titleBn,
            contentType: 'pdf',
            contentTypeLabelBn: CONTENT_TYPE_LABELS_BN.pdf,
            classNameBn: getCategoryClassLabel(fmt),
            subjectNameBn: fmt.titleBn,
            unitLabelBn: 'পৃষ্ঠা',
            totalUnits: Math.max(1, pdf.pagesCount || 10),
            pdfUrl: pdf.pdfUrl,
            accessLevel: pdf.isPremium ? 'premium' : 'free',
          });
        });

      (fmt.videos || [])
        .filter((v) => !v.isDeleted && (isAdmin || v.status === 'published'))
        .forEach((vid) => {
          pushCatalog({
            id: `fmt_vid:${vid.id}`,
            sourceType: 'universal_format',
            sourceId: fmt.id,
            formatId: fmt.id,
            titleBn: vid.titleBn,
            titleEn: vid.titleEn,
            subtitleBn: vid.descriptionBn || fmt.titleBn,
            contentType: 'video',
            contentTypeLabelBn: CONTENT_TYPE_LABELS_BN.video,
            classNameBn: getCategoryClassLabel(fmt),
            subjectNameBn: fmt.titleBn,
            unitLabelBn: 'মিনিট',
            totalUnits: Math.max(1, vid.durationMinutes || 15),
            videoUrl: vid.videoUrl,
            accessLevel: vid.isFreePreview ? 'free' : fmt.accessLevel,
          });
        });
    });

    // 4. Subjects
    hierarchyService.getSubjects(undefined, false).forEach((sub) => {
      const topics = hierarchyService.getTopics(sub.id, false);
      pushCatalog({
        id: `subject:${sub.id}`,
        sourceType: 'subject',
        sourceId: sub.id,
        titleBn: sub.nameBn,
        titleEn: sub.nameEn,
        subtitleBn: sub.descriptionBn,
        contentType: 'topic',
        contentTypeLabelBn: 'বিষয় ও অধ্যায়',
        classNameBn: sub.category === 'academic' ? 'একাডেমিক' : sub.category === 'admission' ? 'ভর্তি প্রস্তুতি' : 'চাকরি ও বিসিএস',
        subjectNameBn: sub.nameBn,
        unitLabelBn: 'অধ্যায়',
        totalUnits: Math.max(1, topics.length || sub.chaptersCount || 5),
        subjectId: sub.id,
        accessLevel: 'free',
      });
    });

    return { items, bcsReadCounts };
  }

  /**
   * Returns ONLY eligible read items (personal Reading History & Progress).
   * Never returns unopened books, unread chapters, unopened PDFs, or reset items.
   */
  public getAllStudyItems(user?: UserProfile | null): StudyItem[] {
    const activeUser = user || authService.getCurrentUserSync();
    const state = this.getStateSync(activeUser);
    const { items, bcsReadCounts } = this.buildCatalogItems(activeUser);

    return items.filter((item) => {
      const rec = state.items[item.id];
      const bcsCount = bcsReadCounts[item.id] || 0;
      return this.isRecordEligible(rec, bcsCount);
    });
  }

  public findCatalogItemById(id: string, user?: UserProfile | null): StudyItem | undefined {
    const { items } = this.buildCatalogItems(user);
    return items.find((i) => i.id === id);
  }

  /**
   * Automatic Progress-Based Ordering + Comprehensive Multi-Filter + Multi-Sort
   */
  public filterAndSortStudyItems(items: StudyItem[], opts: StudyFilterOptions): StudyItem[] {
    let list = [...items];

    if (opts.status && opts.status !== 'all') {
      if (opts.status === 'bookmarked') {
        list = list.filter((i) => i.isBookmarked);
      } else if (opts.status === 'favorites') {
        list = list.filter((i) => i.isFavorite);
      } else if (opts.status === 'currently_reading') {
        list = list.filter(
          (i) => i.status === 'in_progress' || i.status === 'just_started' || i.status === 're_reading'
        );
      } else if (opts.status === 'recently_read') {
        const cutoff = Date.now() - 7 * 86400000;
        list = list.filter((i) => i.lastActivityAt && new Date(i.lastActivityAt).getTime() >= cutoff);
      } else if (opts.status === 'in_progress') {
        list = list.filter((i) => i.status !== 'completed' && i.percentage < 100);
      } else if (opts.status === 'completed') {
        list = list.filter((i) => i.status === 'completed' || i.percentage >= 100);
      } else if (opts.status === 're_reading') {
        list = list.filter((i) => i.status === 're_reading');
      }
    }

    if (opts.className && opts.className !== 'all') {
      list = list.filter((i) => i.classNameBn === opts.className);
    }
    if (opts.courseName && opts.courseName !== 'all') {
      list = list.filter((i) => i.courseNameBn === opts.courseName);
    }
    if (opts.subjectName && opts.subjectName !== 'all') {
      list = list.filter((i) => i.subjectNameBn === opts.subjectName);
    }
    if (opts.chapterName && opts.chapterName !== 'all') {
      list = list.filter((i) => i.chapterNameBn === opts.chapterName);
    }
    if (opts.contentType && opts.contentType !== 'all') {
      list = list.filter((i) => i.contentType === opts.contentType);
    }

    if (opts.readingDate && opts.readingDate !== 'all') {
      const todayIso = getTodayIso();
      if (opts.readingDate === 'today') {
        list = list.filter((i) => i.lastActivityAt && i.lastActivityAt.startsWith(todayIso));
      } else if (opts.readingDate === 'last_7_days') {
        const cutoff = Date.now() - 7 * 86400000;
        list = list.filter((i) => i.lastActivityAt && new Date(i.lastActivityAt).getTime() >= cutoff);
      } else if (opts.readingDate === 'last_30_days') {
        const cutoff = Date.now() - 30 * 86400000;
        list = list.filter((i) => i.lastActivityAt && new Date(i.lastActivityAt).getTime() >= cutoff);
      } else if (/^\d{4}-\d{2}-\d{2}$/.test(opts.readingDate)) {
        list = list.filter((i) => i.lastActivityAt && i.lastActivityAt.startsWith(opts.readingDate!));
      }
    }

    if (opts.progressRange && opts.progressRange !== 'all') {
      if (opts.progressRange === '1_25') {
        list = list.filter((i) => i.percentage >= 1 && i.percentage <= 25);
      } else if (opts.progressRange === '26_50') {
        list = list.filter((i) => i.percentage >= 26 && i.percentage <= 50);
      } else if (opts.progressRange === '51_75') {
        list = list.filter((i) => i.percentage >= 51 && i.percentage <= 75);
      } else if (opts.progressRange === '76_99') {
        list = list.filter((i) => i.percentage >= 76 && i.percentage <= 99);
      } else if (opts.progressRange === '100') {
        list = list.filter((i) => i.percentage >= 100);
      }
    }

    if (opts.search && opts.search.trim()) {
      const q = opts.search.trim().toLowerCase();
      list = list.filter(
        (i) =>
          i.titleBn.toLowerCase().includes(q) ||
          (i.titleEn || '').toLowerCase().includes(q) ||
          (i.subtitleBn || '').toLowerCase().includes(q) ||
          (i.subjectNameBn || '').toLowerCase().includes(q) ||
          (i.chapterNameBn || '').toLowerCase().includes(q) ||
          (i.classNameBn || '').toLowerCase().includes(q) ||
          (i.courseNameBn || '').toLowerCase().includes(q) ||
          i.contentTypeLabelBn.toLowerCase().includes(q) ||
          (i.personalNote || '').toLowerCase().includes(q)
      );
    }

    const sortBy = opts.sortBy || 'recent';
    if (sortBy === 'progress_desc') {
      list.sort((a, b) => b.percentage - a.percentage || b.completedUnits - a.completedUnits);
    } else if (sortBy === 'progress_asc') {
      list.sort((a, b) => a.percentage - b.percentage || a.completedUnits - b.completedUnits);
    } else if (sortBy === 'title_asc') {
      list.sort((a, b) => a.titleBn.localeCompare(b.titleBn, 'bn'));
    } else if (sortBy === 'title_desc') {
      list.sort((a, b) => b.titleBn.localeCompare(a.titleBn, 'bn'));
    } else {
      // Latest Reading Activity ALWAYS at top; active items before completed items
      list.sort((a, b) => {
        const aDone = a.status === 'completed' || a.percentage >= 100;
        const bDone = b.status === 'completed' || b.percentage >= 100;
        if (aDone !== bDone) return aDone ? 1 : -1;
        const tA = a.lastActivityAt ? new Date(a.lastActivityAt).getTime() : 0;
        const tB = b.lastActivityAt ? new Date(b.lastActivityAt).getTime() : 0;
        if (tB !== tA) return tB - tA;
        return a.titleBn.localeCompare(b.titleBn, 'bn');
      });
    }

    return list;
  }

  public getAvailableFacets(items: StudyItem[]) {
    const classes = new Set<string>();
    const courses = new Set<string>();
    const subjects = new Set<string>();
    const chapters = new Set<string>();
    const contentTypes = new Set<StudyContentType>();

    items.forEach((i) => {
      const cls = typeof i.classNameBn === 'string' ? i.classNameBn.trim() : i.classNameBn != null ? String(i.classNameBn).trim() : '';
      const crs = typeof i.courseNameBn === 'string' ? i.courseNameBn.trim() : i.courseNameBn != null ? String(i.courseNameBn).trim() : '';
      const sub = typeof i.subjectNameBn === 'string' ? i.subjectNameBn.trim() : i.subjectNameBn != null ? String(i.subjectNameBn).trim() : '';
      const ch = typeof i.chapterNameBn === 'string' ? i.chapterNameBn.trim() : i.chapterNameBn != null ? String(i.chapterNameBn).trim() : '';
      if (cls) classes.add(cls);
      if (crs) courses.add(crs);
      if (sub) subjects.add(sub);
      if (ch) chapters.add(ch);
      contentTypes.add(i.contentType);
    });

    return {
      classes: Array.from(classes).sort((a, b) => a.localeCompare(b, 'bn')),
      courses: Array.from(courses).sort((a, b) => a.localeCompare(b, 'bn')),
      subjects: Array.from(subjects).sort((a, b) => a.localeCompare(b, 'bn')),
      chapters: Array.from(chapters).sort((a, b) => a.localeCompare(b, 'bn')),
      contentTypes: Array.from(contentTypes).map((t) => ({
        value: t,
        label: CONTENT_TYPE_LABELS_BN[t],
      })),
    };
  }

  public getSummaryStats(items: StudyItem[], user?: UserProfile | null) {
    const state = this.getStateSync(user);
    const today = getTodayIso();

    // Filter sessions to match items that actually made real progress or >= 5s
    const validSessions = (state.sessions || []).filter(
      (s) => s.durationSeconds >= 5 || s.unitsDelta > 0
    );
    const hasRealActivity = items.length > 0 || validSessions.length > 0;

    const todayMinutes = hasRealActivity ? Math.round(state.dailyMinutesByDate[today] || 0) : 0;
    const goalMinutes = state.dailyGoalMinutes || 30;
    const goalPercentage = hasRealActivity
      ? Math.min(100, Math.round((todayMinutes / Math.max(1, goalMinutes)) * 100))
      : 0;

    const completedItemsCount = items.filter((i) => i.status === 'completed' || i.percentage >= 100).length;
    const currentlyReadingCount = items.filter((i) => i.status !== 'completed' && i.percentage < 100).length;
    const bookmarkedCount = items.filter((i) => i.isBookmarked).length;
    const favoritesCount = items.filter((i) => i.isFavorite).length;

    const overallPercentage =
      items.length > 0
        ? Math.round(items.reduce((acc, i) => acc + i.percentage, 0) / items.length)
        : 0;

    const itemSecondsSum = items.reduce((acc, i) => acc + (i.timeSpentSeconds || 0), 0);
    const validSessionSecondsSum = validSessions.reduce((acc, s) => acc + (s.durationSeconds || 0), 0);
    const totalStudySeconds = hasRealActivity
      ? Math.max(state.totalStudySeconds || 0, itemSecondsSum, validSessionSecondsSum)
      : 0;

    const sortedActive = this.filterAndSortStudyItems(items, { sortBy: 'recent' });
    const continueItem =
      (state.lastReadId ? items.find((i) => i.id === state.lastReadId && i.status !== 'completed') : undefined) ||
      sortedActive.find((i) => i.status !== 'completed') ||
      sortedActive[0] ||
      null;

    return {
      totalItems: items.length,
      completedItemsCount,
      currentlyReadingCount,
      inProgressCount: currentlyReadingCount,
      bookmarkedCount,
      favoritesCount,
      overallPercentage,
      todayMinutes,
      goalMinutes,
      goalPercentage,
      totalStudySeconds,
      currentStreak: hasRealActivity ? state.currentStreak : 0,
      longestStreak: hasRealActivity ? state.longestStreak : 0,
      sessions: validSessions,
      continueItem,
    };
  }

  public async updateItemProgress(
    item: StudyItem,
    patch: {
      completedUnits?: number;
      addSeconds?: number;
      personalNote?: string;
      isBookmarked?: boolean;
      isFavorite?: boolean;
      markCompleted?: boolean;
      reset?: boolean;
      reRead?: boolean;
      lastUnitLabel?: string;
    },
    user?: UserProfile | null
  ): Promise<StudyTrackerClientState> {
    const uid = this.getUid(user);
    const state = { ...this.getStateSync(user), items: { ...this.getStateSync(user).items } };
    const existing = state.items[item.id];
    const nowIso = new Date().toISOString();
    const today = getTodayIso();

    const safeTotal = Math.max(1, item.totalUnits);
    let nextCompleted = existing?.completedUnits ?? item.completedUnits ?? 0;
    if (typeof patch.completedUnits === 'number' && Number.isFinite(patch.completedUnits)) {
      nextCompleted = Math.max(0, Math.min(safeTotal, Math.round(patch.completedUnits)));
    }
    if (patch.markCompleted) nextCompleted = safeTotal;
    if (patch.reset) nextCompleted = 0;

    const startedAt = patch.reset ? nowIso : existing?.startedAt || nowIso;
    const deltaSeconds = Math.max(0, Math.round(patch.addSeconds || 0));
    const nextTimeSeconds = patch.reset ? 0 : (existing?.timeSpentSeconds || 0) + deltaSeconds;

    let explicitStatus: StudyItemStatus | undefined;
    if (patch.reset) explicitStatus = 'reset';
    else if (patch.markCompleted) explicitStatus = 'completed';
    else if (patch.reRead) explicitStatus = 're_reading';

    const nextStatus =
      explicitStatus || deriveStatus(nextCompleted, safeTotal, startedAt, existing?.status);
    const nextPct = Math.min(100, Math.max(0, Math.round((nextCompleted / safeTotal) * 100)));

    state.items[item.id] = {
      itemId: item.id,
      completedUnits: nextCompleted,
      totalUnits: safeTotal,
      percentage: nextPct,
      status: nextStatus,
      isBookmarked: typeof patch.isBookmarked === 'boolean' ? patch.isBookmarked : existing?.isBookmarked ?? item.isBookmarked,
      isFavorite: typeof patch.isFavorite === 'boolean' ? patch.isFavorite : existing?.isFavorite ?? item.isFavorite,
      personalNote: typeof patch.personalNote === 'string' ? patch.personalNote : existing?.personalNote ?? item.personalNote ?? '',
      timeSpentSeconds: nextTimeSeconds,
      startedAt,
      lastActivityAt: nowIso,
      lastUnitLabel: patch.reset ? undefined : (patch.lastUnitLabel ?? existing?.lastUnitLabel),
      resetCount: (existing?.resetCount || 0) + (patch.reset ? 1 : 0),
      completedCount:
        (existing?.completedCount || 0) + (patch.markCompleted && existing?.status !== 'completed' ? 1 : 0),
    };

    if (patch.reset) {
      if (item.sourceType === 'universal_format' && item.formatId) {
        await this.clearUnderlyingBcsReadProgress(item.formatId);
      }
      if (state.lastReadId === item.id) {
        const nextActive = Object.values(state.items).find((it) => it.itemId !== item.id && this.isRecordEligible(it));
        state.lastReadId = nextActive ? nextActive.itemId : null;
      }
    } else if (nextCompleted > 0 || patch.markCompleted || patch.reRead || deltaSeconds >= 5 || existing?.status !== 'reset') {
      state.lastReadId = item.id;
    }

    if (deltaSeconds > 0) {
      state.totalStudySeconds += deltaSeconds;
      state.dailyMinutesByDate = {
        ...state.dailyMinutesByDate,
        [today]: Number(((state.dailyMinutesByDate[today] || 0) + deltaSeconds / 60).toFixed(2)),
      };
      state.sessions = [
        {
          id: `ss_${Date.now()}`,
          itemId: item.id,
          titleBn: item.titleBn,
          durationSeconds: deltaSeconds,
          unitsDelta: Math.max(0, nextCompleted - (existing?.completedUnits || 0)),
          recordedAt: nowIso,
        },
        ...state.sessions,
      ].slice(0, 100);
    }

    if (deltaSeconds >= 5 || nextCompleted > (existing?.completedUnits || 0) || patch.markCompleted) {
      if (state.lastActiveDate !== today) {
        const yesterday = getYesterdayIso();
        state.currentStreak = state.lastActiveDate === yesterday ? state.currentStreak + 1 : 1;
        state.longestStreak = Math.max(state.longestStreak, state.currentStreak);
        state.lastActiveDate = today;
      }
    }

    state.updatedAt = nowIso;
    this.saveLocalState(uid, state);

    if (uid !== 'guest') {
      try {
        const res = await safeApiFetch('/api/study-tracker/progress', {
          method: 'POST',
          body: JSON.stringify({
            itemId: item.id,
            titleBn: item.titleBn,
            totalUnits: safeTotal,
            ...patch,
          }),
          timeoutMs: 4500,
        });
        if (res.ok && res.data?.state) {
          this.saveLocalState(uid, res.data.state);
          if (deltaSeconds > 0 || patch.markCompleted || (patch.completedUnits ?? 0) > 0) {
            void progressGamificationService.syncFromBackend(uid);
          }
          return res.data.state;
        }
      } catch {}
    }

    return state;
  }

  private async clearUnderlyingBcsReadProgress(formatId: string) {
    try {
      await bcsPreliminaryService.clearFormatReadProgress(formatId);
    } catch {}
  }

  public async deleteItemHistory(item: StudyItem, user?: UserProfile | null): Promise<StudyTrackerClientState> {
    const uid = this.getUid(user);
    const state = { ...this.getStateSync(user), items: { ...this.getStateSync(user).items } };
    const existing = state.items[item.id];
    if (existing && existing.timeSpentSeconds > 0) {
      state.totalStudySeconds = Math.max(0, state.totalStudySeconds - existing.timeSpentSeconds);
    }
    delete state.items[item.id];
    state.sessions = (state.sessions || []).filter((s) => s.itemId !== item.id);

    if (state.lastReadId === item.id) {
      const nextActive = Object.values(state.items)
        .filter((it) => this.isRecordEligible(it))
        .sort((a, b) => new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime())[0];
      state.lastReadId = nextActive ? nextActive.itemId : null;
    }

    if (item.sourceType === 'universal_format' && item.formatId) {
      await this.clearUnderlyingBcsReadProgress(item.formatId);
    }

    state.updatedAt = new Date().toISOString();
    this.saveLocalState(uid, state);

    if (uid !== 'guest') {
      try {
        const res = await safeApiFetch('/api/study-tracker/delete', {
          method: 'POST',
          body: JSON.stringify({ itemId: item.id }),
          timeoutMs: 4500,
        });
        if (res.ok && res.data?.state) {
          this.saveLocalState(uid, res.data.state);
          return res.data.state;
        }
      } catch {}
    }
    return state;
  }

  public async deleteSessionHistory(sessionId: string, user?: UserProfile | null): Promise<StudyTrackerClientState> {
    const uid = this.getUid(user);
    const state = { ...this.getStateSync(user) };
    state.sessions = (state.sessions || []).filter((s) => s.id !== sessionId);
    state.updatedAt = new Date().toISOString();
    this.saveLocalState(uid, state);

    if (uid !== 'guest') {
      try {
        const res = await safeApiFetch('/api/study-tracker/delete', {
          method: 'POST',
          body: JSON.stringify({ sessionId }),
          timeoutMs: 4500,
        });
        if (res.ok && res.data?.state) {
          this.saveLocalState(uid, res.data.state);
          return res.data.state;
        }
      } catch {}
    }
    return state;
  }

  public async batchResetProgress(itemIds: string[], user?: UserProfile | null): Promise<StudyTrackerClientState> {
    const uid = this.getUid(user);
    const state = { ...this.getStateSync(user), items: { ...this.getStateSync(user).items } };
    const nowIso = new Date().toISOString();

    for (const id of itemIds) {
      const existing = state.items[id];
      state.items[id] = {
        itemId: id,
        completedUnits: 0,
        totalUnits: existing?.totalUnits || 1,
        percentage: 0,
        status: 'reset',
        isBookmarked: existing?.isBookmarked ?? false,
        isFavorite: existing?.isFavorite ?? false,
        personalNote: existing?.personalNote ?? '',
        timeSpentSeconds: 0,
        startedAt: nowIso,
        lastActivityAt: nowIso,
        resetCount: (existing?.resetCount || 0) + 1,
        completedCount: existing?.completedCount || 0,
      };
      if (id.startsWith('fmt:')) {
        await this.clearUnderlyingBcsReadProgress(id.slice(4));
      }
    }

    const nextActive = Object.values(state.items)
      .filter((it) => this.isRecordEligible(it))
      .sort((a, b) => new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime())[0];
    state.lastReadId = nextActive ? nextActive.itemId : null;

    state.updatedAt = nowIso;
    this.saveLocalState(uid, state);

    if (uid !== 'guest') {
      try {
        const res = await safeApiFetch('/api/study-tracker/batch-reset', {
          method: 'POST',
          body: JSON.stringify({ itemIds }),
          timeoutMs: 4500,
        });
        if (res.ok && res.data?.state) {
          this.saveLocalState(uid, res.data.state);
          return res.data.state;
        }
      } catch {}
    }
    return state;
  }

  public async updateDailyGoal(minutes: number, user?: UserProfile | null): Promise<StudyTrackerClientState> {
    const uid = this.getUid(user);
    const mins = Math.max(5, Math.min(720, Math.round(minutes)));
    const state = { ...this.getStateSync(user), dailyGoalMinutes: mins, updatedAt: new Date().toISOString() };
    this.saveLocalState(uid, state);

    if (uid !== 'guest') {
      try {
        const res = await safeApiFetch('/api/study-tracker/goal', {
          method: 'POST',
          body: JSON.stringify({ dailyGoalMinutes: mins }),
          timeoutMs: 4500,
        });
        if (res.ok && res.data?.state) {
          this.saveLocalState(uid, res.data.state);
          return res.data.state;
        }
      } catch {}
    }
    return state;
  }

  /**
   * App-wide Real Reading Hooks:
   * Called when user actually reads questions in BCS/Job/Subject Prep, reads Notes/PDFs, or watches Video Classes.
   */
  public async syncFormatProgressFromBcs(formatId: string, readCount: number, user?: UserProfile | null) {
    const item = this.findCatalogItemById(`fmt:${formatId}`, user);
    if (!item) return;
    if (readCount <= 0) return;
    await this.updateItemProgress(
      item,
      {
        completedUnits: Math.min(item.totalUnits, readCount),
        lastUnitLabel: `${readCount}টি প্রশ্ন পড়া হয়েছে`,
      },
      user
    );
  }

  public async recordNoteProgress(
    note: NoteItem,
    opts: { completedPages?: number; addSeconds?: number; markCompleted?: boolean },
    user?: UserProfile | null
  ) {
    const existingItem = this.findCatalogItemById(`note:${note.id}`, user);
    const totalPages = Math.max(1, note.pagesCount || existingItem?.totalUnits || 10);
    const isPdf = Boolean(note.pdfDownloadUrl && note.pdfDownloadUrl !== '#');
    const cType: StudyContentType = isPdf ? 'pdf' : 'note';
    const item: StudyItem = existingItem || {
      id: `note:${note.id}`,
      sourceType: 'note',
      sourceId: note.id,
      titleBn: note.titleBn,
      subtitleBn: note.summaryBn,
      contentType: cType,
      contentTypeLabelBn: CONTENT_TYPE_LABELS_BN[cType],
      classNameBn: note.subjectNameBn || 'হ্যান্ডনোট ও বই',
      subjectNameBn: note.subjectNameBn,
      chapterNameBn: note.chapterNameBn || note.topicNameBn,
      unitLabelBn: 'পৃষ্ঠা',
      totalUnits: totalPages,
      completedUnits: 0,
      percentage: 0,
      remainingUnits: totalPages,
      status: 'in_progress',
      statusLabelBn: STATUS_LABELS_BN.in_progress,
      isBookmarked: Boolean(note.isBookmarked),
      isFavorite: false,
      personalNote: '',
      timeSpentSeconds: 0,
      resetCount: 0,
      completedCount: 0,
      pdfUrl: note.pdfDownloadUrl,
      contentMarkdownBn: note.contentMarkdownBn,
      subjectId: note.subjectId,
    };

    await this.updateItemProgress(item, opts, user);
  }

  public async recordClassVideoProgress(
    cls: ClassItem,
    course: Course | undefined,
    watchedSeconds: number,
    isCompleted: boolean,
    user?: UserProfile | null
  ) {
    const durMins = Math.max(1, cls.durationMinutes || 30);
    const watchedMins = Math.min(durMins, Math.max(isCompleted ? durMins : 1, Math.round(watchedSeconds / 60)));
    const existingClass = this.findCatalogItemById(`class:${cls.id}`, user);
    const classItem: StudyItem = existingClass || {
      id: `class:${cls.id}`,
      sourceType: 'class',
      sourceId: cls.id,
      titleBn: cls.titleBn,
      subtitleBn: cls.descriptionBn,
      contentType: 'video',
      contentTypeLabelBn: CONTENT_TYPE_LABELS_BN.video,
      classNameBn: course?.category || 'ভিডিও ক্লাস',
      courseNameBn: course?.titleBn,
      subjectNameBn: cls.subjectNameBn || course?.subjectNameBn,
      chapterNameBn: cls.topicNameBn || course?.topicNameBn,
      unitLabelBn: 'মিনিট',
      totalUnits: durMins,
      completedUnits: watchedMins,
      percentage: Math.round((watchedMins / durMins) * 100),
      remainingUnits: Math.max(0, durMins - watchedMins),
      status: isCompleted ? 'completed' : 'in_progress',
      statusLabelBn: isCompleted ? STATUS_LABELS_BN.completed : STATUS_LABELS_BN.in_progress,
      isBookmarked: Boolean(cls.isBookmarked),
      isFavorite: false,
      personalNote: '',
      timeSpentSeconds: 0,
      resetCount: 0,
      completedCount: 0,
      videoUrl: cls.videoUrl,
      pdfUrl: cls.pdfUrl,
      courseId: cls.courseId,
      subjectId: cls.subjectId,
      thumbnailUrl: cls.thumbnailUrl || course?.thumbnailUrl,
    };

    await this.updateItemProgress(
      classItem,
      {
        completedUnits: isCompleted ? durMins : watchedMins,
        markCompleted: isCompleted,
        addSeconds: 10,
        lastUnitLabel: `${watchedMins} মিনিট দেখা হয়েছে`,
      },
      user
    );

    if (course) {
      const courseItem = this.findCatalogItemById(`course:${course.id}`, user);
      if (courseItem) {
        const classes = courseService.getClassesByCourse(course.id);
        const completedCount = classes.filter((c) => c.isCompleted || (c.id === cls.id && isCompleted)).length;
        await this.updateItemProgress(
          courseItem,
          {
            completedUnits: Math.max(1, completedCount),
            lastUnitLabel: cls.titleBn,
          },
          user
        );
      }
    }
  }
}

export const studyTrackerService = new StudyTrackerService();

if (typeof window !== 'undefined') {
  window.addEventListener('hasiblearn:bcs-progress-sync', (event: Event) => {
    const detail = (event as CustomEvent<{ formatId?: string; count?: number }>)?.detail;
    if (detail?.formatId && typeof detail.count === 'number') {
      void studyTrackerService.syncFormatProgressFromBcs(detail.formatId, detail.count);
    }
  });
}
