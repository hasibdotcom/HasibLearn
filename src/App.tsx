import React, { useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react';
import { MotionConfig } from 'motion/react';
import { BookOpen, Sparkles } from 'lucide-react';
import {
  ScreenType,
  BottomNavTab,
  UserProfile,
  Subject,
  Chapter,
  Exam,
  ExamSubmission,
  Course,
  ClassItem,
  LiveClassItem,
  MCQQuestion,
} from './types';
import { subjectsData } from './data/mockData';
import { authService } from './services/authService';
import { progressGamificationService } from './services/progressGamificationService';
import { examService } from './services/examService';
import { courseService } from './services/courseService';
import { questionBankService } from './services/questionBankService';
import { settingsService } from './services/settingsService';

// Common Layout Components
import { MobileContainer } from './components/common/MobileContainer';
import { Header } from './components/common/Header';
import { BottomNav } from './components/common/BottomNav';
import { LogoIntroAnimation } from './components/common/LogoIntroAnimation';
import { HasibLearnLogo } from './components/common/HasibLearnLogo';
import { GlobalWatermarkLogo } from './components/common/GlobalWatermarkLogo';
import { LiveNoticeBanner } from './components/common/LiveNoticeBanner';
import { AppUpdateModal } from './components/common/AppUpdateModal';
import { AppErrorBoundary } from './components/common/AppErrorBoundary';
import { OtpScreenFloatingBanner } from './components/auth/OtpScreenFloatingBanner';
import { liveUpdateService } from './services/liveUpdateService';

// Pages
import { SplashScreen } from './components/pages/SplashScreen';
import { LoginScreen } from './components/pages/LoginScreen';
import { SignUpScreen } from './components/pages/SignUpScreen';
import { ForgotPasswordScreen } from './components/pages/ForgotPasswordScreen';
import { HomeScreen } from './components/pages/HomeScreen';
import { SubjectsScreen } from './components/pages/SubjectsScreen';
import { ChapterListScreen } from './components/pages/ChapterListScreen';
import { MCQExamScreen } from './components/pages/MCQExamScreen';
import { QuizResultScreen } from './components/pages/QuizResultScreen';
import { NotesPDFScreen } from './components/pages/NotesPDFScreen';
import { LeaderboardScreen } from './components/pages/LeaderboardScreen';
import { StudentProgressScreen } from './components/pages/StudentProgressScreen';
import { NotificationsScreen } from './components/pages/NotificationsScreen';
import { ProfileScreen } from './components/pages/ProfileScreen';
import { SettingsScreen } from './components/pages/SettingsScreen';

// Enhanced Platform Screens
import { QuestionBankScreen } from './components/pages/QuestionBankScreen';
import { CustomExamCreatorScreen } from './components/pages/CustomExamCreatorScreen';
import { ExamHubScreen } from './components/pages/ExamHubScreen';
import { CoursesClassesScreen } from './components/pages/CoursesClassesScreen';
import { CourseDetailScreen } from './components/pages/CourseDetailScreen';
import { ClassDetailScreen } from './components/pages/ClassDetailScreen';
import { LiveClassRoomScreen } from './components/pages/LiveClassRoomScreen';
import { BookmarksScreen } from './components/pages/BookmarksScreen';
import { TeachersScreen } from './components/pages/TeachersScreen';
import { TeacherDashboardScreen } from './components/pages/TeacherDashboardScreen';
import { QuestionCreatorScreen } from './components/pages/QuestionCreatorScreen';
import { AdminPanelScreen } from './components/pages/AdminPanelScreen';
import { CertificateVerifyScreen } from './components/pages/CertificateVerifyScreen';
import { VisualCmsEditorScreen } from './components/cms/VisualCmsEditorScreen';
import { SearchScreen } from './components/pages/SearchScreen';
import { PremiumPlanScreen } from './components/pages/PremiumPlanScreen';
import { SyllabusScreen } from './components/pages/SyllabusScreen';
import { StudyScreen } from './components/pages/StudyScreen';
import { BcsPreliminaryCategoryScreen } from './components/pages/BcsPreliminaryCategoryScreen';
import { TeacherRecruitmentCategoryScreen } from './components/pages/TeacherRecruitmentCategoryScreen';
import { BankJobsCategoryScreen } from './components/pages/BankJobsCategoryScreen';
import { MinistriesCategoryScreen } from './components/pages/MinistriesCategoryScreen';
import { EduOfficerCategoryScreen } from './components/pages/EduOfficerCategoryScreen';
import { JudicialServiceCategoryScreen } from './components/pages/JudicialServiceCategoryScreen';
import { AdmissionCategoryScreen } from './components/pages/AdmissionCategoryScreen';
import { DynamicCategoryHubScreen, CategoryHubContext } from './components/pages/DynamicCategoryHubScreen';
import {
  PublicLegalPage,
  PublicLegalKind,
  resolvePublicLegalKindFromPath,
} from './components/pages/PublicLegalPage';
import { UniversalModal } from './components/common/UniversalModal';
import { navigationService } from './services/navigationService';

// Global Admin Edit Mode & Universal CMS Architecture
import { AdminEditProvider, useAdminEdit } from './context/AdminEditContext';
import { AdminModePreviewBanner } from './components/cms/AdminModePreviewBanner';
import { GlobalAdminToolbar } from './components/cms/GlobalAdminToolbar';
import { AdminLocationBar } from './components/cms/AdminLocationBar';
import { AdminLocationState, parseAdminLocationFromUrl } from './utils/adminLocationLink';
import { UniversalAdminEditorModal } from './components/cms/UniversalAdminEditorModal';
import { UniversalAddModal } from './components/cms/UniversalAddModal';
import { DeleteConfirmModal } from './components/cms/DeleteConfirmModal';
import { VersionHistoryModal } from './components/cms/VersionHistoryModal';
import { DynamicFormatModal } from './components/cms/DynamicFormatModal';
import { ReorderModal } from './components/cms/ReorderModal';
import { GlobalThemeEditorModal } from './components/cms/GlobalThemeEditorModal';
import { GlobalHeaderNavEditorModal } from './components/cms/GlobalHeaderNavEditorModal';

const SCREEN_ROUTE_ALIASES: Record<string, ScreenType> = {
  live_class_room: 'live_class',
  teacher_profile: 'teachers',
  certificates: 'certificate_verify',
  certificate: 'certificate_verify',
  admin_courses: 'admin_panel',
  my_courses: 'courses',
  qbank: 'question_bank',
  exams: 'exam_hub',
  result: 'quiz_result',
  ai_assistant: 'home',
  ai_math: 'home',
  ai_study_plan: 'home',
  ai_question_generator: 'home',
};

const RENDERABLE_SCREENS = new Set<string>([
  'splash',
  'login',
  'signup',
  'forgot_password',
  'home',
  'study',
  'subjects',
  'syllabus',
  'chapters',
  'question_bank',
  'bcs_preli',
  'teacher_recruitment',
  'bank_jobs',
  'ministries',
  'edu_officer',
  'judicial',
  'admission',
  'category_hub',
  'custom_exam_creator',
  'exam_hub',
  'courses',
  'course_detail',
  'class_detail',
  'live_class',
  'bookmarks',
  'teachers',
  'teacher_dashboard',
  'question_creator',
  'admin_panel',
  'search',
  'premium',
  'exam',
  'quiz_result',
  'notes',
  'leaderboard',
  'progress',
  'notifications',
  'profile',
  'settings',
  'certificate_verify',
  'visual_cms_editor',
]);

function normalizeScreenRoute(raw: string): ScreenType {
  const clean = String(raw || '').trim().toLowerCase();
  if (!clean) return 'home';
  if (clean in SCREEN_ROUTE_ALIASES) {
    return SCREEN_ROUTE_ALIASES[clean];
  }
  if (RENDERABLE_SCREENS.has(clean)) {
    return clean as ScreenType;
  }
  return 'home';
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => authService.getCurrentUserSync());
  const [authLoading, setAuthLoading] = useState<boolean>(!authService.isAuthInitialized());

  useEffect(() => {
    let isMounted = true;

    const unsubscribe = authService.onAuthStateChanged((user) => {
      if (!isMounted) return;
      setCurrentUser(user);
      if (authService.isAuthInitialized()) {
        setAuthLoading(false);
      }
    });

    // Authoritative backend session refresh so admin role approvals/suspensions reflect immediately
    if (authService.hasVerifiedClientSession()) {
      authService.refreshCurrentUser().catch(() => {});
      examService.syncPublishedExamsFromBackend().catch(() => {});
    }

    // Guardrail against indefinite splash hang: maximum 1.5 seconds verification
    const safetyTimeout = setTimeout(() => {
      if (isMounted) {
        setAuthLoading(false);
      }
    }, 1500);

    // Initialize Automatic Live App Update & Real-Time Sync Engine
    liveUpdateService.startLiveSync();

    return () => {
      isMounted = false;
      unsubscribe();
      clearTimeout(safetyTimeout);
    };
  }, []);

  const [reduceMotionEnabled, setReduceMotionEnabled] = useState<boolean>(
    () => Boolean(settingsService.getSettings().reduceMotion)
  );

  useEffect(() => {
    const unsubSettings = settingsService.subscribe((updated) => {
      setReduceMotionEnabled(Boolean(updated.reduceMotion));
    });
    return () => unsubSettings();
  }, []);

  const [publicLegalKind, setPublicLegalKind] = useState<PublicLegalKind | null>(() =>
    typeof window !== 'undefined' ? resolvePublicLegalKindFromPath(window.location.pathname) : null
  );

  useEffect(() => {
    const handlePopState = () => {
      setPublicLegalKind(resolvePublicLegalKindFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  if (publicLegalKind) {
    return (
      <>
        <GlobalWatermarkLogo />
        <PublicLegalPage
          kind={publicLegalKind}
          onNavigateApp={() => {
            try {
              window.history.pushState(null, '', '/');
            } catch {}
            setPublicLegalKind(null);
          }}
        />
      </>
    );
  }

  return (
    <MotionConfig reducedMotion={reduceMotionEnabled ? 'always' : 'never'}>
      <GlobalWatermarkLogo />
      <AdminEditProvider currentUser={currentUser}>
        <AppContent
          currentUser={currentUser}
          setCurrentUser={setCurrentUser}
          authLoading={authLoading}
        />
      </AdminEditProvider>
    </MotionConfig>
  );
}

interface AppContentProps {
  currentUser: UserProfile | null;
  setCurrentUser: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  authLoading: boolean;
}

function AppContent({ currentUser, setCurrentUser, authLoading }: AppContentProps) {
  const { isAdmin, isRealAdmin, previewMode, effectiveRole } = useAdminEdit();
  const [showIntro, setShowIntro] = useState<boolean>(true);
  const [isOtpCeremonyHold, setIsOtpCeremonyHold] = useState<boolean>(() =>
    authService.isOtpCeremonyHoldActive()
  );
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('home');
  const [currentTab, setCurrentTab] = useState<BottomNavTab>('home');
  const [authBannerMessage, setAuthBannerMessage] = useState<string>('');
  const [initialRollNumber, setInitialRollNumber] = useState<string>('');
  const [initialIdentifier, setInitialIdentifier] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<Subject>(subjectsData[0]);
  const [activeExam, setActiveExam] = useState<Exam | null>(null);
  const [examResult, setExamResult] = useState<ExamSubmission | null>(null);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [selectedClass, setSelectedClass] = useState<ClassItem | null>(null);
  const [selectedLiveClass, setSelectedLiveClass] = useState<LiveClassItem | null>(null);
  const [noteInitialSubjectId, setNoteInitialSubjectId] = useState<string>('all');
  const [syllabusInitialLevelId, setSyllabusInitialLevelId] = useState<string>('level_ssc');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => settingsService.getSettings().darkMode);
  const [categoryHubContext, setCategoryHubContext] = useState<CategoryHubContext>({
    sectionType: 'job_solution',
    categoryId: 'job_bcs_preli',
    categoryTitle: 'বিসিএস প্রিলিমিনারি',
  });
  const [visualCmsPageKey, setVisualCmsPageKey] = useState<string>('home_visual_cms');
  const [certInitialCode, setCertInitialCode] = useState<string>('');

  const [showCoursesComingSoonModal, setShowCoursesComingSoonModal] = useState<boolean>(false);
  const [adminLocationState, setAdminLocationState] = useState<{
    moduleId?: string;
    subTab?: string;
    labelBn?: string;
  }>({});
  const deepLinkAppliedRef = useRef<boolean>(false);

  const handleAdminLocationChange = useCallback(
    (moduleId: string, subTab?: string, labelBn?: string) => {
      setAdminLocationState((prev) => {
        if (prev.moduleId === moduleId && prev.subTab === subTab && prev.labelBn === labelBn) {
          return prev;
        }
        return { moduleId, subTab, labelBn };
      });
    },
    []
  );
  const [unreadNotifCount, setUnreadNotifCount] = useState<number>(() =>
    currentUser ? progressGamificationService.getUnreadNotificationCountSync() : 0
  );

  useEffect(() => {
    const uid = currentUser?.uid || currentUser?.id || null;
    progressGamificationService.setActiveUserId(uid);
    if (!currentUser) {
      setUnreadNotifCount(0);
      return;
    }
    setUnreadNotifCount(progressGamificationService.getUnreadNotificationCountSync());
    const unsub = progressGamificationService.subscribe(() => {
      setUnreadNotifCount(progressGamificationService.getUnreadNotificationCountSync());
    });
    progressGamificationService.syncFromBackend(uid).catch(() => {});
    return () => unsub();
  }, [currentUser?.uid, currentUser?.id]);

  useEffect(() => {
    return authService.onOtpCeremonyHoldChange((holding) => {
      setIsOtpCeremonyHold(holding);
    });
  }, []);

  // Keep hl_* admin location URL params strictly hidden from non-admin users.
  useEffect(() => {
    if (authLoading || isAdmin || typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      const hlKeys = Array.from(url.searchParams.keys()).filter((k) => k.startsWith('hl_'));
      if (hlKeys.length > 0) {
        hlKeys.forEach((k) => url.searchParams.delete(k));
        window.history.replaceState(
          window.history.state,
          '',
          `${url.pathname}${url.search}${url.hash}`
        );
      }
    } catch {
      // Sandboxed iframe safe
    }
  }, [authLoading, isAdmin]);

  // Restore deep-linked permanent admin location URL once auth state finishes loading.
  useEffect(() => {
    if (authLoading || deepLinkAppliedRef.current) return;
    if (!currentUser) return;
    const parsed = parseAdminLocationFromUrl();
    if (!parsed) {
      deepLinkAppliedRef.current = true;
      return;
    }

    // Never open admin-only surfaces from URL params for non-admin accounts.
    if (
      (parsed.screen === 'admin_panel' || parsed.screen === 'visual_cms_editor') &&
      !isRealAdmin
    ) {
      deepLinkAppliedRef.current = true;
      return;
    }

    deepLinkAppliedRef.current = true;

    let nextCategoryCtx: CategoryHubContext | undefined;
    if (parsed.screen === 'category_hub' && parsed.categoryId) {
      nextCategoryCtx = {
        sectionType: (parsed.sectionType || 'job_solution') as CategoryHubContext['sectionType'],
        categoryId: parsed.categoryId,
        categoryTitle: parsed.categoryTitle || parsed.categoryId,
      };
      setCategoryHubContext(nextCategoryCtx);
    }

    let nextSubject: Subject | undefined;
    if (parsed.subjectId) {
      if (parsed.screen === 'notes') {
        setNoteInitialSubjectId(parsed.subjectId);
      } else {
        const foundSub = subjectsData.find((s) => s.id === parsed.subjectId);
        if (foundSub) {
          nextSubject = foundSub;
          setSelectedSubject(foundSub);
        }
      }
    }

    if (parsed.syllabusLevelId) {
      setSyllabusInitialLevelId(parsed.syllabusLevelId);
    }

    let nextCourse: Course | undefined;
    if (parsed.courseId) {
      const foundCourse = courseService.getCourseById(parsed.courseId);
      if (foundCourse) {
        nextCourse = foundCourse;
        setSelectedCourse(foundCourse);
      }
    }

    let nextClass: ClassItem | undefined;
    if (parsed.classId) {
      const foundClass = courseService.getClassById(parsed.classId);
      if (foundClass) {
        nextClass = foundClass;
        setSelectedClass(foundClass);
      }
    }

    let nextLive: LiveClassItem | undefined;
    if (parsed.liveClassId) {
      const foundLive = courseService.getLiveClassById(parsed.liveClassId);
      if (foundLive) {
        nextLive = foundLive;
        setSelectedLiveClass(foundLive);
      }
    }

    if (parsed.visualCmsPageKey) {
      setVisualCmsPageKey(parsed.visualCmsPageKey);
    }

    if (parsed.examId) {
      const foundExam = examService.getAllExams(isRealAdmin ? 'admin' : 'student').find((e) => e.id === parsed.examId);
      if (foundExam) {
        setActiveExam(foundExam);
      }
    }

    if (parsed.screen === 'admin_panel' && (parsed.adminModule || parsed.adminSubTab)) {
      setAdminLocationState({
        moduleId: parsed.adminModule || 'dashboard',
        subTab: parsed.adminSubTab,
      });
    }

    if (parsed.screen !== 'courses' && !['splash', 'login', 'signup'].includes(parsed.screen)) {
      const nextTab = getTabForScreen(parsed.screen);
      setCurrentScreen(parsed.screen);
      setCurrentTab(nextTab);
      navigationService.push(
        parsed.screen,
        {
          categoryHubContext: nextCategoryCtx || categoryHubContext,
          selectedSubject: nextSubject || selectedSubject,
          selectedCourse: nextCourse || selectedCourse,
          selectedClass: nextClass || selectedClass,
          selectedLiveClass: nextLive || selectedLiveClass,
          noteInitialSubjectId: parsed.screen === 'notes' && parsed.subjectId ? parsed.subjectId : noteInitialSubjectId,
        },
        nextTab,
        true
      );
    }
  }, [authLoading, currentUser, isRealAdmin]);

  // Determine bottom navigation tab for any screen
  const getTabForScreen = (screen: ScreenType): BottomNavTab => {
    if (screen === 'home') return 'home';
    if (['study', 'subjects', 'chapters', 'notes', 'syllabus'].includes(screen)) return 'learn';
    if (['question_bank', 'custom_exam_creator', 'bcs_preli', 'teacher_recruitment', 'bank_jobs', 'ministries', 'edu_officer', 'judicial', 'admission', 'category_hub'].includes(screen)) return 'qbank';
    if (['courses', 'course_detail', 'class_detail', 'live_class', 'teachers'].includes(screen)) return 'classes';
    if (['exam_hub', 'exam', 'quiz_result'].includes(screen)) return 'exam';
    if (['ai_assistant', 'ai_math', 'ai_study_plan', 'ai_question_generator'].includes(screen)) return 'ai';
    if (['profile', 'progress', 'bookmarks', 'settings', 'teacher_dashboard', 'admin_panel', 'certificate_verify', 'visual_cms_editor'].includes(screen)) return 'profile';
    return currentTab;
  };

  // Dismiss opening intro cleanly if user presses hardware back
  useEffect(() => {
    if (!showIntro) return;
    return navigationService.registerBackHandler(() => {
      setShowIntro(false);
      return true;
    });
  }, [showIntro]);

  // Sync navigation service with React state
  useEffect(() => {
    navigationService.setCurrentState(currentScreen, currentTab, {
      categoryHubContext,
      selectedSubject,
      selectedCourse,
      selectedClass,
      selectedLiveClass,
      noteInitialSubjectId,
    });

    const unsubscribe = navigationService.subscribe((screen, snapshot, tab) => {
      setCurrentScreen(screen);
      setCurrentTab(tab);
      if (snapshot.categoryHubContext) setCategoryHubContext(snapshot.categoryHubContext);
      if (snapshot.selectedSubject) setSelectedSubject(snapshot.selectedSubject);
      if (snapshot.selectedCourse !== undefined && snapshot.selectedCourse !== null) {
        setSelectedCourse(snapshot.selectedCourse);
      }
      if (snapshot.selectedClass) setSelectedClass(snapshot.selectedClass);
      if (snapshot.selectedLiveClass) setSelectedLiveClass(snapshot.selectedLiveClass);
      if (snapshot.noteInitialSubjectId) setNoteInitialSubjectId(snapshot.noteInitialSubjectId);
    });

    return () => unsubscribe();
  }, []);

  const handleOpenCategoryHub = (ctx: CategoryHubContext) => {
    setCategoryHubContext(ctx);
    const nextTab = getTabForScreen('category_hub');
    setCurrentScreen('category_hub');
    setCurrentTab(nextTab);
    navigationService.push(
      'category_hub',
      {
        categoryHubContext: ctx,
        selectedSubject,
        selectedCourse,
        selectedClass,
        selectedLiveClass,
        noteInitialSubjectId,
      },
      nextTab
    );
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  // Navigation Handler with full hierarchical state stack
  const navigateTo = (screen: ScreenType, resetHistory: boolean = false) => {
    const rawTarget = String(screen || '').trim().toLowerCase();
    const resolvedScreen = normalizeScreenRoute(rawTarget);

    if (resolvedScreen === 'courses') {
      setShowCoursesComingSoonModal(true);
      return;
    }
    screen = resolvedScreen;

    // Protected pages requiring authenticated session (mandatory OTP verification)
    const protectedScreens: ScreenType[] = [
      'profile',
      'admin_panel',
      'teacher_dashboard',
      'progress',
      'bookmarks',
      'notifications',
      'custom_exam_creator',
      'question_creator',
    ];

    if (protectedScreens.includes(screen) && !currentUser) {
      setAuthBannerMessage('Please sign in to access this page.');
      setCurrentScreen('login');
      setCurrentTab('home');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }

    const nextTab = getTabForScreen(screen);
    setCurrentScreen(screen);
    setCurrentTab(nextTab);
    navigationService.push(
      screen,
      {
        categoryHubContext,
        selectedSubject,
        selectedCourse,
        selectedClass,
        selectedLiveClass,
        noteInitialSubjectId,
      },
      nextTab,
      resetHistory
    );
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleBack = () => {
    navigationService.back();
  };

  useEffect(() => {
    const onGlobalNavigate = (e: Event) => {
      const detail = (e as CustomEvent<{ screen?: ScreenType }>)?.detail;
      if (detail?.screen) {
        if (detail.screen === 'login') {
          setAuthBannerMessage('Please sign in with your account to participate in exams.');
        }
        navigateTo(detail.screen);
      }
    };
    window.addEventListener('hasiblearn:navigate', onGlobalNavigate);
    return () => window.removeEventListener('hasiblearn:navigate', onGlobalNavigate);
  }, [currentUser]);

  const handleBottomTabChange = (tab: BottomNavTab) => {
    if (tab === 'classes') {
      setShowCoursesComingSoonModal(true);
      return;
    }
    setCurrentTab(tab);
    switch (tab) {
      case 'home':
        navigateTo('home');
        break;
      case 'learn':
        navigateTo('study');
        break;
      case 'qbank':
        navigateTo('question_bank');
        break;
      case 'exam':
        navigateTo('exam_hub');
        break;
      case 'ai':
        navigateTo('ai_assistant');
        break;
      case 'profile':
        if (isAdmin) {
          navigateTo('admin_panel');
        } else if (
          (isRealAdmin && previewMode === 'teacher') ||
          (!isRealAdmin && authService.isVerifiedTeacher(currentUser))
        ) {
          navigateTo('teacher_dashboard');
        } else {
          navigateTo('profile');
        }
        break;
    }
  };

  const handleSelectSubject = (subject: Subject) => {
    setSelectedSubject(subject);
    navigateTo('chapters');
  };

  const handleSelectSubjectById = (subjectId: string) => {
    const sub = subjectsData.find((s) => s.id === subjectId) || subjectsData[0];
    setSelectedSubject(sub);
  };

  const handleStartChapterQuiz = async (chapter: Chapter) => {
    const exam = await examService.createChapterExam(
      selectedSubject.id,
      selectedSubject.nameBn,
      chapter.id,
      chapter.titleBn
    );
    setActiveExam(exam);
    navigateTo('exam');
  };

  const handleStartExam = (exam: Exam) => {
    setActiveExam(exam);
    navigateTo('exam');
  };

  const handleStartCustomExamFromQuestions = (questions: MCQQuestion[]) => {
    const customExam = questionBankService.createCustomExam({
      titleBn: 'কাস্টম প্রশ্নব্যাংক টেস্ট',
      questions,
      durationMinutes: Math.max(5, Math.ceil(questions.length * 1.2)),
      negativeMarking: 0.25,
      randomize: true,
    });
    setActiveExam(customExam);
    navigateTo('exam');
  };

  const handleSubmitExam = async (
    answers: Record<string, number>,
    timeSpentSeconds: number,
    attemptId?: string
  ) => {
    if (!activeExam) return;
    if (isRealAdmin && previewMode !== 'admin') {
      const questions = examService.resolveExamQuestions(activeExam);
      const marksPerQ = activeExam?.marksPerQuestion || 1;
      const negMark = activeExam?.negativeMark ?? 0.25;
      let correctCount = 0;
      let incorrectCount = 0;
      let skippedCount = 0;
      questions.forEach((q: any) => {
        const chosen = answers[q.id];
        if (chosen === undefined || chosen === null) skippedCount += 1;
        else if (chosen === (q.correctAnswer ?? q.correctOptionIndex)) correctCount += 1;
        else incorrectCount += 1;
      });
      const totalMarks = questions.length * marksPerQ;
      const score = Math.max(0, +(correctCount * marksPerQ - incorrectCount * negMark).toFixed(2));
      const accuracy = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;
      setExamResult({
        id: `preview_${Date.now()}`,
        examId: activeExam?.id || 'preview',
        examTitleBn: activeExam?.titleBn || 'প্রিভিউ পরীক্ষা',
        userId: currentUser?.id || 'preview',
        userName: currentUser?.name || 'প্রিভিউ',
        answers,
        questions,
        marksPerQuestion: marksPerQ,
        negativeMark: negMark,
        score,
        totalMarks,
        totalQuestions: questions.length,
        correctAnswersCount: correctCount,
        incorrectAnswersCount: incorrectCount,
        skippedCount,
        accuracyPercentage: accuracy,
        timeSpentSeconds,
        submittedAt: new Date().toISOString(),
        isPassed: accuracy >= 40,
      });
      navigateTo('quiz_result');
      return;
    }

    const submission = await examService.submitExam(
      activeExam,
      answers,
      timeSpentSeconds,
      currentUser,
      attemptId
    );
    setExamResult(submission);

    // Record activity only when not already recorded authoritatively by backend /api/exams/submit
    await progressGamificationService.recordLearningActivity({
      type: 'exam_completed',
      titleBn: activeExam.titleBn || 'মডেল টেস্ট সম্পন্ন',
      descriptionBn: `${submission.correctAnswersCount}টি সঠিক, ${submission.incorrectAnswersCount}টি ভুল (${submission.accuracyPercentage}% নির্ভুলতা)`,
      questionsCount: submission.totalQuestions,
      correctCount: submission.correctAnswersCount,
      wrongCount: submission.incorrectAnswersCount,
      studyMinutes: Math.max(1, Math.round(timeSpentSeconds / 60)),
      scorePercentage: submission.accuracyPercentage,
      subjectId: activeExam.subjectId,
      subjectNameBn: activeExam.subjectNameBn,
      alreadyRecordedOnServer: Boolean(currentUser),
    });

    // Authoritative sync from backend after server-side exam grading
    if (currentUser) {
      const [refreshedUser] = await Promise.all([
        authService.refreshCurrentUser().catch(() => currentUser),
        progressGamificationService.syncFromBackend(currentUser.uid || currentUser.id).catch(() => null),
      ]);
      if (refreshedUser) {
        setCurrentUser(refreshedUser);
      }
    }

    navigateTo('quiz_result');
  };

  const handleSelectCourse = (course: Course) => {
    setSelectedCourse(course);
    navigateTo('course_detail');
  };

  const handleSelectCourseById = (courseId: string) => {
    const crs = courseService.getCourseById(courseId);
    if (crs) {
      setSelectedCourse(crs);
      navigateTo('course_detail');
    }
  };

  const handleSelectClass = (cls: ClassItem) => {
    setSelectedClass(cls);
    navigateTo('class_detail');
  };

  const handleSelectClassById = (classId: string) => {
    const cls = courseService.getClassById(classId);
    if (cls) {
      setSelectedClass(cls);
      navigateTo('class_detail');
    }
  };

  const handleSelectLiveClass = (liveClass: LiveClassItem) => {
    setSelectedLiveClass(liveClass);
    navigateTo('live_class');
  };

  const handleViewNotes = (subjectId: string, _chapterId: string) => {
    setNoteInitialSubjectId(subjectId);
    navigateTo('notes');
  };

  // Dynamic titles for header (keep forgot_password accessible even while logged in from Settings)
  const isUnauthOnlyScreen = ['splash', 'login', 'signup'].includes(currentScreen);
  const isAuthScreen = ['splash', 'login', 'signup', 'forgot_password'].includes(currentScreen);
  const hasPendingSocialOtp = Boolean(!currentUser && authService.getPendingSocialChallenge());
  const activeScreen: ScreenType =
    hasPendingSocialOtp && !['login', 'signup'].includes(currentScreen)
      ? 'login'
      : isOtpCeremonyHold && isUnauthOnlyScreen
      ? currentScreen
      : currentUser
      ? (isUnauthOnlyScreen ? 'home' : currentScreen)
      : (isAuthScreen ? currentScreen : 'splash');
  const isActiveAuthSurface = ['splash', 'login', 'signup', 'forgot_password'].includes(activeScreen);

  useEffect(() => {
    if (
      (activeScreen === 'course_detail' && !selectedCourse) ||
      (activeScreen === 'class_detail' && !selectedClass) ||
      ['ai_assistant', 'ai_math', 'ai_study_plan', 'ai_question_generator'].includes(activeScreen)
    ) {
      setCurrentScreen('home');
      setCurrentTab('home');
      return;
    }
    if ((activeScreen === 'exam' && !activeExam) || (activeScreen === 'quiz_result' && !examResult)) {
      setCurrentScreen('exam_hub');
      setCurrentTab('exam');
    }
  }, [activeScreen, selectedCourse, selectedClass, activeExam, examResult]);

  useEffect(() => {
    const unsub = settingsService.subscribe((s) => {
      setIsDarkMode(s.darkMode);
    });
    settingsService.fetchSocialLinks().catch(() => {});
    settingsService.fetchPublicAdminProfile().catch(() => {});
    return () => unsub();
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const isDarkDoc = isDarkMode || document.documentElement.classList.contains('dark');
    const isLandingOrIntro = activeScreen === 'splash' || showIntro;
    const isMintHubScreen = [
      'bcs_preli',
      'category_hub',
      'teacher_recruitment',
      'bank_jobs',
      'ministries',
      'edu_officer',
      'judicial',
      'admission',
      'subjects',
    ].includes(activeScreen);
    const isDarkCinemaScreen = ['chapters', 'live_class', 'class_detail'].includes(activeScreen);

    const rootBg = isLandingOrIntro
      ? '#030711'
      : isActiveAuthSurface || (authLoading && !showIntro)
      ? isDarkDoc
        ? '#041418'
        : '#F2FBF8'
      : isDarkCinemaScreen
      ? '#0F172A'
      : isMintHubScreen
      ? isDarkDoc
        ? '#0B1E15'
        : '#E2F5E7'
      : isDarkDoc
      ? '#090D16'
      : '#F1F4F8';

    // Standard 6-digit hex for browser <meta name="theme-color">
    const metaThemeColor = isLandingOrIntro
      ? '#030711'
      : isActiveAuthSurface || (authLoading && !showIntro)
      ? isDarkDoc
        ? '#041418'
        : '#F2FBF8'
      : isDarkCinemaScreen
      ? '#0F172A'
      : isMintHubScreen
      ? isDarkDoc
        ? '#0B1E15'
        : '#E2F5E7'
      : isDarkDoc
      ? '#0D1520'
      : '#FFFFFF';

    // Solid opaque 6-digit hex colors so Android status bar & bottom 3-button nav bar never overlap app content
    const useLightIconsOnDark = isLandingOrIntro || isDarkDoc || isDarkCinemaScreen;
    const statusBarColor = isLandingOrIntro
      ? '#030711'
      : isActiveAuthSurface || (authLoading && !showIntro)
      ? isDarkDoc
        ? '#041418'
        : '#F2FBF8'
      : isDarkCinemaScreen
      ? '#0F172A'
      : isMintHubScreen
      ? isDarkDoc
        ? '#0B1E15'
        : '#E2F5E7'
      : isDarkDoc
      ? '#0D1520'
      : '#FFFFFF';

    const navBarColor = isLandingOrIntro
      ? '#030711'
      : isActiveAuthSurface || (authLoading && !showIntro)
      ? isDarkDoc
        ? '#041418'
        : '#E6F7F1'
      : isDarkCinemaScreen
      ? '#0F172A'
      : isDarkDoc
      ? '#0D1520'
      : '#FFFFFF';

    document.documentElement.style.backgroundColor = rootBg;
    document.body.style.backgroundColor = rootBg;

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', metaThemeColor);
    }

    const appleMeta = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
    if (appleMeta) {
      appleMeta.setAttribute('content', useLightIconsOnDark ? 'black' : 'default');
    }

    try {
      (window as any).HasibSystemBar?.setTheme?.(
        Boolean(useLightIconsOnDark),
        statusBarColor,
        navBarColor
      );
    } catch {}
  }, [activeScreen, isActiveAuthSurface, authLoading, showIntro, isDarkMode]);

  useLayoutEffect(() => {
    if (!showIntro) {
      try {
        document.getElementById('hl-boot-curtain')?.remove();
      } catch {}
    }
  }, [showIntro]);

  const getScreenTitle = (): { titleBn?: string; subtitleBn?: string } => {
    switch (activeScreen) {
      case 'study':
        return { titleBn: 'পড়ালেখা', subtitleBn: 'স্টাডি ট্র্যাকার ও অগ্রগতি' };
      case 'subjects':
        return { titleBn: 'সকল পাঠ্যবিষয়', subtitleBn: 'অধ্যায়ভিত্তিক প্রস্তুতি' };
      case 'syllabus':
        return { titleBn: 'সকল পাঠ্যবিষয় ও সিলেবাস', subtitleBn: 'শ্রেণি ও বিষয়ভিত্তিক পূর্ণাঙ্গ গাইড' };
      case 'chapters':
        return {
          titleBn: selectedSubject?.nameBn || 'অধ্যায়সমূহ',
          subtitleBn: selectedSubject?.nameEn ? `${selectedSubject.nameEn} অধ্যায়সমূহ` : undefined,
        };
      case 'question_bank':
        return { titleBn: 'প্রশ্নব্যাংক', subtitleBn: 'সকল প্রশ্ন ও অনুশীলন' };
      case 'custom_exam_creator':
        return { titleBn: 'কাস্টম পরীক্ষা ক্রিয়েটর' };
      case 'courses':
        return { titleBn: 'অনলাইন ক্লাস ও কোর্স' };
      case 'course_detail':
        return { titleBn: selectedCourse?.titleBn || 'কোর্স বিস্তারিত', subtitleBn: selectedCourse?.teacherNameBn };
      case 'class_detail':
        return { titleBn: selectedClass?.titleBn || 'ক্লাস বিস্তারিত', subtitleBn: selectedClass?.teacherNameBn };
      case 'live_class':
        return { titleBn: selectedLiveClass?.titleBn || 'লাইভ ক্লাস রুম', subtitleBn: selectedLiveClass?.teacherNameBn };
      case 'bookmarks':
        return { titleBn: 'আমার বুকমার্কসমূহ' };
      case 'teachers':
        return { titleBn: 'শিক্ষকমণ্ডলী' };
      case 'teacher_dashboard':
        return { titleBn: 'শিক্ষক ড্যাশবোর্ড' };
      case 'admin_panel':
        return { titleBn: 'অ্যাডমিন কন্ট্রোল প্যানেল' };
      case 'question_creator':
        return { titleBn: 'নতুন প্রশ্ন তৈরি' };
      case 'search':
        return { titleBn: 'অনুসন্ধান' };
      case 'premium':
        return { titleBn: 'Hasib Learn PRO' };
      case 'notes':
        return { titleBn: 'হ্যান্ডনোট ও PDF লাইব্রেরি' };
      case 'leaderboard':
        return { titleBn: 'জাতীয় লিডারবোর্ড', subtitleBn: 'সারাদেশের সেরা শিক্ষার্থী' };
      case 'progress':
        return { titleBn: 'আপনার সার্বিক অগ্রগতি', subtitleBn: 'পারফর্মেন্স অ্যানালিটিক্স' };
      case 'notifications':
        return { titleBn: 'বিজ্ঞপ্তি' };
      case 'profile':
        return { titleBn: 'প্রোফাইল' };
      case 'settings':
        return { titleBn: 'সেটিংস' };
      case 'exam_hub':
        return { titleBn: 'MCQ পরীক্ষা পোর্টাল', subtitleBn: 'মডেল টেস্ট ও অনুশীলন' };
      case 'quiz_result':
        return { titleBn: 'কুইজের ফলাফল' };
      case 'certificate_verify':
        return { titleBn: 'সনদপত্র যাচাইকরণ' };
      case 'visual_cms_editor':
        return { titleBn: 'ভিজ্যুয়াল পেজ এডিটর' };
      default:
        return {};
    }
  };

  if (showIntro) {
    return (
      <div className="min-h-screen min-h-[100dvh] w-full bg-[#030711] overflow-hidden">
        <LogoIntroAnimation minDurationMs={4800} onComplete={() => setShowIntro(false)} />
      </div>
    );
  }

  if (authLoading) {
    return (
      <div className="min-h-screen min-h-[100dvh] w-full flex flex-col items-center justify-center bg-[#030711] p-6 text-center space-y-4">
        <HasibLearnLogo variant="icon" size="lg" animated glow />
        <div className="space-y-1">
          <h1 className="text-xl font-black text-white tracking-tight font-english">Hasib <span className="text-[#22C58B]">Learn</span></h1>
          <p className="text-xs text-slate-400 font-medium font-english">Verifying secure session...</p>
        </div>
      </div>
    );
  }

  const { titleBn, subtitleBn } = getScreenTitle();
  const effectiveUser: UserProfile | null =
    currentUser && isRealAdmin && previewMode !== 'admin'
      ? { ...currentUser, role: effectiveRole }
      : currentUser;

  const currentAdminLocation: AdminLocationState = {
    screen: activeScreen,
    pageTitleBn:
      activeScreen === 'admin_panel'
        ? adminLocationState.labelBn || 'অ্যাডমিন প্যানেল'
        : titleBn,
    categoryHubContext: activeScreen === 'category_hub' ? categoryHubContext : undefined,
    subjectId: activeScreen === 'chapters' ? selectedSubject?.id : undefined,
    subjectNameBn: activeScreen === 'chapters' ? selectedSubject?.nameBn : undefined,
    syllabusLevelId: activeScreen === 'syllabus' ? syllabusInitialLevelId : undefined,
    noteSubjectId: activeScreen === 'notes' ? noteInitialSubjectId : undefined,
    courseId: activeScreen === 'course_detail' ? selectedCourse?.id : undefined,
    classId: activeScreen === 'class_detail' ? selectedClass?.id : undefined,
    liveClassId: activeScreen === 'live_class' ? selectedLiveClass?.id : undefined,
    examId:
      activeScreen === 'exam' || activeScreen === 'quiz_result'
        ? activeExam?.id || examResult?.examId
        : undefined,
    visualCmsPageKey: activeScreen === 'visual_cms_editor' ? visualCmsPageKey : undefined,
    adminModule: activeScreen === 'admin_panel' ? adminLocationState.moduleId : undefined,
    adminSubTab: activeScreen === 'admin_panel' ? adminLocationState.subTab : undefined,
  };

  if (activeScreen === 'admin_panel' && isRealAdmin) {
    return (
      <div className="h-screen h-[100dvh] w-full flex flex-col overflow-hidden">
        {showIntro && (
          <LogoIntroAnimation minDurationMs={4800} onComplete={() => setShowIntro(false)} />
        )}
        <AdminLocationBar location={currentAdminLocation} />
        <div className="flex-1 min-h-0 w-full overflow-hidden">
          <AppErrorBoundary
            resetKey={`${activeScreen}:${adminLocationState.moduleId || ''}:${adminLocationState.subTab || ''}`}
            onGoHome={() => navigateTo('home', true)}
          >
            <AdminPanelScreen
              user={currentUser}
              onNavigate={(screen) => navigateTo(screen)}
              initialModule={adminLocationState.moduleId}
              initialSubTab={adminLocationState.subTab}
              onLocationChange={handleAdminLocationChange}
              onOpenVisualEditor={(pageKey) => {
                if (pageKey) setVisualCmsPageKey(pageKey);
                navigateTo('visual_cms_editor');
              }}
              onViewCertificate={(code) => {
                setCertInitialCode(code || '');
                navigateTo('certificate_verify');
              }}
              onSelectCourse={handleSelectCourse}
              onLogout={async () => {
                await authService.logout();
                setInitialIdentifier('');
                setInitialRollNumber('');
                setAuthBannerMessage('');
                setCurrentUser(null);
                navigateTo('login', true);
              }}
            />
          </AppErrorBoundary>
        </div>
        <GlobalAdminToolbar />
        <UniversalAdminEditorModal />
        <UniversalAddModal />
        <DeleteConfirmModal />
        <VersionHistoryModal />
        <DynamicFormatModal />
        <ReorderModal />
        <GlobalThemeEditorModal />
        <GlobalHeaderNavEditorModal />
        <OtpScreenFloatingBanner />
        <AppUpdateModal />
      </div>
    );
  }

  if (activeScreen === 'visual_cms_editor' && isRealAdmin) {
    return (
      <div className="min-h-screen w-full flex flex-col overflow-x-clip">
        {showIntro && (
          <LogoIntroAnimation minDurationMs={4800} onComplete={() => setShowIntro(false)} />
        )}
        <AdminLocationBar location={currentAdminLocation} />
        <AppErrorBoundary
          resetKey={`visual_cms:${visualCmsPageKey}`}
          onGoHome={() => navigateTo('home', true)}
        >
          <VisualCmsEditorScreen
            pageKey={visualCmsPageKey}
            user={currentUser}
            onNavigate={(screen) => navigateTo(screen)}
            onBack={handleBack}
          />
        </AppErrorBoundary>
        <GlobalAdminToolbar />
        <UniversalAdminEditorModal />
        <UniversalAddModal />
        <DeleteConfirmModal />
        <VersionHistoryModal />
        <DynamicFormatModal />
        <ReorderModal />
        <GlobalThemeEditorModal />
        <GlobalHeaderNavEditorModal />
        <OtpScreenFloatingBanner />
        <AppUpdateModal />
      </div>
    );
  }

  if (isActiveAuthSurface) {
    return (
      <div className="min-h-screen min-h-[100dvh] w-full flex flex-col overflow-x-clip">
        {showIntro && (
          <LogoIntroAnimation minDurationMs={4800} onComplete={() => setShowIntro(false)} />
        )}
        <AdminLocationBar location={currentAdminLocation} />

        <main key={activeScreen} className="flex-1 flex flex-col w-full overflow-x-clip animate-fade-in">
          <AppErrorBoundary
            resetKey={activeScreen}
            onGoHome={() => navigateTo(currentUser ? 'home' : 'login', true)}
          >
          {activeScreen === 'splash' && (
            <SplashScreen onNavigate={(screen) => navigateTo(screen)} />
          )}

          {activeScreen === 'login' && (
            <LoginScreen
              onNavigate={(screen) => {
                if (screen !== 'login') setAuthBannerMessage('');
                navigateTo(screen);
              }}
              initialMessage={authBannerMessage}
              initialRollNumber={initialRollNumber}
              initialIdentifier={initialIdentifier}
              onLoginSuccess={(user) => {
                authService.resetOtpCeremonyHold();
                setAuthBannerMessage('');
                setInitialRollNumber('');
                setInitialIdentifier('');
                setCurrentUser(user);
                navigateTo('home', true);
              }}
            />
          )}

          {activeScreen === 'signup' && (
            <SignUpScreen
              onNavigate={(screen) => {
                authService.resetOtpCeremonyHold();
                setAuthBannerMessage('');
                navigateTo(screen);
              }}
              onSignUpSuccess={(user) => {
                authService.resetOtpCeremonyHold();
                setAuthBannerMessage('');
                setInitialRollNumber('');
                setInitialIdentifier('');
                setCurrentUser(user);
                navigateTo('home', true);
              }}
            />
          )}

          {activeScreen === 'forgot_password' && (
            <ForgotPasswordScreen
              initialIdentifier={currentUser?.email || currentUser?.phone || currentUser?.rollNumber || ''}
              isLoggedIn={Boolean(currentUser)}
              onBack={() => {
                if (currentUser) {
                  navigateTo('settings');
                } else {
                  navigateTo('login');
                }
              }}
              onNavigate={(screen, payload) => {
                if (screen === 'login' && payload) {
                  if (payload.rollNumber) setInitialRollNumber(payload.rollNumber);
                  if (payload.identifier) setInitialIdentifier(payload.identifier);
                  if (payload.message) setAuthBannerMessage(payload.message);
                }
                navigateTo(screen);
              }}
            />
          )}
          </AppErrorBoundary>
        </main>

        <GlobalAdminToolbar />
        <UniversalAdminEditorModal />
        <UniversalAddModal />
        <DeleteConfirmModal />
        <VersionHistoryModal />
        <DynamicFormatModal />
        <ReorderModal />
        <GlobalThemeEditorModal />
        <GlobalHeaderNavEditorModal />
        <OtpScreenFloatingBanner />
        <AppUpdateModal />
      </div>
    );
  }

  return (
    <MobileContainer isDarkSurface={false}>
      {/* Brand-New Opening Logo Intro Animation (App Launch Only) */}
      {showIntro && (
        <LogoIntroAnimation minDurationMs={7000} onComplete={() => setShowIntro(false)} />
      )}

      {/* Permanent Admin-Only Location Link Bar (strictly invisible to non-admins) */}
      <AdminLocationBar location={currentAdminLocation} />

      {/* Top Mobile/App Header */}
      <Header
        currentScreen={activeScreen}
        titleBn={titleBn}
        subtitleBn={subtitleBn}
        onBack={handleBack}
        onNavigate={(screen) => navigateTo(screen)}
        user={effectiveUser}
        unreadNotificationsCount={unreadNotifCount}
      />

      {/* Live Admin Announcement & Critical Over-The-Air Update Banner (below Header so it never collides with Android status bar) */}
      {![
        'category_hub',
        'bcs_preli',
        'teacher_recruitment',
        'bank_jobs',
        'ministries',
        'edu_officer',
        'judicial',
        'admission',
        'exam',
        'quiz_result',
        'chapters',
        'live_class',
        'certificate_verify',
        'visual_cms_editor',
      ].includes(activeScreen) && (
        <LiveNoticeBanner onNavigate={(screen) => navigateTo(screen)} />
      )}

      {/* Screen Router with bottom spacing for global fixed bottom nav */}
      <main
        key={activeScreen}
        className="flex-1 flex flex-col overflow-x-clip animate-fade-up"
        style={{
          paddingBottom: activeScreen === 'exam'
            ? '0px'
            : 'calc(68px + var(--hl-safe-bottom, env(safe-area-inset-bottom, 0px)))',
        }}
      >
        <AppErrorBoundary
          resetKey={activeScreen}
          onGoHome={() => navigateTo('home', true)}
        >

        {activeScreen === 'home' && (
          <HomeScreen
            user={effectiveUser}
            onNavigate={(screen) => navigateTo(screen)}
            onSelectSubject={handleSelectSubject}
            onStartExam={handleStartExam}
            onOpenCategoryHub={handleOpenCategoryHub}
            onOpenSyllabus={(levelId) => {
              if (levelId) setSyllabusInitialLevelId(levelId);
              navigateTo('syllabus');
            }}
          />
        )}

        {activeScreen === 'study' && (
          <StudyScreen
            user={effectiveUser}
            onNavigate={(screen) => navigateTo(screen)}
          />
        )}

        {activeScreen === 'subjects' && (
          <SubjectsScreen
            onSelectSubject={handleSelectSubject}
            onNavigate={(screen) => navigateTo(screen)}
          />
        )}

        {activeScreen === 'syllabus' && (
          <SyllabusScreen
            initialLevelId={syllabusInitialLevelId}
            onNavigate={(screen) => navigateTo(screen)}
            onSelectSubject={handleSelectSubject}
            onStartExam={handleStartExam}
          />
        )}

        {activeScreen === 'chapters' && (
          <ChapterListScreen
            subject={selectedSubject || subjectsData[0]}
            onStartChapterQuiz={handleStartChapterQuiz}
            onViewNotes={handleViewNotes}
            onNavigate={(screen) => navigateTo(screen)}
            onBack={handleBack}
          />
        )}

        {activeScreen === 'question_bank' && (
          <QuestionBankScreen
            user={effectiveUser}
            onNavigate={(screen) => navigateTo(screen)}
            onStartCustomExam={handleStartCustomExamFromQuestions}
          />
        )}

        {activeScreen === 'bcs_preli' && (
          <BcsPreliminaryCategoryScreen
            onNavigate={(screen) => navigateTo(screen)}
            onBack={handleBack}
          />
        )}

        {activeScreen === 'teacher_recruitment' && (
          <TeacherRecruitmentCategoryScreen
            onNavigate={(screen) => navigateTo(screen)}
            onBack={handleBack}
          />
        )}

        {activeScreen === 'bank_jobs' && (
          <BankJobsCategoryScreen
            onNavigate={(screen) => navigateTo(screen)}
            onBack={handleBack}
          />
        )}

        {activeScreen === 'ministries' && (
          <MinistriesCategoryScreen
            onNavigate={(screen) => navigateTo(screen)}
            onBack={handleBack}
          />
        )}

        {activeScreen === 'edu_officer' && (
          <EduOfficerCategoryScreen
            onNavigate={(screen) => navigateTo(screen)}
            onBack={handleBack}
          />
        )}

        {activeScreen === 'judicial' && (
          <JudicialServiceCategoryScreen
            onNavigate={(screen) => navigateTo(screen)}
            onBack={handleBack}
          />
        )}

        {activeScreen === 'admission' && (
          <AdmissionCategoryScreen
            onNavigate={(screen) => navigateTo(screen)}
            onBack={handleBack}
          />
        )}

        {activeScreen === 'category_hub' && (
          <DynamicCategoryHubScreen
            context={categoryHubContext}
            onNavigate={(screen) => navigateTo(screen)}
            onBack={handleBack}
          />
        )}

        {activeScreen === 'custom_exam_creator' && (
          <CustomExamCreatorScreen
            onStartExam={handleStartExam}
            onNavigate={(screen) => navigateTo(screen)}
          />
        )}

        {activeScreen === 'exam_hub' && (
          <ExamHubScreen
            currentUser={effectiveUser}
            onSelectExam={handleStartExam}
            onViewResult={(res) => {
              setExamResult(res);
              navigateTo('quiz_result');
            }}
            onNavigate={(screen) => navigateTo(screen)}
            onOpenCategoryHub={handleOpenCategoryHub}
          />
        )}

        {activeScreen === 'courses' && (
          <CoursesClassesScreen
            user={effectiveUser}
            onSelectClass={handleSelectClass}
            onSelectCourse={handleSelectCourse}
            onSelectLiveClass={handleSelectLiveClass}
            onNavigate={(screen) => navigateTo(screen)}
          />
        )}

        {activeScreen === 'course_detail' && selectedCourse && (
          <CourseDetailScreen
            courseId={selectedCourse.id}
            user={effectiveUser}
            onNavigate={(screen) => navigateTo(screen)}
            onSelectClass={handleSelectClass}
            onBack={handleBack}
          />
        )}

        {activeScreen === 'class_detail' && selectedClass && (
          <ClassDetailScreen
            classItem={selectedClass}
            user={effectiveUser}
            onNavigate={(screen) => navigateTo(screen)}
            onSelectClass={handleSelectClass}
            onStartQuiz={(examId) => {
              const e = examService.getAllExams().find((item) => item.id === examId);
              if (e) handleStartExam(e);
              else navigateTo('exam_hub');
            }}
            onBack={handleBack}
          />
        )}

        {activeScreen === 'live_class' && (() => {
          const fallbackLive: LiveClassItem =
            selectedLiveClass ||
            courseService.getLiveClasses('live')[0] ||
            courseService.getLiveClasses()[0] || {
              id: 'live_qa_study_room_default',
              subjectId: 'general',
              subjectNameBn: 'লাইভ স্টাডি ও প্রশ্নোত্তর',
              titleBn: 'লাইভ প্রশ্নোত্তর ও ডাউট সলভিং রুম',
              descriptionBn: 'সহপাঠী ও মেন্টরদের সাথে সরাসরি প্রশ্নোত্তর, কঠিন টপিক আলোচনা ও মডেল টেস্ট প্রস্তুতি।',
              teacherId: 'admin_hasib',
              teacherNameBn: 'Hasibur Rahman (Lead Mentor)',
              dateBn: 'প্রতিদিন সন্ধ্যা',
              startTimeBn: 'রাত ৮:০০ টা',
              scheduledAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
              durationMinutes: 60,
              status: 'live',
              pinnedNoteBn: 'আপনার প্রশ্ন বা কনফিউশন লাইভ চ্যাটে লিখুন অথবা হাত তুলুন (Raise Hand)।',
              attendeeCount: 42,
              materials: [],
            };
          return (
            <LiveClassRoomScreen
              liveClass={fallbackLive}
              user={effectiveUser}
              onNavigate={(screen) => navigateTo(screen)}
              onBack={handleBack}
            />
          );
        })()}

        {activeScreen === 'bookmarks' && (
          <BookmarksScreen
            user={effectiveUser}
            onNavigate={(screen) => navigateTo(screen)}
            onSelectCourseById={handleSelectCourseById}
            onSelectClassById={handleSelectClassById}
          />
        )}

        {activeScreen === 'teachers' && (
          <TeachersScreen onNavigate={(screen) => navigateTo(screen)} />
        )}

        {activeScreen === 'teacher_dashboard' && (
          (authService.isVerifiedTeacher(currentUser) && !(isRealAdmin && previewMode === 'student')) ? (
            <TeacherDashboardScreen
              user={effectiveUser}
              onNavigate={(screen) => navigateTo(screen)}
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4 min-h-[400px]">
              <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-sm">
                <Sparkles className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">অননুমোদিত প্রবেশাধিকার</h2>
              <p className="text-xs text-slate-600 max-w-xs leading-relaxed">
                এই ড্যাশবোর্ডটি শুধুমাত্র অ্যাডমিন কর্তৃক অনুমোদিত শিক্ষকদের জন্য সংরক্ষিত।
              </p>
              <button
                onClick={() => navigateTo('home')}
                className="px-5 py-2.5 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700 transition-all shadow-md"
              >
                হোমপেজে ফিরে যান
              </button>
            </div>
          )
        )}

        {activeScreen === 'question_creator' && (
          authService.isVerifiedTeacher(currentUser) && !(isRealAdmin && previewMode === 'student') ? (
            <QuestionCreatorScreen
              user={effectiveUser}
              onNavigate={(screen) => navigateTo(screen)}
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4 min-h-[400px]">
              <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-sm">
                <Sparkles className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">অননুমোদিত প্রবেশাধিকার</h2>
              <p className="text-xs text-slate-600 max-w-xs leading-relaxed">
                এই ফিচারটি শুধুমাত্র অনুমোদিত শিক্ষক ও অ্যাডমিনের জন্য সংরক্ষিত।
              </p>
              <button
                onClick={() => navigateTo('home')}
                className="px-5 py-2.5 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700 transition-all shadow-md"
              >
                হোমপেজে ফিরে যান
              </button>
            </div>
          )
        )}

        {activeScreen === 'admin_panel' && (
          isRealAdmin ? (
            <AdminPanelScreen
              user={currentUser}
              onNavigate={(screen) => navigateTo(screen)}
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4 min-h-[400px]">
              <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-sm">
                <Sparkles className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">অ্যাডমিন অ্যাক্সেস সীমাবদ্ধ</h2>
              <p className="text-xs text-slate-600 max-w-xs leading-relaxed">
                অ্যাডমিন প্যানেল শুধুমাত্র প্ল্যাটফর্মের প্রধান অ্যাডমিনিস্ট্রেটরের জন্য প্রযোজ্য।
              </p>
              <button
                onClick={() => navigateTo('home')}
                className="px-5 py-2.5 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700 transition-all shadow-md"
              >
                হোমপেজে ফিরে যান
              </button>
            </div>
          )
        )}

        {activeScreen === 'search' && (
          <SearchScreen
            onNavigate={(screen) => navigateTo(screen)}
            onSelectClass={handleSelectClass}
            onSelectCourse={handleSelectCourse}
            onSelectSubject={handleSelectSubjectById}
          />
        )}

        {activeScreen === 'premium' && (
          <PremiumPlanScreen
            user={currentUser}
            onNavigate={(screen) => navigateTo(screen)}
          />
        )}

        {activeScreen === 'exam' && activeExam && (
          <MCQExamScreen
            exam={activeExam}
            onSubmitExam={handleSubmitExam}
            onCancelExam={handleBack}
            isPreviewMode={isRealAdmin && previewMode !== 'admin'}
            studentRollNumber={effectiveUser?.rollNumber || currentUser?.rollNumber}
          />
        )}

        {activeScreen === 'quiz_result' && examResult && (
          <QuizResultScreen
            result={examResult}
            onRetakeExam={() => {
              if (!activeExam) {
                navigateTo('exam_hub');
                return;
              }
              examService.clearActiveSession(activeExam.id);
              setActiveExam({ ...activeExam });
              navigateTo('exam');
            }}
            onStartWrongPractice={(wrongExam) => {
              setActiveExam(wrongExam);
              navigateTo('exam');
            }}
            onNavigate={(screen) => navigateTo(screen)}
            onBack={handleBack}
          />
        )}

        {activeScreen === 'notes' && (
          <NotesPDFScreen
            initialSubjectId={noteInitialSubjectId}
            currentUser={currentUser || undefined}
            onNavigate={(screen) => navigateTo(screen)}
            onBack={handleBack}
          />
        )}

        {activeScreen === 'leaderboard' && (
          <LeaderboardScreen
            currentUser={currentUser}
            onNavigate={(screen) => navigateTo(screen)}
            onUpdateUser={(updated) => setCurrentUser(updated)}
          />
        )}

        {activeScreen === 'progress' && (
          <StudentProgressScreen
            user={currentUser}
            onNavigate={(screen) => navigateTo(screen)}
          />
        )}

        {activeScreen === 'notifications' && (
          <NotificationsScreen onNavigate={(screen) => navigateTo(screen)} />
        )}

        {activeScreen === 'profile' && (
          <ProfileScreen
            user={effectiveUser}
            onNavigate={(screen) => navigateTo(screen)}
            onUpdateUser={(updated) => setCurrentUser(updated)}
            onLogout={async () => {
              await authService.logout();
              setInitialIdentifier('');
              setInitialRollNumber('');
              setAuthBannerMessage('');
              setCurrentUser(null);
              navigateTo('login', true);
            }}
          />
        )}

        {activeScreen === 'settings' && (
          <SettingsScreen
            currentUser={currentUser}
            onNavigate={(screen) => navigateTo(screen)}
            onLogout={() => {
              setInitialIdentifier('');
              setInitialRollNumber('');
              setAuthBannerMessage('');
              setCurrentUser(null);
              navigateTo('login', true);
            }}
            onUpdateUser={(updated) => setCurrentUser(updated)}
          />
        )}

        {activeScreen === 'certificate_verify' && (
          <CertificateVerifyScreen
            initialCode={certInitialCode}
            user={effectiveUser}
            onNavigate={(screen) => navigateTo(screen)}
            onBack={handleBack}
          />
        )}

        {activeScreen === 'visual_cms_editor' && !isRealAdmin && (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4 min-h-[400px]">
            <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-sm">
              <Sparkles className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">অ্যাডমিন অ্যাক্সেস সীমাবদ্ধ</h2>
            <p className="text-xs text-slate-600 max-w-xs leading-relaxed">
              ভিজ্যুয়াল পেজ এডিটর শুধুমাত্র অ্যাডমিনিস্ট্রেটরের জন্য সংরক্ষিত।
            </p>
            <button
              onClick={() => navigateTo('home')}
              className="px-5 py-2.5 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700 transition-all shadow-md"
            >
              হোমপেজে ফিরে যান
            </button>
          </div>
        )}

        {(!RENDERABLE_SCREENS.has(activeScreen) ||
          (activeScreen === 'course_detail' && !selectedCourse) ||
          (activeScreen === 'class_detail' && !selectedClass) ||
          (activeScreen === 'exam' && !activeExam) ||
          (activeScreen === 'quiz_result' && !examResult)) && (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4 min-h-[360px]">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <BookOpen className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                তথ্য লোড হচ্ছে...
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-xs leading-relaxed">
                অনুগ্রহ করে একটু অপেক্ষা করুন অথবা নিচের বাটনে চাপ দিয়ে হোমপেজে ফিরে যান।
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('home', true)}
              className="px-5 py-2.5 bg-emerald-600 text-white text-xs font-bold rounded-xl hover:bg-emerald-700 transition-all shadow-sm cursor-pointer"
            >
              হোমপেজে ফিরে যান
            </button>
          </div>
        )}
        </AppErrorBoundary>
      </main>

      {/* Persistent Mobile Bottom Navigation */}
      <BottomNav
        currentTab={currentTab}
        currentScreen={activeScreen}
        onTabChange={handleBottomTabChange}
      />

      {/* Global Admin Edit Mode Controls & Modals */}
      <GlobalAdminToolbar />
      <UniversalAdminEditorModal />
      <UniversalAddModal />
      <DeleteConfirmModal />
      <VersionHistoryModal />
      <DynamicFormatModal />
      <ReorderModal />
      <GlobalThemeEditorModal />
      <GlobalHeaderNavEditorModal />

      {/* ক্লাস ও কোর্স Temporary Coming-Soon Dialog */}
      <UniversalModal
        isOpen={showCoursesComingSoonModal}
        onClose={() => setShowCoursesComingSoonModal(false)}
        title="ক্লাস ও কোর্স"
        icon={<BookOpen className="w-5 h-5" />}
        themeColor="emerald"
        maxWidth="sm"
        footer={
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowCoursesComingSoonModal(false)}
              className="w-full py-2.5 px-5 rounded-xl bg-gradient-to-r from-[#16A34A] to-[#059669] hover:from-[#15803D] hover:to-[#047857] text-white text-xs sm:text-sm font-bold shadow-xs active:scale-[0.99] transition-all cursor-pointer"
            >
              ঠিক আছে
            </button>
          </div>
        }
      >
        <div className="py-2 text-center space-y-2">
          <h3 className="text-base sm:text-lg font-black text-emerald-700 dark:text-emerald-400">
            সামনে আসছে!
          </h3>
          <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 leading-relaxed">
            এই ফিচারটি খুব শীঘ্রই চালু করা হবে। আমাদের সঙ্গে থাকার জন্য ধন্যবাদ।
          </p>
        </div>
      </UniversalModal>

      {/* Floating Heads-Up Alert for Email OTP Dispatch (Zero OTP Digits) */}
      <OtpScreenFloatingBanner />

      {/* Native App Version & Live Update Prompt Modal */}
      <AppUpdateModal />

      {/* Admin 3-Mode Preview Floating Banner */}
      <AdminModePreviewBanner onNavigate={(screen) => navigateTo(screen)} />
    </MobileContainer>
  );
}
