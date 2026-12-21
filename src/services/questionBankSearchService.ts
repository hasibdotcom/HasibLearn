import {
  MCQQuestion,
  SavedSearchItem,
  UnifiedQuestionKind,
  UnifiedQuestionRecord,
  UserProfile,
} from '../types';
import { authService } from './authService';
import { safeApiFetch } from './apiConfig';
import { progressGamificationService } from './progressGamificationService';
import { questionBankService } from './questionBankService';
import { universalFormatService } from './universalFormatService';
import { examService } from './examService';
import { contentService } from './contentService';
import { hierarchyService } from './hierarchyService';
import { getQuestionDedupKey, isLikelyExamName } from '../utils/questionDedup';

export interface QBankUserState {
  bookmarks: string[];
  favorites: string[];
  notes: Record<string, string>;
  recentSearches: string[];
  savedSearches: SavedSearchItem[];
  attempts: Record<
    string,
    {
      selectedIndex: number;
      isCorrect: boolean;
      attemptCount: number;
      lastAttemptAt: string;
    }
  >;
}

export type QBankSortOption =
  | 'relevance'
  | 'newest'
  | 'oldest'
  | 'alpha_asc'
  | 'year_desc'
  | 'subject_asc'
  | 'chapter_asc'
  | 'difficulty_asc'
  | 'most_solved'
  | 'wrong_first'
  | 'bookmarked_first';

export interface QBankAdvancedFilters {
  className: string;
  courseName: string;
  subjectName: string;
  chapterName: string;
  topicName: string;
  subtopicName: string;
  examName: string;
  examType: string;
  boardName: string;
  year: string;
  questionType: string;
  difficulty: string;
  referenceBook: string;
  searchScope: 'all' | 'question' | 'options' | 'explanation' | 'reference' | 'tags';
  accessLevel: 'all' | 'free' | 'premium';
  sourceKind: 'all' | 'qbank' | 'universal_format' | 'exam' | 'note';
  dateRange: 'all' | '7d' | '30d' | '90d' | '365d';
  optionCount: 'all' | '4' | '5plus' | 'none';
  hasImage: 'all' | 'yes' | 'no';
  hasExplanation: 'all' | 'yes' | 'no';
  hasAnswer: 'all' | 'yes' | 'no';
  hasNote: 'all' | 'yes' | 'no';
  hasShortcut: 'all' | 'yes' | 'no';
  statusFilter:
    | 'all'
    | 'bookmarked'
    | 'favorite'
    | 'attempted'
    | 'wrong'
    | 'correct'
    | 'unsolved'
    | 'recent';
  tag: string;
}

export const DEFAULT_QBANK_FILTERS: QBankAdvancedFilters = {
  className: 'all',
  courseName: 'all',
  subjectName: 'all',
  chapterName: 'all',
  topicName: 'all',
  subtopicName: 'all',
  examName: 'all',
  examType: 'all',
  boardName: 'all',
  year: 'all',
  questionType: 'all',
  difficulty: 'all',
  referenceBook: 'all',
  searchScope: 'all',
  accessLevel: 'all',
  sourceKind: 'all',
  dateRange: 'all',
  optionCount: 'all',
  hasImage: 'all',
  hasExplanation: 'all',
  hasAnswer: 'all',
  hasNote: 'all',
  hasShortcut: 'all',
  statusFilter: 'all',
  tag: 'all',
};

const STORAGE_KEY_PREFIX = 'hasiblearn_qbank_search_state_v1_';

const BN_TO_EN_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

function asCleanString(val: unknown): string | undefined {
  if (val === null || val === undefined) return undefined;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed || undefined;
  }
  if (typeof val === 'number' || typeof val === 'boolean') {
    const trimmed = String(val).trim();
    return trimmed || undefined;
  }
  return undefined;
}

export function normalizeSearchText(input?: unknown): string {
  if (input === null || input === undefined) return '';
  return String(input)
    .toLowerCase()
    .replace(/[০-৯]/g, (d) => BN_TO_EN_DIGITS[d] || d)
    .replace(/ড়/g, 'ড়')
    .replace(/ঢ়/g, 'ঢ়')
    .replace(/য়/g, 'য়')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function mapDifficulty(raw?: unknown): { label: 'Easy' | 'Medium' | 'Hard'; bn: 'সহজ' | 'মাঝারি' | 'কঠিন' } {
  const low = String(raw || '').toLowerCase();
  if (low === 'easy' || low === 'সহজ') return { label: 'Easy', bn: 'সহজ' };
  if (low === 'hard' || low === 'কঠিন') return { label: 'Hard', bn: 'কঠিন' };
  return { label: 'Medium', bn: 'মাঝারি' };
}

function mapQuestionKind(raw?: unknown): UnifiedQuestionKind {
  const low = String(raw || '').toLowerCase();
  if (low.includes('written') || low.includes('লিখিত')) return 'Written';
  if (low.includes('short') || low.includes('সংক্ষিপ্ত')) return 'Short Question';
  if (low.includes('creative') || low.includes('সৃজনশীল')) return 'Creative Question';
  if (low.includes('true') || low.includes('সত্য')) return 'True / False';
  if (low.includes('fill') || low.includes('শূন্যস্থান')) return 'Fill in the Blank';
  return 'MCQ';
}

function extractYearFromText(text?: unknown): string | undefined {
  if (text === null || text === undefined) return undefined;
  const rawStr = String(text);
  if (!rawStr) return undefined;
  const norm = normalizeSearchText(rawStr);
  const m = norm.match(/\b(19\d{2}|20\d{2})\b/);
  if (m) return m[1];
  const bcsMatch = norm.match(/\b(\d{2})(?:th|st|nd|rd|তম)\s*bcs\b/i) || rawStr.match(/([০-৯]{2})তম/);
  if (bcsMatch) return `${bcsMatch[1]}তম BCS`;
  return undefined;
}

class QuestionBankSearchService {
  private listeners: Set<() => void> = new Set();
  private stateCache: Map<string, QBankUserState> = new Map();
  private syncedUids: Set<string> = new Set();
  private popularQueries: Array<{ query: string; count: number }> = [];

  private getUid(user?: UserProfile | null): string {
    const active = user || authService.getCurrentUserSync();
    return active?.uid || active?.id || 'guest';
  }

  private getEmptyState(): QBankUserState {
    return {
      bookmarks: [],
      favorites: [],
      notes: {},
      recentSearches: [],
      savedSearches: [],
      attempts: {},
    };
  }

  public getUserStateSync(user?: UserProfile | null): QBankUserState {
    const uid = this.getUid(user);
    const cached = this.stateCache.get(uid);
    if (cached) return cached;
    try {
      const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${uid}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        const state: QBankUserState = {
          ...this.getEmptyState(),
          ...parsed,
          bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
          favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
          notes: parsed.notes || {},
          recentSearches: Array.isArray(parsed.recentSearches) ? parsed.recentSearches : [],
          savedSearches: Array.isArray(parsed.savedSearches) ? parsed.savedSearches : [],
          attempts: parsed.attempts || {},
        };
        this.stateCache.set(uid, state);
        return state;
      }
    } catch {}
    const empty = this.getEmptyState();
    this.stateCache.set(uid, empty);
    return empty;
  }

  private saveLocalState(uid: string, state: QBankUserState) {
    this.stateCache.set(uid, state);
    try {
      localStorage.setItem(`${STORAGE_KEY_PREFIX}${uid}`, JSON.stringify(state));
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

  public async syncWithBackend(user?: UserProfile | null, force = false): Promise<QBankUserState> {
    const uid = this.getUid(user);
    const local = this.getUserStateSync(user);
    // Fetch popular searches (available to all users)
    try {
      const popRes = await safeApiFetch('/api/question-bank/popular-searches', { timeoutMs: 3000 });
      if (popRes.ok && Array.isArray(popRes.data?.popularSearches)) {
        this.popularQueries = popRes.data.popularSearches;
      }
    } catch {}

    if (uid === 'guest') return local;
    if (!force && this.syncedUids.has(uid)) return local;

    try {
      const res = await safeApiFetch('/api/question-bank/user-state', { timeoutMs: 4500 });
      if (res.ok && res.data?.state) {
        const srv = res.data.state as QBankUserState;
        const merged: QBankUserState = {
          bookmarks: Array.from(new Set([...(srv.bookmarks || []), ...local.bookmarks])),
          favorites: Array.from(new Set([...(srv.favorites || []), ...local.favorites])),
          notes: { ...(srv.notes || {}), ...local.notes },
          recentSearches: Array.from(new Set([...local.recentSearches, ...(srv.recentSearches || [])])).slice(0, 20),
          savedSearches: srv.savedSearches?.length ? srv.savedSearches : local.savedSearches,
          attempts: { ...(srv.attempts || {}), ...local.attempts },
        };
        this.syncedUids.add(uid);
        this.saveLocalState(uid, merged);
        return merged;
      }
    } catch {}
    return local;
  }

  private async persistBackend(uid: string, payload: Record<string, any>) {
    if (uid === 'guest') return;
    try {
      await safeApiFetch('/api/question-bank/user-state', {
        method: 'POST',
        body: JSON.stringify(payload),
        timeoutMs: 4000,
      });
    } catch {}
  }

  /**
   * Indexes EVERY accessible real question & study record across the app.
   * Respects locked & unpublished items strictly for non-admin students.
   */
  public getAllIndexedQuestions(user?: UserProfile | null): UnifiedQuestionRecord[] {
    const activeUser = user || authService.getCurrentUserSync();
    const isAdmin = authService.isVerifiedAdmin(activeUser);
    const isPremium = Boolean(activeUser?.isPremium || isAdmin);
    const records: UnifiedQuestionRecord[] = [];
    const seen = new Set<string>();
    const contentKeyIndex = new Map<string, number>();

    const isExamPrimary = (r: Omit<UnifiedQuestionRecord, 'searchBlob'>): boolean => {
      if (r.formatId?.startsWith('bcs_prev_') || r.formatId?.includes('_prev_')) return true;
      if (r.sourceKind === 'qbank') return true;
      if (isLikelyExamName(r.examNameBn)) return true;
      return false;
    };

    const mergeStrings = (a?: string[], b?: string[]): string[] =>
      Array.from(new Set([...(a || []), ...(b || [])].map((x) => (x || '').trim()).filter(Boolean)));

    const buildSearchBlob = (r: Omit<UnifiedQuestionRecord, 'searchBlob'>): string =>
      normalizeSearchText(
        [
          r.questionBn,
          r.questionEn,
          ...(r.optionsBn || []),
          r.correctAnswerTextBn,
          r.explanationBn,
          r.shortcutFormulaBn,
          r.stepByStepSolutionBn,
          r.imageCaptionBn,
          r.referenceBn,
          r.bookNameBn,
          r.authorBn,
          r.publisherBn,
          r.pageNumber,
          r.classNameBn,
          r.courseNameBn,
          r.subjectNameBn,
          ...(r.subjectNamesBn || []),
          r.chapterNameBn,
          r.topicNameBn,
          ...(r.topicNamesBn || []),
          r.subtopicNameBn,
          ...(r.subtopicNamesBn || []),
          r.examNameBn,
          ...(r.examNamesBn || []),
          r.examTypeBn,
          ...(r.examTypesBn || []),
          r.boardNameBn,
          r.yearBn,
          ...(r.yearsBn || []),
          r.questionTypeLabel,
          r.questionNumber ? `প্রশ্ন ${r.questionNumber} q${r.questionNumber}` : '',
          r.formatTitleBn,
          r.pdfTitleBn,
          ...(r.tags || []),
        ]
          .filter(Boolean)
          .join(' ')
      );

    const pushRecord = (r: Omit<UnifiedQuestionRecord, 'searchBlob'>) => {
      if (!r.id || seen.has(r.id)) return;
      seen.add(r.id);
      const sanitized: Omit<UnifiedQuestionRecord, 'searchBlob'> = {
        ...r,
        questionBn: asCleanString(r.questionBn) || '',
        questionEn: asCleanString(r.questionEn),
        optionsBn: Array.isArray(r.optionsBn)
          ? r.optionsBn.map((o) => asCleanString(o)).filter((o): o is string => Boolean(o))
          : [],
        correctAnswerTextBn: asCleanString(r.correctAnswerTextBn) || '',
        explanationBn: asCleanString(r.explanationBn),
        shortcutFormulaBn: asCleanString(r.shortcutFormulaBn),
        stepByStepSolutionBn: asCleanString(r.stepByStepSolutionBn),
        referenceBn: asCleanString(r.referenceBn),
        bookNameBn: asCleanString(r.bookNameBn),
        authorBn: asCleanString(r.authorBn),
        publisherBn: asCleanString(r.publisherBn),
        pageNumber: asCleanString(r.pageNumber),
        classNameBn: asCleanString(r.classNameBn),
        courseNameBn: asCleanString(r.courseNameBn),
        subjectNameBn: asCleanString(r.subjectNameBn),
        chapterNameBn: asCleanString(r.chapterNameBn),
        topicNameBn: asCleanString(r.topicNameBn),
        subtopicNameBn: asCleanString(r.subtopicNameBn),
        examNameBn: asCleanString(r.examNameBn),
        examTypeBn: asCleanString(r.examTypeBn),
        boardNameBn: asCleanString(r.boardNameBn),
        yearBn: asCleanString(r.yearBn),
        formatTitleBn: asCleanString(r.formatTitleBn),
        pdfTitleBn: asCleanString(r.pdfTitleBn),
        tags: Array.isArray(r.tags)
          ? r.tags.map((t) => asCleanString(t)).filter((t): t is string => Boolean(t))
          : [],
      };

      // Deduplicate identical questions across exams/subjects/formats (notes stay separate)
      if (sanitized.sourceKind !== 'note' && sanitized.questionBn) {
        const dedupKey = getQuestionDedupKey({
          id: sanitized.id,
          questionBn: sanitized.questionBn,
          optionsBn: sanitized.optionsBn,
        });
        const existingIdx = contentKeyIndex.get(dedupKey);
        if (existingIdx !== undefined) {
          const existing = records[existingIdx];
          const preferIncoming = isExamPrimary(sanitized) && !isExamPrimary(existing);
          const primary = preferIncoming ? sanitized : existing;
          const secondary = preferIncoming ? existing : sanitized;
          const merged: Omit<UnifiedQuestionRecord, 'searchBlob'> = {
            ...primary,
            subjectNameBn: primary.subjectNameBn || secondary.subjectNameBn,
            subjectNamesBn: mergeStrings(
              [...(primary.subjectNamesBn || []), ...(primary.subjectNameBn ? [primary.subjectNameBn] : [])],
              [...(secondary.subjectNamesBn || []), ...(secondary.subjectNameBn ? [secondary.subjectNameBn] : [])]
            ),
            examNameBn: isLikelyExamName(primary.examNameBn)
              ? primary.examNameBn
              : isLikelyExamName(secondary.examNameBn)
              ? secondary.examNameBn
              : primary.examNameBn || secondary.examNameBn,
            examNamesBn: mergeStrings(
              [...(primary.examNamesBn || []), ...(isLikelyExamName(primary.examNameBn) ? [primary.examNameBn!] : [])],
              [...(secondary.examNamesBn || []), ...(isLikelyExamName(secondary.examNameBn) ? [secondary.examNameBn!] : [])]
            ),
            examTypesBn: mergeStrings(primary.examTypesBn, secondary.examTypesBn),
            yearsBn: mergeStrings(primary.yearsBn, secondary.yearsBn),
            topicNamesBn: mergeStrings(primary.topicNamesBn, secondary.topicNamesBn),
            subtopicNamesBn: mergeStrings(primary.subtopicNamesBn, secondary.subtopicNamesBn),
            tags: mergeStrings(primary.tags, secondary.tags),
            explanationBn: primary.explanationBn || secondary.explanationBn,
            shortcutFormulaBn: primary.shortcutFormulaBn || secondary.shortcutFormulaBn,
            imageUrl: primary.imageUrl || secondary.imageUrl,
            referenceBn: isLikelyExamName(primary.referenceBn)
              ? primary.referenceBn
              : isLikelyExamName(secondary.referenceBn)
              ? secondary.referenceBn
              : primary.referenceBn || secondary.referenceBn,
          };
          records[existingIdx] = { ...merged, searchBlob: buildSearchBlob(merged) };
          return;
        }
        contentKeyIndex.set(dedupKey, records.length);
      }

      records.push({ ...sanitized, searchBlob: buildSearchBlob(sanitized) });
    };

    // 1. Direct Question Bank items
    const qbankItems = questionBankService.getQuestions({ status: isAdmin ? 'all' : 'published' });
    qbankItems.forEach((q) => {
      const sub = hierarchyService.getSubjectById(q.subjectId);
      const top = hierarchyService.getTopicById(q.topicId);
      const subtop = q.subtopicId ? hierarchyService.getSubtopicById(q.subtopicId) : undefined;
      const opts = (q.optionsBn || q.options || []).filter(Boolean);
      const correctIdx = q.correctAnswer ?? q.correctOptionIndex ?? 0;
      const diff = mapDifficulty(q.difficulty);

      const subjectIdsList = Array.from(new Set([q.subjectId, ...(q.subjectIds || [])].filter(Boolean)));
      const subjectNamesBn = Array.from(
        new Set(
          [
            q.subjectNameBn || sub?.nameBn,
            ...subjectIdsList.map((sid) => hierarchyService.getSubjectById(sid)?.nameBn),
          ].filter((v): v is string => Boolean(v))
        )
      );
      const topicNamesBn = Array.from(
        new Set(
          [
            q.topicNameBn || top?.nameBn,
            ...(q.topicIds || []).map((tid) => hierarchyService.getTopicById(tid)?.nameBn),
          ].filter((v): v is string => Boolean(v))
        )
      );
      const subtopicNamesBn = Array.from(
        new Set(
          [
            q.subtopicNameBn || subtop?.nameBn,
            ...(q.subtopicIds || []).map((stid) => hierarchyService.getSubtopicById(stid)?.nameBn),
          ].filter((v): v is string => Boolean(v))
        )
      );
      const examNamesBn = Array.from(
        new Set([q.examName, q.source, ...(q.examNames || []), ...(q.examCategories || [])].filter((v): v is string => Boolean(v)))
      );
      const examTypesBn = Array.from(
        new Set([q.examType, q.examCategory, ...(q.examTypes || []), ...(q.examCategories || [])].filter((v): v is string => Boolean(v)))
      );
      const yearsBn = Array.from(
        new Set([q.examYear, q.bcsYear, q.year, ...(q.examYears || []), ...(q.bcsYears || [])].filter((v): v is string => Boolean(v)))
      );

      const rec: Omit<UnifiedQuestionRecord, 'searchBlob'> = {
        id: `qb:${q.id}`,
        sourceKind: 'qbank',
        sourceId: q.id,
        questionNumber: q.questionNumber,
        questionBn: q.questionBn || q.questionText || '',
        optionsBn: opts,
        correctIndex: correctIdx,
        correctAnswerTextBn: opts[correctIdx] || '',
        explanationBn: q.explanationBn || q.explanation,
        imageUrl: q.imageUrl || q.questionImage,
        referenceBn: q.reference || q.source,
        bookNameBn: q.notePdfRef,
        subjectId: q.subjectId,
        subjectIds: subjectIdsList,
        subjectNameBn: q.subjectNameBn || sub?.nameBn,
        subjectNamesBn,
        chapterNameBn: q.chapterNameBn || q.topicNameBn || top?.nameBn,
        topicNameBn: q.topicNameBn || top?.nameBn,
        topicNamesBn,
        subtopicNameBn: q.subtopicNameBn || subtop?.nameBn,
        subtopicNamesBn,
        examNameBn: q.examName || q.source,
        examNamesBn,
        examTypeBn: q.examType || q.examCategory,
        examTypesBn,
        yearBn: q.examYear || q.bcsYear || q.year,
        yearsBn,
        questionTypes: q.questionTypes,
        questionTypeLabel: mapQuestionKind(q.questionType),
        difficultyLabel: diff.label,
        difficultyBn: diff.bn,
        tags: q.tags || [],
        pdfTitleBn: q.notePdfRef,
        createdAt: q.createdAt,
        updatedAt: q.updatedAt,
        accessLevel: 'free',
        rawMcq: q,
      };
      pushRecord(rec);
    });

    // 2. Universal Formats (all 355+ BCS, Job, Subject Prep, Chapter Prep, Board Books, Recent Affairs)
    const formats = universalFormatService.getAllFormats(isAdmin);
    formats.forEach((fmt) => {
      // Strictly skip locked formats for non-admin users so locked questions never leak
      if (!isAdmin && (fmt.accessLevel === 'locked' || (fmt.accessLevel === 'premium' && !isPremium))) {
        return;
      }
      const firstPdf = (fmt.pdfs || []).find((p) => !p.isDeleted && (isAdmin || p.status === 'published'));
      const fmtClass =
        fmt.metadata?.classNameBn ||
        (fmt.categoryGroup === 'board_books'
          ? fmt.titleBn
          : fmt.categoryGroup === 'job_solution'
            ? 'চাকরি ও বিসিএস'
            : fmt.categoryGroup === 'academic'
              ? 'একাডেমিক'
              : undefined);
      const fmtSubject =
        fmt.metadata?.subjectNameBn ||
        (fmt.categoryGroup === 'subject_prep' || fmt.categoryGroup === 'chapter_prep' ? fmt.titleBn : undefined);
      const fmtExamType =
        fmt.metadata?.examType ||
        (fmt.categoryGroup === 'job_solution'
          ? fmt.titleBn.toLowerCase().includes('bcs') || fmt.titleBn.includes('বিসিএস')
            ? 'BCS'
            : 'Job Solution'
          : undefined);
      const fmtYear = fmt.metadata?.year || extractYearFromText(fmt.titleBn);

      (fmt.questions || [])
        .filter((q) => !q.isDeleted && (isAdmin || q.status === 'published'))
        .forEach((q, idx) => {
          // Avoid duplicating if the central Question Bank already indexed this routed question
          if (seen.has(`qb:${q.id}`)) return;
          const opts = Array.isArray(q.optionsBn) ? q.optionsBn : [];
          let cIdx = typeof q.correctIndex === 'number' ? q.correctIndex : -1;
          if (cIdx < 0 && q.correctAnswerBn) {
            cIdx = opts.findIndex((o) => normalizeSearchText(o) === normalizeSearchText(q.correctAnswerBn));
          }
          if (cIdx < 0) cIdx = 0;
          const diff = mapDifficulty(q.difficulty);
          const rawMcq: MCQQuestion = {
            id: q.id,
            subjectId: fmt.id,
            topicId: (q.tags && q.tags[0]) || fmt.key,
            questionText: q.questionBn,
            questionBn: q.questionBn,
            options: [opts[0] || '', opts[1] || '', opts[2] || '', opts[3] || ''],
            optionsBn: [opts[0] || '', opts[1] || '', opts[2] || '', opts[3] || ''],
            correctAnswer: cIdx,
            correctOptionIndex: cIdx,
            explanation: q.explanationBn,
            explanationBn: q.explanationBn,
            difficulty: diff.bn,
            questionNumber: q.questionNumber || idx + 1,
            imageUrl: q.imageUrl,
            questionImage: q.imageUrl,
            subjectNameBn: fmtSubject || fmt.titleBn,
            chapterNameBn: fmt.metadata?.chapterNameBn,
            topicNameBn: (q.tags && q.tags[0]) || fmt.titleBn,
            examName: fmt.titleBn,
            examType: fmtExamType,
            examYear: fmtYear,
            tags: q.tags || [],
          };

          pushRecord({
            id: `fmtq:${fmt.id}:${q.id}`,
            sourceKind: 'universal_format',
            sourceId: q.id,
            formatId: fmt.id,
            formatTitleBn: fmt.titleBn,
            questionNumber: q.questionNumber || idx + 1,
            questionBn: q.questionBn,
            questionEn: q.questionEn,
            optionsBn: opts,
            correctIndex: cIdx,
            correctAnswerTextBn: q.correctAnswerBn || opts[cIdx] || '',
            explanationBn: q.explanationBn,
            shortcutFormulaBn: q.shortcutFormulaBn,
            stepByStepSolutionBn: q.stepByStepSolutionBn,
            imageUrl: q.imageUrl,
            referenceBn: fmt.subtitleBn || fmt.titleBn,
            bookNameBn: fmt.categoryGroup === 'board_books' ? fmt.titleBn : firstPdf?.titleBn,
            classNameBn: fmtClass,
            subjectId: fmt.id,
            subjectNameBn: fmtSubject || fmt.titleBn,
            chapterNameBn: fmt.metadata?.chapterNameBn,
            topicNameBn: (q.tags && q.tags[0]) || fmt.subtitleBn,
            examNameBn: fmt.titleBn,
            examTypeBn: fmtExamType,
            boardNameBn: fmt.metadata?.boardNameBn,
            yearBn: fmtYear || extractYearFromText(q.tags?.join(' ')),
            questionTypeLabel: mapQuestionKind(q.questionType),
            difficultyLabel: diff.label,
            difficultyBn: diff.bn,
            tags: q.tags || [],
            pdfTitleBn: firstPdf?.titleBn,
            pdfUrl: firstPdf?.pdfUrl,
            createdAt: q.createdAt || fmt.createdAt,
            updatedAt: q.updatedAt || fmt.updatedAt,
            accessLevel: fmt.accessLevel,
            rawMcq,
          });
        });
    });

    // 3. Published Exams embedded questions
    const exams = examService.getAllExams(isAdmin ? 'admin' : 'student');
    exams.forEach((ex) => {
      if (!isAdmin && ex.isPremium && !isPremium) return;
      (ex.questions || []).forEach((q, idx) => {
        // Avoid duplicating if same underlying qbank ID already indexed
        if (seen.has(`qb:${q.id}`)) return;
        const opts = (q.optionsBn || q.options || []).filter(Boolean);
        const cIdx = q.correctAnswer ?? q.correctOptionIndex ?? 0;
        const diff = mapDifficulty(q.difficulty);
        pushRecord({
          id: `exq:${ex.id}:${q.id}`,
          sourceKind: 'exam',
          sourceId: q.id,
          questionNumber: q.questionNumber || idx + 1,
          questionBn: q.questionBn || q.questionText || '',
          optionsBn: opts,
          correctIndex: cIdx,
          correctAnswerTextBn: opts[cIdx] || '',
          explanationBn: q.explanationBn || q.explanation,
          imageUrl: q.imageUrl || q.questionImage,
          referenceBn: q.reference || ex.titleBn,
          subjectId: q.subjectId || ex.subjectId,
          subjectNameBn: q.subjectNameBn || ex.subjectNameBn,
          chapterNameBn: q.chapterNameBn || ex.chapterNameBn || q.topicNameBn || ex.topicNameBn,
          topicNameBn: q.topicNameBn || ex.topicNameBn,
          examNameBn: ex.titleBn,
          examTypeBn: ex.tagBn || ex.category,
          yearBn: q.examYear || q.bcsYear || extractYearFromText(ex.titleBn),
          questionTypeLabel: mapQuestionKind(q.questionType),
          difficultyLabel: diff.label,
          difficultyBn: diff.bn,
          tags: q.tags || [],
          createdAt: q.createdAt || ex.createdAt,
          updatedAt: q.updatedAt || ex.updatedAt,
          accessLevel: ex.isPremium ? 'premium' : 'free',
          rawMcq: q,
        });
      });
    });

    // 4. Books / Notes / PDFs metadata (searchable as reference study items if user searches book/author/notes)
    contentService.getAllNotes().forEach((n) => {
      if (n.isPremium && !isPremium) return;
      pushRecord({
        id: `note_ref:${n.id}`,
        sourceKind: 'note',
        sourceId: n.id,
        questionBn: `${n.titleBn}${n.summaryBn ? ` — ${n.summaryBn}` : ''}`,
        optionsBn: [],
        correctIndex: -1,
        correctAnswerTextBn: '',
        explanationBn: n.contentMarkdownBn,
        referenceBn: `${n.authorBn} · ${n.pagesCount} পৃষ্ঠা`,
        bookNameBn: n.titleBn,
        authorBn: n.authorBn,
        pageNumber: `${n.pagesCount} পৃষ্ঠা`,
        subjectId: n.subjectId,
        subjectNameBn: n.subjectNameBn,
        chapterNameBn: n.chapterNameBn || n.topicNameBn,
        topicNameBn: n.topicNameBn,
        subtopicNameBn: n.subtopicNameBn,
        questionTypeLabel: 'Written',
        difficultyLabel: 'Medium',
        difficultyBn: 'মাঝারি',
        tags: ['হ্যান্ডনোট', 'PDF', n.subjectNameBn].filter(Boolean),
        pdfTitleBn: n.titleBn,
        pdfUrl: n.pdfDownloadUrl,
        accessLevel: n.isPremium ? 'premium' : 'free',
      });
    });

    return records;
  }

  public getDynamicFacets(records: UnifiedQuestionRecord[]) {
    const collect = (fn: (r: UnifiedQuestionRecord) => unknown | unknown[]) => {
      const set = new Set<string>();
      records.forEach((r) => {
        const res = fn(r);
        if (Array.isArray(res)) {
          res.forEach((item) => {
            const val = asCleanString(item);
            if (val) set.add(val);
          });
        } else {
          const val = asCleanString(res);
          if (val) set.add(val);
        }
      });
      return Array.from(set).sort((a, b) => a.localeCompare(b, 'bn'));
    };

    const tags = new Set<string>();
    records.forEach((r) => {
      (r.tags || []).forEach((t) => {
        const clean = asCleanString(t);
        if (clean) tags.add(clean);
      });
    });

    const refBooks = new Set<string>();
    records.forEach((r) => {
      const b = asCleanString(r.bookNameBn);
      const ref = asCleanString(r.referenceBn);
      const auth = asCleanString(r.authorBn);
      if (b) refBooks.add(b);
      if (ref) refBooks.add(ref);
      if (auth) refBooks.add(auth);
    });

    return {
      classes: collect((r) => r.classNameBn),
      courses: collect((r) => r.courseNameBn),
      subjects: collect((r) => [r.subjectNameBn, ...(r.subjectNamesBn || [])]),
      chapters: collect((r) => [r.chapterNameBn, ...(r.topicNamesBn || [])]),
      topics: collect((r) => [r.topicNameBn, ...(r.topicNamesBn || [])]),
      subtopics: collect((r) => [r.subtopicNameBn, ...(r.subtopicNamesBn || [])]),
      exams: collect((r) => [r.examNameBn, ...(r.examNamesBn || [])]),
      examTypes: collect((r) => [r.examTypeBn, ...(r.examTypesBn || [])]),
      boards: collect((r) => r.boardNameBn),
      years: collect((r) => [r.yearBn, ...(r.yearsBn || [])]),
      questionTypes: collect((r) => r.questionTypeLabel),
      difficulties: collect((r) => r.difficultyLabel),
      referenceBooks: Array.from(refBooks).sort((a, b) => a.localeCompare(b, 'bn')),
      tags: Array.from(tags).sort((a, b) => a.localeCompare(b, 'bn')),
    };
  }

  public searchAndFilter(
    records: UnifiedQuestionRecord[],
    query: string,
    filters: QBankAdvancedFilters,
    sortBy: QBankSortOption,
    userState: QBankUserState
  ): UnifiedQuestionRecord[] {
    const bmSet = new Set(userState.bookmarks);
    const favSet = new Set(userState.favorites);
    const normQuery = normalizeSearchText(query);
    const tokens = normQuery ? normQuery.split(' ').filter(Boolean) : [];
    const nowMs = Date.now();
    const recentThresholdMs = nowMs - 30 * 86400000;
    const dateRangeMsMap: Record<string, number> = {
      '7d': 7 * 86400000,
      '30d': 30 * 86400000,
      '90d': 90 * 86400000,
      '365d': 365 * 86400000,
    };

    let filtered = records.filter((r) => {
      // Scoped query token matching (including personal note!)
      if (tokens.length > 0) {
        const personalNote = normalizeSearchText(userState.notes[r.id]);
        let haystack = '';
        switch (filters.searchScope) {
          case 'question':
            haystack = normalizeSearchText([r.questionBn, r.questionEn].filter(Boolean).join(' '));
            break;
          case 'options':
            haystack = normalizeSearchText((r.optionsBn || []).join(' '));
            break;
          case 'explanation':
            haystack = normalizeSearchText(
              [
                r.correctAnswerTextBn,
                r.explanationBn,
                r.shortcutFormulaBn,
                r.stepByStepSolutionBn,
                personalNote,
              ]
                .filter(Boolean)
                .join(' ')
            );
            break;
          case 'reference':
            haystack = normalizeSearchText(
              [r.referenceBn, r.bookNameBn, r.authorBn, r.publisherBn, r.formatTitleBn, r.pdfTitleBn, r.yearBn, r.boardNameBn]
                .filter(Boolean)
                .join(' ')
            );
            break;
          case 'tags':
            haystack = normalizeSearchText(
              [...(r.tags || []), r.subjectNameBn, r.chapterNameBn, r.topicNameBn, r.examNameBn, r.examTypeBn]
                .filter(Boolean)
                .join(' ')
            );
            break;
          default:
            haystack = personalNote ? `${r.searchBlob} ${personalNote}` : r.searchBlob;
            break;
        }
        for (const tok of tokens) {
          if (!haystack.includes(tok)) return false;
        }
      }

      if (filters.className !== 'all' && r.classNameBn !== filters.className) return false;
      if (filters.courseName !== 'all' && r.courseNameBn !== filters.courseName) return false;
      if (
        filters.subjectName !== 'all' &&
        r.subjectNameBn !== filters.subjectName &&
        !r.subjectNamesBn?.includes(filters.subjectName)
      ) {
        return false;
      }
      if (
        filters.chapterName !== 'all' &&
        r.chapterNameBn !== filters.chapterName &&
        !r.topicNamesBn?.includes(filters.chapterName)
      ) {
        return false;
      }
      if (
        filters.topicName !== 'all' &&
        r.topicNameBn !== filters.topicName &&
        !r.topicNamesBn?.includes(filters.topicName)
      ) {
        return false;
      }
      if (
        filters.subtopicName !== 'all' &&
        r.subtopicNameBn !== filters.subtopicName &&
        !r.subtopicNamesBn?.includes(filters.subtopicName)
      ) {
        return false;
      }
      if (
        filters.examName !== 'all' &&
        r.examNameBn !== filters.examName &&
        !r.examNamesBn?.includes(filters.examName)
      ) {
        return false;
      }
      if (
        filters.examType !== 'all' &&
        r.examTypeBn !== filters.examType &&
        !r.examTypesBn?.includes(filters.examType)
      ) {
        return false;
      }
      if (filters.boardName !== 'all' && r.boardNameBn !== filters.boardName) return false;
      if (
        filters.year !== 'all' &&
        r.yearBn !== filters.year &&
        !r.yearsBn?.includes(filters.year)
      ) {
        return false;
      }
      if (filters.questionType !== 'all' && r.questionTypeLabel !== filters.questionType) return false;
      if (filters.difficulty !== 'all' && r.difficultyLabel !== filters.difficulty) return false;
      if (
        filters.referenceBook !== 'all' &&
        r.bookNameBn !== filters.referenceBook &&
        r.referenceBn !== filters.referenceBook &&
        r.authorBn !== filters.referenceBook
      ) {
        return false;
      }
      if (filters.tag !== 'all' && !r.tags.includes(filters.tag)) return false;

      if (filters.accessLevel !== 'all') {
        const isFree = !r.accessLevel || r.accessLevel === 'free';
        if (filters.accessLevel === 'free' && !isFree) return false;
        if (filters.accessLevel === 'premium' && r.accessLevel !== 'premium') return false;
      }

      if (filters.sourceKind !== 'all' && r.sourceKind !== filters.sourceKind) return false;

      if (filters.dateRange !== 'all') {
        const windowMs = dateRangeMsMap[filters.dateRange];
        const ts = r.updatedAt || r.createdAt ? new Date(r.updatedAt || r.createdAt || '').getTime() : 0;
        if (!ts || nowMs - ts > windowMs) return false;
      }

      if (filters.optionCount !== 'all') {
        const len = (r.optionsBn || []).length;
        if (filters.optionCount === '4' && len !== 4) return false;
        if (filters.optionCount === '5plus' && len < 5) return false;
        if (filters.optionCount === 'none' && len > 0) return false;
      }

      if (filters.hasImage === 'yes' && !r.imageUrl) return false;
      if (filters.hasImage === 'no' && Boolean(r.imageUrl)) return false;

      const hasExpl = Boolean(r.explanationBn || r.shortcutFormulaBn || r.stepByStepSolutionBn);
      if (filters.hasExplanation === 'yes' && !hasExpl) return false;
      if (filters.hasExplanation === 'no' && hasExpl) return false;

      const hasAns = Boolean(r.correctAnswerTextBn);
      if (filters.hasAnswer === 'yes' && !hasAns) return false;
      if (filters.hasAnswer === 'no' && hasAns) return false;

      const hasPersonalNote = Boolean(userState.notes[r.id]?.trim());
      if (filters.hasNote === 'yes' && !hasPersonalNote) return false;
      if (filters.hasNote === 'no' && hasPersonalNote) return false;

      const hasShortcutFormula = Boolean(r.shortcutFormulaBn?.trim());
      if (filters.hasShortcut === 'yes' && !hasShortcutFormula) return false;
      if (filters.hasShortcut === 'no' && hasShortcutFormula) return false;

      if (filters.statusFilter === 'bookmarked' && !bmSet.has(r.id) && !bmSet.has(r.sourceId)) return false;
      if (filters.statusFilter === 'favorite' && !favSet.has(r.id)) return false;
      const att = userState.attempts[r.id] || userState.attempts[r.sourceId];
      if (filters.statusFilter === 'attempted' && !att) return false;
      if (filters.statusFilter === 'wrong' && (!att || att.isCorrect)) return false;
      if (filters.statusFilter === 'correct' && (!att || !att.isCorrect)) return false;
      if (filters.statusFilter === 'unsolved' && Boolean(att)) return false;
      if (filters.statusFilter === 'recent') {
        const ts = r.createdAt ? new Date(r.createdAt).getTime() : 0;
        if (!ts || ts < recentThresholdMs) return false;
      }

      return true;
    });

    // Sort
    const diffRank: Record<string, number> = { Easy: 1, Medium: 2, Hard: 3 };
    if (sortBy === 'relevance' && normQuery) {
      filtered.sort((a, b) => {
        const score = (item: UnifiedQuestionRecord) => {
          let s = 0;
          const qText = normalizeSearchText(item.questionBn);
          if (qText.includes(normQuery)) s += 100;
          tokens.forEach((t) => {
            if (qText.includes(t)) s += 20;
            if (normalizeSearchText(item.subjectNameBn).includes(t)) s += 10;
            if (item.tags.some((tg) => normalizeSearchText(tg).includes(t))) s += 12;
          });
          return s;
        };
        return score(b) - score(a);
      });
    } else if (sortBy === 'newest') {
      filtered.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    } else if (sortBy === 'oldest') {
      filtered.sort((a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime());
    } else if (sortBy === 'alpha_asc') {
      filtered.sort((a, b) => String(a.questionBn || '').localeCompare(String(b.questionBn || ''), 'bn'));
    } else if (sortBy === 'year_desc') {
      filtered.sort((a, b) => String(b.yearBn || '').localeCompare(String(a.yearBn || '')));
    } else if (sortBy === 'subject_asc') {
      filtered.sort((a, b) => String(a.subjectNameBn || '').localeCompare(String(b.subjectNameBn || ''), 'bn'));
    } else if (sortBy === 'chapter_asc') {
      filtered.sort((a, b) => String(a.chapterNameBn || '').localeCompare(String(b.chapterNameBn || ''), 'bn'));
    } else if (sortBy === 'difficulty_asc') {
      filtered.sort((a, b) => (diffRank[a.difficultyLabel] || 2) - (diffRank[b.difficultyLabel] || 2));
    } else if (sortBy === 'most_solved') {
      filtered.sort(
        (a, b) =>
          (userState.attempts[b.id]?.attemptCount || 0) - (userState.attempts[a.id]?.attemptCount || 0)
      );
    } else if (sortBy === 'wrong_first') {
      filtered.sort((a, b) => {
        const aw = userState.attempts[a.id]?.isCorrect === false ? 1 : 0;
        const bw = userState.attempts[b.id]?.isCorrect === false ? 1 : 0;
        return bw - aw;
      });
    } else if (sortBy === 'bookmarked_first') {
      filtered.sort((a, b) => {
        const ab = bmSet.has(a.id) ? 1 : 0;
        const bb = bmSet.has(b.id) ? 1 : 0;
        return bb - ab;
      });
    }

    return filtered;
  }

  public getAutocompleteSuggestions(records: UnifiedQuestionRecord[], query: string, limit = 8): string[] {
    const norm = normalizeSearchText(query);
    if (!norm || norm.length < 1) return [];
    const seen = new Set<string>();
    const results: string[] = [];

    const tryAdd = (val?: unknown) => {
      const clean = asCleanString(val);
      if (!clean || seen.has(clean)) return;
      if (normalizeSearchText(clean).includes(norm)) {
        seen.add(clean);
        results.push(clean);
      }
    };

    for (const r of records) {
      if (results.length >= limit) break;
      tryAdd(r.subjectNameBn);
      tryAdd(r.examNameBn);
      tryAdd(r.chapterNameBn);
      r.tags.forEach((t) => tryAdd(t));
      if (normalizeSearchText(r.questionBn).includes(norm)) {
        const snippet = r.questionBn.length > 56 ? `${r.questionBn.slice(0, 54)}...` : r.questionBn;
        tryAdd(snippet);
      }
    }
    return results.slice(0, limit);
  }

  public getPopularSearches(records: UnifiedQuestionRecord[]): string[] {
    if (this.popularQueries.length > 0) {
      return this.popularQueries.map((p) => p.query);
    }
    // Derive top real tags/exams directly from indexed records (zero fake strings)
    const counts = new Map<string, number>();
    records.forEach((r) => {
      if (r.subjectNameBn) counts.set(r.subjectNameBn, (counts.get(r.subjectNameBn) || 0) + 1);
      r.tags.forEach((t) => t && counts.set(t, (counts.get(t) || 0) + 1));
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([k]) => k);
  }

  public getRelatedQuestions(
    target: UnifiedQuestionRecord,
    allRecords: UnifiedQuestionRecord[],
    limit = 5
  ): UnifiedQuestionRecord[] {
    const targetTags = new Set(target.tags.map((t) => normalizeSearchText(t)));
    return allRecords
      .filter((r) => r.id !== target.id && r.sourceKind !== 'note')
      .map((r) => {
        let score = 0;
        if (target.subjectNameBn && r.subjectNameBn === target.subjectNameBn) score += 5;
        if (target.chapterNameBn && r.chapterNameBn === target.chapterNameBn) score += 6;
        if (target.examNameBn && r.examNameBn === target.examNameBn) score += 4;
        r.tags.forEach((t) => {
          if (targetTags.has(normalizeSearchText(t))) score += 4;
        });
        return { r, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((x) => x.r);
  }

  public async toggleBookmark(id: string, sourceId?: string, user?: UserProfile | null): Promise<boolean> {
    const uid = this.getUid(user);
    const state = { ...this.getUserStateSync(user) };
    const exists = state.bookmarks.includes(id);
    state.bookmarks = exists ? state.bookmarks.filter((x) => x !== id) : [id, ...state.bookmarks];
    this.saveLocalState(uid, state);
    if (sourceId && questionBankService.getQuestionById(sourceId)) {
      questionBankService.toggleBookmark(sourceId);
    }
    await this.persistBackend(uid, { bookmarks: state.bookmarks });
    return !exists;
  }

  public async toggleFavorite(id: string, user?: UserProfile | null): Promise<boolean> {
    const uid = this.getUid(user);
    const state = { ...this.getUserStateSync(user) };
    const exists = state.favorites.includes(id);
    state.favorites = exists ? state.favorites.filter((x) => x !== id) : [id, ...state.favorites];
    this.saveLocalState(uid, state);
    await this.persistBackend(uid, { favorites: state.favorites });
    return !exists;
  }

  public async saveQuestionNote(id: string, note: string, user?: UserProfile | null): Promise<void> {
    const uid = this.getUid(user);
    const state = { ...this.getUserStateSync(user), notes: { ...this.getUserStateSync(user).notes } };
    if (note.trim()) state.notes[id] = note.trim();
    else delete state.notes[id];
    this.saveLocalState(uid, state);
    await this.persistBackend(uid, { notes: state.notes });
  }

  public async recordAttempt(
    record: UnifiedQuestionRecord,
    selectedIndex: number,
    user?: UserProfile | null
  ): Promise<boolean> {
    const uid = this.getUid(user);
    const isCorrect = selectedIndex === record.correctIndex;
    const state = { ...this.getUserStateSync(user), attempts: { ...this.getUserStateSync(user).attempts } };
    const prev = state.attempts[record.id];
    state.attempts[record.id] = {
      selectedIndex,
      isCorrect,
      attemptCount: (prev?.attemptCount || 0) + 1,
      lastAttemptAt: new Date().toISOString(),
    };
    this.saveLocalState(uid, state);

    if (record.sourceKind === 'qbank') {
      questionBankService.recordAttempt(uid, record.sourceId, selectedIndex, 10);
    }
    await this.persistBackend(uid, { attempts: { [record.id]: state.attempts[record.id] } });
    if (uid !== 'guest') {
      void progressGamificationService.recordLearningActivity({
        type: 'questions_solved',
        titleBn: `${record.subjectNameBn || 'সাধারণ'} প্রশ্ন অনুশীলন`,
        descriptionBn: isCorrect ? 'সঠিক উত্তর দিয়েছেন' : 'অনুশীলন সম্পন্ন হয়েছে',
        questionsCount: 1,
        correctCount: isCorrect ? 1 : 0,
        wrongCount: isCorrect ? 0 : 1,
        subjectId: record.subjectId,
        subjectNameBn: record.subjectNameBn,
        topicId: record.topicNameBn || record.chapterNameBn,
        topicNameBn: record.topicNameBn || record.chapterNameBn,
        subtopicId: record.subtopicNameBn || record.topicNameBn || record.chapterNameBn,
        subtopicNameBn: record.subtopicNameBn || record.topicNameBn || record.chapterNameBn,
      });
    }
    return isCorrect;
  }

  public async addRecentSearch(query: string, user?: UserProfile | null): Promise<void> {
    const clean = query.trim();
    if (clean.length < 2) return;
    const uid = this.getUid(user);
    const state = { ...this.getUserStateSync(user) };
    state.recentSearches = [clean, ...state.recentSearches.filter((x) => x !== clean)].slice(0, 15);
    this.saveLocalState(uid, state);
    await this.persistBackend(uid, {
      recentSearches: state.recentSearches,
      recordPopularQuery: clean,
    });
  }

  public async removeRecentSearch(query: string, user?: UserProfile | null): Promise<void> {
    const uid = this.getUid(user);
    const state = { ...this.getUserStateSync(user) };
    state.recentSearches = state.recentSearches.filter((x) => x !== query);
    this.saveLocalState(uid, state);
    await this.persistBackend(uid, { recentSearches: state.recentSearches });
  }

  public async clearRecentSearches(user?: UserProfile | null): Promise<void> {
    const uid = this.getUid(user);
    const state = { ...this.getUserStateSync(user), recentSearches: [] };
    this.saveLocalState(uid, state);
    await this.persistBackend(uid, { recentSearches: [] });
  }

  public async saveSearchPreset(
    name: string,
    query: string,
    filters: QBankAdvancedFilters,
    user?: UserProfile | null
  ): Promise<SavedSearchItem> {
    const uid = this.getUid(user);
    const state = { ...this.getUserStateSync(user) };
    const item: SavedSearchItem = {
      id: `ss_${Date.now()}`,
      name: name.trim() || query.trim() || 'সংরক্ষিত ফিল্টার',
      query: query.trim(),
      filters: { ...filters },
      createdAt: new Date().toISOString(),
    };
    state.savedSearches = [item, ...state.savedSearches].slice(0, 20);
    this.saveLocalState(uid, state);
    await this.persistBackend(uid, { savedSearches: state.savedSearches });
    return item;
  }

  public async deleteSavedSearch(id: string, user?: UserProfile | null): Promise<void> {
    const uid = this.getUid(user);
    const state = { ...this.getUserStateSync(user) };
    state.savedSearches = state.savedSearches.filter((s) => s.id !== id);
    this.saveLocalState(uid, state);
    await this.persistBackend(uid, { savedSearches: state.savedSearches });
  }
}

export const questionBankSearchService = new QuestionBankSearchService();
