import {
  Exam,
  ExamSubmission,
  MCQQuestion,
  ExamType,
  ExamStatus,
  UserRole,
  UserProfile,
  ExamLeaderboardEntry,
} from '../types';
import { examsData } from '../data/mockData';
import { questionBankService } from './questionBankService';
import { hierarchyService } from './hierarchyService';
import { getApiUrl, safeApiFetch } from './apiConfig';

const EXAMS_STORAGE_KEY = 'hasiblearn_exams_v2';
const SUBMISSIONS_STORAGE_KEY = 'hasiblearn_exam_submissions_v2';
const ACTIVE_SESSION_PREFIX = 'hasiblearn_active_exam_';

export interface ActiveExamSession {
  examId: string;
  startedAt: string;
  totalDurationSeconds: number;
  remainingSeconds: number;
  currentQuestionIndex: number;
  answers: Record<string, number>;
  markedForReview: string[];
  visitedQuestions: string[];
  lastSavedAt: string;
}

export interface ExamFilter {
  category?: ExamType | 'all';
  subjectId?: string | 'all';
  topicId?: string | 'all';
  subtopicId?: string | 'all';
  status?: ExamStatus | 'all';
  search?: string;
  isTodayQuiz?: boolean;
}

class ExamService {
  private exams: Exam[] = [];
  private submissions: ExamSubmission[] = [];
  private listeners: (() => void)[] = [];

  constructor() {
    this.initExams();
    this.initSubmissions();
  }

  private initExams() {
    try {
      const stored = localStorage.getItem(EXAMS_STORAGE_KEY);
      if (stored) {
        this.exams = JSON.parse(stored);
      } else {
        this.exams = this.generateInitialExams();
        this.saveExams();
      }
    } catch {
      this.exams = this.generateInitialExams();
    }
  }

  private initSubmissions() {
    try {
      const stored = localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
      if (stored) {
        this.submissions = JSON.parse(stored);
      } else {
        this.submissions = this.generateInitialSubmissions();
        this.saveSubmissions();
      }
    } catch {
      this.submissions = this.generateInitialSubmissions();
    }
  }

  private saveExams() {
    try {
      localStorage.setItem(EXAMS_STORAGE_KEY, JSON.stringify(this.exams));
      this.notify();
    } catch (e) {
      console.error('Failed to save exams:', e);
    }
  }

  private saveSubmissions() {
    try {
      localStorage.setItem(SUBMISSIONS_STORAGE_KEY, JSON.stringify(this.submissions));
      this.notify();
    } catch (e) {
      console.error('Failed to save submissions:', e);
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
        console.error('Exam service listener error:', err);
      }
    });
  }

  // ===================== SEED EXAMS ACROSS 10 EXAM TYPES =====================

  private generateInitialExams(): Exam[] {
    const publishedBank = questionBankService.getQuestions({ status: 'published' });
    const getQuestionsForSubject = (subId: string, count: number) => {
      const match = publishedBank.filter((q) => q.subjectId === subId);
      if (match.length >= count) return match.slice(0, count);
      return [...match, ...publishedBank].slice(0, count);
    };

    const mathQ = getQuestionsForSubject('math', 10);
    const gkW = getQuestionsForSubject('gk', 10);
    const ictQ = getQuestionsForSubject('ict', 10);
    const banglaQ = getQuestionsForSubject('bangla', 10);
    const englishQ = getQuestionsForSubject('english', 10);
    const allMixed = publishedBank.slice(0, 15);

    const now = new Date();
    const tomorrow = new Date(Date.now() + 86400000 * 2);

    return [
      // 1. Model Test
      {
        id: 'exam_model_test_01',
        titleBn: 'সারাদেশব্যাপী মেধা যাচাই লাইভ মডেল টেস্ট - ০১',
        descriptionBn: 'সকল বিষয়ের সমন্বয়ে ৫০ নম্বরের পূর্ণাঙ্গ মেধা যাচাই পরীক্ষা। সারাদেশে জাতীয় র‍্যাঙ্কিং চালু রয়েছে।',
        category: 'model_test',
        durationMinutes: 15,
        durationSeconds: 900,
        totalQuestions: allMixed.length || 10,
        totalMarks: allMixed.length || 10,
        marksPerQuestion: 1,
        negativeMark: 0.25,
        negativeMarking: 0.25,
        passMarks: Math.ceil((allMixed.length || 10) * 0.5),
        passingMarks: Math.ceil((allMixed.length || 10) * 0.5),
        startAt: now.toISOString(),
        endAt: tomorrow.toISOString(),
        randomizeQuestions: true,
        randomizeOptions: false,
        status: 'published',
        leaderboardEnabled: true,
        isTodayQuiz: true,
        isPremium: false,
        tagBn: 'আজকের লাইভ মডেল টেস্ট',
        createdBy: 'admin_hasib',
        createdAt: '২০২৬-০২-১৫',
        updatedAt: '২০২৬-০২-১৫',
        questionIds: allMixed.map((q) => q.id),
        questions: allMixed,
        instructionsBn: [
          'প্রতিটি প্রশ্নের জন্য ১ নম্বর বরাদ্দ এবং প্রতিটি ভুল উত্তরের জন্য ০.২৫ নম্বর কাটা যাবে।',
          'টাইমার শেষ হওয়ার সাথে সাথে পরীক্ষা স্বয়ংক্রিয়ভাবে জমা হয়ে যাবে।',
          'প্রশ্ন প্যালেট ব্যবহার করে যে কোনো প্রশ্নে দ্রুত জাম্প করতে পারবেন।',
          'পরীক্ষা চলাকালীন ট্যাব পরিবর্তন করলে সতর্কবার্তা প্রদর্শিত হবে।',
        ],
      },

      // 2. Full Mock Test
      {
        id: 'exam_full_mock_hsc',
        titleBn: 'HSC ২০২৬ উচ্চতর গণিত পূর্ণাঙ্গ মক টেস্ট (পেপার ১)',
        descriptionBn: 'উচ্চতর গণিত ১ম পত্রের সকল অধ্যায়ের সমন্বয়ে গঠিত স্ট্যান্ডার্ড ফাইনাল মক টেস্ট।',
        category: 'full_mock_test',
        subjectId: 'math',
        subjectNameBn: 'উচ্চতর গণিত',
        durationMinutes: 20,
        durationSeconds: 1200,
        totalQuestions: mathQ.length || 8,
        totalMarks: mathQ.length || 8,
        marksPerQuestion: 1,
        negativeMark: 0.25,
        negativeMarking: 0.25,
        passMarks: Math.ceil((mathQ.length || 8) * 0.6),
        passingMarks: Math.ceil((mathQ.length || 8) * 0.6),
        status: 'published',
        leaderboardEnabled: true,
        isPremium: false,
        tagBn: 'পূর্ণাঙ্গ মক টেস্ট',
        createdBy: 'admin_hasib',
        createdAt: '২০২৬-০২-১২',
        updatedAt: '২০২৬-০২-১২',
        questionIds: mathQ.map((q) => q.id),
        questions: mathQ,
        instructionsBn: [
          'বোর্ড পরীক্ষার আদলে প্রণীত প্রশ্ন।',
          'নেগেটিভ মার্কিং: ০.২৫ নম্বর।',
          'পরীক্ষার পর প্রতিটি প্রশ্নের নিখুঁত সমাধান ও শর্টকাট দেখতে পারবেন।',
        ],
      },

      // 3. Subject Exam
      {
        id: 'exam_subject_ict',
        titleBn: 'ICT সংখ্যা পদ্ধতি ও ডিজিটাল লজিক সাবজেক্ট টেস্ট',
        descriptionBn: 'তথ্য ও যোগাযোগ প্রযুক্তি বিষয়ের ৩য় ও ৪র্থ অধ্যায়ের উপর বিশেষ দক্ষতা যাচাই।',
        category: 'subject_exam',
        subjectId: 'ict',
        subjectNameBn: 'তথ্য ও যোগাযোগ প্রযুক্তি (ICT)',
        durationMinutes: 12,
        durationSeconds: 720,
        totalQuestions: ictQ.length || 6,
        totalMarks: ictQ.length || 6,
        marksPerQuestion: 1,
        negativeMark: 0.25,
        negativeMarking: 0.25,
        passMarks: 4,
        passingMarks: 4,
        status: 'published',
        leaderboardEnabled: true,
        tagBn: 'বিষয়ভিত্তিক পরীক্ষা',
        createdBy: 'admin_hasib',
        createdAt: '২০২৬-০২-১০',
        updatedAt: '২০২৬-০২-১০',
        questionIds: ictQ.map((q) => q.id),
        questions: ictQ,
      },

      // 4. Topic Exam
      {
        id: 'exam_topic_algebra',
        titleBn: 'বীজগাণিতিক সমীকরণ ও অনুসিদ্ধান্ত টপিক টেস্ট',
        descriptionBn: 'উচ্চতর গণিতের বীজগণিত অংশের গুরুত্বপূর্ণ উপপাদ্য ও সূত্র ভিত্তিক পরীক্ষা।',
        category: 'topic_exam',
        subjectId: 'math',
        subjectNameBn: 'উচ্চতর গণিত',
        topicId: 'top_m3',
        topicNameBn: 'দ্বিঘাত সমীকরণ ও মূলের প্রকৃতি',
        durationMinutes: 10,
        durationSeconds: 600,
        totalQuestions: 6,
        totalMarks: 6,
        marksPerQuestion: 1,
        negativeMark: 0.25,
        negativeMarking: 0.25,
        passMarks: 3,
        passingMarks: 3,
        status: 'published',
        leaderboardEnabled: false,
        tagBn: 'টপিকভিত্তিক টেস্ট',
        createdBy: 'teacher_hasib',
        createdAt: '২০২৬-০২-০৮',
        updatedAt: '২০২৬-০২-০৮',
        questionIds: mathQ.slice(0, 6).map((q) => q.id),
        questions: mathQ.slice(0, 6),
      },

      // 5. Subtopic Exam
      {
        id: 'exam_subtopic_preposition',
        titleBn: 'Appropriate Preposition ও Rules সাবটপিক কুইজ',
        descriptionBn: 'ইংরেজি ব্যাকরণের অতি গুরুত্বপূর্ণ Preposition সাবটপিকের উপর কুইজ।',
        category: 'subtopic_exam',
        subjectId: 'english',
        subjectNameBn: 'ইংরেজি',
        topicId: 'top_e2',
        topicNameBn: 'Parts of Speech ও Preposition',
        subtopicId: 'sub_e2_1',
        subtopicNameBn: 'Appropriate Preposition',
        durationMinutes: 8,
        durationSeconds: 480,
        totalQuestions: englishQ.length || 5,
        totalMarks: englishQ.length || 5,
        marksPerQuestion: 1,
        negativeMark: 0.25,
        negativeMarking: 0.25,
        passMarks: 3,
        passingMarks: 3,
        status: 'published',
        leaderboardEnabled: false,
        tagBn: 'সাবটপিক স্পেশাল',
        createdBy: 'teacher_nusrat',
        createdAt: '২০২৬-০২-০৫',
        updatedAt: '২০২৬-০২-০৫',
        questionIds: englishQ.map((q) => q.id),
        questions: englishQ,
      },

      // 6. Previous Year Exam
      {
        id: 'exam_prev_year_hsc23',
        titleBn: 'এইচএসসি ঢাকা বোর্ড ২০২৩ বিগত প্রশ্ন সমাধান টেস্ট',
        descriptionBn: '২০২৩ সালের ঢাকা বোর্ডের আসল প্রশ্নপত্রের হুবহু অনুশীলন ও ব্যাখ্যা।',
        category: 'previous_year_exam',
        subjectId: 'math',
        subjectNameBn: 'উচ্চতর গণিত',
        durationMinutes: 15,
        durationSeconds: 900,
        totalQuestions: 6,
        totalMarks: 6,
        marksPerQuestion: 1,
        negativeMark: 0,
        negativeMarking: 0,
        passMarks: 4,
        passingMarks: 4,
        status: 'published',
        leaderboardEnabled: true,
        tagBn: 'বিগত বোর্ড প্রশ্ন',
        createdBy: 'admin_hasib',
        createdAt: '২০২৬-০২-০১',
        updatedAt: '২০২৬-০২-০১',
        questionIds: mathQ.slice(0, 6).map((q) => q.id),
        questions: mathQ.slice(0, 6),
      },

      // 7. Job Exam
      {
        id: 'exam_job_bcs_special',
        titleBn: '৪৬তম বিসিএস ও সরকারি ব্যাংক প্রিলিমিনারি স্পেশাল টেস্ট',
        descriptionBn: 'বিসিএস ও ব্যাংক নিয়োগ পরীক্ষার বাংলা, সাধারণ জ্ঞান ও গণিত প্রশ্নব্যাংক।',
        category: 'job_exam',
        subjectId: 'job_prep',
        subjectNameBn: 'চাকরি ও বিসিএস প্রস্তুতি',
        durationMinutes: 20,
        durationSeconds: 1200,
        totalQuestions: 10,
        totalMarks: 10,
        marksPerQuestion: 1,
        negativeMark: 0.5,
        negativeMarking: 0.5,
        passMarks: 6,
        passingMarks: 6,
        status: 'published',
        leaderboardEnabled: true,
        isPremium: false,
        tagBn: 'বিসিএস স্পেশাল',
        createdBy: 'admin_hasib',
        createdAt: '২০২৬-০১-২৮',
        updatedAt: '২০২৬-০১-২৮',
        questionIds: gkW.map((q) => q.id),
        questions: gkW,
      },

      // 8. Admission Exam
      {
        id: 'exam_admission_du',
        titleBn: 'ঢাকা বিশ্ববিদ্যালয় ক ও খ ইউনিট স্পেশাল মডেল টেস্ট',
        descriptionBn: 'ঢাবি ও অন্যান্য পাবলিক বিশ্ববিদ্যালয়ের বিগত ১০ বছরের প্যাটার্ন অনুযায়ী ভর্তি পরীক্ষা।',
        category: 'admission_exam',
        subjectId: 'gk',
        subjectNameBn: 'সাধারণ জ্ঞান ও বাংলাদেশ বিষয়াবলী',
        durationMinutes: 20,
        durationSeconds: 1200,
        totalQuestions: 10,
        totalMarks: 10,
        marksPerQuestion: 1,
        negativeMark: 0.25,
        negativeMarking: 0.25,
        passMarks: 6,
        passingMarks: 6,
        status: 'published',
        leaderboardEnabled: true,
        isPremium: true,
        tagBn: 'ঢাবি স্ট্যান্ডার্ড',
        createdBy: 'admin_hasib',
        createdAt: '২০২৬-০১-২০',
        updatedAt: '২০২৬-০১-২০',
        questionIds: gkW.map((q) => q.id),
        questions: gkW,
      },

      // 9. School/College Exam
      {
        id: 'exam_school_college_bangla',
        titleBn: 'বাংলা ১ম পত্র: ব্যাকরণ ও নির্মিতি টেস্ট (কলেজ স্ট্যান্ডার্ড)',
        descriptionBn: 'ণ-ত্ব ও ষ-ত্ব বিধান, সমাস, কারক ও বাক্য রূপান্তরের পূর্ণাঙ্গ পরীক্ষা।',
        category: 'school_college_exam',
        subjectId: 'bangla',
        subjectNameBn: 'বাংলা ভাষা ও সাহিত্য',
        durationMinutes: 15,
        durationSeconds: 900,
        totalQuestions: banglaQ.length || 6,
        totalMarks: banglaQ.length || 6,
        marksPerQuestion: 1,
        negativeMark: 0.25,
        negativeMarking: 0.25,
        passMarks: 4,
        passingMarks: 4,
        status: 'published',
        leaderboardEnabled: true,
        tagBn: 'একাডেমিক টেস্ট',
        createdBy: 'admin_hasib',
        createdAt: '২০২৬-০১-১৫',
        updatedAt: '২০২৬-০১-১৫',
        questionIds: banglaQ.map((q) => q.id),
        questions: banglaQ,
      },

      // 10. Custom Exam template
      {
        id: 'exam_custom_practice_default',
        titleBn: 'দৈনিক কাস্টম সেলফ-প্র্যাকটিস টেস্ট',
        descriptionBn: 'নিজের সুবিধা অনুযায়ী যেকোনো বিষয় ও প্রশ্ন সংখ্যা নিয়ে তাৎক্ষণিক অনুশীলন।',
        category: 'custom_exam',
        durationMinutes: 10,
        durationSeconds: 600,
        totalQuestions: 6,
        totalMarks: 6,
        marksPerQuestion: 1,
        negativeMark: 0.25,
        negativeMarking: 0.25,
        passMarks: 3,
        passingMarks: 3,
        status: 'published',
        leaderboardEnabled: false,
        tagBn: 'কাস্টম প্র্যাকটিস',
        createdBy: 'student_hasib',
        createdAt: '২০২৬-০১-০১',
        updatedAt: '২০২৬-০১-০১',
        questionIds: allMixed.slice(0, 6).map((q) => q.id),
        questions: allMixed.slice(0, 6),
      },
    ];
  }

  private generateInitialSubmissions(): ExamSubmission[] {
    return [];
  }

  // ===================== EXAM QUERIES & RESOLUTION =====================

  public getAllExams(role: UserRole = 'student'): Exam[] {
    if (role === 'student') {
      return this.exams.filter(
        (e) =>
          e.status === 'published' &&
          (!e.approvalStatus || e.approvalStatus === 'approved')
      );
    }
    return this.exams;
  }

  public getTeacherOwnedExams(teacherUid: string): Exam[] {
    if (!teacherUid) return [];
    return this.exams.filter((e) => e.createdBy === teacherUid);
  }

  public async syncPublishedExamsFromBackend(): Promise<Exam[]> {
    try {
      const { ok, data } = await safeApiFetch('/api/exams/published');
      if (ok && data?.success && Array.isArray(data.exams)) {
        const map = new Map<string, Exam>();
        this.exams.forEach((e) => map.set(e.id, e));
        data.exams.forEach((be: Exam) => map.set(be.id, { ...map.get(be.id), ...be }));
        this.exams = Array.from(map.values());
        this.saveExams();
      }
    } catch {}
    return this.getAllExams('student');
  }

  public async syncTeacherExamsFromBackend(teacherUid: string): Promise<Exam[]> {
    try {
      const { ok, data } = await safeApiFetch('/api/teacher/exams');
      if (ok && data?.success && Array.isArray(data.exams)) {
        const map = new Map<string, Exam>();
        this.exams.forEach((e) => map.set(e.id, e));
        data.exams.forEach((be: Exam) => map.set(be.id, { ...map.get(be.id), ...be }));
        this.exams = Array.from(map.values());
        this.saveExams();
        return data.exams.filter((e: Exam) => e.createdBy === teacherUid);
      }
    } catch {}
    return this.getTeacherOwnedExams(teacherUid);
  }

  public async syncAdminExamsFromBackend(): Promise<Exam[]> {
    try {
      const { ok, data } = await safeApiFetch('/api/admin/exams');
      if (ok && data?.success && Array.isArray(data.exams)) {
        const map = new Map<string, Exam>();
        this.exams.forEach((e) => map.set(e.id, e));
        data.exams.forEach((be: Exam) => map.set(be.id, { ...map.get(be.id), ...be }));
        this.exams = Array.from(map.values());
        this.saveExams();
      }
    } catch {}
    return this.getAllExams('admin');
  }

  public async reviewExamByAdminAsync(
    examId: string,
    action: 'approve' | 'reject' | 'publish' | 'unpublish' | 'toggle_direct_publish',
    options?: { adminReviewNote?: string; directPublishAllowed?: boolean }
  ): Promise<Exam | undefined> {
    try {
      const { ok, data } = await safeApiFetch(`/api/admin/exams/${encodeURIComponent(examId)}/review`, {
        method: 'POST',
        body: JSON.stringify({ action, ...options }),
      });
      if (ok && data?.success && data?.exam) {
        const idx = this.exams.findIndex((e) => e.id === examId);
        if (idx !== -1) this.exams[idx] = { ...this.exams[idx], ...data.exam };
        else this.exams.unshift(data.exam);
        this.saveExams();
        return data.exam;
      }
    } catch {}

    const exam = this.exams.find((e) => e.id === examId);
    if (!exam) return undefined;
    const nowIso = new Date().toISOString();
    if (action === 'approve' || action === 'publish') {
      exam.approvalStatus = 'approved';
      exam.status = 'published';
      exam.approvedAt = nowIso;
    } else if (action === 'reject') {
      exam.approvalStatus = 'rejected';
      exam.status = 'draft';
      exam.adminReviewNote = options?.adminReviewNote || 'অ্যাডমিন কর্তৃক প্রত্যাখ্যাত হয়েছে।';
    } else if (action === 'unpublish') {
      exam.status = 'draft';
    } else if (action === 'toggle_direct_publish') {
      exam.directPublishAllowed = options?.directPublishAllowed ?? !exam.directPublishAllowed;
    }
    exam.updatedAt = nowIso;
    this.saveExams();
    return exam;
  }

  public async fetchExamResultsAsync(examId: string): Promise<ExamSubmission[]> {
    try {
      const { ok, data } = await safeApiFetch(`/api/teacher/exams/${encodeURIComponent(examId)}/results`);
      if (ok && data?.success && Array.isArray(data.results)) {
        const map = new Map<string, ExamSubmission>();
        data.results.forEach((r: ExamSubmission) => {
          if (r.id) map.set(r.id, r);
        });
        this.submissions.filter((s) => s.examId === examId).forEach((s) => {
          if (s.id && !map.has(s.id)) map.set(s.id, s);
        });
        return Array.from(map.values());
      }
    } catch {}
    return this.submissions.filter((s) => s.examId === examId);
  }

  public getExams(filter?: ExamFilter, role: UserRole = 'student'): Exam[] {
    let list = this.getAllExams(role);

    if (filter) {
      if (filter.category && filter.category !== 'all') {
        list = list.filter((e) => e.category === filter.category);
      }
      if (filter.subjectId && filter.subjectId !== 'all') {
        list = list.filter((e) => e.subjectId === filter.subjectId);
      }
      if (filter.topicId && filter.topicId !== 'all') {
        list = list.filter((e) => e.topicId === filter.topicId);
      }
      if (filter.subtopicId && filter.subtopicId !== 'all') {
        list = list.filter((e) => e.subtopicId === filter.subtopicId);
      }
      if (filter.status && filter.status !== 'all') {
        list = list.filter((e) => e.status === filter.status);
      }
      if (filter.isTodayQuiz) {
        list = list.filter((e) => e.isTodayQuiz);
      }
      if (filter.search && filter.search.trim()) {
        const query = filter.search.toLowerCase().trim();
        list = list.filter(
          (e) =>
            e.titleBn.toLowerCase().includes(query) ||
            (e.subjectNameBn && e.subjectNameBn.toLowerCase().includes(query)) ||
            (e.descriptionBn && e.descriptionBn.toLowerCase().includes(query))
        );
      }
    }

    return list;
  }

  public async getTodayQuiz(): Promise<Exam> {
    const list = this.getAllExams('student');
    const found = list.find((e) => e.isTodayQuiz);
    return found || list[0] || this.exams[0];
  }

  public async getAvailableExams(): Promise<Exam[]> {
    return this.getAllExams('student');
  }

  public async getExamById(id: string): Promise<Exam | undefined> {
    const exam = this.exams.find((e) => e.id === id);
    if (!exam) return undefined;

    // Resolve questions from Question Bank to make sure they are up to date
    const resolvedQuestions = this.resolveExamQuestions(exam);
    return {
      ...exam,
      questions: resolvedQuestions,
      totalQuestions: resolvedQuestions.length,
      totalMarks: resolvedQuestions.length * (exam.marksPerQuestion || 1),
    };
  }

  /**
   * Resolves questions referenced by an exam from the central published Question Bank
   */
  public resolveExamQuestions(exam: Exam): MCQQuestion[] {
    if (exam.questions && exam.questions.length > 0) {
      return exam.questions.filter((q) => q.status !== 'rejected' && q.status !== 'unpublished');
    }

    if (exam.questionIds && exam.questionIds.length > 0) {
      const qList: MCQQuestion[] = [];
      for (const qId of exam.questionIds) {
        const found = questionBankService.getQuestionById(qId);
        if (found && found.status === 'published') {
          qList.push(found);
        }
      }
      if (qList.length > 0) return qList;
    }

    // Fallback: query from Question Bank based on subject/topic
    const fallback = questionBankService.getQuestions({
      subjectId: exam.subjectId,
      topicId: exam.topicId,
      subtopicId: exam.subtopicId,
      status: 'published',
    });

    return fallback.slice(0, exam.totalQuestions || 10);
  }

  // ===================== EXAM CREATION & MANAGEMENT =====================

  public createExam(
    examInput: Partial<Exam> & {
      selectionMode?: 'manual' | 'automatic';
      autoDifficulty?: string;
    },
    creatorRole: UserRole = 'admin',
    creatorId: string = 'admin_hasib',
    options?: { creatorName?: string; directPublishAllowed?: boolean }
  ): Exam {
    const isStudent = creatorRole === 'student';
    const isTeacher = creatorRole === 'teacher';
    const directAllowed = creatorRole === 'admin' || Boolean(options?.directPublishAllowed || examInput.directPublishAllowed);
    const status: ExamStatus = isStudent
      ? 'published'
      : isTeacher && !directAllowed
        ? 'draft'
        : (examInput.status || (creatorRole === 'admin' ? 'published' : 'draft'));
    const approvalStatus: Exam['approvalStatus'] =
      creatorRole === 'admin' || directAllowed ? 'approved' : (isTeacher ? 'pending_approval' : 'approved');

    let resolvedQuestions: MCQQuestion[] = [];

    if (examInput.questions && examInput.questions.length > 0) {
      resolvedQuestions = [...examInput.questions];
    } else if (examInput.selectionMode === 'manual' && examInput.questionIds && examInput.questionIds.length > 0) {
      for (const qId of examInput.questionIds) {
        const q = questionBankService.getQuestionById(qId);
        if (q && q.status === 'published') {
          resolvedQuestions.push(q);
        }
      }
    } else {
      const pool = questionBankService.getQuestions({
        subjectId: examInput.subjectId === 'all' ? undefined : examInput.subjectId,
        topicId: examInput.topicId === 'all' ? undefined : examInput.topicId,
        subtopicId: examInput.subtopicId === 'all' ? undefined : examInput.subtopicId,
        difficulty: (examInput.autoDifficulty === 'all' ? undefined : (examInput.autoDifficulty as any)),
        status: 'published',
      });

      let selected = [...pool];
      if (examInput.randomizeQuestions !== false) {
        selected = selected.sort(() => Math.random() - 0.5);
      }
      const count = examInput.totalQuestions || examInput.questionCount || 10;
      resolvedQuestions = selected.slice(0, count);

      if (resolvedQuestions.length === 0) {
        resolvedQuestions = questionBankService.getRandomQuestions(count);
      }
    }

    const durationMins = examInput.durationMinutes || Math.max(5, Math.ceil(resolvedQuestions.length * 1.2));
    const totalQ = resolvedQuestions.length;
    const marksPerQ = examInput.marksPerQuestion || 1;
    const totalMarks = totalQ * marksPerQ;
    const passMarks = examInput.passMarks || examInput.passingMarks || Math.ceil(totalMarks * 0.5);
    const negativeMark = examInput.negativeMark !== undefined ? examInput.negativeMark : (examInput.negativeMarking ?? 0.25);

    const nowIso = new Date().toISOString();
    const newExam: Exam = {
      id: `exam_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      titleBn: examInput.titleBn || 'নতুন পরীক্ষা',
      descriptionBn: examInput.descriptionBn || 'Hasib Learn পরীক্ষার মডেল টেস্ট',
      category: examInput.category || 'model_test',
      subjectId: examInput.subjectId,
      subjectNameBn: examInput.subjectNameBn || hierarchyService.getSubjectById(examInput.subjectId || '')?.nameBn,
      topicId: examInput.topicId,
      topicNameBn: examInput.topicNameBn || hierarchyService.getTopicById(examInput.topicId || '')?.nameBn,
      subtopicId: examInput.subtopicId,
      subtopicNameBn: examInput.subtopicNameBn || hierarchyService.getSubtopicById(examInput.subtopicId || '')?.nameBn,
      chapterId: examInput.chapterId,
      chapterNameBn: examInput.chapterNameBn,
      questionIds: resolvedQuestions.map((q) => q.id),
      questionCount: totalQ,
      durationMinutes: durationMins,
      durationSeconds: durationMins * 60,
      totalQuestions: totalQ,
      totalMarks,
      marksPerQuestion: marksPerQ,
      negativeMark,
      negativeMarking: negativeMark,
      passMarks,
      passingMarks: passMarks,
      startAt: examInput.startAt,
      endAt: examInput.endAt,
      randomizeQuestions: examInput.randomizeQuestions ?? true,
      randomizeOptions: examInput.randomizeOptions ?? false,
      instructionsBn: examInput.instructionsBn || [
        `প্রতিটি প্রশ্নের সঠিক উত্তরের জন্য ${marksPerQ} নম্বর এবং ভুল উত্তরের জন্য ${negativeMark} নম্বর নেগেটিভ মার্কিং হবে।`,
        'টাইমার শেষ হলে পরীক্ষা স্বয়ংক্রিয়ভাবে জমা হয়ে যাবে।',
      ],
      status,
      approvalStatus,
      directPublishAllowed: directAllowed,
      creatorRole,
      creatorName: options?.creatorName,
      leaderboardEnabled: examInput.leaderboardEnabled ?? true,
      isTodayQuiz: examInput.isTodayQuiz ?? false,
      isPremium: examInput.isPremium ?? false,
      tagBn: examInput.tagBn,
      createdBy: creatorId,
      createdAt: nowIso,
      updatedAt: nowIso,
      questions: resolvedQuestions,
    };

    this.exams.unshift(newExam);
    this.saveExams();

    if (creatorRole === 'teacher' || creatorRole === 'admin') {
      safeApiFetch('/api/teacher/exams', {
        method: 'POST',
        body: JSON.stringify(newExam),
      })
        .then(({ ok, data }) => {
          if (ok && data?.success && data?.exam) {
            const idx = this.exams.findIndex((e) => e.id === newExam.id);
            if (idx !== -1) {
              this.exams[idx] = { ...this.exams[idx], ...data.exam };
              this.saveExams();
            }
          }
        })
        .catch(() => {});
    }

    return newExam;
  }

  public updateExam(id: string, updates: Partial<Exam>): Exam | undefined {
    const idx = this.exams.findIndex((e) => e.id === id);
    if (idx === -1) return undefined;

    const existing = this.exams[idx];
    const updated: Exam = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.exams[idx] = updated;
    this.saveExams();

    safeApiFetch(`/api/teacher/exams/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    }).catch(() => {});

    return updated;
  }

  public duplicateExam(id: string): Exam | undefined {
    const existing = this.exams.find((e) => e.id === id);
    if (!existing) return undefined;

    const cloned: Exam = {
      ...existing,
      id: `exam_dup_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      titleBn: `${existing.titleBn} (কপি)`,
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.exams.unshift(cloned);
    this.saveExams();
    return cloned;
  }

  public changeExamStatus(id: string, status: ExamStatus): boolean {
    const exam = this.exams.find((e) => e.id === id);
    if (!exam) return false;
    exam.status = status;
    exam.updatedAt = new Date().toISOString();
    this.saveExams();

    safeApiFetch(`/api/teacher/exams/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }).catch(() => {});

    return true;
  }

  public deleteExam(id: string): boolean {
    const initialLen = this.exams.length;
    this.exams = this.exams.filter((e) => e.id !== id);
    if (this.exams.length !== initialLen) {
      this.saveExams();
      safeApiFetch(`/api/teacher/exams/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }).catch(() => {});
      return true;
    }
    return false;
  }

  public async createChapterExam(
    subjectId: string,
    subjectNameBn: string,
    chapterId: string,
    chapterNameBn: string
  ): Promise<Exam> {
    const questions = questionBankService.getQuestions({
      subjectId,
      chapterId,
      status: 'published',
    });

    const chosen = questions.length > 0 ? questions.slice(0, 10) : questionBankService.getRandomQuestions(6);

    return this.createExam(
      {
        titleBn: `${chapterNameBn} - প্র্যাকটিস কুইজ`,
        subjectId,
        subjectNameBn,
        chapterId,
        chapterNameBn,
        category: 'topic_exam',
        totalQuestions: chosen.length,
        durationMinutes: Math.max(5, Math.ceil(chosen.length * 1.5)),
        negativeMarking: 0.25,
        questions: chosen,
        questionIds: chosen.map((q) => q.id),
        tagBn: 'অধ্যায়ভিত্তিক পরীক্ষা',
      },
      'admin',
      'system'
    );
  }

  // ===================== ACTIVE SESSION AUTOSAVE & RECOVERY =====================

  public saveActiveSession(session: ActiveExamSession): void {
    try {
      localStorage.setItem(`${ACTIVE_SESSION_PREFIX}${session.examId}`, JSON.stringify(session));
    } catch (e) {
      console.warn('Failed to autosave active exam session:', e);
    }
  }

  public getActiveSession(examId: string): ActiveExamSession | null {
    try {
      const data = localStorage.getItem(`${ACTIVE_SESSION_PREFIX}${examId}`);
      if (!data) return null;
      const parsed: ActiveExamSession = JSON.parse(data);

      // Check if session has expired based on startedAt timestamp
      const startedTime = new Date(parsed.startedAt).getTime();
      const now = Date.now();
      const elapsedSeconds = Math.floor((now - startedTime) / 1000);
      const remaining = parsed.totalDurationSeconds - elapsedSeconds;

      if (remaining <= 0) {
        this.clearActiveSession(examId);
        return null;
      }

      parsed.remainingSeconds = remaining;
      return parsed;
    } catch {
      return null;
    }
  }

  public clearActiveSession(examId: string): void {
    try {
      localStorage.removeItem(`${ACTIVE_SESSION_PREFIX}${examId}`);
    } catch {
      // ignore
    }
  }

  // ===================== SUBMISSION & RESULT CALCULATION =====================

  public async startExamAttempt(exam: Exam): Promise<{
    attemptId: string;
    startedAt: string;
    expiresAt: string;
    serverTime: string;
    durationMinutes: number;
    resumed?: boolean;
  }> {
    const durationMinutes = Math.max(1, exam.durationMinutes || 15);
    const res = await safeApiFetch('/api/exams/start-attempt', {
      method: 'POST',
      body: JSON.stringify({
        examId: exam.id,
        durationMinutes,
        titleBn: exam.titleBn,
      }),
    });

    if (res.ok && res.data?.attemptId) {
      return {
        attemptId: res.data.attemptId,
        startedAt: res.data.startedAt,
        expiresAt: res.data.expiresAt,
        serverTime: res.data.serverTime || new Date().toISOString(),
        durationMinutes: res.data.durationMinutes || durationMinutes,
        resumed: Boolean(res.data.resumed),
      };
    }

    if (res.status >= 400 && res.status < 500 && !res.data?.isTimeout) {
      throw new Error(
        res.data?.error ||
          'পরীক্ষায় অংশগ্রহণের জন্য স্থায়ী রোল নম্বর (HL-...) সহ লগইন থাকা বাধ্যতামূলক।'
      );
    }

    // Offline / temporary server unreachable fallback only when a local valid roll exists
    let hasLocalRoll = false;
    try {
      const raw = localStorage.getItem('hasiblearn_auth_user_v2');
      if (raw) {
        const u = JSON.parse(raw);
        const r = String(u?.rollNumber || '').trim().toUpperCase();
        hasLocalRoll = /^HL-[A-Z0-9-]+$/i.test(r) && r !== 'HL-STUDENT';
      }
    } catch {}
    if (!hasLocalRoll) {
      throw new Error('পরীক্ষায় অংশগ্রহণের জন্য আপনার স্থায়ী রোল নম্বর (HL-...) সহ লগইন থাকা বাধ্যতামূলক।');
    }

    const nowMs = Date.now();
    return {
      attemptId: `att_${exam.id}_${nowMs}_${Math.random().toString(36).substring(2, 6)}`,
      startedAt: new Date(nowMs).toISOString(),
      expiresAt: new Date(nowMs + durationMinutes * 60 * 1000).toISOString(),
      serverTime: new Date(nowMs).toISOString(),
      durationMinutes,
    };
  }

  public async submitExam(
    exam: Exam,
    answers: Record<string, number>,
    timeSpentSeconds: number,
    user?: UserProfile | null,
    attemptId?: string
  ): Promise<ExamSubmission> {
    const cleanRoll = (user?.rollNumber || '').trim().toUpperCase();
    const isAdminUser = user?.role === 'admin';
    if (!isAdminUser && (!cleanRoll || !/^HL-[A-Z0-9-]+$/i.test(cleanRoll) || cleanRoll === 'HL-STUDENT')) {
      throw new Error('পরীক্ষা জমা দেওয়ার জন্য আপনার স্থায়ী রোল নম্বর (HL-...) থাকা বাধ্যতামূলক।');
    }

    const questions = this.resolveExamQuestions(exam);

    // Attempt Server-Authoritative grading first
    const { ok, status, data } = await safeApiFetch('/api/exams/submit', {
      method: 'POST',
      body: JSON.stringify({
        exam: {
          ...exam,
          questions,
        },
        answers,
        timeSpentSeconds,
        attemptId: attemptId || `att_${exam.id}_${Date.now()}`,
        userId: user?.uid || user?.id,
        userName: user?.name,
        userAvatarUrl: user?.avatarUrl,
      }),
    });

    if (ok && data?.success && data?.submission) {
      const serverSubmission: ExamSubmission = data.submission;
      this.submissions.unshift(serverSubmission);
      this.saveSubmissions();
      this.clearActiveSession(exam.id);
      return serverSubmission;
    }

    if (status >= 400 && status < 500 && !data?.isTimeout) {
      throw new Error(data?.error || 'সার্ভার কর্তৃক পরীক্ষা জমা নেওয়া সম্ভব হয়নি।');
    }

    console.warn('Server exam grading endpoint unreachable, using client verification fallback:', data?.error);

    const marksPerQ = exam.marksPerQuestion || 1;
    const negativeMark = exam.negativeMark !== undefined ? exam.negativeMark : (exam.negativeMarking ?? 0.25);
    const passMarks = exam.passMarks || exam.passingMarks || Math.ceil(questions.length * 0.5);

    let correctCount = 0;
    let incorrectCount = 0;
    let skippedCount = 0;

    const topicStats: Record<string, { total: number; correct: number; percentage: number; topicNameBn: string }> = {};
    const difficultyStats: Record<string, { total: number; correct: number; percentage: number }> = {
      সহজ: { total: 0, correct: 0, percentage: 0 },
      মাঝারি: { total: 0, correct: 0, percentage: 0 },
      কঠিন: { total: 0, correct: 0, percentage: 0 },
    };

    questions.forEach((q) => {
      const chosen = answers[q.id];
      const correctIdx = q.correctAnswer ?? q.correctOptionIndex ?? 0;
      const topicName = q.topicNameBn || q.chapterNameBn || 'সাধারণ';
      const diff = q.difficulty || 'মাঝারি';

      if (!topicStats[topicName]) {
        topicStats[topicName] = { total: 0, correct: 0, percentage: 0, topicNameBn: topicName };
      }
      topicStats[topicName].total += 1;

      if (!difficultyStats[diff]) {
        difficultyStats[diff] = { total: 0, correct: 0, percentage: 0 };
      }
      difficultyStats[diff].total += 1;

      if (chosen === undefined || chosen === -1) {
        skippedCount += 1;
      } else if (chosen === correctIdx) {
        correctCount += 1;
        topicStats[topicName].correct += 1;
        difficultyStats[diff].correct += 1;
      } else {
        incorrectCount += 1;
      }
    });

    // Compute percentages
    Object.keys(topicStats).forEach((k) => {
      const st = topicStats[k];
      st.percentage = st.total > 0 ? +((st.correct / st.total) * 100).toFixed(1) : 0;
    });

    Object.keys(difficultyStats).forEach((k) => {
      const ds = difficultyStats[k];
      ds.percentage = ds.total > 0 ? +((ds.correct / ds.total) * 100).toFixed(1) : 0;
    });

    // Identify weak topics (accuracy < 60%)
    const weakTopicsBn = Object.values(topicStats)
      .filter((st) => st.percentage < 60)
      .map((st) => st.topicNameBn);

    const grossScore = correctCount * marksPerQ;
    const negativeDeductions = +(incorrectCount * negativeMark).toFixed(2);
    const netScore = Math.max(0, +(grossScore - negativeDeductions).toFixed(2));
    const totalMarks = questions.length * marksPerQ;
    const accuracy = totalMarks > 0 ? +((netScore / totalMarks) * 100).toFixed(1) : 0;
    const isPassed = netScore >= passMarks;

    const submission: ExamSubmission = {
      id: `sub_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      examId: exam.id,
      examTitleBn: exam.titleBn,
      subjectNameBn: exam.subjectNameBn || 'সকল বিষয়',
      category: exam.category,
      userId: user?.uid || user?.id || '',
      userName: user?.name || 'শিক্ষার্থী',
      userAvatarUrl: user?.avatarUrl,
      rollNumber: cleanRoll || 'HL-000001',
      startedAt: new Date(Date.now() - timeSpentSeconds * 1000).toISOString(),
      submittedAt: new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' }) + ', আজ',
      status: 'submitted',
      totalQuestions: questions.length,
      totalMarks,
      marksPerQuestion: marksPerQ,
      negativeMark,
      passingMarks: passMarks,
      passMarks,
      correctAnswersCount: correctCount,
      incorrectAnswersCount: incorrectCount,
      skippedCount,
      score: netScore,
      negativeDeductions,
      accuracyPercentage: accuracy,
      isPassed,
      timeSpentSeconds,
      timeTakenSeconds: timeSpentSeconds,
      answers,
      questions,
      weakTopicsBn,
      topicBreakdown: topicStats,
      difficultyBreakdown: difficultyStats,
    };

    // Save submission
    this.submissions.unshift(submission);
    this.saveSubmissions();

    // Clear active session
    this.clearActiveSession(exam.id);

    return submission;
  }

  // ===================== PRACTICE WRONG QUESTIONS =====================

  public createWrongQuestionsPracticeSession(submission: ExamSubmission): Exam {
    const wrongQuestions = submission.questions.filter((q) => {
      const chosen = submission.answers[q.id];
      const correctIdx = q.correctAnswer ?? q.correctOptionIndex ?? 0;
      return chosen !== undefined && chosen !== -1 && chosen !== correctIdx;
    });

    const questionsToUse = wrongQuestions.length > 0 ? wrongQuestions : submission.questions.slice(0, 5);

    const customExam: Exam = {
      id: `wrong_practice_${Date.now()}`,
      titleBn: `ভুল প্রশ্ন সমাধান প্র্যাকটিস: ${submission.examTitleBn}`,
      descriptionBn: 'পূর্বে ভুল উত্তর দেওয়া প্রশ্নগুলোর বিশেষ নিবিড় অনুশীলন সেশন।',
      category: 'custom_exam',
      subjectNameBn: submission.subjectNameBn,
      totalQuestions: questionsToUse.length,
      totalMarks: questionsToUse.length,
      durationMinutes: Math.max(5, Math.ceil(questionsToUse.length * 1.5)),
      durationSeconds: Math.max(5, Math.ceil(questionsToUse.length * 1.5)) * 60,
      marksPerQuestion: 1,
      negativeMark: 0,
      negativeMarking: 0,
      passMarks: Math.ceil(questionsToUse.length * 0.6),
      passingMarks: Math.ceil(questionsToUse.length * 0.6),
      randomizeQuestions: true,
      randomizeOptions: false,
      status: 'published',
      leaderboardEnabled: false,
      tagBn: 'ভুল প্রশ্ন রিভিশন',
      createdBy: submission.userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      questionIds: questionsToUse.map((q) => q.id),
      questions: questionsToUse,
      instructionsBn: [
        'এই সেশনে শুধুমাত্র আপনার পূর্ববর্তী ভুল উত্তর দেওয়া প্রশ্নগুলো অন্তর্ভুক্ত করা হয়েছে।',
        'মনোযোগ দিয়ে প্রতিটি অপশন পড়ুন এবং সঠিক উত্তর দিন।',
        'নেগেটিভ মার্কিং নেই।',
      ],
    };

    return customExam;
  }

  // ===================== HISTORY & LEADERBOARD =====================

  public getAllSubmissions(): ExamSubmission[] {
    return [...this.submissions];
  }

  public getExamStats() {
    const totalExams = this.exams.length;
    const totalSubmissions = this.submissions.length;
    const passedSubmissions = this.submissions.filter((s) => s.isPassed).length;
    const passRate = totalSubmissions > 0 ? Math.round((passedSubmissions / totalSubmissions) * 100) : 0;
    const avgScore = totalSubmissions > 0
      ? +(this.submissions.reduce((acc, s) => acc + (s.score || 0), 0) / totalSubmissions).toFixed(1)
      : 0;
    const uniqueParticipants = new Set(this.submissions.map((s) => s.userId)).size;

    const todayQuizCount = this.exams.filter((e) => e.isTodayQuiz).length;
    const publishedCount = this.exams.filter((e) => e.status === 'published').length;
    const draftCount = this.exams.filter((e) => e.status === 'draft').length;

    return {
      totalExams,
      totalSubmissions,
      passedSubmissions,
      passRate,
      avgScore,
      uniqueParticipants,
      todayQuizCount,
      publishedCount,
      draftCount,
    };
  }

  public getMyExamHistory(userId?: string, uid?: string): ExamSubmission[] {
    if (!userId || userId === 'u_hasib') return this.submissions;
    return this.submissions.filter(
      (s) => s.userId === userId || (uid && s.userId === uid)
    );
  }

  public getSubmissionById(id: string): ExamSubmission | undefined {
    return this.submissions.find((s) => s.id === id);
  }

  public async getRecentResults(): Promise<ExamSubmission[]> {
    return this.submissions;
  }

  public getLeaderboard(
    examId?: string,
    _timeframe: 'exam' | 'weekly' | 'monthly' | 'global' = 'exam'
  ): ExamLeaderboardEntry[] {
    const filtered = examId
      ? this.submissions.filter((s) => s.examId === examId)
      : this.submissions;
    const sorted = [...filtered].sort((a, b) => (b.score || 0) - (a.score || 0));
    return sorted.map((s, idx) => ({
      rank: idx + 1,
      userId: s.userId,
      userName: s.userName || 'শিক্ষার্থী',
      avatarUrl: s.userAvatarUrl || '',
      classLevel: '',
      score: s.score,
      totalMarks: s.totalMarks,
      percentage: s.accuracyPercentage,
      timeTakenSeconds: s.timeTakenSeconds,
      submittedAt: s.submittedAt,
    }));
  }

  public exportExamData(examId: string): string {
    const exam = this.exams.find((e) => e.id === examId);
    if (!exam) return '{}';
    return JSON.stringify(exam, null, 2);
  }
}

export const examService = new ExamService();
