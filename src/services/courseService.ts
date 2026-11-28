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
import { teachersData, sampleMCQs } from '../data/mockData';
import { hierarchyService } from './hierarchyService';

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
const sampleMaterialsHSC: ClassMaterial[] = [
  {
    id: 'mat_01',
    titleBn: 'ক্যালকুলাস ও অন্তরীকরণ মাস্টার লেকচার শিট (PDF)',
    type: 'pdf',
    url: 'https://example.com/notes/calculus_master.pdf',
    fileSize: '৩.৪ MB',
    pageCount: 18,
    descriptionBn: 'বুয়েট, ঢাবি ও এইচএসসি বোর্ড পরীক্ষার বিগত ১০ বছরের অন্তরীকরণ প্রশ্ন ও শর্টকাট টেকনিক।',
    isPremium: false,
  },
  {
    id: 'mat_02',
    titleBn: 'সকল ত্রিকোণমিতি ও লিমিট সূত্র চার্ট (Handnote)',
    type: 'note',
    url: 'https://example.com/notes/formula_chart.pdf',
    fileSize: '১.৮ MB',
    pageCount: 6,
    descriptionBn: 'এক নজরে সকল প্রয়োজনীয় সূত্র ও দ্রুত সমাধান অ্যালগরিদম।',
    isPremium: false,
  },
  {
    id: 'mat_03',
    titleBn: 'অনুশীলনী প্র্যাকটিস প্রশ্নমালা (১০টি গাণিতিক সমস্যা)',
    type: 'practice_questions',
    url: 'https://example.com/notes/practice_01.pdf',
    fileSize: '১.২ MB',
    pageCount: 4,
    descriptionBn: 'ক্লাস শেষে নিজে নিজে সমাধানের জন্য স্পেশাল হোমওয়ার্ক।',
    isPremium: false,
  },
];

const sampleClassQuizHSC: ClassQuiz = {
  id: 'quiz_cls_01',
  classId: 'cls_rec_01',
  courseId: 'course_hsc_math',
  titleBn: 'ক্যালকুলাস ও লিমিট ক্লাস কুইজ (১০ MCQ)',
  descriptionBn: 'ক্লাসের লেকচার বোঝার পর নিজের দখল যাচাই করুন। পাস নম্বর: ৪',
  passMarks: 4,
  totalMarks: 6,
  durationMinutes: 10,
  questions: sampleMCQs.slice(0, 6),
};

// Initial Seed Classes
export const initialClasses: ClassItem[] = [];

// Initial Seed Live Classes
export const initialLiveClasses: LiveClassItem[] = [];

// Initial Seed Courses
export const initialCourses: Course[] = [
  {
    id: 'course_hsc_math',
    titleBn: 'HSC উচ্চতর গণিত সম্পূর্ণ A to Z মাস্টার প্রোগ্রাম',
    titleEn: 'HSC Higher Math Master Program',
    category: 'HSC',
    descriptionBn: 'এইচএসসি ২০২৬ এবং ২০২৫ ব্যাচের শিক্ষার্থীদের জন্য ১ম ও ২য় পত্রের প্রতিটি অধ্যায়ের খুঁটিনাটি, সৃজনশীল ও শর্টকাট MCQ সমাধান।',
    thumbnailUrl: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=600&q=80',
    teacherId: 't_hasib',
    teacherNameBn: 'হাসিবুল হাসান (Hasib Sir)',
    teacherAvatarUrl: '',
    teacherBioBn: 'বুয়েট স্নাতক, উচ্চতর গণিতে ৮+ বছরের অভিজ্ঞ শিক্ষক। ১০,০০০+ শিক্ষার্থীকে শীর্ষ প্রতিষ্ঠানে ভর্তির পথপ্রদর্শক।',
    subjectId: 'math',
    subjectNameBn: 'উচ্চতর গণিত',
    topicId: 'top_math_calc',
    topicNameBn: 'ক্যালকুলাস ও বীজগণিত',
    subtopicId: 'sub_math_diff',
    subtopicNameBn: 'অন্তরীকরণ ও ত্রিকোণমিতি',
    subjectsCount: 1,
    totalClasses: 32,
    totalDurationHours: 28,
    completedClasses: 18,
    enrolledStudents: 6420,
    rating: 4.95,
    reviewCount: 428,
    isPremium: false,
    priceBn: 'ফ্রি অ্যাক্সেস (বিনামূল্যে)',
    priceAmount: 0,
    scheduleBn: 'শনি, সোম, বুধ (রাত ৮:০০ টা)',
    whatYouWillLearn: [
      'উচ্চতর গণিত ১ম ও ২য় পত্রের সকল অধ্যায়ের বেসিক কনসেপ্ট ক্লিয়ারিং',
      'বোর্ড পরীক্ষায় শতভাগ কমন পাওয়ার উপযোগী সৃজনশীল প্রশ্ন সমাধান',
      'বুয়েট ও ঢাকা বিশ্ববিদ্যালয় ভর্তি পরীক্ষার জন্য ক্যালকুলেটর শর্টকাট হ্যাকস',
      'অধ্যায়ভিত্তিক লাইভ MCQ মক টেস্ট ও রিয়েলটাইম লিডারবোর্ড র‍্যাংকিং',
      'লেকচার ভিত্তিক এক্সক্লুসিভ ডাউনলোডযোগ্য PDF হ্যান্ডনোট',
    ],
    requirements: [
      'মাধ্যমিক বা উচ্চমাধ্যমিক স্তরের মৌলিক গণিত জ্ঞান',
      'নিয়মিত অনুশীলন করার আগ্রহ ও খাতা-কলম',
    ],
    announcements: [
      { id: 'an_01', date: '১৫ ফেব্রুয়ারি', titleBn: 'ক্যালকুলাস লাইভ ক্লাসের প্রস্তুতি', messageBn: 'আজ রাত ৮টায় ক্যালকুলাসের লাইভ ক্লাস হবে। সবাই সময়মতো হ্যান্ডনোট নিয়ে যুক্ত হোন।' },
      { id: 'an_02', date: '১০ ফেব্রুয়ারি', titleBn: 'দ্বিঘাত সমীকরণ প্র্যাকটিস শিট', messageBn: 'অধ্যায় ২ এর প্র্যাকটিস শিট ও ক্লাস কুইজ আপলোড করা হয়েছে।' },
    ],
    classes: initialClasses.filter((c) => c.courseId === 'course_hsc_math'),
    createdAt: '2026-01-10T00:00:00Z',
    updatedAt: '2026-02-15T00:00:00Z',
    status: 'published',
    isBookmarked: true,
    userProgressPercentage: 65,
  },
  {
    id: 'course_bcs_special',
    titleBn: '৪৬তম বিসিএস ও সরকারি চাকরি স্পেশাল ফাউন্ডেশন কোর্স',
    titleEn: '46th BCS & Gov Job Foundation',
    category: 'BCS',
    descriptionBn: 'বিসিএস প্রিলিমিনারি ও ব্যাংক পরীক্ষার সাধারণ জ্ঞান, বাংলাদেশ বিষয়াবলী, বাংলা ও গণিতের ২০০ নম্বরের পূর্ণাঙ্গ প্রস্তুতি।',
    thumbnailUrl: 'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&w=600&q=80',
    teacherId: 't_rafiq',
    teacherNameBn: 'ড. রফিকুল ইসলাম',
    teacherAvatarUrl: '',
    teacherBioBn: 'সাবেক বিসিএস ক্যাডার ও ইতিহাস গবেষক। বিসিএস ও ব্যাংক প্রস্তুতিতে ১৫+ বছরের নির্ভরযোগ্য অভিজ্ঞ পরামর্শক।',
    subjectId: 'gk',
    subjectNameBn: 'সাধারণ জ্ঞান ও বাংলাদেশ বিষয়াবলী',
    topicId: 'top_gk_liberation',
    topicNameBn: 'মুক্তিযুদ্ধ ও সংবিধান',
    subtopicId: 'sub_gk_sectors',
    subtopicNameBn: 'সেক্টর ও ভৌগোলিক ইতিহাস',
    subjectsCount: 3,
    totalClasses: 48,
    totalDurationHours: 42,
    completedClasses: 12,
    enrolledStudents: 8900,
    rating: 4.92,
    reviewCount: 610,
    isPremium: true,
    priceBn: '৳ ৪৯৯ (প্রিমিয়াম)',
    priceAmount: 499,
    discountPriceBn: '৳ ৯৯৯',
    scheduleBn: 'রবি, মঙ্গল, বৃহস্পতি (রাত ৯:০০ টা)',
    whatYouWillLearn: [
      '১৯৪৭ থেকে ১৯৭১ পর্যন্ত সকল ঐতিহাসিক ঘটনার নিখুঁত ক্রনোলজি',
      'সংবিধানের সকল গুরুত্বপূর্ণ অনুচ্ছেদ ও সংশোধনীর শর্টকাট মনে রাখার উপায়',
      'বিগত ১০ বছরের বিসিএস প্রিলিমিনারি প্রশ্ন সমাধান ও এনালাইসিস',
      'আন্তর্জাতিক বিষয়াবলী ও সাম্প্রতিক বিশ্ব ঘটনাবলীর নিয়মিত আপডেট',
    ],
    requirements: [
      'স্নাতক/ডিগ্রি শিক্ষার্থী বা বিসিএস পরীক্ষার্থী',
    ],
    announcements: [
      { id: 'an_03', date: '১২ ফেব্রুয়ারি', titleBn: 'সংবিধান স্পেশাল নোট উন্মুক্ত', messageBn: 'বাংলাদেশ সংবিধানের স্পেশাল হ্যান্ডনোট লাইব্রেরিতে উন্মুক্ত হয়েছে।' },
    ],
    classes: initialClasses.filter((c) => c.courseId === 'course_bcs_special'),
    createdAt: '2026-01-05T00:00:00Z',
    updatedAt: '2026-02-12T00:00:00Z',
    status: 'published',
    isBookmarked: false,
    userProgressPercentage: 80,
  },
  {
    id: 'course_eng_grammar',
    titleBn: 'English Grammar & Vocabulary Hacks (Admission & BCS)',
    titleEn: 'Grammar & Vocabulary Hacks',
    category: 'Admission',
    descriptionBn: 'বিশ্ববিদ্যালয় ভর্তি ও সরকারি চাকরির জন্য নিয়ম মুখস্থ ছাড়া সহজে ইংরেজি শেখার স্পেশাল ক্র্যাশ কোর্স।',
    thumbnailUrl: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=600&q=80',
    teacherId: 't_nusrat',
    teacherNameBn: 'নুসরাত জাহান ম্যাম',
    teacherAvatarUrl: '',
    teacherBioBn: 'ঢাকা বিশ্ববিদ্যালয় ইংরেজি বিভাগ। আইইএলটিএস ৮.৫ ও ভর্তি পরীক্ষার শীর্ষ ট্রেইনার।',
    subjectId: 'english',
    subjectNameBn: 'English Language',
    topicId: 'top_eng_parts',
    topicNameBn: 'Grammar Rules & Preposition',
    subtopicId: 'sub_eng_prep',
    subtopicNameBn: 'Vocabulary & Idioms',
    subjectsCount: 1,
    totalClasses: 24,
    totalDurationHours: 20,
    completedClasses: 5,
    enrolledStudents: 5200,
    rating: 4.88,
    reviewCount: 312,
    isPremium: true,
    priceBn: '৳ ২৯৯ (প্রিমিয়াম)',
    priceAmount: 299,
    discountPriceBn: '৳ ৫৯৯',
    scheduleBn: 'সোম, বৃহস্পতি (সন্ধ্যা ৭:৩০ টা)',
    whatYouWillLearn: [
      'Confusing Prepositions & Idioms মনে রাখার পিক্টোরিয়াল টেকনিক',
      'Sentence Correction ও Identification of Parts of Speech',
      'বিশ্ববিদ্যালয় ভর্তি পরীক্ষার বিগত বছরের ৫০ সেট প্রশ্ন সলভ',
    ],
    requirements: ['মৌলিক ইংরেজি ব্যাকরণ সম্পর্কে প্রাথমিক ধারণা'],
    classes: initialClasses.filter((c) => c.courseId === 'course_eng_grammar'),
    createdAt: '2026-01-20T00:00:00Z',
    updatedAt: '2026-02-14T00:00:00Z',
    status: 'published',
    isBookmarked: false,
    userProgressPercentage: 25,
  },
];

class CourseService {
  private courses: Course[] = [];
  private classes: ClassItem[] = [];
  private liveClasses: LiveClassItem[] = [];
  private teachers: TeacherProfile[] = [...teachersData];
  private enrolledCourseIds: Set<string> = new Set(['course_hsc_math', 'course_bcs_special']);
  private classProgressMap: Record<string, ClassProgress> = {};
  private bookmarks: BookmarkItem[] = [];
  private quizResults: ClassQuizResult[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const savedCourses = localStorage.getItem(STORAGE_KEYS.COURSES);
      this.courses = savedCourses ? JSON.parse(savedCourses) : [...initialCourses];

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
        this.classProgressMap = JSON.parse(savedProg);
      } else {
        // Seed initial progress for demo
        this.classProgressMap['cls_rec_01'] = {
          userId: 'usr_hasib_01',
          classId: 'cls_rec_01',
          courseId: 'course_hsc_math',
          watchedSeconds: 1020,
          totalDurationSeconds: 48 * 60,
          watchPercentage: 35,
          isCompleted: false,
          lastWatchedAt: new Date().toISOString(),
        };
        this.classProgressMap['cls_rec_02'] = {
          userId: 'usr_hasib_01',
          classId: 'cls_rec_02',
          courseId: 'course_hsc_math',
          watchedSeconds: 42 * 60,
          totalDurationSeconds: 42 * 60,
          watchPercentage: 100,
          isCompleted: true,
          lastWatchedAt: new Date().toISOString(),
        };
      }

      const savedBookmarks = localStorage.getItem(STORAGE_KEYS.BOOKMARKS);
      if (savedBookmarks) {
        this.bookmarks = JSON.parse(savedBookmarks);
      } else {
        this.bookmarks = [
          {
            id: 'bm_01',
            userId: 'usr_hasib_01',
            itemType: 'course',
            itemId: 'course_hsc_math',
            titleBn: 'HSC উচ্চতর গণিত সম্পূর্ণ A to Z মাস্টার প্রোগ্রাম',
            subtitleBn: 'হাসিবুল হাসান (Hasib Sir) • উচ্চতর গণিত',
            thumbnailUrl: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=600&q=80',
            createdAt: new Date().toISOString(),
          },
          {
            id: 'bm_02',
            userId: 'usr_hasib_01',
            itemType: 'class',
            itemId: 'cls_rec_01',
            titleBn: 'ক্লাস ০১: লিমিটের ধারণা ও মূল নিয়মে অন্তরীকরণ',
            subtitleBn: 'HSC উচ্চতর গণিত • ৪৫ মিনিট',
            thumbnailUrl: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=600&q=80',
            createdAt: new Date().toISOString(),
          },
        ];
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

  public enrollCourse(courseId: string, userId: string = 'usr_hasib_01'): boolean {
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

  public getEnrolledCourses(userId: string = 'usr_hasib_01'): CourseProgressSummary[] {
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
    userId: string = 'usr_hasib_01'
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

  public markClassCompleted(classId: string, userId: string = 'usr_hasib_01'): void {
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

  public getContinueLearning(userId: string = 'usr_hasib_01'): {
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
    const newLive: LiveClassItem = {
      ...data,
      id: `live_${Date.now()}`,
      attendeeCount: 1,
    };
    this.liveClasses.unshift(newLive);
    this.saveToStorage();
    return newLive;
  }

  public updateLiveClassStatus(
    id: string,
    status: 'scheduled' | 'live' | 'completed' | 'cancelled',
    recordingUrl?: string
  ): boolean {
    const item = this.liveClasses.find((l) => l.id === id);
    if (!item) return false;
    item.status = status;
    if (recordingUrl) item.recordingUrl = recordingUrl;
    this.saveToStorage();
    return true;
  }

  // ==================== QUIZ INTEGRATION ====================

  public submitClassQuiz(
    quizId: string,
    classId: string,
    courseId: string,
    userAnswers: Record<string, number>,
    userId: string = 'usr_hasib_01',
    userName: string = 'হাসিবুল হাসান'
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

  public getClassQuizResult(classId: string, userId: string = 'usr_hasib_01'): ClassQuizResult | undefined {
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
      this.bookmarks.unshift({
        id: `bm_${Date.now()}`,
        userId: 'usr_hasib_01',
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

  public createCourse(data: Partial<Course>, teacher: TeacherProfile): Course {
    const newCourse: Course = {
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
      status: 'published',
    };

    this.courses.unshift(newCourse);
    this.saveToStorage();
    return newCourse;
  }

  public updateCourse(courseId: string, updates: Partial<Course>): Course | undefined {
    const idx = this.courses.findIndex((c) => c.id === courseId);
    if (idx === -1) return undefined;
    this.courses[idx] = {
      ...this.courses[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.saveToStorage();
    return this.courses[idx];
  }

  public deleteCourse(courseId: string): boolean {
    const initialLen = this.courses.length;
    this.courses = this.courses.filter((c) => c.id !== courseId);
    this.classes = this.classes.filter((cl) => cl.courseId !== courseId);
    this.saveToStorage();
    return this.courses.length < initialLen;
  }

  public addClassToCourse(data: Partial<ClassItem> & { courseId: string; titleBn: string }): ClassItem {
    const course = this.courses.find((c) => c.id === data.courseId);
    const order = (this.classes.filter((cl) => cl.courseId === data.courseId).length || 0) + 1;

    const newClass: ClassItem = {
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
      videoUrl: data.videoUrl || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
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

    this.classes.push(newClass);
    if (course) {
      course.totalClasses = (course.totalClasses || 0) + 1;
      course.classes = this.classes.filter((c) => c.courseId === course.id);
    }
    this.saveToStorage();
    return newClass;
  }

  public updateClass(classId: string, updates: Partial<ClassItem>): ClassItem | undefined {
    const idx = this.classes.findIndex((c) => c.id === classId);
    if (idx === -1) return undefined;
    this.classes[idx] = { ...this.classes[idx], ...updates };
    this.saveToStorage();
    return this.classes[idx];
  }

  public deleteClass(classId: string): boolean {
    const target = this.classes.find((c) => c.id === classId);
    if (!target) return false;
    this.classes = this.classes.filter((c) => c.id !== classId);
    const course = this.courses.find((c) => c.id === target.courseId);
    if (course) {
      course.totalClasses = Math.max(0, (course.totalClasses || 1) - 1);
    }
    this.saveToStorage();
    return true;
  }

  public postTeacherAnnouncement(courseId: string, teacherId: string, titleBn: string, messageBn: string): void {
    const course = this.courses.find((c) => c.id === courseId);
    if (!course) return;
    if (!course.announcements) course.announcements = [];
    course.announcements.unshift({
      id: `an_${Date.now()}`,
      date: 'আজকে',
      titleBn,
      messageBn,
    });
    this.saveToStorage();
  }
}

export const courseService = new CourseService();
