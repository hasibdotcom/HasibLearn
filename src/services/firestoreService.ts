import {
  MCQQuestion,
  QuestionReport,
  BookmarkDoc,
  QuestionAttemptDoc,
  Subject,
  Topic,
  Subtopic,
  QuestionFilter,
  EducationLevel,
  SyllabusProgram,
  SyllabusGroup,
  Chapter,
  UserTopicProgress,
} from '../types';
import { isFirebaseConfigured, db, firebaseProjectId } from './firebase';
import {
  SEED_EDUCATION_LEVELS,
  SEED_SYLLABUS_PROGRAMS,
  SEED_SYLLABUS_GROUPS,
  SEED_SUBJECTS,
  SEED_CHAPTERS,
  SEED_TOPICS,
  SEED_SUBTOPICS,
} from '../data/syllabusFirestoreData';

/**
 * FIRESTORE SERVICE REPOSITORY
 *
 * Implements the standard Firestore architecture for HasibLearn:
 * - subjects
 * - topics
 * - subtopics
 * - questions
 * - questionReports
 * - bookmarks
 * - questionAttempts
 *
 * Handles dynamic querying, indexed searches, and persistent cloud-ready caching.
 */

const STORAGE_PREFIX = 'hasiblearn_firestore_';

export interface FirestoreConfigState {
  isConnectedToLiveFirebase: boolean;
  firestoreRegion?: string;
  projectId?: string;
  authEnabled: boolean;
}

class FirestoreService {
  private configState: FirestoreConfigState = {
    isConnectedToLiveFirebase: false,
    firestoreRegion: 'asia-southeast1',
    projectId: firebaseProjectId || 'hasiblearnbd',
    authEnabled: true,
  };

  private listeners: (() => void)[] = [];

  constructor() {
    this.checkFirebaseStatus();
  }

  private checkFirebaseStatus() {
    this.configState.isConnectedToLiveFirebase = isFirebaseConfigured && Boolean(db);
    this.configState.projectId = firebaseProjectId || 'hasiblearnbd';
  }

  public getFirebaseStatus(): FirestoreConfigState {
    return { ...this.configState };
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
        console.error('Firestore listener error:', err);
      }
    });
  }

  // Storage helper
  private getItem<T>(collection: string, fallback: T): T {
    try {
      const data = localStorage.getItem(`${STORAGE_PREFIX}${collection}`);
      return data ? JSON.parse(data) : fallback;
    } catch {
      return fallback;
    }
  }

  private setItem<T>(collection: string, data: T): void {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${collection}`, JSON.stringify(data));
      this.notify();
    } catch (e) {
      console.warn(`Failed to write to firestore collection ${collection}:`, e);
    }
  }

  // ===================== QUESTIONS REPOSITORY =====================

  public async getQuestions(filter?: QuestionFilter): Promise<MCQQuestion[]> {
    const questions = this.getItem<MCQQuestion[]>('questions', []);
    if (!filter) return questions;

    return questions.filter((q) => {
      // 1. Status check
      const qStatus = q.status || 'published';
      if (filter.status && filter.status !== 'all' && qStatus !== filter.status) {
        return false;
      }

      // 2. Subject filter
      if (
        filter.subjectId &&
        filter.subjectId !== 'all' &&
        q.subjectId !== filter.subjectId &&
        !q.subjectIds?.includes(filter.subjectId)
      ) {
        return false;
      }

      // 3. Topic filter
      if (
        filter.topicId &&
        filter.topicId !== 'all' &&
        q.topicId !== filter.topicId &&
        q.chapterId !== filter.topicId &&
        !q.topicIds?.includes(filter.topicId)
      ) {
        return false;
      }

      // 4. Subtopic filter
      if (
        filter.subtopicId &&
        filter.subtopicId !== 'all' &&
        q.subtopicId !== filter.subtopicId &&
        !q.subtopicIds?.includes(filter.subtopicId)
      ) {
        return false;
      }

      // 4b. Question type filter
      if (
        filter.questionType &&
        filter.questionType !== 'all' &&
        q.questionType !== filter.questionType &&
        !q.questionTypes?.includes(filter.questionType)
      ) {
        return false;
      }

      // 5. Difficulty filter
      if (filter.difficulty && filter.difficulty !== 'all' && q.difficulty !== filter.difficulty) {
        return false;
      }

      // 6. Exam / Category filter
      if (filter.examCategory && filter.examCategory !== 'all') {
        const catLow = filter.examCategory.toLowerCase();
        const catPool = [
          q.examCategory || '',
          q.examType || '',
          q.examName || '',
          q.source || '',
          ...(q.examCategories || []),
          ...(q.examNames || []),
          ...(q.examTypes || []),
          ...(q.tags || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!catPool.includes(catLow)) return false;
      }

      // 6b. Exam Type filter
      if (filter.examType && filter.examType !== 'all') {
        const typeLow = filter.examType.toLowerCase();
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
        if (!typePool.includes(typeLow)) return false;
      }

      // 6c. BCS Year filter
      if (filter.bcsYear && filter.bcsYear !== 'all') {
        const bcsPool = [
          q.bcsYear || '',
          q.previousExamTag || '',
          q.source || '',
          ...(q.bcsYears || []),
          ...(q.examYears || []),
          ...(q.tags || []),
        ].join(' ');
        if (!bcsPool.includes(filter.bcsYear)) return false;
      }

      // 7. Year filter
      if (filter.year && filter.year !== 'all') {
        const yrPool = [
          q.year || '',
          q.examYear || '',
          q.bcsYear || '',
          q.previousExamTag || '',
          q.source || '',
          ...(q.examYears || []),
          ...(q.bcsYears || []),
          ...(q.tags || []),
        ].join(' ');
        if (!yrPool.includes(filter.year)) return false;
      }

      // 8. Search query
      if (filter.search && filter.search.trim()) {
        const term = filter.search.toLowerCase().trim();
        const text = (q.questionText || q.questionBn || '').toLowerCase();
        const optionsStr = (q.options || q.optionsBn || []).join(' ').toLowerCase();
        const exp = (q.explanation || q.explanationBn || '').toLowerCase();
        const src = (q.source || q.previousExamTag || '').toLowerCase();
        const tags = [...(q.tags || []), ...(q.examCategories || []), ...(q.bcsYears || []), ...(q.examYears || [])]
          .join(' ')
          .toLowerCase();

        if (
          !text.includes(term) &&
          !optionsStr.includes(term) &&
          !exp.includes(term) &&
          !src.includes(term) &&
          !tags.includes(term)
        ) {
          return false;
        }
      }

      return true;
    });
  }

  public async getQuestionById(id: string): Promise<MCQQuestion | undefined> {
    const questions = this.getItem<MCQQuestion[]>('questions', []);
    return questions.find((q) => q.id === id);
  }

  public async addQuestion(question: MCQQuestion): Promise<MCQQuestion> {
    const questions = this.getItem<MCQQuestion[]>('questions', []);
    const exists = questions.some((q) => q.id === question.id);
    if (exists) {
      return this.updateQuestion(question.id, question);
    }
    const updated = [question, ...questions];
    this.setItem('questions', updated);
    return question;
  }

  public async addQuestionsBatch(newQuestions: MCQQuestion[]): Promise<void> {
    const questions = this.getItem<MCQQuestion[]>('questions', []);
    const existingIds = new Set(questions.map((q) => q.id));
    const toAdd = newQuestions.filter((q) => !existingIds.has(q.id));
    this.setItem('questions', [...toAdd, ...questions]);
  }

  public async syncAllQuestions(questions: MCQQuestion[]): Promise<void> {
    this.setItem('questions', questions);
  }

  public async updateQuestion(id: string, updates: Partial<MCQQuestion>): Promise<MCQQuestion> {
    const questions = this.getItem<MCQQuestion[]>('questions', []);
    const idx = questions.findIndex((q) => q.id === id);
    if (idx === -1) {
      throw new Error(`Question with id ${id} not found`);
    }
    const updatedDoc: MCQQuestion = {
      ...questions[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    questions[idx] = updatedDoc;
    this.setItem('questions', questions);
    return updatedDoc;
  }

  public async deleteQuestion(id: string): Promise<boolean> {
    const questions = this.getItem<MCQQuestion[]>('questions', []);
    const initialLen = questions.length;
    const filtered = questions.filter((q) => q.id !== id);
    if (filtered.length < initialLen) {
      this.setItem('questions', filtered);
      return true;
    }
    return false;
  }

  // ===================== BOOKMARKS REPOSITORY =====================

  public async getBookmarks(userId: string): Promise<BookmarkDoc[]> {
    const all = this.getItem<BookmarkDoc[]>('bookmarks', []);
    return all.filter((b) => b.userId === userId);
  }

  public async isBookmarked(userId: string, questionId: string): Promise<boolean> {
    const all = this.getItem<BookmarkDoc[]>('bookmarks', []);
    return all.some((b) => b.userId === userId && b.questionId === questionId);
  }

  public async toggleBookmark(userId: string, question: MCQQuestion): Promise<boolean> {
    const all = this.getItem<BookmarkDoc[]>('bookmarks', []);
    const existingIndex = all.findIndex((b) => b.userId === userId && b.questionId === question.id);

    if (existingIndex >= 0) {
      // Remove bookmark
      all.splice(existingIndex, 1);
      this.setItem('bookmarks', all);
      return false;
    } else {
      // Add bookmark
      const newBookmark: BookmarkDoc = {
        id: `bm_${userId}_${question.id}`,
        userId,
        questionId: question.id,
        subjectId: question.subjectId,
        topicId: question.topicId,
        subtopicId: question.subtopicId,
        createdAt: new Date().toISOString(),
      };
      all.unshift(newBookmark);
      this.setItem('bookmarks', all);
      return true;
    }
  }

  // ===================== QUESTION ATTEMPTS / HISTORY =====================

  public async recordAttempt(attempt: Omit<QuestionAttemptDoc, 'id' | 'attemptedAt'>): Promise<QuestionAttemptDoc> {
    const all = this.getItem<QuestionAttemptDoc[]>('questionAttempts', []);
    const newDoc: QuestionAttemptDoc = {
      ...attempt,
      id: `att_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      attemptedAt: new Date().toISOString(),
    };
    all.unshift(newDoc);
    this.setItem('questionAttempts', all);
    return newDoc;
  }

  public async getUserAttempts(userId: string): Promise<QuestionAttemptDoc[]> {
    const all = this.getItem<QuestionAttemptDoc[]>('questionAttempts', []);
    return all.filter((a) => a.userId === userId);
  }

  public async getUserAttemptForQuestion(userId: string, questionId: string): Promise<QuestionAttemptDoc | undefined> {
    const all = this.getItem<QuestionAttemptDoc[]>('questionAttempts', []);
    return all.find((a) => a.userId === userId && a.questionId === questionId);
  }

  // ===================== REPORTS REPOSITORY =====================

  public async submitReport(report: Omit<QuestionReport, 'id' | 'reportedAt' | 'status'>): Promise<QuestionReport> {
    const all = this.getItem<QuestionReport[]>('questionReports', []);
    const newDoc: QuestionReport = {
      ...report,
      id: `rep_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      reportedAt: 'আজ',
      status: 'pending',
    };
    all.unshift(newDoc);
    this.setItem('questionReports', all);
    return newDoc;
  }

  public async getReports(): Promise<QuestionReport[]> {
    return this.getItem<QuestionReport[]>('questionReports', []);
  }

  public async updateReportStatus(
    id: string,
    status: 'pending' | 'resolved' | 'dismissed',
    adminNotes?: string
  ): Promise<boolean> {
    const all = this.getItem<QuestionReport[]>('questionReports', []);
    const idx = all.findIndex((r) => r.id === id);
    if (idx !== -1) {
      all[idx] = {
        ...all[idx],
        status,
        adminNotes: adminNotes || all[idx].adminNotes,
        resolvedAt: status !== 'pending' ? new Date().toISOString() : undefined,
      };
      this.setItem('questionReports', all);
      return true;
    }
    return false;
  }

  // ===================== EXAMS & RESULTS REPOSITORY =====================

  public async getExams(): Promise<any[]> {
    return this.getItem<any[]>('exams', []);
  }

  public async saveExam(exam: any): Promise<void> {
    const all = this.getItem<any[]>('exams', []);
    const idx = all.findIndex((e) => e.id === exam.id);
    if (idx !== -1) {
      all[idx] = exam;
    } else {
      all.unshift(exam);
    }
    this.setItem('exams', all);
  }

  public async saveExamResult(result: any): Promise<void> {
    const all = this.getItem<any[]>('examResults', []);
    all.unshift(result);
    this.setItem('examResults', all);
  }

  public async getExamResults(userId?: string): Promise<any[]> {
    const all = this.getItem<any[]>('examResults', []);
    if (!userId) return all;
    return all.filter((r) => r.userId === userId);
  }

  // ===================== SYLLABUS ARCHITECTURE REPOSITORY =====================

  // 1. Education Levels
  public async getEducationLevels(): Promise<EducationLevel[]> {
    const levels = this.getItem<EducationLevel[]>('educationLevels', SEED_EDUCATION_LEVELS);
    return levels.filter((l) => l.isActive !== false).sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  public async saveEducationLevel(level: EducationLevel): Promise<void> {
    const levels = this.getItem<EducationLevel[]>('educationLevels', SEED_EDUCATION_LEVELS);
    const idx = levels.findIndex((l) => l.id === level.id);
    if (idx !== -1) {
      levels[idx] = { ...level, updatedAt: new Date().toISOString() };
    } else {
      levels.push({ ...level, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    }
    this.setItem('educationLevels', levels);
  }

  // 2. Syllabus Programs (Classes / Exams)
  public async getSyllabusPrograms(educationLevelId?: string): Promise<SyllabusProgram[]> {
    const programs = this.getItem<SyllabusProgram[]>('syllabusPrograms', SEED_SYLLABUS_PROGRAMS);
    let filtered = programs.filter((p) => p.isActive !== false);
    if (educationLevelId) {
      filtered = filtered.filter((p) => p.educationLevelId === educationLevelId);
    }
    return filtered.sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  public async saveSyllabusProgram(program: SyllabusProgram): Promise<void> {
    const programs = this.getItem<SyllabusProgram[]>('syllabusPrograms', SEED_SYLLABUS_PROGRAMS);
    const idx = programs.findIndex((p) => p.id === program.id);
    if (idx !== -1) {
      programs[idx] = { ...program, updatedAt: new Date().toISOString() };
    } else {
      programs.push({ ...program, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    }
    this.setItem('syllabusPrograms', programs);
  }

  // 3. Syllabus Groups (Streams / Departments / Stages)
  public async getSyllabusGroups(programId?: string): Promise<SyllabusGroup[]> {
    const groups = this.getItem<SyllabusGroup[]>('syllabusGroups', SEED_SYLLABUS_GROUPS);
    let filtered = groups.filter((g) => g.isActive !== false);
    if (programId) {
      filtered = filtered.filter((g) => g.programId === programId);
    }
    return filtered.sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  public async saveSyllabusGroup(group: SyllabusGroup): Promise<void> {
    const groups = this.getItem<SyllabusGroup[]>('syllabusGroups', SEED_SYLLABUS_GROUPS);
    const idx = groups.findIndex((g) => g.id === group.id);
    if (idx !== -1) {
      groups[idx] = { ...group, updatedAt: new Date().toISOString() };
    } else {
      groups.push({ ...group, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    }
    this.setItem('syllabusGroups', groups);
  }

  // 4. Subjects
  public async getSubjects(programId?: string, groupId?: string): Promise<Subject[]> {
    const subjects = this.getItem<Subject[]>('subjects', SEED_SUBJECTS);
    let filtered = subjects.filter((s) => s.isActive !== false && s.isEnabled !== false);
    if (programId) {
      filtered = filtered.filter((s) => !s.programId || s.programId === programId);
    }
    if (groupId) {
      filtered = filtered.filter((s) => !s.groupId || s.groupId === groupId);
    }
    return filtered.sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  public async saveSubject(subject: Subject): Promise<void> {
    const subjects = this.getItem<Subject[]>('subjects', SEED_SUBJECTS);
    const idx = subjects.findIndex((s) => s.id === subject.id);
    if (idx !== -1) {
      subjects[idx] = { ...subject, updatedAt: new Date().toISOString() };
    } else {
      subjects.push({ ...subject, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    }
    this.setItem('subjects', subjects);
  }

  // 5. Chapters
  public async getChapters(subjectId?: string): Promise<Chapter[]> {
    const chapters = this.getItem<Chapter[]>('chapters', SEED_CHAPTERS);
    let filtered = chapters.filter((c) => c.isActive !== false);
    if (subjectId) {
      filtered = filtered.filter((c) => c.subjectId === subjectId);
    }
    return filtered.sort((a, b) => (a.chapterNumber || a.order || 0) - (b.chapterNumber || b.order || 0));
  }

  public async saveChapter(chapter: Chapter): Promise<void> {
    const chapters = this.getItem<Chapter[]>('chapters', SEED_CHAPTERS);
    const idx = chapters.findIndex((c) => c.id === chapter.id);
    if (idx !== -1) {
      chapters[idx] = { ...chapter, updatedAt: new Date().toISOString() };
    } else {
      chapters.push({ ...chapter, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    }
    this.setItem('chapters', chapters);
  }

  // 6. Topics
  public async getTopics(chapterId?: string, subjectId?: string): Promise<Topic[]> {
    const topics = this.getItem<Topic[]>('topics', SEED_TOPICS);
    let filtered = topics.filter((t) => t.isActive !== false && t.isEnabled !== false);
    if (chapterId) {
      filtered = filtered.filter((t) => t.chapterId === chapterId);
    }
    if (subjectId) {
      filtered = filtered.filter((t) => t.subjectId === subjectId);
    }
    return filtered.sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  public async saveTopic(topic: Topic): Promise<void> {
    const topics = this.getItem<Topic[]>('topics', SEED_TOPICS);
    const idx = topics.findIndex((t) => t.id === topic.id);
    if (idx !== -1) {
      topics[idx] = { ...topic, updatedAt: new Date().toISOString() };
    } else {
      topics.push({ ...topic, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    }
    this.setItem('topics', topics);
  }

  // 7. Subtopics
  public async getSubtopics(topicId?: string): Promise<Subtopic[]> {
    const subtopics = this.getItem<Subtopic[]>('subtopics', SEED_SUBTOPICS);
    let filtered = subtopics.filter((s) => s.isActive !== false && s.isEnabled !== false);
    if (topicId) {
      filtered = filtered.filter((s) => s.topicId === topicId);
    }
    return filtered.sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  public async saveSubtopic(subtopic: Subtopic): Promise<void> {
    const subtopics = this.getItem<Subtopic[]>('subtopics', SEED_SUBTOPICS);
    const idx = subtopics.findIndex((s) => s.id === subtopic.id);
    if (idx !== -1) {
      subtopics[idx] = { ...subtopic, updatedAt: new Date().toISOString() };
    } else {
      subtopics.push({ ...subtopic, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    }
    this.setItem('subtopics', subtopics);
  }

  // 8. User Topic Progress Tracking
  public async getUserTopicProgressList(userId: string): Promise<UserTopicProgress[]> {
    const all = this.getItem<UserTopicProgress[]>('userProgress', []);
    return all.filter((p) => p.userId === userId);
  }

  public async saveUserTopicProgress(progress: UserTopicProgress): Promise<void> {
    const all = this.getItem<UserTopicProgress[]>('userProgress', []);
    const idx = all.findIndex((p) => p.id === progress.id || (p.userId === progress.userId && p.topicId === progress.topicId));
    if (idx !== -1) {
      all[idx] = { ...all[idx], ...progress, lastAccessedAt: new Date().toISOString() };
    } else {
      all.push({ ...progress, lastAccessedAt: new Date().toISOString() });
    }
    this.setItem('userProgress', all);
  }
}

export const firestoreService = new FirestoreService();
