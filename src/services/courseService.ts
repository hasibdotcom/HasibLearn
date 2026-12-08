import {
  Course,
  ClassItem,
  LiveClassItem,
  TeacherProfile,
  CourseEnrollment,
  ClassProgress,
  CourseProgressSummary,
  ClassMaterial,
  ClassQuiz,
  ClassQuizResult,
  TeacherAnnouncement,
  BookmarkItem,
  MCQQuestion,
} from '../types';
import { teachersData } from '../data/mockData';
import { safeApiFetch } from './apiConfig';
import { liveUpdateService } from './liveUpdateService';

const STORAGE_KEYS = {
  COURSES: 'hasiblearn_courses_v3',
  CLASSES: 'hasiblearn_classes_v3',
  LIVE_CLASSES: 'hasiblearn_live_classes_v3',
  ENROLLMENTS: 'hasiblearn_enrollments_v3',
  CLASS_PROGRESS: 'hasiblearn_class_progress_v3',
  BOOKMARKS: 'hasiblearn_unified_bookmarks_v3',
  QUIZ_RESULTS: 'hasiblearn_class_quiz_results_v3',
  ANNOUNCEMENTS: 'hasiblearn_announcements_v3',
};

// Initial Sample Materials
const sampleMaterialsHSC: ClassMaterial[] = [];

const sampleClassQuizHSC: ClassQuiz = {
  id: 'quiz_cls_empty',
  classId: '',
  courseId: '',
  titleBn: 'ক্লাস কুইজ',
  descriptionBn: '',
  passMarks: 0,
  totalMarks: 0,
  durationMinutes: 0,
  questions: [],
};

// Initial Seed Classes
export const initialClasses: ClassItem[] = [];

// Initial Seed Live Classes
export const initialLiveClasses: LiveClassItem[] = [];

// Initial Seed Courses
export const initialCourses: Course[] = [];

class CourseService {
  private courses: Course[] = [];
  private classes: ClassItem[] = [];
  private liveClasses: LiveClassItem[] = [];
  private teachers: TeacherProfile[] = [...teachersData];
  private enrolledCourseIds: Set<string> = new Set();
  private classProgressMap: Record<string, ClassProgress> = {};
  private bookmarks: BookmarkItem[] = [];
  private quizResults: ClassQuizResult[] = [];
  private listeners: (() => void)[] = [];
  private syncInProgress = false;

  constructor() {
    this.loadFromStorage();
    setTimeout(() => {
      this.syncFromBackend().catch(() => {});
    }, 0);
    liveUpdateService.subscribeToContentUpdates((event) => {
      if (
        event.type === 'content_version_changed' ||
        event.type === 'full_refresh' ||
        (event.type === 'content_updated' && event.payload?.entity === 'courses')
      ) {
        this.syncFromBackend().catch(() => {});
      }
    });
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch {}
    });
  }

  private createStateSnapshot() {
    return {
      courses: JSON.parse(JSON.stringify(this.courses)) as Course[],
      classes: JSON.parse(JSON.stringify(this.classes)) as ClassItem[],
      liveClasses: JSON.parse(JSON.stringify(this.liveClasses)) as LiveClassItem[],
    };
  }

  private restoreSnapshot(snapshot: {
    courses: Course[];
    classes: ClassItem[];
    liveClasses: LiveClassItem[];
  }): void {
    this.courses = snapshot.courses;
    this.classes = snapshot.classes;
    this.liveClasses = snapshot.liveClasses;
    this.saveToStorage();
  }

  public async syncFromBackend(): Promise<Course[]> {
    if (this.syncInProgress) return this.courses;
    this.syncInProgress = true;
    try {
      const res = await safeApiFetch('/api/courses', { timeoutMs: 4500 });
      if (res.ok && res.data?.success && res.data.initialized) {
        if (Array.isArray(res.data.courses)) {
          this.courses = res.data.courses.filter(
            (c: Course) => c?.id && !CourseService.LEGACY_SEED_COURSE_IDS.has(c.id)
          );
        }
        if (Array.isArray(res.data.classes)) {
          this.classes = res.data.classes;
        }
        if (Array.isArray(res.data.liveClasses)) {
          this.liveClasses = res.data.liveClasses;
        }
        this.saveToStorage();
      }
    } catch {
      // Offline fallback retains cached state
    } finally {
      this.syncInProgress = false;
    }
    return this.courses;
  }

  private async persistCoursesStateToBackend(snapshot: {
    courses: Course[];
    classes: ClassItem[];
    liveClasses: LiveClassItem[];
  }): Promise<void> {
    const res = await safeApiFetch('/api/admin/courses', {
      method: 'PUT',
      body: JSON.stringify({
        courses: this.courses,
        classes: this.classes,
        liveClasses: this.liveClasses,
      }),
    });
    if (!res.ok || !res.data?.success) {
      this.restoreSnapshot(snapshot);
      throw new Error(res.data?.error || 'কোর্স ও ক্লাসের পরিবর্তন সার্ভারে সংরক্ষণ ব্যর্থ হয়েছে।');
    }
    if (Array.isArray(res.data.courses)) {
      this.courses = res.data.courses;
    }
    if (Array.isArray(res.data.classes)) {
      this.classes = res.data.classes;
    }
    if (Array.isArray(res.data.liveClasses)) {
      this.liveClasses = res.data.liveClasses;
    }
    this.saveToStorage();
  }

  private static readonly LEGACY_SEED_COURSE_IDS = new Set([
    'course_hsc_math',
    'course_bcs_special',
    'course_eng_grammar',
  ]);

  private loadFromStorage(): void {
    try {
      const savedCourses = localStorage.getItem(STORAGE_KEYS.COURSES);
      const parsedCourses = savedCourses ? JSON.parse(savedCourses) : [];
      this.courses = Array.isArray(parsedCourses)
        ? parsedCourses.filter((c: Course) => c?.id && !CourseService.LEGACY_SEED_COURSE_IDS.has(c.id))
        : [];

      const savedClasses = localStorage.getItem(STORAGE_KEYS.CLASSES);
      this.classes = savedClasses ? JSON.parse(savedClasses) : [...initialClasses];

      const savedLive = localStorage.getItem(STORAGE_KEYS.LIVE_CLASSES);
      this.liveClasses = savedLive ? JSON.parse(savedLive) : [...initialLiveClasses];

      const savedEnroll = localStorage.getItem(STORAGE_KEYS.ENROLLMENTS);
      if (savedEnroll) {
        const ids: string[] = JSON.parse(savedEnroll);
        this.enrolledCourseIds = new Set(ids);
      }

      const savedProg = localStorage.getItem(STORAGE_KEYS.CLASS_PROGRESS);
      if (savedProg) {
        const parsedProg = JSON.parse(savedProg);
        const filteredProg: Record<string, ClassProgress> = {};
        if (parsedProg && typeof parsedProg === 'object') {
          Object.keys(parsedProg).forEach((k) => {
            if (parsedProg[k]?.userId && parsedProg[k].userId !== 'usr_hasib_01') {
              filteredProg[k] = parsedProg[k];
            }
          });
        }
        this.classProgressMap = filteredProg;
      }

      const savedBookmarks = localStorage.getItem(STORAGE_KEYS.BOOKMARKS);
      if (savedBookmarks) {
        const parsedBm: BookmarkItem[] = JSON.parse(savedBookmarks);
        this.bookmarks = Array.isArray(parsedBm)
          ? parsedBm.filter((b) => b?.userId !== 'usr_hasib_01')
          : [];
      } else {
        this.bookmarks = [];
      }

      const savedQuizRes = localStorage.getItem(STORAGE_KEYS.QUIZ_RESULTS);
      if (savedQuizRes) {
        this.quizResults = JSON.parse(savedQuizRes);
      }
    } catch (err) {
      console.error('Error loading course service state:', err);
      this.courses = [...initialCourses];
      this.classes = [...initialClasses];
      this.liveClasses = [...initialLiveClasses];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.COURSES, JSON.stringify(this.courses));
      localStorage.setItem(STORAGE_KEYS.CLASSES, JSON.stringify(this.classes));
      localStorage.setItem(STORAGE_KEYS.LIVE_CLASSES, JSON.stringify(this.liveClasses));
      localStorage.setItem(STORAGE_KEYS.ENROLLMENTS, JSON.stringify(Array.from(this.enrolledCourseIds)));
      localStorage.setItem(STORAGE_KEYS.CLASS_PROGRESS, JSON.stringify(this.classProgressMap));
      localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(this.bookmarks));
      localStorage.setItem(STORAGE_KEYS.QUIZ_RESULTS, JSON.stringify(this.quizResults));
    } catch (err) {
      console.error('Error saving course state:', err);
    }
    this.notify();
  }

  // ==================== COURSE METHODS ====================

  public getAllCourses(role: string = 'student'): Course[] {
    return this.getCourses(undefined, role);
  }

  public getCourses(
    filter?: {
      category?: string;
      subjectId?: string;
      topicId?: string;
      subtopicId?: string;
      teacherId?: string;
      isPremium?: boolean | 'all';
      search?: string;
      sortBy?: 'popular' | 'rating' | 'newest';
      status?: 'draft' | 'published' | 'archived' | 'all';
    },
    role: string = 'student'
  ): Course[] {
    let result = [...this.courses];

    // Security Rules Compatibility: Students only receive published courses
    if (role === 'student') {
      result = result.filter((c) => (c.status || 'published') === 'published');
    } else if (filter?.status && filter.status !== 'all') {
      result = result.filter((c) => (c.status || 'published') === filter.status);
    }

    if (filter) {
      if (filter.category && filter.category !== 'all') {
        result = result.filter((c) => c.category === filter.category);
      }
      if (filter.subjectId && filter.subjectId !== 'all') {
        result = result.filter((c) => c.subjectId === filter.subjectId);
      }
      if (filter.topicId && filter.topicId !== 'all') {
        result = result.filter((c) => c.topicId === filter.topicId);
      }
      if (filter.subtopicId && filter.subtopicId !== 'all') {
        result = result.filter((c) => c.subtopicId === filter.subtopicId);
      }
      if (filter.teacherId && filter.teacherId !== 'all') {
        result = result.filter((c) => c.teacherId === filter.teacherId);
      }
      if (filter.isPremium !== undefined && filter.isPremium !== 'all') {
        result = result.filter((c) => c.isPremium === filter.isPremium);
      }
      if (filter.search && filter.search.trim()) {
        const q = filter.search.toLowerCase().trim();
        result = result.filter(
          (c) =>
            c.titleBn.toLowerCase().includes(q) ||
            (c.titleEn && c.titleEn.toLowerCase().includes(q)) ||
            c.descriptionBn.toLowerCase().includes(q) ||
            c.teacherNameBn.toLowerCase().includes(q) ||
            (c.subjectNameBn && c.subjectNameBn.toLowerCase().includes(q)) ||
            (c.topicNameBn && c.topicNameBn.toLowerCase().includes(q))
        );
      }
      if (filter.sortBy === 'popular') {
        result.sort((a, b) => b.enrolledStudents - a.enrolledStudents);
      } else if (filter.sortBy === 'rating') {
        result.sort((a, b) => b.rating - a.rating);
      } else if (filter.sortBy === 'newest') {
        result.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      }
    }

    return result;
  }

  public getCourseById(id: string): Course | undefined {
    const course = this.courses.find((c) => c.id === id);
    if (!course) return undefined;
    const courseClasses = this.classes.filter((cl) => cl.courseId === id).sort((a, b) => (a.order || 0) - (b.order || 0));
    return {
      ...course,
      classes: courseClasses,
      userProgressPercentage: this.calculateCourseProgress(id),
    };
  }

  public isEnrolled(courseId: string): boolean {
    return this.enrolledCourseIds.has(courseId);
  }

  public enrollCourse(courseId: string, userId: string = ''): boolean {
    this.enrolledCourseIds.add(courseId);
    const crs = this.courses.find((c) => c.id === courseId);
    if (crs) crs.enrolledStudents += 1;
    this.saveToStorage();
    return true;
  }

  public checkCourseAccess(courseId: string, user: any): { hasAccess: boolean; reason?: string } {
    const course = this.courses.find((c) => c.id === courseId);
    if (!course) return { hasAccess: false, reason: 'কোর্সটি খুঁজে পাওয়া যায়নি' };
    if (!course.isPremium) return { hasAccess: true };
    if (user?.isPremium) return { hasAccess: true };
    if (this.enrolledCourseIds.has(courseId)) return { hasAccess: true };
    return { hasAccess: false, reason: 'এই প্রিমিয়াম কোর্সের ক্লাসে যুক্ত হতে এনরোলমেন্ট বা প্রিমিয়াম সাবস্ক্রিপশন প্রয়োজন' };
  }

  public getEnrolledCourses(userId: string = ''): CourseProgressSummary[] {
    const enrolled: CourseProgressSummary[] = [];

    this.courses.forEach((c) => {
      if (this.enrolledCourseIds.has(c.id)) {
        const courseClasses = this.classes.filter((cls) => cls.courseId === c.id);
        const completedCount = courseClasses.filter((cls) => this.classProgressMap[cls.id]?.isCompleted).length;
        const progressPct = courseClasses.length > 0 ? Math.round((completedCount / courseClasses.length) * 100) : 0;

        // Find last accessed class
        let lastClass = courseClasses[0];
        let lastWatchedSec = 0;
        let lastWatchedAt = c.updatedAt || new Date().toISOString();

        courseClasses.forEach((cls) => {
          const prog = this.classProgressMap[cls.id];
          if (prog && prog.watchedSeconds > 0) {
            lastClass = cls;
            lastWatchedSec = prog.watchedSeconds;
            lastWatchedAt = prog.lastWatchedAt;
          }
        });

        enrolled.push({
          courseId: c.id,
          courseTitleBn: c.titleBn,
          thumbnailUrl: c.thumbnailUrl,
          totalClasses: courseClasses.length || c.totalClasses,
          completedClasses: completedCount,
          progressPercentage: progressPct,
          lastClassId: lastClass?.id,
          lastClassTitleBn: lastClass?.titleBn,
          lastClassTopicBn: lastClass?.topicNameBn || c.topicNameBn,
          lastClassWatchedSeconds: lastWatchedSec,
          lastClassDurationMinutes: lastClass?.durationMinutes || 45,
          lastAccessedAt: lastWatchedAt,
        });
      }
    });

    return enrolled;
  }

  // ==================== RECORDED CLASS & PROGRESS ====================

  public getClassesByCourse(courseId: string): ClassItem[] {
    return this.classes
      .filter((c) => c.courseId === courseId)
      .map((c) => {
        const prog = this.classProgressMap[c.id];
        return {
          ...c,
          watchProgressSeconds: prog ? prog.watchedSeconds : 0,
          watchPercentage: prog ? prog.watchPercentage : 0,
          isCompleted: prog ? prog.isCompleted : false,
        };
      })
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  public getClassById(id: string): ClassItem | undefined {
    const cls = this.classes.find((c) => c.id === id);
    if (!cls) return undefined;
    const prog = this.classProgressMap[id];
    return {
      ...cls,
      watchProgressSeconds: prog ? prog.watchedSeconds : (cls.watchProgressSeconds || 0),
      watchPercentage: prog ? prog.watchPercentage : (cls.watchPercentage || 0),
      isCompleted: prog ? prog.isCompleted : (cls.isCompleted || false),
    };
  }

  public saveVideoProgress(
    classId: string,
    watchedSeconds: number,
    userId: string = ''
  ): ClassProgress {
    const cls = this.classes.find((c) => c.id === classId);
    const totalSec = cls ? cls.durationMinutes * 60 : 3600;
    const watchPct = Math.min(100, Math.round((watchedSeconds / totalSec) * 100));
    const isCompleted = watchPct >= 85 || (this.classProgressMap[classId]?.isCompleted ?? false);

    const progress: ClassProgress = {
      userId,
      classId,
      courseId: cls?.courseId || '',
      watchedSeconds,
      totalDurationSeconds: totalSec,
      watchPercentage: watchPct,
      isCompleted,
      lastWatchedAt: new Date().toISOString(),
    };

    this.classProgressMap[classId] = progress;
    if (cls) {
      cls.watchProgressSeconds = watchedSeconds;
      cls.watchPercentage = watchPct;
      cls.isCompleted = isCompleted;
    }

    this.saveToStorage();
    return progress;
  }

  public markClassCompleted(classId: string, userId: string = ''): void {
    const cls = this.classes.find((c) => c.id === classId);
    const totalSec = cls ? cls.durationMinutes * 60 : 3600;
    this.classProgressMap[classId] = {
      userId,
      classId,
      courseId: cls?.courseId || '',
      watchedSeconds: totalSec,
      totalDurationSeconds: totalSec,
      watchPercentage: 100,
      isCompleted: true,
      lastWatchedAt: new Date().toISOString(),
    };
    if (cls) cls.isCompleted = true;
    this.saveToStorage();
  }

  public getContinueLearning(userId: string = ''): {
    classItem: ClassItem;
    course?: Course;
    watchedSeconds: number;
    progressPercentage: number;
  } | null {
    // Find most recently watched uncompleted or partially watched class
    const activeProgressKeys = Object.keys(this.classProgressMap).filter(
      (k) => this.classProgressMap[k].watchedSeconds > 0
    );

    if (activeProgressKeys.length === 0) {
      const firstCls = this.classes[0];
      const crs = this.courses.find((c) => c.id === firstCls?.courseId);
      return firstCls
        ? {
            classItem: firstCls,
            course: crs,
            watchedSeconds: 0,
            progressPercentage: 0,
          }
        : null;
    }

    // Sort by last watched date
    activeProgressKeys.sort((a, b) => {
      const dateA = new Date(this.classProgressMap[a].lastWatchedAt).getTime();
      const dateB = new Date(this.classProgressMap[b].lastWatchedAt).getTime();
      return dateB - dateA;
    });

    const targetKey = activeProgressKeys[0];
    const targetProg = this.classProgressMap[targetKey];
    const targetClass = this.getClassById(targetKey);
    const targetCourse = targetClass ? this.getCourseById(targetClass.courseId) : undefined;

    if (!targetClass) return null;

    return {
      classItem: targetClass,
      course: targetCourse,
      watchedSeconds: targetProg.watchedSeconds,
      progressPercentage: targetProg.watchPercentage,
    };
  }

  public calculateCourseProgress(courseId: string): number {
    const courseClasses = this.classes.filter((c) => c.courseId === courseId);
    if (courseClasses.length === 0) return 0;
    const completed = courseClasses.filter((c) => this.classProgressMap[c.id]?.isCompleted).length;
    return Math.round((completed / courseClasses.length) * 100);
  }

  // ==================== LIVE CLASS METHODS ====================

  public getLiveClasses(statusFilter?: 'all' | 'live' | 'upcoming' | 'completed'): LiveClassItem[] {
    if (!statusFilter || statusFilter === 'all') return this.liveClasses;
    if (statusFilter === 'live') return this.liveClasses.filter((l) => l.status === 'live');
    if (statusFilter === 'upcoming') return this.liveClasses.filter((l) => l.status === 'scheduled');
    if (statusFilter === 'completed') return this.liveClasses.filter((l) => l.status === 'completed');
    return this.liveClasses;
  }

  public getLiveClassById(id: string): LiveClassItem | undefined {
    return this.liveClasses.find((l) => l.id === id);
  }

  public toggleLiveReminder(liveClassId: string): boolean {
    const target = this.liveClasses.find((l) => l.id === liveClassId);
    if (target) {
      target.isReminderSet = !target.isReminderSet;
      this.saveToStorage();
      return target.isReminderSet;
    }
    return false;
  }

  public scheduleLiveClass(data: Omit<LiveClassItem, 'id' | 'attendeeCount'>): LiveClassItem {
    const snapshot = this.createStateSnapshot();
    const newLive: LiveClassItem = {
      ...data,
      id: `live_${Date.now()}`,
      attendeeCount: 1,
    };
    this.liveClasses.unshift(newLive);
    this.saveToStorage();
    this.persistCoursesStateToBackend(snapshot).catch(() => {});
    return newLive;
  }

  public async scheduleLiveClassAsync(data: Omit<LiveClassItem, 'id' | 'attendeeCount'>): Promise<LiveClassItem> {
    const snapshot = this.createStateSnapshot();
    const newLive: LiveClassItem = {
      ...data,
      id: `live_${Date.now()}`,
      attendeeCount: 1,
    };
    this.liveClasses.unshift(newLive);
    this.saveToStorage();
    await this.persistCoursesStateToBackend(snapshot);
    return newLive;
  }

  public updateLiveClassStatus(
    id: string,
    status: 'scheduled' | 'live' | 'completed' | 'cancelled',
    recordingUrl?: string
  ): boolean {
    const snapshot = this.createStateSnapshot();
    const item = this.liveClasses.find((l) => l.id === id);
    if (!item) return false;
    item.status = status;
    if (recordingUrl) item.recordingUrl = recordingUrl;
    this.saveToStorage();
    this.persistCoursesStateToBackend(snapshot).catch(() => {});
    return true;
  }

  public async updateLiveClassStatusAsync(
    id: string,
    status: 'scheduled' | 'live' | 'completed' | 'cancelled',
    recordingUrl?: string
  ): Promise<boolean> {
    const snapshot = this.createStateSnapshot();
    const item = this.liveClasses.find((l) => l.id === id);
    if (!item) return false;
    item.status = status;
    if (recordingUrl) item.recordingUrl = recordingUrl;
    this.saveToStorage();
    await this.persistCoursesStateToBackend(snapshot);
    return true;
  }

  // ==================== QUIZ INTEGRATION ====================

  public submitClassQuiz(
    quizId: string,
    classId: string,
    courseId: string,
    userAnswers: Record<string, number>,
    userId: string = '',
    userName: string = 'শিক্ষার্থী'
  ): ClassQuizResult {
    const cls = this.getClassById(classId);
    const quiz = cls?.quiz || sampleClassQuizHSC;
    let correctCount = 0;

    quiz.questions.forEach((q) => {
      if (userAnswers[q.id] === q.correctAnswer) {
        correctCount += 1;
      }
    });

    const totalMarks = quiz.questions.length;
    const score = correctCount;
    const percentage = Math.round((score / totalMarks) * 100);
    const isPassed = score >= quiz.passMarks;

    const result: ClassQuizResult = {
      id: `qres_${Date.now()}`,
      quizId,
      classId,
      courseId,
      userId,
      userName,
      score,
      totalMarks,
      correctCount,
      incorrectCount: totalMarks - correctCount,
      percentage,
      isPassed,
      userAnswers,
      submittedAt: new Date().toISOString(),
    };

    this.quizResults.push(result);

    // If passed, also complete the class progress
    if (isPassed) {
      this.markClassCompleted(classId, userId);
    }

    this.saveToStorage();
    return result;
  }

  public getClassQuizResult(classId: string, userId: string = ''): ClassQuizResult | undefined {
    return this.quizResults.find((r) => r.classId === classId && r.userId === userId);
  }

  // ==================== UNIFIED BOOKMARKS ====================

  public getBookmarks(type?: 'all' | 'course' | 'class' | 'teacher' | 'note'): BookmarkItem[] {
    if (!type || type === 'all') return this.bookmarks;
    return this.bookmarks.filter((b) => b.itemType === type);
  }

  public isBookmarked(itemType: 'course' | 'class' | 'teacher' | 'note', itemId: string): boolean {
    return this.bookmarks.some((b) => b.itemType === itemType && b.itemId === itemId);
  }

  public toggleBookmark(
    itemType: 'course' | 'class' | 'teacher' | 'note',
    itemId: string,
    titleBn: string,
    subtitleBn?: string,
    thumbnailUrl?: string
  ): boolean {
    const idx = this.bookmarks.findIndex((b) => b.itemType === itemType && b.itemId === itemId);
    if (idx >= 0) {
      this.bookmarks.splice(idx, 1);
      this.saveToStorage();
      return false;
    } else {
      let resolvedUserId = '';
      try {
        const raw = localStorage.getItem('hasiblearn_auth_user_v2');
        if (raw) {
          const parsed = JSON.parse(raw);
          resolvedUserId = parsed?.uid || parsed?.id || '';
        }
      } catch {}
      this.bookmarks.unshift({
        id: `bm_${Date.now()}`,
        userId: resolvedUserId,
        itemType,
        itemId,
        titleBn,
        subtitleBn,
        thumbnailUrl,
        createdAt: new Date().toISOString(),
      });
      this.saveToStorage();
      return true;
    }
  }

  // ==================== TEACHER & ADMIN MANAGEMENT ====================

  public getTeachers(): TeacherProfile[] {
    return this.teachers;
  }

  public getTeacherById(id: string): TeacherProfile | undefined {
    return this.teachers.find((t) => t.id === id);
  }

  public getTeacherCourses(teacherId: string): Course[] {
    return this.courses.filter((c) => c.teacherId === teacherId);
  }

  public getTeacherClasses(teacherId: string): ClassItem[] {
    return this.classes.filter((c) => c.teacherId === teacherId);
  }

  private buildNewCourse(data: Partial<Course>, teacher: TeacherProfile): Course {
    const status = data.status || 'published';
    const course: Course & { isPublished?: boolean } = {
      id: `crs_${Date.now()}`,
      titleBn: data.titleBn || 'নতুন কোর্স',
      titleEn: data.titleEn || 'New Course',
      category: data.category || 'HSC',
      descriptionBn: data.descriptionBn || '',
      thumbnailUrl:
        data.thumbnailUrl ||
        'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=600&q=80',
      teacherId: teacher.id,
      teacherNameBn: teacher.name,
      teacherAvatarUrl: teacher.avatarUrl,
      teacherBioBn: teacher.bioBn,
      subjectId: data.subjectId || 'math',
      subjectNameBn: data.subjectNameBn || 'উচ্চতর গণিত',
      topicId: data.topicId,
      topicNameBn: data.topicNameBn,
      subtopicId: data.subtopicId,
      subtopicNameBn: data.subtopicNameBn,
      subjectsCount: 1,
      totalClasses: 0,
      totalDurationHours: data.totalDurationHours || 10,
      enrolledStudents: 1,
      rating: 5.0,
      reviewCount: 1,
      isPremium: data.isPremium || false,
      priceBn: data.isPremium ? (data.priceBn || '৳ ৪৯৯') : 'ফ্রি',
      priceAmount: data.isPremium ? (data.priceAmount || 499) : 0,
      scheduleBn: data.scheduleBn || 'সপ্তাহে ৩ দিন',
      whatYouWillLearn: data.whatYouWillLearn || ['কোর্সের বিষয়বস্তু আয়ত্ত করা', 'মডেল টেস্ট সমাধান'],
      requirements: data.requirements || ['খাতা ও কলম'],
      classes: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status,
      isPublished: status === 'published',
    };
    return course;
  }

  public createCourse(data: Partial<Course>, teacher: TeacherProfile): Course {
    const snapshot = this.createStateSnapshot();
    const newCourse = this.buildNewCourse(data, teacher);
    this.courses.unshift(newCourse);
    this.saveToStorage();
    this.persistCoursesStateToBackend(snapshot).catch(() => {});
    return newCourse;
  }

  public async createCourseAsync(data: Partial<Course>, teacher: TeacherProfile): Promise<Course> {
    const snapshot = this.createStateSnapshot();
    const newCourse = this.buildNewCourse(data, teacher);
    this.courses.unshift(newCourse);
    this.saveToStorage();
    await this.persistCoursesStateToBackend(snapshot);
    return newCourse;
  }

  public updateCourse(courseId: string, updates: Partial<Course>): Course | undefined {
    const idx = this.courses.findIndex((c) => c.id === courseId);
    if (idx === -1) return undefined;
    const snapshot = this.createStateSnapshot();
    const nextStatus = updates.status || this.courses[idx].status || 'published';
    this.courses[idx] = {
      ...this.courses[idx],
      ...updates,
      status: nextStatus,
      isPublished: nextStatus === 'published',
      updatedAt: new Date().toISOString(),
    } as Course;
    this.saveToStorage();
    this.persistCoursesStateToBackend(snapshot).catch(() => {});
    return this.courses[idx];
  }

  public async updateCourseAsync(courseId: string, updates: Partial<Course>): Promise<Course> {
    const idx = this.courses.findIndex((c) => c.id === courseId);
    if (idx === -1) throw new Error('কোর্সটি খুঁজে পাওয়া যায়নি।');
    const snapshot = this.createStateSnapshot();
    const nextStatus = updates.status || this.courses[idx].status || 'published';
    this.courses[idx] = {
      ...this.courses[idx],
      ...updates,
      status: nextStatus,
      isPublished: nextStatus === 'published',
      updatedAt: new Date().toISOString(),
    } as Course;
    this.saveToStorage();
    await this.persistCoursesStateToBackend(snapshot);
    return this.courses.find((c) => c.id === courseId) || this.courses[idx];
  }

  public deleteCourse(courseId: string): boolean {
    const initialLen = this.courses.length;
    const snapshot = this.createStateSnapshot();
    this.courses = this.courses.filter((c) => c.id !== courseId);
    this.classes = this.classes.filter((cl) => cl.courseId !== courseId);
    if (this.courses.length >= initialLen) return false;
    this.saveToStorage();
    this.persistCoursesStateToBackend(snapshot).catch(() => {});
    return true;
  }

  public async deleteCourseAsync(courseId: string): Promise<boolean> {
    const initialLen = this.courses.length;
    const snapshot = this.createStateSnapshot();
    this.courses = this.courses.filter((c) => c.id !== courseId);
    this.classes = this.classes.filter((cl) => cl.courseId !== courseId);
    if (this.courses.length >= initialLen) return false;
    this.saveToStorage();
    await this.persistCoursesStateToBackend(snapshot);
    return true;
  }

  private buildNewClass(data: Partial<ClassItem> & { courseId: string; titleBn: string }): ClassItem {
    const course = this.courses.find((c) => c.id === data.courseId);
    const order = (this.classes.filter((cl) => cl.courseId === data.courseId).length || 0) + 1;

    return {
      id: `cls_${Date.now()}`,
      courseId: data.courseId,
      order,
      subjectId: data.subjectId || course?.subjectId || 'math',
      subjectNameBn: data.subjectNameBn || course?.subjectNameBn,
      topicId: data.topicId || course?.topicId,
      topicNameBn: data.topicNameBn || course?.topicNameBn,
      subtopicId: data.subtopicId || course?.subtopicId,
      subtopicNameBn: data.subtopicNameBn || course?.subtopicNameBn,
      titleBn: data.titleBn,
      descriptionBn: data.descriptionBn || '',
      type: data.type || 'recorded',
      teacherId: data.teacherId || course?.teacherId || 't_hasib',
      teacherNameBn: data.teacherNameBn || course?.teacherNameBn || 'ইন্সট্রাক্টর',
      teacherAvatarUrl: data.teacherAvatarUrl || course?.teacherAvatarUrl,
      durationMinutes: data.durationMinutes || 45,
      videoUrl: data.videoUrl || '',
      videoProvider: data.videoProvider || 'storage',
      thumbnailUrl:
        data.thumbnailUrl ||
        course?.thumbnailUrl ||
        'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=600&q=80',
      pdfUrl: data.pdfUrl,
      notesSummaryBn: data.notesSummaryBn,
      hasQuiz: !!data.hasQuiz,
      materials: data.materials || [],
      isCompleted: false,
      isPremium: course?.isPremium || false,
    };
  }

  public addClassToCourse(data: Partial<ClassItem> & { courseId: string; titleBn: string }): ClassItem {
    const snapshot = this.createStateSnapshot();
    const newClass = this.buildNewClass(data);
    this.classes.push(newClass);
    const course = this.courses.find((c) => c.id === data.courseId);
    if (course) {
      course.totalClasses = (course.totalClasses || 0) + 1;
      course.classes = this.classes.filter((c) => c.courseId === course.id);
    }
    this.saveToStorage();
    this.persistCoursesStateToBackend(snapshot).catch(() => {});
    return newClass;
  }

  public async addClassToCourseAsync(
    data: Partial<ClassItem> & { courseId: string; titleBn: string }
  ): Promise<ClassItem> {
    const snapshot = this.createStateSnapshot();
    const newClass = this.buildNewClass(data);
    this.classes.push(newClass);
    const course = this.courses.find((c) => c.id === data.courseId);
    if (course) {
      course.totalClasses = (course.totalClasses || 0) + 1;
      course.classes = this.classes.filter((c) => c.courseId === course.id);
    }
    this.saveToStorage();
    await this.persistCoursesStateToBackend(snapshot);
    return newClass;
  }

  public updateClass(classId: string, updates: Partial<ClassItem>): ClassItem | undefined {
    const idx = this.classes.findIndex((c) => c.id === classId);
    if (idx === -1) return undefined;
    const snapshot = this.createStateSnapshot();
    this.classes[idx] = { ...this.classes[idx], ...updates };
    this.saveToStorage();
    this.persistCoursesStateToBackend(snapshot).catch(() => {});
    return this.classes[idx];
  }

  public async updateClassAsync(classId: string, updates: Partial<ClassItem>): Promise<ClassItem> {
    const idx = this.classes.findIndex((c) => c.id === classId);
    if (idx === -1) throw new Error('ক্লাসটি খুঁজে পাওয়া যায়নি।');
    const snapshot = this.createStateSnapshot();
    this.classes[idx] = { ...this.classes[idx], ...updates };
    this.saveToStorage();
    await this.persistCoursesStateToBackend(snapshot);
    return this.classes.find((c) => c.id === classId) || this.classes[idx];
  }

  public deleteClass(classId: string): boolean {
    const target = this.classes.find((c) => c.id === classId);
    if (!target) return false;
    const snapshot = this.createStateSnapshot();
    this.classes = this.classes.filter((c) => c.id !== classId);
    const course = this.courses.find((c) => c.id === target.courseId);
    if (course) {
      course.totalClasses = Math.max(0, (course.totalClasses || 1) - 1);
    }
    this.saveToStorage();
    this.persistCoursesStateToBackend(snapshot).catch(() => {});
    return true;
  }

  public async deleteClassAsync(classId: string): Promise<boolean> {
    const target = this.classes.find((c) => c.id === classId);
    if (!target) return false;
    const snapshot = this.createStateSnapshot();
    this.classes = this.classes.filter((c) => c.id !== classId);
    const course = this.courses.find((c) => c.id === target.courseId);
    if (course) {
      course.totalClasses = Math.max(0, (course.totalClasses || 1) - 1);
    }
    this.saveToStorage();
    await this.persistCoursesStateToBackend(snapshot);
    return true;
  }

  public postTeacherAnnouncement(courseId: string, teacherId: string, titleBn: string, messageBn: string): void {
    const course = this.courses.find((c) => c.id === courseId);
    if (!course) return;
    const snapshot = this.createStateSnapshot();
    if (!course.announcements) course.announcements = [];
    course.announcements.unshift({
      id: `an_${Date.now()}`,
      date: 'আজকে',
      titleBn,
      messageBn,
    });
    this.saveToStorage();
    this.persistCoursesStateToBackend(snapshot).catch(() => {});
  }

  public async postTeacherAnnouncementAsync(
    courseId: string,
    teacherId: string,
    titleBn: string,
    messageBn: string
  ): Promise<void> {
    const course = this.courses.find((c) => c.id === courseId);
    if (!course) throw new Error('কোর্সটি খুঁজে পাওয়া যায়নি।');
    const snapshot = this.createStateSnapshot();
    if (!course.announcements) course.announcements = [];
    course.announcements.unshift({
      id: `an_${Date.now()}`,
      date: 'আজকে',
      titleBn,
      messageBn,
    });
    this.saveToStorage();
    await this.persistCoursesStateToBackend(snapshot);
  }
}

export const courseService = new CourseService();
