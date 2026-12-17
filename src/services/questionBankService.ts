import {
  MCQQuestion,
  Exam,
  QuestionReport,
  QuestionFilter,
  QuestionStatus,
  QuestionDifficulty,
  ReportIssueType,
  QuestionAttemptDoc,
  PracticeSessionConfig,
  UserRole,
} from '../types';

export type { QuestionFilter };
import { hierarchyService } from './hierarchyService';
import { safeApiFetch } from './apiConfig';
import { authService } from './authService';
import { liveUpdateService } from './liveUpdateService';
import { CURATED_BCS_QUESTIONS } from '../data/curatedBcsQuestions';
import { UNIVERSAL_EXAM_QUESTIONS } from '../data/universalQuestionBankData';

const STORAGE_KEYS = {
  QUESTIONS: 'hasiblearn_questions_v5',
  REPORTS: 'hasiblearn_reports_v4',
  BOOKMARKS: 'hasiblearn_bookmarks_v4',
  ATTEMPTS: 'hasiblearn_attempts_v4',
  PURGED_FLAG: 'hasiblearn_questions_purged_flag_v2',
};

// Seed questions list with curated authentic universal competitive exam questions
const seedQuestionsRaw: Array<Partial<MCQQuestion>> = [...UNIVERSAL_EXAM_QUESTIONS, ...CURATED_BCS_QUESTIONS];

export interface BulkValidationRow {
  rowIndex: number;
  raw: any;
  status: 'valid' | 'invalid' | 'duplicate';
  errors: string[];
  question?: MCQQuestion;
}

export interface BulkValidationResult {
  totalRows: number;
  validCount: number;
  invalidCount: number;
  duplicateCount: number;
  rows: BulkValidationRow[];
  validQuestions: MCQQuestion[];
}

export interface DatabaseIntegrityReport {
  questionsCount: number;
  previousQuestionsCount: number;
  practiceQuestionsCount: number;
  registeredUsersCount: number;
  authenticatedUserEmail?: string;
  subjectsCount: number;
  topicsCount: number;
  subtopicsCount: number;
  zeroSubtopicTopicsCount: number;
  totalTarget: number;
  totalRemaining: number;
  completionPercentage: number;
  status: 'clean_purged' | 'populated_universal' | 'healthy';
  message: string;
}

export interface SubtopicCoverageItem {
  subtopicId: string;
  subtopicNameBn: string;
  chapterId: string;
  chapterNameBn: string;
  subjectId: string;
  subjectNameBn: string;
  target: number; // 1000
  added: number;
  remaining: number;
  percentage: number;
  previousCount: number;
  practiceCount: number;
  status: 'empty' | 'in_progress' | 'target_achieved';
  isCompleted: boolean;
}

export interface SubjectCoverageItem {
  subjectId: string;
  subjectNameBn: string;
  totalSubtopics: number;
  target: number;
  added: number;
  remaining: number;
  percentage: number;
}

export interface CoverageDashboardData {
  totalSubjects: number;
  totalChapters: number;
  totalSubtopics: number;
  totalTarget: number;
  totalAdded: number;
  totalRemaining: number;
  overallPercentage: number;
  subjectsBreakdown: SubjectCoverageItem[];
  subtopicsList: SubtopicCoverageItem[];
}

class QuestionBankService {
  private questions: MCQQuestion[] = [];
  private reports: QuestionReport[] = [];
  private bookmarkedIds: Set<string> = new Set([]);
  private attempts: QuestionAttemptDoc[] = [];
  private listeners: (() => void)[] = [];

  private syncInProgress: boolean = false;
  private hasSyncedFromServer: boolean = false;

  constructor() {
    this.initService();
    setTimeout(() => {
      this.syncFromBackend().catch(() => {});
    }, 0);
    liveUpdateService.subscribeToContentUpdates((event) => {
      if (
        event.type === 'full_refresh' ||
        event.type === 'content_version_changed' ||
        (event.type === 'content_updated' && event.payload?.entity === 'question_bank')
      ) {
        this.syncFromBackend().catch(() => {});
      }
    });
  }

  private createSnapshot() {
    return {
      questions: this.questions.map((q) => ({ ...q })),
      reports: this.reports.map((r) => ({ ...r })),
      bookmarkedIds: new Set(this.bookmarkedIds),
      attempts: this.attempts.map((a) => ({ ...a })),
    };
  }

  private restoreSnapshot(snap: {
    questions: MCQQuestion[];
    reports: QuestionReport[];
    bookmarkedIds: Set<string>;
    attempts: QuestionAttemptDoc[];
  }) {
    this.questions = snap.questions;
    this.reports = snap.reports;
    this.bookmarkedIds = snap.bookmarkedIds;
    this.attempts = snap.attempts;
    this.recomputeHierarchyCounts();
    this.saveState();
  }

  private recomputeHierarchyCounts() {
    const countMap: Record<string, number> = {};
    this.questions.forEach((q) => {
      if (q.status === 'published') {
        const uniqueSubs = Array.from(new Set([q.subtopicId, ...(q.subtopicIds || [])].filter(Boolean)));
        uniqueSubs.forEach((stId) => {
          countMap[stId] = (countMap[stId] || 0) + 1;
        });
      }
    });
    hierarchyService.setSubtopicQuestionCountsFromMap(countMap);
  }

  public async syncFromBackend(): Promise<MCQQuestion[]> {
    if (this.syncInProgress) return this.questions;
    this.syncInProgress = true;
    try {
      const user = authService.getCurrentUserSync();
      const isPrivileged = Boolean(user && (authService.isVerifiedAdmin(user) || user.role === 'teacher'));
      let res = await safeApiFetch(isPrivileged ? '/api/admin/question-bank' : '/api/question-bank', { timeoutMs: 8000 });
      if (isPrivileged && !res.ok) {
        res = await safeApiFetch('/api/question-bank', { timeoutMs: 8000 });
      }
      if (res.ok && res.data?.success && Array.isArray(res.data.questions)) {
        this.questions = res.data.questions.map((q: Partial<MCQQuestion>) => this.normalizeQuestion(q));
        if (Array.isArray(res.data.reports)) {
          this.reports = res.data.reports;
        }
        this.hasSyncedFromServer = true;
        this.recomputeHierarchyCounts();
        this.saveState();
      }
    } catch {
      // Keep local cache on offline error
    } finally {
      this.syncInProgress = false;
    }
    return this.questions;
  }

  private async upsertQuestionsToBackend(questions: MCQQuestion[]): Promise<MCQQuestion[]> {
    if (!questions.length) return [];
    const savedAll: MCQQuestion[] = [];
    for (let i = 0; i < questions.length; i += 800) {
      const chunk = questions.slice(i, i + 800);
      const res = await safeApiFetch('/api/admin/question-bank', {
        method: 'POST',
        body: JSON.stringify({ questions: chunk }),
      });
      if (!res.ok || !res.data?.success) {
        throw new Error(res.data?.error || 'প্রশ্ন সার্ভারে সংরক্ষণ করতে ব্যর্থ হয়েছে।');
      }
      if (Array.isArray(res.data.questions)) {
        savedAll.push(...res.data.questions.map((q: Partial<MCQQuestion>) => this.normalizeQuestion(q)));
      }
    }
    return savedAll;
  }

  private async updateQuestionOnBackend(id: string, updates: Partial<MCQQuestion>): Promise<MCQQuestion> {
    const res = await safeApiFetch(`/api/admin/question-bank/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    if (!res.ok || !res.data?.success || !res.data?.question) {
      throw new Error(res.data?.error || 'প্রশ্ন হালনাগাদ সার্ভারে সংরক্ষণ ব্যর্থ হয়েছে।');
    }
    return this.normalizeQuestion(res.data.question);
  }

  private async deleteQuestionOnBackend(id: string): Promise<void> {
    const res = await safeApiFetch(`/api/admin/question-bank/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok || !res.data?.success) {
      throw new Error(res.data?.error || 'প্রশ্ন সার্ভারে মুছতে ব্যর্থ হয়েছে।');
    }
  }

  private initService() {
    try {
      // Clear legacy question stores
      ['hasiblearn_questions_v4', 'hasiblearn_questions_v3', 'hasiblearn_questions_v2', 'hasiblearn_questions_v1', 'hasiblearn_db_questions'].forEach((k) => {
        try { localStorage.removeItem(k); } catch (_) {}
      });

      const savedQ = localStorage.getItem(STORAGE_KEYS.QUESTIONS);
      const savedRep = localStorage.getItem(STORAGE_KEYS.REPORTS);
      const savedBm = localStorage.getItem(STORAGE_KEYS.BOOKMARKS);
      const savedAtt = localStorage.getItem(STORAGE_KEYS.ATTEMPTS);

      if (savedQ) {
        const parsed: MCQQuestion[] = JSON.parse(savedQ);
        this.questions = Array.isArray(parsed) ? parsed : [];
      } else {
        this.questions = [];
      }

      if (savedRep) {
        this.reports = JSON.parse(savedRep);
      } else {
        this.reports = [];
      }

      if (savedBm) {
        this.bookmarkedIds = new Set(JSON.parse(savedBm));
      }

      if (savedAtt) {
        this.attempts = JSON.parse(savedAtt);
      }
    } catch (e) {
      console.warn('Local storage parse error in question bank service:', e);
      this.questions = [];
    }
  }

  private saveState() {
    try {
      localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(this.questions));
      localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(this.reports));
      localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(Array.from(this.bookmarkedIds)));
      localStorage.setItem(STORAGE_KEYS.ATTEMPTS, JSON.stringify(this.attempts));
    } catch (e) {
      console.error('Error saving question bank state:', e);
    }
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch (err) {
        console.error('Question bank listener error:', err);
      }
    });
  }

  /**
   * Normalizes question document to satisfy both Firestore schema and UI bindings
   */
  public normalizeQuestion(raw: Partial<MCQQuestion>): MCQQuestion {
    const qText = raw.questionText || raw.questionBn || '';
    const rawOptions = raw.options || raw.optionsBn || ['', '', '', ''];
    const options: [string, string, string, string] = [
      rawOptions[0] || '',
      rawOptions[1] || '',
      rawOptions[2] || '',
      rawOptions[3] || '',
    ];
    const correctAnswer = raw.correctAnswer ?? raw.correctOptionIndex ?? 0;
    const explanation = raw.explanation || raw.explanationBn || 'কোনো ব্যাখ্যা দেওয়া হয়নি।';
    const difficulty: QuestionDifficulty = raw.difficulty || 'মাঝারি';
    const status: QuestionStatus = raw.status || 'published';

    // Hierarchical metadata resolution
    const subObj = hierarchyService.getSubtopicById(raw.subtopicId || '');
    const topObj = hierarchyService.getTopicById(raw.topicId || subObj?.topicId || '');
    const subjectObj = hierarchyService.getSubjectById(raw.subjectId || subObj?.subjectId || '');

    const id = raw.id || `q_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const isBookmarked = this.bookmarkedIds.has(id);
    const examType = raw.examType || (raw.source?.toUpperCase().includes('BCS') ? 'BCS' : 'BCS');
    const bcsYear = raw.bcsYear || raw.examYear || raw.year || '৪৫তম BCS';
    const questionType: 'previous' | 'practice' = raw.questionType || 
      (raw.examType === 'Practice' || raw.source?.includes('মডেল') || raw.source?.includes('Practice') ? 'practice' : 'previous');
    const examCategory = raw.examCategory || raw.examName || raw.examType || 'BCS';

    // Explicit option keys
    const optA = raw.optionA || options[0];
    const optB = raw.optionB || options[1];
    const optC = raw.optionC || options[2];
    const optD = raw.optionD || options[3];
    options[0] = optA;
    options[1] = optB;
    options[2] = optC;
    options[3] = optD;

    const mergeUnique = (primary?: string, list?: string[]): string[] => {
      const result: string[] = [];
      const seen = new Set<string>();
      const pushVal = (v?: string) => {
        const clean = (v || '').trim();
        if (clean && !seen.has(clean)) {
          seen.add(clean);
          result.push(clean);
        }
      };
      pushVal(primary);
      (list || []).forEach(pushVal);
      return result;
    };

    const primarySubjectId = raw.subjectId || raw.subjectIds?.[0] || subObj?.subjectId || 'math';
    const primaryTopicId = raw.topicId || raw.topicIds?.[0] || subObj?.topicId || 'top_math_algebra';
    const primarySubtopicId = raw.subtopicId || raw.subtopicIds?.[0] || 'sub_math_alg_formulas';

    const subjectIds = mergeUnique(primarySubjectId, raw.subjectIds);
    const topicIds = mergeUnique(primaryTopicId, raw.topicIds);
    const subtopicIds = mergeUnique(primarySubtopicId, raw.subtopicIds);
    // Automatically derive parent subject/topic IDs for any extra chosen subtopics or topics
    subtopicIds.forEach((stId) => {
      const st = hierarchyService.getSubtopicById(stId);
      if (st) {
        if (st.topicId && !topicIds.includes(st.topicId)) topicIds.push(st.topicId);
        if (st.subjectId && !subjectIds.includes(st.subjectId)) subjectIds.push(st.subjectId);
      }
    });
    topicIds.forEach((tId) => {
      const tp = hierarchyService.getTopicById(tId);
      if (tp && tp.subjectId && !subjectIds.includes(tp.subjectId)) {
        subjectIds.push(tp.subjectId);
      }
    });

    const examTypes = mergeUnique(examType, raw.examTypes);
    const examCategories = mergeUnique(examCategory, raw.examCategories);
    const examNames = mergeUnique(raw.examName || examCategory, raw.examNames);
    const bcsYears = mergeUnique(raw.bcsYear, raw.bcsYears);
    const examYears = mergeUnique(raw.examYear || raw.year, raw.examYears);
    const targetFormatIds = mergeUnique(undefined, raw.targetFormatIds);
    const targetExamIds = mergeUnique(undefined, raw.targetExamIds);
    const questionTypesRaw = Array.from(
      new Set<'previous' | 'practice'>([
        questionType,
        ...((raw.questionTypes || []).filter((t): t is 'previous' | 'practice' => t === 'previous' || t === 'practice')),
      ])
    );

    const examAppearances = Array.isArray(raw.examAppearances)
      ? raw.examAppearances
          .filter((a) => a && (a.examName || a.year))
          .map((a) => ({
            examName: String(a.examName || '').trim(),
            year: String(a.year || '').trim(),
            ...(a.boardOrSet ? { boardOrSet: String(a.boardOrSet).trim() } : {}),
          }))
      : undefined;

    // Enrich tags with multi-routing metadata (non-destructive, deduplicated)
    const enrichedTags = mergeUnique(undefined, [
      ...(raw.tags || []),
      ...examCategories,
      ...bcsYears,
      ...examYears,
      ...((examAppearances || []).map((a) => `${a.examName} ${a.year}`.trim())),
      ...subjectIds
        .map((sid) => hierarchyService.getSubjectById(sid)?.nameBn)
        .filter((v): v is string => Boolean(v)),
    ]);

    return {
      id,
      questionId: raw.questionId || id,
      questionType,
      questionTypes: questionTypesRaw,
      subjectId: primarySubjectId,
      subjectIds,
      topicId: primaryTopicId,
      topicIds,
      chapterId: raw.chapterId || primaryTopicId,
      subtopicId: primarySubtopicId,
      subtopicIds,
      questionText: qText,
      questionBn: qText,
      questionImage: raw.questionImage || raw.imageUrl,
      options,
      optionsBn: options,
      optionA: optA,
      optionB: optB,
      optionC: optC,
      optionD: optD,
      correctAnswer,
      correctOptionIndex: correctAnswer,
      explanation,
      explanationBn: explanation,
      difficulty,
      examType,
      examTypes,
      examCategory,
      examCategories,
      bcsYear,
      bcsYears,
      questionNumber: raw.questionNumber,
      source: raw.source || raw.previousExamTag || `${bcsYear} প্রিলিমিনারি পরীক্ষা`,
      examName: raw.examName || raw.examCategory || examNames[0] || 'BCS',
      examNames,
      examYear: raw.examYear || raw.year || examYears[0] || '২০২৩',
      examYears,
      examAppearances,
      targetFormatIds,
      targetExamIds,
      tags: enrichedTags,
      reference: raw.reference,
      referenceBook: raw.referenceBook || raw.reference,
      videoSolution: raw.videoSolution,
      notePdfRef: raw.notePdfRef,
      createdBy: raw.createdBy || 'Hasib Learn Faculty',
      createdByRole: raw.createdByRole || 'admin',
      status,
      createdAt: raw.createdAt || 'এখন',
      updatedAt: raw.updatedAt || new Date().toISOString(),

      // Aliases & display labels
      imageUrl: raw.questionImage || raw.imageUrl,
      subjectNameBn: subjectObj?.nameBn || raw.subjectNameBn || 'সাধারণ বিষয়',
      topicNameBn: topObj?.nameBn || raw.topicNameBn || 'সাধারণ টপিক',
      subtopicNameBn: subObj?.nameBn || raw.subtopicNameBn || 'সাধারণ সাবটপিক',
      isBookmarked,
      timesAttempted: raw.timesAttempted || 0,
      correctRate: raw.correctRate || 100,
    };
  }

  // ===================== GETTERS & QUERY =====================

  public getQuestions(filter?: QuestionFilter): MCQQuestion[] {
    const publishedOnly = !filter?.status || filter.status === 'published';

    let filtered = this.questions.filter((q) => {
      // 1. Status Filter
      if (filter?.status && filter.status !== 'all') {
        if (q.status !== filter.status) return false;
      } else if (publishedOnly) {
        if (q.status !== 'published') return false;
      }

      // 1.1. Question Type Filter (previous vs practice — supports multi questionTypes)
      if (filter?.questionType && filter.questionType !== 'all') {
        const matchesType =
          q.questionType === filter.questionType ||
          Boolean(q.questionTypes?.includes(filter.questionType));
        if (!matchesType) return false;
      }

      // 2. Hierarchy Filters (supports multi subjectIds, topicIds, subtopicIds)
      if (filter?.subjectId && filter.subjectId !== 'all') {
        const matchesSubject =
          q.subjectId === filter.subjectId || Boolean(q.subjectIds?.includes(filter.subjectId));
        if (!matchesSubject) return false;
      }
      if (filter?.topicId && filter.topicId !== 'all') {
        const matchesTopic =
          q.topicId === filter.topicId ||
          q.chapterId === filter.topicId ||
          Boolean(q.topicIds?.includes(filter.topicId));
        if (!matchesTopic) return false;
      }
      if (filter?.chapterId && filter.chapterId !== 'all') {
        const matchesChapter =
          q.topicId === filter.chapterId ||
          q.chapterId === filter.chapterId ||
          Boolean(q.topicIds?.includes(filter.chapterId));
        if (!matchesChapter) return false;
      }
      if (filter?.subtopicId && filter.subtopicId !== 'all') {
        const matchesSubtopic =
          q.subtopicId === filter.subtopicId || Boolean(q.subtopicIds?.includes(filter.subtopicId));
        if (!matchesSubtopic) return false;
      }

      // 3. Difficulty Filter
      if (filter?.difficulty && filter.difficulty !== 'all' && q.difficulty !== filter.difficulty) {
        return false;
      }

      // 4. Exam Filter (BCS, Primary, Bank, etc. — checks multi examTypes/examCategories/examNames/tags)
      if (filter?.examType && filter.examType !== 'all') {
        const targetType = filter.examType.toLowerCase();
        const typePool = [
          q.examType || '',
          q.examCategory || '',
          q.examName || '',
          q.source || '',
          ...(q.examTypes || []),
          ...(q.examCategories || []),
          ...(q.examNames || []),
          ...(q.tags || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!typePool.includes(targetType)) {
          return false;
        }
      }

      if (filter?.examCategory && filter.examCategory !== 'all') {
        const cat = filter.examCategory.toLowerCase();
        const catPool = [
          q.examName || '',
          q.examCategory || '',
          q.examType || '',
          q.source || '',
          ...(q.examCategories || []),
          ...(q.examNames || []),
          ...(q.examTypes || []),
          ...(q.tags || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!catPool.includes(cat)) return false;
      }

      // 5. BCS Year / Exam Year Filter (supports multi bcsYears & examYears)
      if (filter?.bcsYear && filter.bcsYear !== 'all') {
        const bcsTarget = filter.bcsYear.toLowerCase().replace(/[^0-9a-z\u09E6-\u09EF]/g, '');
        const qBcsPool = [
          q.bcsYear || '',
          q.source || '',
          q.examYear || '',
          ...(q.bcsYears || []),
          ...(q.examYears || []),
          ...(q.tags || []),
        ]
          .join(' ')
          .toLowerCase()
          .replace(/[^0-9a-z\u09E6-\u09EF]/g, '');
        if (!qBcsPool.includes(bcsTarget)) {
          return false;
        }
      }

      if (filter?.year && filter.year !== 'all') {
        const yr = filter.year;
        const matchesYr =
          q.examYear === yr ||
          q.year === yr ||
          Boolean(q.bcsYear?.includes(yr)) ||
          Boolean(q.source?.includes(yr)) ||
          Boolean(q.previousExamTag?.includes(yr)) ||
          Boolean(q.examYears?.some((y) => y === yr || y.includes(yr))) ||
          Boolean(q.bcsYears?.some((y) => y === yr || y.includes(yr))) ||
          Boolean(q.tags?.some((t) => t.includes(yr)));
        if (!matchesYr) return false;
      }

      // 6. Bookmarked Filter
      if (filter?.bookmarkedOnly && !this.bookmarkedIds.has(q.id)) {
        return false;
      }

      // 7. Previous Exam Only
      if (
        filter?.previousOnly &&
        q.questionType !== 'previous' &&
        !q.questionTypes?.includes('previous') &&
        !q.source &&
        !q.previousExamTag
      ) {
        return false;
      }

      // 8. Search query (Bangla and English + multi fields)
      if (filter?.search && filter.search.trim()) {
        const term = filter.search.toLowerCase().trim();
        const qText = (q.questionText || q.questionBn || '').toLowerCase();
        const opts = (q.options || q.optionsBn || []).join(' ').toLowerCase();
        const exp = (q.explanation || q.explanationBn || '').toLowerCase();
        const src = (q.source || q.previousExamTag || '').toLowerCase();
        const bcsY = [q.bcsYear || '', ...(q.bcsYears || []), ...(q.examYears || [])].join(' ').toLowerCase();
        const tags = [
          ...(q.tags || []),
          ...(q.examCategories || []),
          ...(q.examNames || []),
          ...((q.examAppearances || []).map((a) => `${a.examName} ${a.year} ${a.boardOrSet || ''}`)),
          q.referenceBook || '',
          q.reference || '',
        ]
          .join(' ')
          .toLowerCase();
        const subtopic = (q.subtopicNameBn || '').toLowerCase();
        const topic = (q.topicNameBn || '').toLowerCase();
        const subject = (q.subjectNameBn || '').toLowerCase();

        if (
          !qText.includes(term) &&
          !opts.includes(term) &&
          !exp.includes(term) &&
          !src.includes(term) &&
          !bcsY.includes(term) &&
          !tags.includes(term) &&
          !subtopic.includes(term) &&
          !topic.includes(term) &&
          !subject.includes(term)
        ) {
          return false;
        }
      }

      return true;
    });

    // Pagination
    if (typeof filter?.offset === 'number' && filter.offset > 0) {
      filtered = filtered.slice(filter.offset);
    }
    if (typeof filter?.limit === 'number' && filter.limit > 0) {
      filtered = filtered.slice(0, filter.limit);
    }

    return filtered;
  }

  // ===================== BULK IMPORT & VALIDATION =====================

  public validateBulkQuestions(rawRows: any[]): BulkValidationResult {
    const subjects = hierarchyService.getSubjects(undefined, false);
    const existingSignatures = new Set(
      this.questions.map((q) => `${(q.examType || 'BCS').trim()}_${(q.bcsYear || '').trim()}_${(q.subtopicId || '').trim()}_${(q.questionText || q.questionBn || '').trim().toLowerCase()}`)
    );
    const batchSignatures = new Set<string>();

    const rows: BulkValidationRow[] = [];
    const validQuestions: MCQQuestion[] = [];

    rawRows.forEach((row, idx) => {
      const errors: string[] = [];
      const rowNum = idx + 1;

      // Extract fields with tolerant key matching
      const examType = (row['Exam Type'] || row['examType'] || row['ExamType'] || 'BCS').toString().trim();
      const bcsYear = (row['BCS Year'] || row['bcsYear'] || row['BCSYear'] || row['Year'] || '৪৫তম BCS').toString().trim();
      const questionTypeInput = (row['Question Type'] || row['questionType'] || row['Type'] || row['type'] || '').toString().trim().toLowerCase();
      const questionType: 'previous' | 'practice' =
        questionTypeInput.includes('practice') || questionTypeInput.includes('মডেল') || questionTypeInput.includes('অনুশীলন')
          ? 'practice'
          : 'previous';
      const examCategory = (row['Category'] || row['examCategory'] || row['Exam Category'] || examType).toString().trim();
      const subjectInput = (row['Subject'] || row['subject'] || row['subjectId'] || '').toString().trim();
      const chapterInput = (row['Chapter'] || row['chapter'] || row['topic'] || row['Topic'] || '').toString().trim();
      const subtopicInput = (row['Subtopic'] || row['subtopic'] || row['subtopicId'] || '').toString().trim();
      const questionText = (row['Question'] || row['question'] || row['Question Text'] || row['questionText'] || '').toString().trim();
      const optA = (row['Option A'] || row['optionA'] || row['OptionA'] || row['A'] || '').toString().trim();
      const optB = (row['Option B'] || row['optionB'] || row['OptionB'] || row['B'] || '').toString().trim();
      const optC = (row['Option C'] || row['optionC'] || row['OptionC'] || row['C'] || '').toString().trim();
      const optD = (row['Option D'] || row['optionD'] || row['OptionD'] || row['D'] || '').toString().trim();
      const correctAnsInput = (row['Correct Answer'] || row['correctAnswer'] || row['Answer'] || row['answer'] || '').toString().trim();
      const explanation = (row['Explanation'] || row['explanation'] || row['ব্যাখ্যা'] || 'কোনো ব্যাখ্যা দেওয়া হয়নি।').toString().trim();
      const difficultyInput = (row['Difficulty'] || row['difficulty'] || 'মাঝারি').toString().trim();
      const qNumberInput = parseInt(row['Question Number'] || row['questionNumber'] || `${rowNum}`, 10) || rowNum;
      const source = (row['Source'] || row['source'] || `${bcsYear} প্রিলিমিনারি পরীক্ষা`).toString().trim();

      // 1. Validate Question Text
      if (!questionText) {
        errors.push('Question text is missing/empty');
      }

      // 2. Validate 4 Options
      if (!optA) errors.push('Option A is missing');
      if (!optB) errors.push('Option B is missing');
      if (!optC) errors.push('Option C is missing');
      if (!optD) errors.push('Option D is missing');
      if (optA && optB && optC && optD) {
        const uniqueSet = new Set([optA.trim(), optB.trim(), optC.trim(), optD.trim()]);
        if (uniqueSet.size < 4) {
          errors.push('Option A, B, C, D must be 4 unique options. Duplicate options are not allowed');
        }
      }

      // 2.1 Validate Question Type & Source
      if (questionType === 'previous' && (!source || source.trim() === '')) {
        errors.push('বিগত পরীক্ষার প্রশ্নের জন্য Authentic Source / Exam Year উল্লেখ করা আবশ্যক');
      }

      // 3. Resolve Subject
      let matchedSubject = subjects.find(
        (s) =>
          s.id.toLowerCase() === subjectInput.toLowerCase() ||
          s.nameBn.toLowerCase() === subjectInput.toLowerCase() ||
          s.nameEn.toLowerCase() === subjectInput.toLowerCase()
      );
      if (!matchedSubject && subjectInput) {
        matchedSubject = subjects.find(
          (s) => s.nameBn.includes(subjectInput) || subjectInput.includes(s.nameBn)
        );
      }
      if (!matchedSubject) {
        errors.push(`Subject "${subjectInput || 'Empty'}" not found in curriculum`);
      }

      // 4. Resolve Chapter/Topic under Subject
      let matchedTopic: any = null;
      if (matchedSubject) {
        const topics = hierarchyService.getTopics(matchedSubject.id, false);
        matchedTopic = topics.find(
          (t) =>
            t.id.toLowerCase() === chapterInput.toLowerCase() ||
            t.nameBn.toLowerCase() === chapterInput.toLowerCase() ||
            t.nameEn.toLowerCase() === chapterInput.toLowerCase()
        );
        if (!matchedTopic && chapterInput) {
          matchedTopic = topics.find(
            (t) => t.nameBn.includes(chapterInput) || chapterInput.includes(t.nameBn)
          );
        }
        if (!matchedTopic) {
          errors.push(`Chapter "${chapterInput || 'Empty'}" not found under Subject "${matchedSubject.nameBn}"`);
        }
      }

      // 5. Resolve Subtopic under Chapter
      let matchedSubtopic: any = null;
      if (matchedTopic) {
        const subtopics = hierarchyService.getSubtopics(matchedTopic.id, false);
        matchedSubtopic = subtopics.find(
          (sub) =>
            sub.id.toLowerCase() === subtopicInput.toLowerCase() ||
            sub.nameBn.toLowerCase() === subtopicInput.toLowerCase() ||
            (sub.nameEn && sub.nameEn.toLowerCase() === subtopicInput.toLowerCase())
        );
        if (!matchedSubtopic && subtopicInput) {
          matchedSubtopic = subtopics.find(
            (sub) => sub.nameBn.includes(subtopicInput) || subtopicInput.includes(sub.nameBn)
          );
        }
        if (!matchedSubtopic) {
          errors.push(`Subtopic "${subtopicInput || 'Empty'}" not found under Chapter "${matchedTopic.nameBn}"`);
        }
      }

      // 6. Validate Correct Answer (A/B/C/D, ক/খ/গ/ঘ, 0..3, 1..4, or option text)
      let correctIndex = -1;
      const cleanAns = correctAnsInput.toUpperCase().trim();
      if (cleanAns === 'A' || cleanAns === 'ক' || cleanAns === '0' || (cleanAns === '1' && cleanAns !== optB)) {
        correctIndex = 0;
      } else if (cleanAns === 'B' || cleanAns === 'খ' || cleanAns === '1' || cleanAns === '2') {
        correctIndex = 1;
      } else if (cleanAns === 'C' || cleanAns === 'গ' || cleanAns === '2' || cleanAns === '3') {
        correctIndex = 2;
      } else if (cleanAns === 'D' || cleanAns === 'ঘ' || cleanAns === '3' || cleanAns === '4') {
        correctIndex = 3;
      } else if (cleanAns === optA.toUpperCase().trim()) {
        correctIndex = 0;
      } else if (cleanAns === optB.toUpperCase().trim()) {
        correctIndex = 1;
      } else if (cleanAns === optC.toUpperCase().trim()) {
        correctIndex = 2;
      } else if (cleanAns === optD.toUpperCase().trim()) {
        correctIndex = 3;
      } else {
        errors.push(`Invalid Correct Answer "${correctAnsInput}". Must be A, B, C, D (or matching option text)`);
      }

      // 7. Duplicate Check
      const subtopicId = matchedSubtopic?.id || subtopicInput || 'unknown_sub';
      const sig = `${examType.trim()}_${bcsYear.trim()}_${subtopicId}_${questionText.toLowerCase().trim()}`;
      const isDuplicate = existingSignatures.has(sig) || batchSignatures.has(sig);
      if (isDuplicate) {
        errors.push(`Duplicate Question: Same Exam Type, BCS Year, Subtopic and Question already exists`);
      }
      batchSignatures.add(sig);

      // Build Normalized Question if valid
      let status: 'valid' | 'invalid' | 'duplicate' = 'valid';
      if (errors.length > 0) {
        status = isDuplicate ? 'duplicate' : 'invalid';
      }

      const diff: QuestionDifficulty =
        difficultyInput === 'কঠিন' || difficultyInput.toLowerCase() === 'hard'
          ? 'কঠিন'
          : difficultyInput === 'সহজ' || difficultyInput.toLowerCase() === 'easy'
          ? 'সহজ'
          : 'মাঝারি';

      let constructedQuestion: MCQQuestion | undefined;
      if (status === 'valid' && matchedSubject && matchedTopic && matchedSubtopic) {
        constructedQuestion = this.normalizeQuestion({
          id: `bcs_bulk_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
          examType,
          bcsYear,
          questionType,
          examCategory,
          subjectId: matchedSubject.id,
          topicId: matchedTopic.id,
          subtopicId: matchedSubtopic.id,
          chapterId: matchedTopic.id,
          questionText,
          questionBn: questionText,
          optionA: optA,
          optionB: optB,
          optionC: optC,
          optionD: optD,
          options: [optA, optB, optC, optD],
          optionsBn: [optA, optB, optC, optD],
          correctAnswer: correctIndex,
          correctOptionIndex: correctIndex,
          explanation,
          explanationBn: explanation,
          difficulty: diff,
          questionNumber: qNumberInput,
          source,
          status: 'published',
        });
        validQuestions.push(constructedQuestion);
      }

      rows.push({
        rowIndex: rowNum,
        raw: row,
        status,
        errors,
        question: constructedQuestion,
      });
    });

    const validCount = rows.filter((r) => r.status === 'valid').length;
    const invalidCount = rows.filter((r) => r.status === 'invalid').length;
    const duplicateCount = rows.filter((r) => r.status === 'duplicate').length;

    return {
      totalRows: rawRows.length,
      validCount,
      invalidCount,
      duplicateCount,
      rows,
      validQuestions,
    };
  }

  public commitBulkQuestions(validQuestions: MCQQuestion[]): number {
    if (!validQuestions || validQuestions.length === 0) return 0;

    const snap = this.createSnapshot();
    const normalizedBatch = validQuestions.map((q) => this.normalizeQuestion(q));
    this.questions.push(...normalizedBatch);

    // Update subtopics questions count in hierarchyService locally (without firing N requests)
    const countBySubtopic: Record<string, number> = {};
    normalizedBatch.forEach((q) => {
      if (q.subtopicId) {
        countBySubtopic[q.subtopicId] = (countBySubtopic[q.subtopicId] || 0) + 1;
      }
    });

    Object.entries(countBySubtopic).forEach(([subId, added]) => {
      const sub = hierarchyService.getSubtopicById(subId);
      if (sub) {
        hierarchyService.updateSubtopic(
          subId,
          {
            questionsCount: (sub.questionsCount || 0) + added,
          },
          true
        );
      }
    });

    this.saveState();
    this.upsertQuestionsToBackend(normalizedBatch)
      .then((saved) => {
        if (saved.length > 0) {
          const savedMap = new Map(saved.map((q) => [q.id, q]));
          this.questions = this.questions.map((q) => savedMap.get(q.id) || q);
          this.saveState();
        }
      })
      .catch(() => {
        this.restoreSnapshot(snap);
      });
    return normalizedBatch.length;
  }

  public async commitBulkQuestionsAsync(validQuestions: MCQQuestion[]): Promise<number> {
    if (!validQuestions || validQuestions.length === 0) return 0;
    const snap = this.createSnapshot();
    const normalizedBatch = validQuestions.map((q) => this.normalizeQuestion(q));
    this.questions.push(...normalizedBatch);
    this.recomputeHierarchyCounts();
    this.saveState();
    try {
      const saved = await this.upsertQuestionsToBackend(normalizedBatch);
      if (saved.length > 0) {
        const savedMap = new Map(saved.map((q) => [q.id, q]));
        this.questions = this.questions.map((q) => savedMap.get(q.id) || q);
        this.recomputeHierarchyCounts();
        this.saveState();
      }
      return normalizedBatch.length;
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public getAllQuestions(): MCQQuestion[] {
    return this.questions;
  }

  public getPendingReviewQuestions(): MCQQuestion[] {
    return this.questions.filter((q) => q.status === 'pending_review');
  }

  public getQuestionById(id: string): MCQQuestion | undefined {
    return this.questions.find((q) => q.id === id);
  }

  // ===================== CRUD OPERATIONS =====================

  public addQuestion(
    questionData: Partial<MCQQuestion>,
    creatorRole: UserRole = 'admin',
    creatorName: string = 'Admin Hasib'
  ): MCQQuestion {
    const snap = this.createSnapshot();
    const status: QuestionStatus = creatorRole === 'teacher' ? 'pending_review' : questionData.status || 'published';

    const normalized = this.normalizeQuestion({
      ...questionData,
      status,
      createdBy: questionData.createdBy || creatorName,
      createdByRole: creatorRole,
      createdAt: 'এখনই যুক্ত',
      updatedAt: new Date().toISOString(),
    });

    this.questions.unshift(normalized);
    this.recomputeHierarchyCounts();
    this.saveState();

    this.upsertQuestionsToBackend([normalized])
      .then((saved) => {
        if (saved[0]) {
          const idx = this.questions.findIndex((q) => q.id === normalized.id);
          if (idx !== -1) {
            this.questions[idx] = saved[0];
            this.recomputeHierarchyCounts();
            this.saveState();
          }
        }
      })
      .catch(() => {
        this.restoreSnapshot(snap);
      });

    return normalized;
  }

  public async addQuestionAsync(
    questionData: Partial<MCQQuestion>,
    creatorRole: UserRole = 'admin',
    creatorName: string = 'Admin Hasib'
  ): Promise<MCQQuestion> {
    const snap = this.createSnapshot();
    const status: QuestionStatus = creatorRole === 'teacher' ? 'pending_review' : questionData.status || 'published';
    const normalized = this.normalizeQuestion({
      ...questionData,
      status,
      createdBy: questionData.createdBy || creatorName,
      createdByRole: creatorRole,
      createdAt: 'এখনই যুক্ত',
      updatedAt: new Date().toISOString(),
    });

    this.questions.unshift(normalized);
    this.recomputeHierarchyCounts();
    this.saveState();
    try {
      const saved = await this.upsertQuestionsToBackend([normalized]);
      if (saved[0]) {
        const idx = this.questions.findIndex((q) => q.id === normalized.id);
        if (idx !== -1) this.questions[idx] = saved[0];
        this.recomputeHierarchyCounts();
        this.saveState();
        return saved[0];
      }
      return normalized;
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public addMultipleQuestions(
    questionsList: Array<Partial<MCQQuestion>>,
    roleOrStatus: UserRole | QuestionStatus = 'admin',
    creatorName: string = 'Admin Hasib'
  ): MCQQuestion[] {
    const snap = this.createSnapshot();
    const isStatus = ['published', 'pending_review', 'draft', 'rejected', 'unpublished'].includes(roleOrStatus);
    const creatorRole: UserRole = isStatus ? 'admin' : (roleOrStatus as UserRole);
    const targetStatus: QuestionStatus | undefined = isStatus ? (roleOrStatus as QuestionStatus) : undefined;
    const statusForItem = (q: Partial<MCQQuestion>): QuestionStatus =>
      creatorRole === 'teacher' ? 'pending_review' : targetStatus || q.status || 'published';

    const added: MCQQuestion[] = questionsList.map((q) =>
      this.normalizeQuestion({
        ...q,
        status: statusForItem(q),
        createdBy: q.createdBy || creatorName,
        createdByRole: creatorRole,
        createdAt: 'এখনই যুক্ত',
        updatedAt: new Date().toISOString(),
      })
    );
    this.questions.unshift(...added);
    this.recomputeHierarchyCounts();
    this.saveState();

    this.upsertQuestionsToBackend(added)
      .then((saved) => {
        if (saved.length > 0) {
          const map = new Map(saved.map((item) => [item.id, item]));
          this.questions = this.questions.map((item) => map.get(item.id) || item);
          this.recomputeHierarchyCounts();
          this.saveState();
        }
      })
      .catch(() => {
        this.restoreSnapshot(snap);
      });

    return added;
  }

  public async addMultipleQuestionsAsync(
    questionsList: Array<Partial<MCQQuestion>>,
    roleOrStatus: UserRole | QuestionStatus = 'admin',
    creatorName: string = 'Admin Hasib'
  ): Promise<MCQQuestion[]> {
    const snap = this.createSnapshot();
    const isStatus = ['published', 'pending_review', 'draft', 'rejected', 'unpublished'].includes(roleOrStatus);
    const creatorRole: UserRole = isStatus ? 'admin' : (roleOrStatus as UserRole);
    const targetStatus: QuestionStatus | undefined = isStatus ? (roleOrStatus as QuestionStatus) : undefined;
    const statusForItem = (q: Partial<MCQQuestion>): QuestionStatus =>
      creatorRole === 'teacher' ? 'pending_review' : targetStatus || q.status || 'published';

    const added: MCQQuestion[] = questionsList.map((q) =>
      this.normalizeQuestion({
        ...q,
        status: statusForItem(q),
        createdBy: q.createdBy || creatorName,
        createdByRole: creatorRole,
        createdAt: 'এখনই যুক্ত',
        updatedAt: new Date().toISOString(),
      })
    );
    this.questions.unshift(...added);
    this.recomputeHierarchyCounts();
    this.saveState();
    try {
      const saved = await this.upsertQuestionsToBackend(added);
      if (saved.length > 0) {
        const map = new Map(saved.map((item) => [item.id, item]));
        this.questions = this.questions.map((item) => map.get(item.id) || item);
        this.recomputeHierarchyCounts();
        this.saveState();
      }
      return added;
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public updateQuestion(id: string, updates: Partial<MCQQuestion>): MCQQuestion | undefined {
    const idx = this.questions.findIndex((q) => q.id === id);
    if (idx === -1) return undefined;

    const snap = this.createSnapshot();
    const prevQ = this.questions[idx];
    const updated = this.normalizeQuestion({
      ...prevQ,
      ...updates,
      updatedAt: new Date().toISOString(),
    });

    this.questions[idx] = updated;
    this.recomputeHierarchyCounts();
    this.saveState();

    this.updateQuestionOnBackend(id, updated)
      .then((serverQ) => {
        const curIdx = this.questions.findIndex((q) => q.id === id);
        if (curIdx !== -1) {
          this.questions[curIdx] = serverQ;
          this.recomputeHierarchyCounts();
          this.saveState();
        }
      })
      .catch(() => {
        this.restoreSnapshot(snap);
      });

    return updated;
  }

  public async updateQuestionAsync(id: string, updates: Partial<MCQQuestion>): Promise<MCQQuestion | undefined> {
    const idx = this.questions.findIndex((q) => q.id === id);
    if (idx === -1) throw new Error('প্রশ্নটি খুঁজে পাওয়া যায়নি।');
    const snap = this.createSnapshot();
    const updated = this.normalizeQuestion({
      ...this.questions[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    });
    this.questions[idx] = updated;
    this.recomputeHierarchyCounts();
    this.saveState();
    try {
      const serverQ = await this.updateQuestionOnBackend(id, updated);
      const curIdx = this.questions.findIndex((q) => q.id === id);
      if (curIdx !== -1) this.questions[curIdx] = serverQ;
      this.recomputeHierarchyCounts();
      this.saveState();
      return serverQ;
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public deleteQuestion(id: string): boolean {
    const q = this.questions.find((item) => item.id === id);
    if (!q) return false;
    const snap = this.createSnapshot();
    this.questions = this.questions.filter((item) => item.id !== id);
    this.bookmarkedIds.delete(id);
    this.recomputeHierarchyCounts();
    this.saveState();

    this.deleteQuestionOnBackend(id).catch(() => {
      this.restoreSnapshot(snap);
    });
    return true;
  }

  public async deleteQuestionAsync(id: string): Promise<boolean> {
    const q = this.questions.find((item) => item.id === id);
    if (!q) return false;
    const snap = this.createSnapshot();
    this.questions = this.questions.filter((item) => item.id !== id);
    this.bookmarkedIds.delete(id);
    this.recomputeHierarchyCounts();
    this.saveState();
    try {
      await this.deleteQuestionOnBackend(id);
      return true;
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public duplicateQuestion(id: string): MCQQuestion | undefined {
    const original = this.getQuestionById(id);
    if (!original) return undefined;

    const snap = this.createSnapshot();
    const duplicateData: Partial<MCQQuestion> = {
      ...original,
      id: `q_copy_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      questionText: `${original.questionText} (কপি)`,
      questionBn: `${original.questionText} (কপি)`,
      status: 'draft',
      createdAt: 'এখনই অনুলিপিকৃত',
      updatedAt: new Date().toISOString(),
    };

    const newQuestion = this.normalizeQuestion(duplicateData);
    this.questions.unshift(newQuestion);
    this.saveState();

    this.upsertQuestionsToBackend([newQuestion]).catch(() => {
      this.restoreSnapshot(snap);
    });
    return newQuestion;
  }

  public async duplicateQuestionAsync(id: string): Promise<MCQQuestion | undefined> {
    const original = this.getQuestionById(id);
    if (!original) return undefined;
    const snap = this.createSnapshot();
    const newQuestion = this.normalizeQuestion({
      ...original,
      id: `q_copy_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      questionText: `${original.questionText} (কপি)`,
      questionBn: `${original.questionText} (কপি)`,
      status: 'draft',
      createdAt: 'এখনই অনুলিপিকৃত',
      updatedAt: new Date().toISOString(),
    });
    this.questions.unshift(newQuestion);
    this.saveState();
    try {
      const saved = await this.upsertQuestionsToBackend([newQuestion]);
      return saved[0] || newQuestion;
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public publishQuestion(id: string): boolean {
    const q = this.getQuestionById(id);
    if (q) {
      return Boolean(this.updateQuestion(id, { status: 'published' }));
    }
    return false;
  }

  public async publishQuestionAsync(id: string): Promise<boolean> {
    return Boolean(await this.updateQuestionAsync(id, { status: 'published' }));
  }

  public unpublishQuestion(id: string): boolean {
    const q = this.getQuestionById(id);
    if (q) {
      return Boolean(this.updateQuestion(id, { status: 'unpublished' }));
    }
    return false;
  }

  public async unpublishQuestionAsync(id: string): Promise<boolean> {
    return Boolean(await this.updateQuestionAsync(id, { status: 'unpublished' }));
  }

  public approveQuestion(id: string): boolean {
    return this.publishQuestion(id);
  }

  public async approveQuestionAsync(id: string): Promise<boolean> {
    return this.publishQuestionAsync(id);
  }

  public rejectQuestion(id: string, _reason?: string): boolean {
    const q = this.getQuestionById(id);
    if (q) {
      return Boolean(this.updateQuestion(id, { status: 'rejected' }));
    }
    return false;
  }

  public async rejectQuestionAsync(id: string, _reason?: string): Promise<boolean> {
    return Boolean(await this.updateQuestionAsync(id, { status: 'rejected' }));
  }

  public addQuestionsBatch(
    questions: Array<Partial<MCQQuestion>>,
    status: QuestionStatus = 'published'
  ): void {
    const snap = this.createSnapshot();
    const normalized = questions.map((q) =>
      this.normalizeQuestion({
        ...q,
        status,
      })
    );

    this.questions.unshift(...normalized);
    this.recomputeHierarchyCounts();
    this.saveState();
    this.upsertQuestionsToBackend(normalized).catch(() => {
      this.restoreSnapshot(snap);
    });
  }

  // ===================== BOOKMARK MANAGEMENT =====================

  public toggleBookmark(id: string): boolean {
    let result = false;
    if (this.bookmarkedIds.has(id)) {
      this.bookmarkedIds.delete(id);
      result = false;
    } else {
      this.bookmarkedIds.add(id);
      result = true;
    }

    // Reflect on question object
    const q = this.getQuestionById(id);
    if (q) {
      q.isBookmarked = result;
    }

    this.saveState();
    return result;
  }

  public isBookmarked(id: string): boolean {
    return this.bookmarkedIds.has(id);
  }

  public getBookmarkedQuestions(): MCQQuestion[] {
    return this.questions.filter((q) => this.bookmarkedIds.has(q.id) && q.status === 'published');
  }

  // ===================== ATTEMPT & STATS TRACKING =====================

  public recordAttempt(
    userId: string,
    questionId: string,
    selectedOption: number,
    timeSpentSeconds: number = 5
  ): QuestionAttemptDoc | undefined {
    const question = this.getQuestionById(questionId);
    if (!question) return undefined;

    const isCorrect = selectedOption === question.correctAnswer;
    const isSkipped = selectedOption === -1;

    // Update Question's live engagement stats
    question.timesAttempted = (question.timesAttempted || 0) + 1;
    if (isCorrect) {
      question.correctRate = Math.round(
        (((question.correctRate || 80) * (question.timesAttempted - 1) + 100) / question.timesAttempted)
      );
    } else {
      question.correctRate = Math.round(
        (((question.correctRate || 80) * (question.timesAttempted - 1)) / question.timesAttempted)
      );
    }

    // Record user attempt
    const attempt: QuestionAttemptDoc = {
      id: `att_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      userId,
      questionId,
      subjectId: question.subjectId,
      topicId: question.topicId,
      subtopicId: question.subtopicId,
      selectedOption,
      correctAnswer: question.correctAnswer,
      isCorrect,
      isSkipped,
      timeSpentSeconds,
      attemptedAt: new Date().toISOString(),
    };

    // Remove old attempt for this question by this user to keep latest
    this.attempts = this.attempts.filter((a) => !(a.userId === userId && a.questionId === questionId));
    this.attempts.unshift(attempt);

    this.saveState();
    return attempt;
  }

  public getUserAttempts(userId: string): QuestionAttemptDoc[] {
    return this.attempts.filter((a) => a.userId === userId);
  }

  public getAllAttempts(): QuestionAttemptDoc[] {
    return [...this.attempts];
  }

  public getOverallQuestionAttemptStats() {
    const totalAttempts = this.attempts.length;
    const correctCount = this.attempts.filter((a) => a.isCorrect).length;
    const wrongCount = this.attempts.filter((a) => !a.isCorrect && !a.isSkipped).length;
    const skippedCount = this.attempts.filter((a) => a.isSkipped).length;
    const accuracyPercentage = totalAttempts > 0 ? Math.round((correctCount / totalAttempts) * 100) : 0;
    const uniqueStudents = new Set(this.attempts.map((a) => a.userId)).size;

    return {
      totalAttempts,
      correctCount,
      wrongCount,
      skippedCount,
      accuracyPercentage,
      uniqueStudents,
    };
  }

  public getUserAttemptForQuestion(userId: string, questionId: string): QuestionAttemptDoc | undefined {
    return this.attempts.find((a) => a.userId === userId && a.questionId === questionId);
  }

  /**
   * Calculates real-time student statistics for active filters
   */
  public getStudentHierarchyStats(
    userId: string,
    subjectId?: string,
    topicId?: string,
    subtopicId?: string
  ): {
    totalQuestions: number;
    attemptedCount: number;
    correctCount: number;
    incorrectCount: number;
    accuracyPercentage: number;
  } {
    const relevantQuestions = this.getQuestions({
      subjectId: subjectId && subjectId !== 'all' ? subjectId : undefined,
      topicId: topicId && topicId !== 'all' ? topicId : undefined,
      subtopicId: subtopicId && subtopicId !== 'all' ? subtopicId : undefined,
      status: 'published',
    });

    const relevantQIds = new Set(relevantQuestions.map((q) => q.id));
    const userAttempts = this.attempts.filter((a) => a.userId === userId && relevantQIds.has(a.questionId));

    const attemptedCount = userAttempts.length;
    const correctCount = userAttempts.filter((a) => a.isCorrect).length;
    const incorrectCount = userAttempts.filter((a) => !a.isCorrect && !a.isSkipped).length;
    const accuracyPercentage = attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : 0;

    return {
      totalQuestions: relevantQuestions.length,
      attemptedCount,
      correctCount,
      incorrectCount,
      accuracyPercentage,
    };
  }

  // ===================== REPORTING SYSTEM =====================

  public reportQuestion(report: {
    questionId: string;
    questionText: string;
    userId: string;
    userName: string;
    issueType: ReportIssueType;
    comment: string;
  }): QuestionReport {
    const snap = this.createSnapshot();
    const newReport: QuestionReport = {
      id: `rep_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      questionId: report.questionId,
      questionText: report.questionText,
      userId: report.userId,
      userName: report.userName,
      issueType: report.issueType,
      comment: report.comment,
      reportedAt: 'আজ',
      status: 'pending',
    };

    this.reports.unshift(newReport);
    this.saveState();
    safeApiFetch('/api/question-bank/reports', {
      method: 'POST',
      body: JSON.stringify(newReport),
    }).catch(() => {
      this.restoreSnapshot(snap);
    });
    return newReport;
  }

  public async reportQuestionAsync(report: {
    questionId: string;
    questionText: string;
    userId: string;
    userName: string;
    issueType: ReportIssueType;
    comment: string;
  }): Promise<QuestionReport> {
    const snap = this.createSnapshot();
    const newReport: QuestionReport = {
      id: `rep_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      questionId: report.questionId,
      questionText: report.questionText,
      userId: report.userId,
      userName: report.userName,
      issueType: report.issueType,
      comment: report.comment,
      reportedAt: 'আজ',
      status: 'pending',
    };
    this.reports.unshift(newReport);
    this.saveState();
    try {
      const res = await safeApiFetch('/api/question-bank/reports', {
        method: 'POST',
        body: JSON.stringify(newReport),
      });
      if (!res.ok || !res.data?.success) {
        throw new Error(res.data?.error || 'রিপোর্ট জমা দিতে ব্যর্থ হয়েছে।');
      }
      if (res.data.report) {
        this.reports[0] = res.data.report;
        this.saveState();
        return res.data.report;
      }
      return newReport;
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public getAllReports(): QuestionReport[] {
    return this.reports;
  }

  public updateReportStatus(
    reportId: string,
    status: 'pending' | 'resolved' | 'dismissed',
    adminNotes?: string
  ): void {
    const r = this.reports.find((item) => item.id === reportId);
    if (!r) return;
    const snap = this.createSnapshot();
    r.status = status;
    if (adminNotes) r.adminNotes = adminNotes;
    if (status !== 'pending') r.resolvedAt = new Date().toISOString();
    this.saveState();

    safeApiFetch(`/api/admin/question-bank/reports/${encodeURIComponent(reportId)}`, {
      method: 'PUT',
      body: JSON.stringify({ status, adminNotes }),
    })
      .then((res) => {
        if (!res.ok || !res.data?.success) throw new Error('Update failed');
      })
      .catch(() => {
        this.restoreSnapshot(snap);
      });
  }

  public async updateReportStatusAsync(
    reportId: string,
    status: 'pending' | 'resolved' | 'dismissed',
    adminNotes?: string
  ): Promise<void> {
    const r = this.reports.find((item) => item.id === reportId);
    if (!r) throw new Error('রিপোর্টটি পাওয়া যায়নি।');
    const snap = this.createSnapshot();
    r.status = status;
    if (adminNotes) r.adminNotes = adminNotes;
    if (status !== 'pending') r.resolvedAt = new Date().toISOString();
    this.saveState();
    try {
      const res = await safeApiFetch(`/api/admin/question-bank/reports/${encodeURIComponent(reportId)}`, {
        method: 'PUT',
        body: JSON.stringify({ status, adminNotes }),
      });
      if (!res.ok || !res.data?.success) {
        throw new Error(res.data?.error || 'রিপোর্ট স্ট্যাটাস সংরক্ষণ ব্যর্থ হয়েছে।');
      }
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  // ===================== PRACTICE MODE GENERATOR =====================

  public generatePracticeQuestions(config: PracticeSessionConfig): MCQQuestion[] {
    let pool = this.getQuestions({
      subjectId: config.subjectId && config.subjectId !== 'all' ? config.subjectId : undefined,
      topicId: config.topicId && config.topicId !== 'all' ? config.topicId : undefined,
      subtopicId: config.subtopicId && config.subtopicId !== 'all' ? config.subtopicId : undefined,
      difficulty: config.difficulty && config.difficulty !== 'all' ? config.difficulty : undefined,
      examType: config.examType && config.examType !== 'all' ? config.examType : undefined,
      bcsYear: config.bcsYear && config.bcsYear !== 'all' ? config.bcsYear : undefined,
      status: 'published',
    });

    if (config.randomize) {
      pool = [...pool].sort(() => Math.random() - 0.5);
    }

    if (config.questionCount !== 'all' && typeof config.questionCount === 'number') {
      pool = pool.slice(0, config.questionCount);
    }

    return pool;
  }

  public createCustomExam(config: {
    titleBn: string;
    questions: MCQQuestion[];
    durationMinutes: number;
    negativeMarking: number;
    randomize?: boolean;
    subjectId?: string;
    topicId?: string;
    subtopicId?: string;
  }): Exam {
    let qList = [...config.questions];
    if (config.randomize) {
      qList = qList.sort(() => Math.random() - 0.5);
    }

    return {
      id: `custom_exam_${Date.now()}`,
      titleBn: config.titleBn || 'কাস্টম প্র্যাকটিস পরীক্ষা',
      category: config.subtopicId ? 'subtopic_test' : config.topicId ? 'topic_test' : 'subject_test',
      subjectId: config.subjectId,
      topicId: config.topicId,
      subtopicId: config.subtopicId,
      durationMinutes: config.durationMinutes || 15,
      totalQuestions: qList.length,
      totalMarks: qList.length,
      passMarks: Math.ceil(qList.length * 0.5),
      negativeMarking: config.negativeMarking ?? 0.25,
      questions: qList,
      tagBn: config.subtopicId ? 'সাবটপিক টেস্ট' : 'কাস্টম প্র্যাকটিস',
    };
  }

  public getRandomQuestions(
    count: number,
    subjectId?: string,
    topicId?: string,
    subtopicId?: string
  ): MCQQuestion[] {
    let pool = this.getQuestions({
      subjectId: subjectId && subjectId !== 'all' ? subjectId : undefined,
      topicId: topicId && topicId !== 'all' ? topicId : undefined,
      subtopicId: subtopicId && subtopicId !== 'all' ? subtopicId : undefined,
      status: 'published',
    });

    if (pool.length === 0) {
      pool = this.questions.filter((q) => q.status === 'published');
    }

    return [...pool].sort(() => Math.random() - 0.5).slice(0, count);
  }

  // ================= REPORT METHODS =================
  public getReports(): QuestionReport[] {
    return [...this.reports];
  }

  public getPendingReportsCount(): number {
    return this.reports.filter((r) => r.status === 'pending').length;
  }

  // ================= UNIVERSAL QUESTION BANK & PURGE MANAGEMENT =================

  /**
   * Safely and completely purges all old/legacy questions from the Question Bank collections
   * CRITICAL GUARANTEE: NEVER touches or deletes Users, Authentication, User Accounts,
   * Profiles, Subjects, Topics, Subtopics, Exam meta, or AI data.
   */
  public purgeLegacyAndOldQuestions(): {
    success: boolean;
    removedCount: number;
    message: string;
    usersIntact: boolean;
    curriculumIntact: boolean;
  } {
    const snap = this.createSnapshot();
    const previousCount = this.questions.length;
    this.questions = [];
    this.attempts = [];
    this.bookmarkedIds.clear();

    this.recomputeHierarchyCounts();

    try {
      localStorage.removeItem(STORAGE_KEYS.QUESTIONS);
      localStorage.removeItem('hasiblearn_questions_v3');
      localStorage.removeItem('hasiblearn_questions_v2');
      localStorage.removeItem('hasiblearn_questions_v1');
      localStorage.removeItem('hasiblearn_db_questions');
      localStorage.removeItem(STORAGE_KEYS.ATTEMPTS);
      localStorage.removeItem(STORAGE_KEYS.BOOKMARKS);
      localStorage.setItem(STORAGE_KEYS.PURGED_FLAG, 'true');
    } catch (e) {
      console.warn('LocalStorage error during questions purge:', e);
    }

    this.saveState();
    safeApiFetch('/api/admin/question-bank/purge', { method: 'POST' })
      .then((res) => {
        if (!res.ok || !res.data?.success) throw new Error('Purge failed');
      })
      .catch(() => {
        this.restoreSnapshot(snap);
      });

    return {
      success: true,
      removedCount: previousCount,
      message: `পূর্বের ${previousCount}টি প্রশ্ন সম্পূর্ণ নিরাপদে মুছে ফেলা হয়েছে। Users, Authentication এবং Curriculum সম্পূর্ণ অক্ষত রয়েছে।`,
      usersIntact: true,
      curriculumIntact: true,
    };
  }

  public async purgeLegacyAndOldQuestionsAsync(): Promise<{
    success: boolean;
    removedCount: number;
    message: string;
    usersIntact: boolean;
    curriculumIntact: boolean;
  }> {
    const snap = this.createSnapshot();
    const previousCount = this.questions.length;
    this.questions = [];
    this.attempts = [];
    this.bookmarkedIds.clear();
    this.recomputeHierarchyCounts();
    this.saveState();
    try {
      const res = await safeApiFetch('/api/admin/question-bank/purge', { method: 'POST' });
      if (!res.ok || !res.data?.success) {
        throw new Error(res.data?.error || 'প্রশ্নব্যাংক খালি করতে ব্যর্থ হয়েছে।');
      }
      try {
        localStorage.setItem(STORAGE_KEYS.PURGED_FLAG, 'true');
      } catch {}
      return {
        success: true,
        removedCount: res.data.removedCount ?? previousCount,
        message: `পূর্বের ${res.data.removedCount ?? previousCount}টি প্রশ্ন সম্পূর্ণ নিরাপদে মুছে ফেলা হয়েছে। Users, Authentication এবং Curriculum সম্পূর্ণ অক্ষত রয়েছে।`,
        usersIntact: true,
        curriculumIntact: true,
      };
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public seedUniversalQuestionBank(): {
    success: boolean;
    seededCount: number;
    message: string;
  } {
    const snap = this.createSnapshot();
    const combinedSeed = [...UNIVERSAL_EXAM_QUESTIONS, ...CURATED_BCS_QUESTIONS];
    const uniqueMap = new Map<string, MCQQuestion>();
    combinedSeed.forEach((q) => {
      const norm = this.normalizeQuestion(q);
      uniqueMap.set(norm.id, norm);
    });

    const seededList = Array.from(uniqueMap.values());
    this.questions = seededList;
    try {
      localStorage.setItem(STORAGE_KEYS.PURGED_FLAG, 'seeded');
    } catch (e) {
      console.warn('LocalStorage error during seed flag:', e);
    }

    this.recomputeHierarchyCounts();
    this.saveState();
    this.upsertQuestionsToBackend(seededList).catch(() => {
      this.restoreSnapshot(snap);
    });

    return {
      success: true,
      seededCount: this.questions.length,
      message: `ইউনিভার্সাল কম্পিটিটিভ এক্সাম প্রশ্নব্যাংকের ${this.questions.length}টি প্রশ্ন সফলভাবে যুক্ত করা হয়েছে।`,
    };
  }

  public async seedUniversalQuestionBankAsync(): Promise<{
    success: boolean;
    seededCount: number;
    message: string;
  }> {
    const snap = this.createSnapshot();
    const combinedSeed = [...UNIVERSAL_EXAM_QUESTIONS, ...CURATED_BCS_QUESTIONS];
    const uniqueMap = new Map<string, MCQQuestion>();
    combinedSeed.forEach((q) => {
      const norm = this.normalizeQuestion(q);
      uniqueMap.set(norm.id, norm);
    });
    const seededList = Array.from(uniqueMap.values());
    this.questions = seededList;
    this.recomputeHierarchyCounts();
    this.saveState();
    try {
      await this.upsertQuestionsToBackend(seededList);
      try {
        localStorage.setItem(STORAGE_KEYS.PURGED_FLAG, 'seeded');
      } catch {}
      return {
        success: true,
        seededCount: this.questions.length,
        message: `ইউনিভার্সাল কম্পিটিটিভ এক্সাম প্রশ্নব্যাংকের ${this.questions.length}টি প্রশ্ন সফলভাবে সার্ভারে যুক্ত করা হয়েছে।`,
      };
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  /**
   * Diagnostic method to inspect database state and verify zero-regression integrity
   */
  public verifyDatabaseIntegrity(): DatabaseIntegrityReport {
    const subjects = hierarchyService.getAllSubjects();
    const topics = hierarchyService.getAllTopics();
    const subtopics = hierarchyService.getAllSubtopics();

    // Check zero-subtopic topics
    const zeroSubtopics = topics.filter(
      (t) => hierarchyService.getSubtopicsByTopicId(t.id).length === 0
    );

    const prevCount = this.questions.filter((q) => q.questionType === 'previous').length;
    const practCount = this.questions.filter((q) => q.questionType === 'practice').length;

    // Check users database
    let registeredUsersCount = 0;
    let authUserEmail: string | undefined;
    try {
      const regDb = localStorage.getItem('hasiblearn_registered_users_db_v2');
      if (regDb) {
        registeredUsersCount = JSON.parse(regDb).length;
      }
      const authUser = localStorage.getItem('hasiblearn_auth_user_v2');
      if (authUser) {
        authUserEmail = JSON.parse(authUser).email;
      }
    } catch (e) {
      console.warn('LocalStorage error reading users info:', e);
    }

    const totalTarget = subtopics.length * 1000;
    const totalRemaining = Math.max(0, totalTarget - this.questions.length);
    const completionPercentage = totalTarget > 0 
      ? Math.round((this.questions.length / totalTarget) * 10000) / 100 
      : 0;

    let status: DatabaseIntegrityReport['status'] = 'healthy';
    if (this.questions.length === 0) {
      status = 'clean_purged';
    } else if (this.questions.length > 0) {
      status = 'populated_universal';
    }

    return {
      questionsCount: this.questions.length,
      previousQuestionsCount: prevCount,
      practiceQuestionsCount: practCount,
      registeredUsersCount,
      authenticatedUserEmail: authUserEmail,
      subjectsCount: subjects.length,
      topicsCount: topics.length,
      subtopicsCount: subtopics.length,
      zeroSubtopicTopicsCount: zeroSubtopics.length,
      totalTarget,
      totalRemaining,
      completionPercentage,
      status,
      message: `Database Status: ${status} | Questions: ${this.questions.length} (Previous: ${prevCount}, Practice: ${practCount}) | Users: ${registeredUsersCount} | Subtopics: ${subtopics.length}/28 (No Left Behind)`,
    };
  }

  /**
   * Question Coverage Dashboard Data
   * Calculates Total Target (Subtopics × 1,000), Total Added, Total Remaining, and Completion %
   */
  public getCoverageDashboardData(): CoverageDashboardData {
    const subjects = hierarchyService.getAllSubjects();
    const topics = hierarchyService.getAllTopics();
    const subtopics = hierarchyService.getAllSubtopics();

    // Map subtopic questions count, previous count, and practice count
    const countMap = new Map<string, number>();
    const previousCountMap = new Map<string, number>();
    const practiceCountMap = new Map<string, number>();

    this.questions.forEach((q) => {
      if (q.status === 'published') {
        const uniqueSubs = Array.from(new Set([q.subtopicId, ...(q.subtopicIds || [])].filter(Boolean)));
        uniqueSubs.forEach((stId) => {
          countMap.set(stId, (countMap.get(stId) || 0) + 1);
          if (q.questionType === 'practice' || q.questionTypes?.includes('practice')) {
            practiceCountMap.set(stId, (practiceCountMap.get(stId) || 0) + 1);
          }
          if (q.questionType !== 'practice' || q.questionTypes?.includes('previous')) {
            previousCountMap.set(stId, (previousCountMap.get(stId) || 0) + 1);
          }
        });
      }
    });

    const subtopicsList: SubtopicCoverageItem[] = subtopics.map((st) => {
      const parentTopic = hierarchyService.getTopicById(st.topicId);
      const parentSubject = hierarchyService.getSubjectById(st.subjectId);
      const added = countMap.get(st.id) || 0;
      const previousCount = previousCountMap.get(st.id) || 0;
      const practiceCount = practiceCountMap.get(st.id) || 0;
      const target = 1000;
      const remaining = Math.max(0, target - added);
      const percentage = Math.round((added / target) * 10000) / 100;
      const status: 'empty' | 'in_progress' | 'target_achieved' = 
        added === 0 ? 'empty' : (added >= target ? 'target_achieved' : 'in_progress');

      return {
        subtopicId: st.id,
        subtopicNameBn: st.nameBn,
        chapterId: st.topicId,
        chapterNameBn: parentTopic?.nameBn || 'অধ্যায়',
        subjectId: st.subjectId,
        subjectNameBn: parentSubject?.nameBn || 'বিষয়',
        target,
        added,
        remaining,
        percentage,
        previousCount,
        practiceCount,
        status,
        isCompleted: added >= target,
      };
    });

    const subjectsBreakdown: SubjectCoverageItem[] = subjects.map((sub) => {
      const subjectSubtopics = subtopics.filter((st) => st.subjectId === sub.id);
      const target = subjectSubtopics.length * 1000;
      const added = subjectSubtopics.reduce((acc, st) => acc + (countMap.get(st.id) || 0), 0);
      const remaining = Math.max(0, target - added);
      const percentage = target > 0 ? Math.round((added / target) * 10000) / 100 : 0;

      return {
        subjectId: sub.id,
        subjectNameBn: sub.nameBn,
        totalSubtopics: subjectSubtopics.length,
        target,
        added,
        remaining,
        percentage,
      };
    });

    const totalTarget = subtopics.length * 1000;
    const totalAdded = this.questions.filter((q) => q.status === 'published').length;
    const totalRemaining = Math.max(0, totalTarget - totalAdded);
    const overallPercentage = totalTarget > 0 ? Math.round((totalAdded / totalTarget) * 10000) / 100 : 0;

    return {
      totalSubjects: subjects.length,
      totalChapters: topics.length,
      totalSubtopics: subtopics.length,
      totalTarget,
      totalAdded,
      totalRemaining,
      overallPercentage,
      subjectsBreakdown,
      subtopicsList,
    };
  }
}

export const questionBankService = new QuestionBankService();
