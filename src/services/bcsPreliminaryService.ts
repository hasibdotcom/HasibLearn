import { Exam, MCQQuestion } from '../types';
import { FormatQuestionItem } from '../types/universalFormat';
import { safeApiFetch } from './apiConfig';
import { authService } from './authService';

export interface BcsModelTestAttempt {
  id: string;
  attemptId: string;
  attemptNumber: number;
  testId: string;
  examId: string;
  examTitleBn: string;
  examDate?: string;
  userId: string;
  userName?: string;
  studentRollNumber?: string;
  startedAt: string;
  createdAt: string;
  submittedAt: string;
  totalQuestions: number;
  answeredCount: number;
  totalMarks: number;
  marksPerQuestion: number;
  negativeMark: number;
  passingMarks: number;
  passMarks: number;
  correctAnswersCount: number;
  incorrectAnswersCount: number;
  skippedCount: number;
  grossScore: number;
  score: number;
  negativeDeductions: number;
  scorePercentage: number;
  accuracyPercentage: number;
  answerAccuracyPercentage?: number;
  wrongPercentage: number;
  isPassed: boolean;
  durationMinutes: number;
  timeSpentSeconds: number;
  timeTakenSeconds?: number;
  answers: Record<string, number>;
  questions: MCQQuestion[];
  weakTopicsBn?: string[];
  topicBreakdown?: Record<string, { total: number; correct: number; percentage: number; topicNameBn: string }>;
  difficultyBreakdown?: Record<string, { total: number; correct: number; percentage: number }>;
  status?: 'submitted' | 'in_progress' | 'graded';
  serverValidated?: boolean;
  allowMultipleAttempts?: boolean;
}

import { toBengaliDigits } from '../utils/bengali';
export { toBengaliDigits };

export function formatTodayDashDate(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yy = String(now.getFullYear()).slice(-2);
  return `${dd}-${mm}-${yy}`;
}

export function convertFormatQuestionsToMcq(
  items: FormatQuestionItem[],
  subjectNameBn = 'বিসিএস প্রিলিমিনারি'
): MCQQuestion[] {
  return items
    .filter((q) => q && !q.isDeleted)
    .map((q, idx) => {
      const rawOpts = Array.isArray(q.optionsBn) && q.optionsBn.length > 0 ? q.optionsBn : ['ক', 'খ', 'গ', 'ঘ'];
      const options: [string, string, string, string] = [
        rawOpts[0] || 'ক',
        rawOpts[1] || 'খ',
        rawOpts[2] || 'গ',
        rawOpts[3] || 'ঘ',
      ];
      let correctIdx = typeof q.correctIndex === 'number' ? q.correctIndex : -1;
      if (correctIdx < 0 || correctIdx >= options.length) {
        const matched = options.findIndex((o) => o === q.correctAnswerBn);
        correctIdx = matched >= 0 ? matched : 0;
      }
      const difficultyMap: Record<string, 'সহজ' | 'মাঝারি' | 'কঠিন'> = {
        easy: 'সহজ',
        medium: 'মাঝারি',
        hard: 'কঠিন',
      };
      return {
        id: q.id,
        subjectId: q.formatId || 'bcs_preli',
        topicId: (Array.isArray(q.tags) && q.tags[0]) || 'bcs_general',
        questionText: q.questionBn,
        questionBn: q.questionBn,
        options,
        optionsBn: options,
        correctAnswer: correctIdx,
        correctOptionIndex: correctIdx,
        explanation: q.explanationBn || '',
        explanationBn: q.explanationBn || '',
        topicNameBn: (Array.isArray(q.tags) && q.tags[0]) || subjectNameBn,
        chapterNameBn: subjectNameBn,
        difficulty: difficultyMap[q.difficulty || 'medium'] || 'মাঝারি',
        ...(q.imageUrl ? { imageUrl: q.imageUrl, questionImage: q.imageUrl } : {}),
        order: q.order || idx + 1,
      };
    });
}

class BcsPreliminaryService {
  private getProgressStorageKey(uid: string) {
    return `hasiblearn_bcs_read_progress_${uid}`;
  }

  private getAttemptsStorageKey(uid: string) {
    return `hasiblearn_bcs_model_attempts_${uid}`;
  }

  private getActiveUid(): string {
    const user = authService.getCurrentUserSync();
    return user?.uid || user?.id || 'guest';
  }

  public getCachedReadingProgress(): Record<string, string[]> {
    try {
      const uid = this.getActiveUid();
      const raw = localStorage.getItem(this.getProgressStorageKey(uid));
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  public async fetchReadingProgress(): Promise<Record<string, string[]>> {
    const uid = this.getActiveUid();
    try {
      const res = await safeApiFetch('/api/bcs/progress', { timeoutMs: 4000 });
      if (res.ok && res.data?.readByFormat) {
        localStorage.setItem(this.getProgressStorageKey(uid), JSON.stringify(res.data.readByFormat));
        return res.data.readByFormat;
      }
    } catch {}
    return this.getCachedReadingProgress();
  }

  public async toggleQuestionRead(
    formatId: string,
    questionId: string,
    read: boolean,
    skipStudySync = false
  ): Promise<Record<string, string[]>> {
    const uid = this.getActiveUid();
    const current = this.getCachedReadingProgress();
    const list = Array.isArray(current[formatId]) ? [...current[formatId]] : [];
    if (read) {
      if (!list.includes(questionId)) list.push(questionId);
    } else {
      const idx = list.indexOf(questionId);
      if (idx !== -1) list.splice(idx, 1);
    }
    const optimistic = { ...current, [formatId]: list };
    try {
      localStorage.setItem(this.getProgressStorageKey(uid), JSON.stringify(optimistic));
    } catch {}

    if (!skipStudySync && list.length > 0 && typeof window !== 'undefined') {
      try {
        window.dispatchEvent(
          new CustomEvent('hasiblearn:bcs-progress-sync', {
            detail: { formatId, count: list.length },
          })
        );
      } catch {}
    }

    try {
      const res = await safeApiFetch('/api/bcs/progress/mark-read', {
        method: 'POST',
        body: JSON.stringify({ formatId, questionId, read }),
        timeoutMs: 4000,
      });
      if (res.ok && res.data?.readByFormat) {
        localStorage.setItem(this.getProgressStorageKey(uid), JSON.stringify(res.data.readByFormat));
        return res.data.readByFormat;
      }
    } catch {}
    return optimistic;
  }

  public async clearFormatReadProgress(formatId: string): Promise<Record<string, string[]>> {
    const uid = this.getActiveUid();
    const current = this.getCachedReadingProgress();
    const optimistic = { ...current, [formatId]: [] };
    try {
      localStorage.setItem(this.getProgressStorageKey(uid), JSON.stringify(optimistic));
    } catch {}

    try {
      const res = await safeApiFetch('/api/bcs/progress/mark-read', {
        method: 'POST',
        body: JSON.stringify({ formatId, clearFormat: true }),
        timeoutMs: 4000,
      });
      if (res.ok && res.data?.readByFormat) {
        localStorage.setItem(this.getProgressStorageKey(uid), JSON.stringify(res.data.readByFormat));
        return res.data.readByFormat;
      }
    } catch {}
    return optimistic;
  }

  public getCachedAttempts(): BcsModelTestAttempt[] {
    try {
      const uid = this.getActiveUid();
      const raw = localStorage.getItem(this.getAttemptsStorageKey(uid));
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  public async fetchModelTestAttempts(): Promise<BcsModelTestAttempt[]> {
    const uid = this.getActiveUid();
    try {
      const res = await safeApiFetch('/api/bcs/model-tests/attempts', { timeoutMs: 5000 });
      if (res.ok && Array.isArray(res.data?.attempts)) {
        localStorage.setItem(this.getAttemptsStorageKey(uid), JSON.stringify(res.data.attempts));
        return res.data.attempts;
      }
    } catch {}
    return this.getCachedAttempts();
  }

  public async startModelTestAttempt(params: {
    testId: string;
    titleBn: string;
    totalQuestions: number;
    durationMinutes: number;
    negativeMarking: number;
  }): Promise<{ attemptId: string; startedAt: string; expiresAt: string; durationMinutes: number }> {
    const user = authService.getCurrentUserSync();
    const cleanRoll = (user?.rollNumber || '').trim().toUpperCase();
    const isAdminUser = authService.isVerifiedAdmin(user);
    if (!isAdminUser && (!cleanRoll || !/^HL-[A-Z0-9-]+$/i.test(cleanRoll) || cleanRoll === 'HL-STUDENT')) {
      throw new Error('পরীক্ষায় অংশগ্রহণের জন্য আপনার স্থায়ী রোল নম্বর (HL-...) সহ লগইন থাকা বাধ্যতামূলক।');
    }

    const res = await safeApiFetch('/api/bcs/model-tests/start', {
      method: 'POST',
      body: JSON.stringify(params),
      timeoutMs: 5000,
    });
    if (res.ok && res.data?.attemptId) {
      return {
        attemptId: res.data.attemptId,
        startedAt: res.data.startedAt,
        expiresAt: res.data.expiresAt,
        durationMinutes: res.data.durationMinutes || params.durationMinutes,
      };
    }

    if (res.status >= 400 && res.status < 500 && !res.data?.isTimeout) {
      throw new Error(
        res.data?.error || 'পরীক্ষায় অংশগ্রহণের জন্য স্থায়ী রোল নম্বর (HL-...) সহ লগইন থাকা বাধ্যতামূলক।'
      );
    }

    const nowMs = Date.now();
    return {
      attemptId: `bcs_att_${nowMs}_${Math.random().toString(36).slice(2, 8)}`,
      startedAt: new Date(nowMs).toISOString(),
      expiresAt: new Date(nowMs + params.durationMinutes * 60 * 1000).toISOString(),
      durationMinutes: params.durationMinutes,
    };
  }

  public async submitModelTestAttempt(params: {
    attemptId: string;
    testId: string;
    titleBn: string;
    examDate: string;
    answers: Record<string, number>;
    questions: MCQQuestion[];
    negativeMarking: number;
    marksPerQuestion?: number;
    durationMinutes: number;
    timeSpentSeconds: number;
  }): Promise<BcsModelTestAttempt> {
    const uid = this.getActiveUid();
    const user = authService.getCurrentUserSync();
    const cleanRoll = (user?.rollNumber || '').trim().toUpperCase();
    const isAdminUser = authService.isVerifiedAdmin(user);
    if (!isAdminUser && (!cleanRoll || !/^HL-[A-Z0-9-]+$/i.test(cleanRoll) || cleanRoll === 'HL-STUDENT')) {
      throw new Error('পরীক্ষা জমা দেওয়ার জন্য আপনার স্থায়ী রোল নম্বর (HL-...) থাকা বাধ্যতামূলক।');
    }

    const res = await safeApiFetch('/api/bcs/model-tests/submit', {
      method: 'POST',
      body: JSON.stringify(params),
      timeoutMs: 6000,
    });
    if (res.ok && (res.data?.submission || res.data?.attempt)) {
      const sub: BcsModelTestAttempt = res.data.submission || res.data.attempt;
      const cached = this.getCachedAttempts().filter((a) => a.attemptId !== sub.attemptId);
      const next = [sub, ...cached];
      localStorage.setItem(this.getAttemptsStorageKey(uid), JSON.stringify(next));
      return sub;
    }
    if (res.status >= 400 && res.status < 500 && !res.data?.isTimeout) {
      throw new Error(res.data?.error || 'সার্ভার কর্তৃক পরীক্ষা জমা নেওয়া সম্ভব হয়নি।');
    }

    // Local fallback calculation when offline
    const marksPerQ = Math.max(0.5, params.marksPerQuestion || 1);
    const negMark = Math.max(0, params.negativeMarking ?? 0.25);
    let correctCount = 0;
    let incorrectCount = 0;
    let skippedCount = 0;

    params.questions.forEach((q) => {
      const chosen = params.answers[q.id];
      const correctIdx = q.correctAnswer ?? q.correctOptionIndex ?? 0;
      if (chosen === undefined || chosen === null || chosen === -1) {
        skippedCount += 1;
      } else if (Number(chosen) === Number(correctIdx)) {
        correctCount += 1;
      } else {
        incorrectCount += 1;
      }
    });

    const grossScore = +(correctCount * marksPerQ).toFixed(2);
    const negativeDeductions = +(incorrectCount * negMark).toFixed(2);
    const netScore = Math.max(0, +(grossScore - negativeDeductions).toFixed(2));
    const totalMarks = +(params.questions.length * marksPerQ).toFixed(2);
    const answeredCount = correctCount + incorrectCount;
    const scorePercentage = totalMarks > 0 ? +((netScore / totalMarks) * 100).toFixed(1) : 0;
    const answerAccuracyPercentage = answeredCount > 0 ? +((correctCount / answeredCount) * 100).toFixed(1) : 0;
    const wrongPercentage = params.questions.length > 0 ? +((incorrectCount / params.questions.length) * 100).toFixed(1) : 0;
    const prevCount = this.getCachedAttempts().filter((a) => a.testId === params.testId).length;

    const fallbackAttempt: BcsModelTestAttempt = {
      id: params.attemptId,
      attemptId: params.attemptId,
      attemptNumber: prevCount + 1,
      testId: params.testId,
      examId: params.testId,
      examTitleBn: params.titleBn,
      examDate: params.examDate,
      userId: uid,
      userName: user?.name || 'শিক্ষার্থী',
      studentRollNumber: cleanRoll || 'HL-000001',
      startedAt: new Date(Date.now() - params.timeSpentSeconds * 1000).toISOString(),
      createdAt: new Date().toISOString(),
      submittedAt: new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' }) + ', আজ',
      totalQuestions: params.questions.length,
      answeredCount,
      totalMarks,
      marksPerQuestion: marksPerQ,
      negativeMark: negMark,
      passingMarks: Math.ceil(totalMarks * 0.5),
      passMarks: Math.ceil(totalMarks * 0.5),
      correctAnswersCount: correctCount,
      incorrectAnswersCount: incorrectCount,
      skippedCount,
      grossScore,
      score: netScore,
      negativeDeductions,
      scorePercentage,
      accuracyPercentage: scorePercentage,
      answerAccuracyPercentage,
      wrongPercentage,
      isPassed: netScore >= Math.ceil(totalMarks * 0.5),
      durationMinutes: params.durationMinutes,
      timeSpentSeconds: params.timeSpentSeconds,
      timeTakenSeconds: params.timeSpentSeconds,
      answers: params.answers,
      questions: params.questions,
      status: 'submitted',
      allowMultipleAttempts: true,
    };

    const next = [fallbackAttempt, ...this.getCachedAttempts()];
    localStorage.setItem(this.getAttemptsStorageKey(uid), JSON.stringify(next));
    return fallbackAttempt;
  }

  public buildExamPayload(params: {
    id: string;
    titleBn: string;
    durationMinutes: number;
    negativeMarking?: number;
    questions: MCQQuestion[];
    marksPerQuestion?: number;
    subjectNameBn?: string;
    descriptionBn?: string;
    examDate?: string;
    setNameBn?: string;
    passMarks?: number;
  }): Exam {
    const marksPerQ = params.marksPerQuestion || 1;
    const negMark = params.negativeMarking ?? 0.25;
    const totalMarks = params.questions.length * marksPerQ;
    const resolvedPassMarks = params.passMarks ?? Math.ceil(totalMarks * 0.5);
    return {
      id: params.id,
      titleBn: params.titleBn,
      descriptionBn: params.descriptionBn || 'বিসিএস প্রিলিমিনারি স্পেশাল মডেল টেস্ট।',
      category: 'model_test',
      subjectNameBn: params.subjectNameBn || 'বিসিএস প্রিলিমিনারি',
      examDate: params.examDate,
      setNameBn: params.setNameBn,
      durationMinutes: params.durationMinutes,
      durationSeconds: params.durationMinutes * 60,
      totalQuestions: params.questions.length,
      totalMarks,
      marksPerQuestion: marksPerQ,
      negativeMark: negMark,
      negativeMarking: negMark,
      passMarks: resolvedPassMarks,
      passingMarks: resolvedPassMarks,
      status: 'published',
      leaderboardEnabled: false,
      questions: params.questions,
      questionIds: params.questions.map((q) => q.id),
      instructionsBn: [
        `প্রতিটি সঠিক উত্তরের জন্য +${marksPerQ} নম্বর এবং প্রতিটি ভুল উত্তরের জন্য -${negMark} নম্বর কর্তন করা হবে।`,
        'সময় শেষ হলে পরীক্ষা স্বয়ংক্রিয়ভাবে জমা হয়ে যাবে।',
      ],
    };
  }
}

export const bcsPreliminaryService = new BcsPreliminaryService();
