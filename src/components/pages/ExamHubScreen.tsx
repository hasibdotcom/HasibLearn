import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronsRight,
  LayoutGrid,
  List,
  Edit2,
  CheckSquare,
  GraduationCap,
  BookOpen,
  History,
  Trophy,
  Search,
  Filter,
  HelpCircle,
  Flame,
  PlusCircle,
  Plus,
  BookPlus,
  Library,
  ShieldCheck,
} from 'lucide-react';
import {
  Exam,
  ExamType,
  ExamSubmission,
  ExamLeaderboardEntry,
  UserProfile,
  ScreenType,
} from '../../types';
import { Button } from '../common/Button';
import { examService } from '../../services/examService';
import { hierarchyService } from '../../services/hierarchyService';
import { questionBankService } from '../../services/questionBankService';
import { universalFormatService } from '../../services/universalFormatService';
import { PreExamInstructionsModal } from './PreExamInstructionsModal';
import { PremiumSelect } from '../common/PremiumSelect';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { useAdminEdit } from '../../context/AdminEditContext';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
import { cmsService } from '../../services/cmsService';
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';
import {
  GlobalExamCard,
  computeExamAttemptSummary,
} from '../common/GlobalExamCard';
import {
  BcsAnswerSheetModal,
  BcsResultModal,
} from '../bcs/BcsModelTestModals';
import { BcsModelTestAttempt } from '../../services/bcsPreliminaryService';
import { toBengaliDigits } from '../../utils/bengali';
import {
  examPortalService,
  PortalCategoryWithCount,
  ChapterSubjectWithCount,
} from '../../services/examPortalService';
import {
  BannerFavFolderIllustration,
  BannerCustomTestIllustration,
  BannerBottomCreateIllustration,
  CategoryCardIllustration,
} from '../exam/ExamIllustrations';
import {
  FavoriteFolderModelTestModal,
  CustomModelTestBuilderModal,
  CategoryModelTestModal,
  ChapterModelTestModal,
} from '../exam/ExamConfiguratorModals';
import { CategoryHubContext } from './DynamicCategoryHubScreen';
import { usePersistentDraft } from '../../hooks/usePersistentDraft';

interface ExamHubScreenProps {
  currentUser?: UserProfile | null;
  onSelectExam: (exam: Exam) => void;
  onViewResult: (submission: ExamSubmission) => void;
  onNavigate: (screen: ScreenType) => void;
  onOpenCategoryHub?: (ctx: CategoryHubContext) => void;
}

export const ExamHubScreen: React.FC<ExamHubScreenProps> = ({
  currentUser,
  onSelectExam,
  onViewResult,
  onNavigate,
  onOpenCategoryHub,
}) => {
  const { isAdmin, openEditor, openAddModal } = useAdminEdit();
  const { isEditModeActive } = useEditablePage(
    {
      pageKey: 'exam_hub',
      pageTitleBn: 'পরীক্ষা ও মডেল টেস্ট পোর্টাল',
      pageType: 'exam_hub',
    },
    {
      pageTitleBn: 'পরীক্ষা ও মডেল টেস্ট পোর্টাল',
      pageType: 'exam_hub',
    }
  );

  // Main view mode: 'portal' (redesigned 5-section home) or legacy sub-tabs
  const [activeTab, setActiveTab] = useState<'portal' | 'available' | 'history' | 'leaderboard'>(
    'portal'
  );

  // Per-section layout mode (3-col grid vs compact horizontal list cards)
  const [subjectViewMode, setSubjectViewMode] = useState<'grid' | 'compact'>('grid');
  const [recruitmentViewMode, setRecruitmentViewMode] = useState<'grid' | 'compact'>('grid');
  const [chapterViewMode, setChapterViewMode] = useState<'grid' | 'compact'>('grid');

  // Legacy Exam Hub filters & lists
  const [selectedCategory, setSelectedCategory] = useState<ExamType | 'all'>('all');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = usePersistentDraft<string>('examhub_search_query', '');
  const [examsList, setExamsList] = useState<Exam[]>([]);
  const [historyList, setHistoryList] = useState<ExamSubmission[]>([]);
  const [leaderboardList, setLeaderboardList] = useState<ExamLeaderboardEntry[]>([]);
  const [dataTick, setDataTick] = useState(0);

  // Portal Modals State
  const [showFavFolderModal, setShowFavFolderModal] = useState(false);
  const [customModalMode, setCustomModalMode] = useState<'custom' | 'preferred' | null>(null);
  const [selectedCategoryTarget, setSelectedCategoryTarget] = useState<{
    category: PortalCategoryWithCount;
    kind: 'subject' | 'recruitment';
  } | null>(null);
  const [selectedChapterSubject, setSelectedChapterSubject] =
    useState<ChapterSubjectWithCount | null>(null);

  // Pre-exam & OMR / Result Modals for Scheduled / History Tabs
  const [preExamModalTarget, setPreExamModalTarget] = useState<Exam | null>(null);
  const [answerSheetModalTarget, setAnswerSheetModalTarget] = useState<{
    exam: Exam | null;
    titleBn: string;
    submissions: ExamSubmission[];
  } | null>(null);
  const [resultModalTarget, setResultModalTarget] = useState<{
    exam: Exam | null;
    titleBn: string;
    totalQuestions: number;
    submissions: ExamSubmission[];
  } | null>(null);

  const loadData = () => {
    const list = examService.getExams(
      {
        category: selectedCategory,
        subjectId: selectedSubjectId,
        search: searchQuery,
      },
      currentUser?.role || 'student'
    );
    setExamsList(list);
    setHistoryList(examService.getMyExamHistory(currentUser?.id, currentUser?.uid));
    setLeaderboardList(examService.getLeaderboard());
    setDataTick((t) => t + 1);
  };

  useEffect(() => {
    loadData();
    const unsubExam = examService.subscribe(loadData);
    const unsubQb = questionBankService.subscribe(() => setDataTick((t) => t + 1));
    const unsubUf = universalFormatService.subscribe(() => setDataTick((t) => t + 1));
    return () => {
      unsubExam();
      unsubQb();
      unsubUf();
    };
  }, [selectedCategory, selectedSubjectId, searchQuery, currentUser]);

  // Real aggregated counts across Question Bank + Universal Formats + Exams
  const subjectCategories = useMemo(
    () => examPortalService.getSubjectCategoriesWithCounts(),
    [dataTick]
  );
  const recruitmentCategories = useMemo(
    () => examPortalService.getRecruitmentCategoriesWithCounts(),
    [dataTick]
  );
  const chapterSubjects = useMemo(
    () => examPortalService.getChapterSubjectsWithCounts(),
    [dataTick]
  );

  const subjects = hierarchyService.getSubjects();

  const mergedExamsList = cmsService.mergeContentList('exam_hub', examsList, {
    isAdmin: isEditModeActive,
    itemMapper: (elem) =>
      ({
        id: elem.id,
        titleBn: elem.titleBn,
        titleEn: elem.titleEn || elem.titleBn,
        descriptionBn: elem.descriptionBn || '',
        category: (elem.metadata?.category as any) || 'model_test',
        tagBn: elem.badgeText || 'মডেল টেস্ট',
        durationMinutes: elem.metadata?.durationMinutes || 20,
        totalQuestions: elem.metadata?.totalQuestions || 20,
        totalMarks: elem.metadata?.totalMarks || 20,
        passMarks: elem.metadata?.passMarks || 10,
        negativeMarking: elem.metadata?.negativeMarking ?? 0.25,
        questions: [],
      } as unknown as Exam),
  });

  const mapSubmissionsToAttempts = (subs: ExamSubmission[]): BcsModelTestAttempt[] =>
    subs.map((sub, idx) => {
      const totalQ = sub.totalQuestions || sub.questions?.length || 0;
      const wrongCount = sub.incorrectAnswersCount ?? 0;
      return {
        id: sub.id,
        attemptId: sub.id,
        attemptNumber: subs.length - idx,
        testId: sub.examId,
        examId: sub.examId,
        examTitleBn: sub.examTitleBn,
        userId: sub.userId,
        userName: sub.userName,
        startedAt: sub.submittedAt,
        createdAt: sub.submittedAt,
        submittedAt: sub.submittedAt,
        totalQuestions: totalQ,
        answeredCount: Math.max(0, totalQ - (sub.skippedCount ?? 0)),
        totalMarks: sub.totalMarks,
        marksPerQuestion: 1,
        negativeMark: 0,
        passingMarks: 0,
        passMarks: 0,
        correctAnswersCount: sub.correctAnswersCount,
        incorrectAnswersCount: wrongCount,
        skippedCount: sub.skippedCount ?? 0,
        grossScore: sub.score,
        score: sub.score,
        negativeDeductions: 0,
        scorePercentage: sub.accuracyPercentage,
        accuracyPercentage: sub.accuracyPercentage,
        wrongPercentage: totalQ > 0 ? Math.round((wrongCount / totalQ) * 100) : 0,
        isPassed: sub.isPassed,
        durationMinutes: Math.max(1, Math.round((sub.timeTakenSeconds || 60) / 60)),
        timeSpentSeconds: sub.timeTakenSeconds || 0,
        timeTakenSeconds: sub.timeTakenSeconds || 0,
        answers: sub.answers || {},
        questions: sub.questions || [],
      };
    });

  const handleOpenRecruitmentFullHub = (cat: PortalCategoryWithCount) => {
    if (cat.hubScreen === 'bcs_preli') {
      onNavigate('bcs_preli');
    } else if (cat.hubScreen === 'teacher_recruitment') {
      onNavigate('teacher_recruitment');
    } else if (cat.hubScreen === 'bank_jobs') {
      onNavigate('bank_jobs');
    } else if (cat.hubScreen === 'ministries') {
      onNavigate('ministries');
    } else if (cat.hubScreen === 'edu_officer') {
      onNavigate('edu_officer');
    } else if (cat.hubScreen === 'judicial') {
      onNavigate('judicial');
    } else if (cat.hubScreen === 'admission') {
      onNavigate('admission');
    } else if (cat.hubScreen === 'category_hub' && onOpenCategoryHub) {
      onOpenCategoryHub({
        sectionType: 'job_solution',
        categoryId: cat.hubCategoryKey || cat.id,
        categoryTitle: cat.titleBn,
      });
    }
  };

  const handleLaunchConfiguredExam = (exam: Exam) => {
    setPreExamModalTarget(exam);
  };

  const examCategories: { id: ExamType | 'all'; labelBn: string }[] = [
    { id: 'all', labelBn: 'সকল পরীক্ষা' },
    { id: 'model_test', labelBn: 'মডেল টেস্ট' },
    { id: 'full_mock_test', labelBn: 'পূর্ণাঙ্গ মক' },
    { id: 'subject_exam', labelBn: 'বিষয়ভিত্তিক' },
    { id: 'topic_exam', labelBn: 'টপিকভিত্তিক' },
    { id: 'previous_year_exam', labelBn: 'বিগত প্রশ্ন' },
    { id: 'job_exam', labelBn: 'বিসিএস ও চাকরি' },
    { id: 'admission_exam', labelBn: 'ভর্তি পরীক্ষা' },
  ];

  return (
    <div className="flex-1 bg-[#F4F8F5] min-h-screen pb-24">
      <div className="max-w-4xl mx-auto px-3 sm:px-4 pt-3 space-y-4">
        {/* Compact Top Switcher Bar (Preserves Live Exams, History, Leaderboard & Admin) */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 flex-1">
            {[
              { id: 'portal', label: 'মডেল টেস্ট', icon: BookOpen },
              {
                id: 'available',
                label: `লাইভ পরীক্ষা (${toBengaliDigits(examsList.length)})`,
                icon: ShieldCheck,
              },
              {
                id: 'history',
                label: `ইতিহাস (${toBengaliDigits(historyList.length)})`,
                icon: History,
              },
              { id: 'leaderboard', label: 'লিডারবোর্ড', icon: Trophy },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all border cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-[#14532D] text-white border-[#14532D] shadow-xs'
                      : 'bg-white text-slate-700 border-emerald-100 dark:border-emerald-800/60 hover:border-emerald-300 dark:hover:border-emerald-600 hover:text-emerald-900 dark:hover:text-emerald-300'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <AdminQuickEditToggle tone="light" compact />
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin_panel')}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-emerald-200 dark:border-emerald-700/70 text-emerald-900 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                title="পরীক্ষা পরিচালনা"
              >
                <PlusCircle className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                <span className="hidden sm:inline">Admin</span>
              </button>
            )}
          </div>
        </div>

        {/* ================================================================= */}
        {/* MAIN REDESIGNED 5-SECTION EXAM PORTAL (SCREENSHOTS 2–5 LAYOUT)    */}
        {/* ================================================================= */}
        {activeTab === 'portal' && (
          <div className="space-y-5">
            {/* SECTION A: TOP BANNER CARDS */}
            <section aria-label="কাস্টম ও ফেভারিট মডেল টেস্ট ব্যানার" className="space-y-3">
              {/* Banner 1: ফেভারিট ফোল্ডার থেকে মডেল টেস্ট */}
              <EditableElement
                elementKey="exam_banner_fav_folder"
                titleBn="ফেভারিট ফোল্ডার থেকে মডেল টেস্ট"
                type="banner"
                disableDirectClick
              >
                <div className="relative w-full">
                  <button
                    type="button"
                    onClick={() => setShowFavFolderModal(true)}
                    className="w-full text-left bg-white dark:bg-[#131C31] rounded-2xl border border-emerald-100/90 dark:border-emerald-900/50 shadow-[0_3px_14px_rgba(20,83,45,0.06)] hover:shadow-[0_6px_20px_rgba(20,83,45,0.10)] hover:border-emerald-300 active:scale-[0.99] transition-all px-3.5 py-3 sm:px-5 sm:py-4 flex items-center gap-3 sm:gap-4 cursor-pointer"
                  >
                    <div className="shrink-0 flex items-center justify-center">
                      <BannerFavFolderIllustration className="w-16 h-13 sm:w-20 sm:h-16" />
                    </div>
                    <div className="flex-1 min-w-0 pr-8">
                      <h2 className="text-[15px] sm:text-lg font-black text-[#12452B] dark:text-emerald-200 leading-snug">
                        ফেভারিট ফোল্ডার থেকে মডেল টেস্ট
                      </h2>
                      <p className="text-xs sm:text-[13px] font-semibold text-slate-600 dark:text-slate-400 mt-0.5 truncate">
                        ফোল্ডার থেকে কাস্টম মডেল টেস্ট
                      </p>
                    </div>
                    <ChevronsRight className="w-6 h-6 text-slate-400 shrink-0" />
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() =>
                        openEditor({
                          id: 'exam_banner_fav_folder',
                          elementKey: 'exam_banner_fav_folder',
                          titleBn: 'ফেভারিট ফোল্ডার থেকে মডেল টেস্ট',
                          type: 'banner',
                        })
                      }
                      aria-label="ব্যানার এডিট করুন"
                      title="এডিট করুন"
                      className="absolute top-2 right-2 z-10 w-8 h-8 rounded-lg bg-white/95 dark:bg-slate-800 border border-emerald-200 dark:border-slate-600 text-blue-600 dark:text-blue-300 hover:bg-blue-600 hover:text-white flex items-center justify-center cursor-pointer shadow-xs transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </EditableElement>

              {/* Banner 2: কাস্টম মডেল টেস্ট তৈরি */}
              <EditableElement
                elementKey="exam_banner_custom_test"
                titleBn="কাস্টম মডেল টেস্ট তৈরি"
                type="banner"
                disableDirectClick
              >
                <div className="relative w-full">
                  <button
                    type="button"
                    onClick={() => setCustomModalMode('custom')}
                    className="w-full text-left bg-white dark:bg-[#131C31] rounded-2xl border border-emerald-100/90 dark:border-emerald-900/50 shadow-[0_3px_14px_rgba(20,83,45,0.06)] hover:shadow-[0_6px_20px_rgba(20,83,45,0.10)] hover:border-emerald-300 active:scale-[0.99] transition-all px-3.5 py-3 sm:px-5 sm:py-4 flex items-center gap-3 sm:gap-4 cursor-pointer"
                  >
                    <div className="shrink-0 flex items-center justify-center">
                      <BannerCustomTestIllustration className="w-16 h-13 sm:w-20 sm:h-16" />
                    </div>
                    <div className="flex-1 min-w-0 pr-8">
                      <h2 className="text-[15px] sm:text-lg font-black text-[#12452B] dark:text-emerald-200 leading-snug">
                        কাস্টম মডেল টেস্ট তৈরি
                      </h2>
                      <p className="text-xs sm:text-[13px] font-semibold text-slate-600 dark:text-slate-400 mt-0.5 truncate">
                        ক্যাটাগরি ও সাবজেক্ট এর সমন্বয়
                      </p>
                    </div>
                    <ChevronsRight className="w-6 h-6 text-slate-400 shrink-0" />
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() =>
                        openEditor({
                          id: 'exam_banner_custom_test',
                          elementKey: 'exam_banner_custom_test',
                          titleBn: 'কাস্টম মডেল টেস্ট তৈরি',
                          type: 'banner',
                        })
                      }
                      aria-label="ব্যানার এডিট করুন"
                      title="এডিট করুন"
                      className="absolute top-2 right-2 z-10 w-8 h-8 rounded-lg bg-white/95 dark:bg-slate-800 border border-emerald-200 dark:border-slate-600 text-blue-600 dark:text-blue-300 hover:bg-blue-600 hover:text-white flex items-center justify-center cursor-pointer shadow-xs transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </EditableElement>
            </section>

            {/* SECTION B: বিষয় ভিত্তিক কাস্টম মডেল টেস্ট (13 Categories) */}
            <section className="space-y-3">
              <EditableElement
                elementKey="exam_section_subject_header"
                titleBn="বিষয় ভিত্তিক কাস্টম মডেল টেস্ট"
                type="header"
                disableDirectClick
              >
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <Library className="w-5 h-5 text-[#14532D] shrink-0" />
                    <h2 className="text-[17px] sm:text-xl font-black text-[#1F2937] truncate">
                      বিষয় ভিত্তিক কাস্টম মডেল টেস্ট
                    </h2>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() => openAddModal({ defaultType: 'card' })}
                          className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                          title="নতুন কার্ড যোগ করুন"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">যোগ</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openEditor({
                              id: 'exam_section_subject_header',
                              elementKey: 'exam_section_subject_header',
                              titleBn: 'বিষয় ভিত্তিক কাস্টম মডেল টেস্ট',
                              type: 'header',
                            })
                          }
                          aria-label="সেকশন এডিট করুন"
                          className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-blue-600 dark:text-blue-300 hover:bg-blue-600 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <FormatAdminManageButton
                      formatKeyOrId="exam_subject_categories"
                      formatTitle="বিষয় ভিত্তিক মডেল টেস্ট"
                      variant="inline"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setSubjectViewMode((m) => (m === 'grid' ? 'compact' : 'grid'))
                      }
                      className="w-9 h-9 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-[#15803D] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                      title="লেআউট পরিবর্তন করুন"
                      aria-label="বিষয়ভিত্তিক লেআউট পরিবর্তন করুন"
                    >
                      {subjectViewMode === 'grid' ? (
                        <LayoutGrid className="w-5 h-5 stroke-[2.2]" />
                      ) : (
                        <List className="w-5 h-5 stroke-[2.2]" />
                      )}
                    </button>
                  </div>
                </div>
              </EditableElement>

              {subjectViewMode === 'grid' ? (
                <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3">
                  {subjectCategories.map((cat) => (
                    <EditableElement
                      key={cat.id}
                      elementKey={`exam_subj_cat_${cat.id}`}
                      titleBn={cat.titleBn}
                      type="card"
                      disableDirectClick
                    >
                      <div className="relative w-full">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedCategoryTarget({ category: cat, kind: 'subject' })
                          }
                          className="w-full bg-white rounded-2xl border border-emerald-100/80 shadow-[0_2px_10px_rgba(20,83,45,0.05)] hover:shadow-[0_6px_16px_rgba(20,83,45,0.11)] hover:border-emerald-300 active:scale-[0.98] transition-all p-2.5 sm:p-3 flex flex-col items-center text-center cursor-pointer"
                        >
                          <CategoryCardIllustration
                            illustrationKey={cat.illustrationKey}
                            className="w-16 h-12 sm:w-20 sm:h-14 mb-1.5"
                          />
                          <span className="text-[11.5px] sm:text-xs font-bold text-[#1F2937] leading-tight line-clamp-1 w-full">
                            {cat.titleBn}
                          </span>
                          <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 tabular-nums">
                            <CheckSquare className="w-3.5 h-3.5 text-slate-500 stroke-[2]" />
                            <span>{toBengaliDigits(cat.questionCount)}</span>
                          </div>
                        </button>
                        {isAdmin && (
                          <div className="absolute top-1.5 right-1.5 z-10 flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                openEditor({
                                  id: `exam_subj_cat_${cat.id}`,
                                  elementKey: `exam_subj_cat_${cat.id}`,
                                  titleBn: cat.titleBn,
                                  type: 'card',
                                })
                              }
                              aria-label={`${cat.titleBn} এডিট করুন`}
                              title="এডিট করুন"
                              className="w-6.5 h-6.5 rounded-lg bg-white/95 dark:bg-slate-800 border border-blue-200 dark:border-slate-600 text-blue-600 dark:text-blue-300 hover:bg-blue-600 hover:text-white flex items-center justify-center cursor-pointer shadow-xs transition-colors"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <FormatAdminManageButton formatId={cat.id} formatTitle={cat.titleBn} variant="icon" />
                          </div>
                        )}
                      </div>
                    </EditableElement>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {subjectCategories.map((cat) => (
                    <div key={cat.id} className="relative w-full">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedCategoryTarget({ category: cat, kind: 'subject' })
                        }
                        className="w-full bg-white dark:bg-[#131C31] rounded-2xl border border-emerald-100/80 dark:border-emerald-900/50 shadow-xs hover:border-emerald-300 p-3 flex items-center gap-3 text-left cursor-pointer transition-all"
                      >
                        <CategoryCardIllustration
                          illustrationKey={cat.illustrationKey}
                          className="w-14 h-11 shrink-0"
                        />
                        <div className="flex-1 min-w-0 pr-8">
                          <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            {cat.titleBn}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {cat.subtitleBn}
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-black tabular-nums shrink-0">
                          {toBengaliDigits(cat.questionCount)}
                        </span>
                      </button>
                      {isAdmin && (
                        <div className="absolute top-1.5 right-1.5 z-10 flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              openEditor({
                                id: `exam_subj_cat_${cat.id}`,
                                elementKey: `exam_subj_cat_${cat.id}`,
                                titleBn: cat.titleBn,
                                type: 'card',
                              })
                            }
                            aria-label={`${cat.titleBn} এডিট করুন`}
                            className="w-6.5 h-6.5 rounded-lg bg-white/95 dark:bg-slate-800 border border-blue-200 dark:border-slate-600 text-blue-600 dark:text-blue-300 hover:bg-blue-600 hover:text-white flex items-center justify-center cursor-pointer shadow-xs transition-colors"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <FormatAdminManageButton formatId={cat.id} formatTitle={cat.titleBn} variant="icon" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* SECTION C: নিয়োগ পরীক্ষার মডেল টেস্ট (7 Categories) */}
            <section className="space-y-3 pt-1">
              <EditableElement
                elementKey="exam_section_recruitment_header"
                titleBn="নিয়োগ পরীক্ষার মডেল টেস্ট"
                type="header"
                disableDirectClick
              >
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <GraduationCap className="w-5 h-5 text-[#14532D] shrink-0" />
                    <h2 className="text-[17px] sm:text-xl font-black text-[#1F2937] truncate">
                      নিয়োগ পরীক্ষার মডেল টেস্ট
                    </h2>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() => openAddModal({ defaultType: 'card' })}
                          className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">যোগ</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openEditor({
                              id: 'exam_section_recruitment_header',
                              elementKey: 'exam_section_recruitment_header',
                              titleBn: 'নিয়োগ পরীক্ষার মডেল টেস্ট',
                              type: 'header',
                            })
                          }
                          aria-label="সেকশন এডিট করুন"
                          className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-blue-600 dark:text-blue-300 hover:bg-blue-600 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <FormatAdminManageButton
                      formatKeyOrId="exam_recruitment_categories"
                      formatTitle="নিয়োগ পরীক্ষার মডেল টেস্ট"
                      variant="inline"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setRecruitmentViewMode((m) => (m === 'grid' ? 'compact' : 'grid'))
                      }
                      className="w-9 h-9 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-[#15803D] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                      title="লেআউট পরিবর্তন করুন"
                      aria-label="নিয়োগ পরীক্ষার লেআউট পরিবর্তন করুন"
                    >
                      {recruitmentViewMode === 'grid' ? (
                        <LayoutGrid className="w-5 h-5 stroke-[2.2]" />
                      ) : (
                        <List className="w-5 h-5 stroke-[2.2]" />
                      )}
                    </button>
                  </div>
                </div>
              </EditableElement>

              {recruitmentViewMode === 'grid' ? (
                <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3">
                  {recruitmentCategories.map((cat) => (
                    <EditableElement
                      key={cat.id}
                      elementKey={`exam_rec_cat_${cat.id}`}
                      titleBn={cat.titleBn}
                      type="card"
                      disableDirectClick
                    >
                      <div className="relative w-full">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedCategoryTarget({ category: cat, kind: 'recruitment' })
                          }
                          className="w-full bg-white rounded-2xl border border-emerald-100/80 shadow-[0_2px_10px_rgba(20,83,45,0.05)] hover:shadow-[0_6px_16px_rgba(20,83,45,0.11)] hover:border-emerald-300 active:scale-[0.98] transition-all p-2.5 sm:p-3 flex flex-col items-center text-center cursor-pointer"
                        >
                          <CategoryCardIllustration
                            illustrationKey={cat.illustrationKey}
                            className="w-16 h-12 sm:w-20 sm:h-14 mb-1.5"
                          />
                          <span className="text-[11.5px] sm:text-xs font-bold text-[#1F2937] leading-tight line-clamp-1 w-full">
                            {cat.titleBn}
                          </span>
                          <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 tabular-nums">
                            <CheckSquare className="w-3.5 h-3.5 text-slate-500 stroke-[2]" />
                            <span>{toBengaliDigits(cat.questionCount)}</span>
                          </div>
                        </button>
                        {isAdmin && (
                          <div className="absolute top-1.5 right-1.5 z-10 flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                openEditor({
                                  id: `exam_rec_cat_${cat.id}`,
                                  elementKey: `exam_rec_cat_${cat.id}`,
                                  titleBn: cat.titleBn,
                                  type: 'card',
                                })
                              }
                              aria-label={`${cat.titleBn} এডিট করুন`}
                              className="w-6.5 h-6.5 rounded-lg bg-white/95 dark:bg-slate-800 border border-blue-200 dark:border-slate-600 text-blue-600 dark:text-blue-300 hover:bg-blue-600 hover:text-white flex items-center justify-center cursor-pointer shadow-xs transition-colors"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <FormatAdminManageButton formatId={cat.id} formatTitle={cat.titleBn} variant="icon" />
                          </div>
                        )}
                      </div>
                    </EditableElement>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {recruitmentCategories.map((cat) => (
                    <div key={cat.id} className="relative w-full">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedCategoryTarget({ category: cat, kind: 'recruitment' })
                        }
                        className="w-full bg-white dark:bg-[#131C31] rounded-2xl border border-emerald-100/80 dark:border-emerald-900/50 shadow-xs hover:border-emerald-300 p-3 flex items-center gap-3 text-left cursor-pointer transition-all"
                      >
                        <CategoryCardIllustration
                          illustrationKey={cat.illustrationKey}
                          className="w-14 h-11 shrink-0"
                        />
                        <div className="flex-1 min-w-0 pr-8">
                          <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            {cat.titleBn}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {cat.subtitleBn}
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-black tabular-nums shrink-0">
                          {toBengaliDigits(cat.questionCount)}
                        </span>
                      </button>
                      {isAdmin && (
                        <div className="absolute top-1.5 right-1.5 z-10 flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              openEditor({
                                id: `exam_rec_cat_${cat.id}`,
                                elementKey: `exam_rec_cat_${cat.id}`,
                                titleBn: cat.titleBn,
                                type: 'card',
                              })
                            }
                            aria-label={`${cat.titleBn} এডিট করুন`}
                            className="w-6.5 h-6.5 rounded-lg bg-white/95 dark:bg-slate-800 border border-blue-200 dark:border-slate-600 text-blue-600 dark:text-blue-300 hover:bg-blue-600 hover:text-white flex items-center justify-center cursor-pointer shadow-xs transition-colors"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <FormatAdminManageButton formatId={cat.id} formatTitle={cat.titleBn} variant="icon" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* SECTION D: অধ্যায় ভিত্তিক মডেল টেস্ট */}
            <section className="space-y-3 pt-1">
              <EditableElement
                elementKey="exam_section_chapter_header"
                titleBn="অধ্যায় ভিত্তিক মডেল টেস্ট"
                type="header"
                disableDirectClick
              >
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <BookPlus className="w-5 h-5 text-[#14532D] shrink-0" />
                    <h2 className="text-[17px] sm:text-xl font-black text-[#1F2937] truncate">
                      অধ্যায় ভিত্তিক মডেল টেস্ট
                    </h2>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() => openAddModal({ defaultType: 'card' })}
                          className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">যোগ</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openEditor({
                              id: 'exam_section_chapter_header',
                              elementKey: 'exam_section_chapter_header',
                              titleBn: 'অধ্যায় ভিত্তিক মডেল টেস্ট',
                              type: 'header',
                            })
                          }
                          aria-label="সেকশন এডিট করুন"
                          className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-blue-600 dark:text-blue-300 hover:bg-blue-600 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <FormatAdminManageButton
                      formatKeyOrId="exam_chapter_categories"
                      formatTitle="অধ্যায় ভিত্তিক মডেল টেস্ট"
                      variant="inline"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setChapterViewMode((m) => (m === 'grid' ? 'compact' : 'grid'))
                      }
                      className="w-9 h-9 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-[#15803D] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                      title="লেআউট পরিবর্তন করুন"
                      aria-label="অধ্যায়ভিত্তিক লেআউট পরিবর্তন করুন"
                    >
                      {chapterViewMode === 'grid' ? (
                        <LayoutGrid className="w-5 h-5 stroke-[2.2]" />
                      ) : (
                        <List className="w-5 h-5 stroke-[2.2]" />
                      )}
                    </button>
                  </div>
                </div>
              </EditableElement>

              {chapterViewMode === 'grid' ? (
                <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3">
                  {chapterSubjects.map((item) => (
                    <EditableElement
                      key={item.subject.id}
                      elementKey={`exam_chap_subj_${item.subject.id}`}
                      titleBn={item.subject.nameBn}
                      type="card"
                      disableDirectClick
                    >
                      <div className="relative w-full">
                        <button
                          type="button"
                          onClick={() => setSelectedChapterSubject(item)}
                          className="w-full bg-white rounded-2xl border border-emerald-100/80 shadow-[0_2px_10px_rgba(20,83,45,0.05)] hover:shadow-[0_6px_16px_rgba(20,83,45,0.11)] hover:border-emerald-300 active:scale-[0.98] transition-all p-2.5 sm:p-3 flex flex-col items-center text-center cursor-pointer"
                        >
                          <CategoryCardIllustration
                            illustrationKey={item.illustrationKey}
                            className="w-16 h-12 sm:w-20 sm:h-14 mb-1.5"
                          />
                          <span className="text-[11.5px] sm:text-xs font-bold text-[#1F2937] leading-tight line-clamp-1 w-full">
                            {item.subject.nameBn}
                          </span>
                          <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 tabular-nums">
                            <CheckSquare className="w-3.5 h-3.5 text-slate-500 stroke-[2]" />
                            <span>{toBengaliDigits(item.questionCount)}</span>
                          </div>
                        </button>
                        {isAdmin && (
                          <div className="absolute top-1.5 right-1.5 z-10 flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                openEditor({
                                  id: `exam_chap_subj_${item.subject.id}`,
                                  elementKey: `exam_chap_subj_${item.subject.id}`,
                                  titleBn: item.subject.nameBn,
                                  type: 'card',
                                })
                              }
                              aria-label={`${item.subject.nameBn} এডিট করুন`}
                              className="w-6.5 h-6.5 rounded-lg bg-white/95 dark:bg-slate-800 border border-blue-200 dark:border-slate-600 text-blue-600 dark:text-blue-300 hover:bg-blue-600 hover:text-white flex items-center justify-center cursor-pointer shadow-xs transition-colors"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <FormatAdminManageButton formatId={item.subject.id} formatTitle={item.subject.nameBn} variant="icon" />
                          </div>
                        )}
                      </div>
                    </EditableElement>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {chapterSubjects.map((item) => (
                    <div key={item.subject.id} className="relative w-full">
                      <button
                        type="button"
                        onClick={() => setSelectedChapterSubject(item)}
                        className="w-full bg-white dark:bg-[#131C31] rounded-2xl border border-emerald-100/80 dark:border-emerald-900/50 shadow-xs hover:border-emerald-300 p-3 flex items-center gap-3 text-left cursor-pointer transition-all"
                      >
                        <CategoryCardIllustration
                          illustrationKey={item.illustrationKey}
                          className="w-14 h-11 shrink-0"
                        />
                        <div className="flex-1 min-w-0 pr-8">
                          <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            {item.subject.nameBn}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5 tabular-nums">
                            {toBengaliDigits(item.chaptersCount)}টি অধ্যায়
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-black tabular-nums shrink-0">
                          {toBengaliDigits(item.questionCount)}
                        </span>
                      </button>
                      {isAdmin && (
                        <div className="absolute top-1.5 right-1.5 z-10 flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              openEditor({
                                id: `exam_chap_subj_${item.subject.id}`,
                                elementKey: `exam_chap_subj_${item.subject.id}`,
                                titleBn: item.subject.nameBn,
                                type: 'card',
                              })
                            }
                            aria-label={`${item.subject.nameBn} এডিট করুন`}
                            className="w-6.5 h-6.5 rounded-lg bg-white/95 dark:bg-slate-800 border border-blue-200 dark:border-slate-600 text-blue-600 dark:text-blue-300 hover:bg-blue-600 hover:text-white flex items-center justify-center cursor-pointer shadow-xs transition-colors"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <FormatAdminManageButton formatId={item.subject.id} formatTitle={item.subject.nameBn} variant="icon" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* SECTION E: BOTTOM BANNER (পছন্দমতো মডেল টেস্ট তৈরি) */}
            <section aria-label="পছন্দমতো মডেল টেস্ট তৈরি" className="pt-1 pb-2">
              <EditableElement
                elementKey="exam_banner_preferred_test"
                titleBn="পছন্দমতো মডেল টেস্ট তৈরি"
                type="banner"
                disableDirectClick
              >
                <div className="relative w-full">
                  <button
                    type="button"
                    onClick={() => setCustomModalMode('preferred')}
                    className="w-full text-left bg-white dark:bg-[#131C31] rounded-2xl border border-emerald-100/90 dark:border-emerald-900/50 shadow-[0_3px_14px_rgba(20,83,45,0.06)] hover:shadow-[0_6px_20px_rgba(20,83,45,0.10)] hover:border-emerald-300 active:scale-[0.99] transition-all px-3.5 py-3 sm:px-5 sm:py-4 flex items-center gap-3 sm:gap-4 cursor-pointer"
                  >
                    <div className="shrink-0 flex items-center justify-center">
                      <BannerBottomCreateIllustration className="w-16 h-13 sm:w-20 sm:h-16" />
                    </div>
                    <div className="flex-1 min-w-0 pr-8">
                      <h2 className="text-[15px] sm:text-lg font-black text-[#12452B] dark:text-emerald-200 leading-snug">
                        পছন্দমতো মডেল টেস্ট তৈরি
                      </h2>
                      <p className="text-xs sm:text-[13px] font-semibold text-slate-600 dark:text-slate-400 mt-0.5 truncate">
                        ফেভারিট প্রশ্ন দিয়ে মডেল টেস্ট তৈরি
                      </p>
                    </div>
                    <ChevronsRight className="w-6 h-6 text-slate-400 shrink-0" />
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() =>
                        openEditor({
                          id: 'exam_banner_preferred_test',
                          elementKey: 'exam_banner_preferred_test',
                          titleBn: 'পছন্দমতো মডেল টেস্ট তৈরি',
                          type: 'banner',
                        })
                      }
                      aria-label="ব্যানার এডিট করুন"
                      className="absolute top-2 right-2 z-10 w-8 h-8 rounded-lg bg-white/95 dark:bg-slate-800 border border-emerald-200 dark:border-slate-600 text-blue-600 dark:text-blue-300 hover:bg-blue-600 hover:text-white flex items-center justify-center cursor-pointer shadow-xs transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </EditableElement>
            </section>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 2: AVAILABLE / SCHEDULED EXAMS                                */}
        {/* ================================================================= */}
        {activeTab === 'available' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-4 border border-emerald-100 shadow-xs space-y-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {examCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap border cursor-pointer ${
                      selectedCategory === cat.id
                        ? 'bg-[#14532D] text-white border-[#14532D] shadow-xs'
                        : 'bg-emerald-50/60 text-emerald-950 border-emerald-200 hover:bg-emerald-100'
                    }`}
                  >
                    {cat.labelBn}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <PremiumSelect
                  value={selectedSubjectId}
                  onChange={(val) => setSelectedSubjectId(String(val))}
                  options={[
                    { value: 'all', label: 'সকল বিষয় (All Subjects)' },
                    ...subjects.map((sub) => ({
                      value: sub.id,
                      label: sub.nameBn,
                      labelEn: sub.nameEn,
                    })),
                  ]}
                  title="বিষয় নির্বাচন করুন"
                  placeholder="সকল বিষয়"
                  size="sm"
                  icon={<Filter className="w-4 h-4 text-emerald-600 shrink-0" />}
                />

                <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-3 py-2 border border-slate-200">
                  <Search className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="পরীক্ষার নাম দিয়ে খুঁজুন..."
                    className="w-full bg-transparent text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none"
                  />
                </div>
              </div>
            </div>

            {examsList.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-emerald-100 shadow-xs space-y-2">
                <HelpCircle className="w-10 h-10 text-emerald-400 mx-auto" />
                <h3 className="text-sm font-bold text-slate-800">শিগগিরই নতুন নির্ধারিত পরীক্ষা ও প্রশ্ন যুক্ত হচ্ছে!</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  আমাদের অভিজ্ঞ শিক্ষকমণ্ডলী নতুন মডেল টেস্ট ও প্রশ্নপত্র প্রস্তুত করছেন। হতাশ হবেন না, খুব শিগগিরই এখানে পরীক্ষা পেয়ে যাবেন—অথবা ফিল্টার পরিবর্তন করে &ldquo;মডেল টেস্ট&rdquo; ট্যাব থেকে নিজের পরীক্ষা তৈরি করুন।
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {mergedExamsList.map((exam, idx) => {
                  const marksPerQ = exam.marksPerQuestion || 1;
                  const totalQuestions = exam.totalQuestions || exam.questions?.length || 10;
                  const totalMarks = exam.totalMarks || totalQuestions * marksPerQ;
                  const negativeMark =
                    exam.negativeMark !== undefined
                      ? exam.negativeMark
                      : exam.negativeMarking ?? 0.25;

                  const examSubs = historyList.filter((s) => s.examId === exam.id);
                  const latestSub = examSubs[0] || null;
                  const summary = computeExamAttemptSummary({
                    totalQuestions,
                    answeredCount: latestSub
                      ? Math.max(
                          0,
                          (latestSub.totalQuestions || totalQuestions) -
                            (latestSub.skippedCount ?? 0)
                        )
                      : 0,
                    skippedCount: latestSub ? latestSub.skippedCount ?? 0 : totalQuestions,
                    correctAnswersCount: latestSub ? latestSub.correctAnswersCount : 0,
                    incorrectAnswersCount: latestSub ? latestSub.incorrectAnswersCount : 0,
                    scorePercentage: latestSub ? latestSub.accuracyPercentage : 0,
                  });

                  const isAuthorizedEditor = isAdmin;

                  const cardBadges: Array<{
                    label: string;
                    tone?: 'blue' | 'amber' | 'emerald' | 'rose' | 'slate';
                  }> = [{ label: exam.tagBn || 'মডেল টেস্ট', tone: 'emerald' }];
                  if (exam.isTodayQuiz) {
                    cardBadges.push({ label: '★ লাইভ', tone: 'rose' });
                  }

                  return (
                    <EditableElement
                      key={exam.id}
                      elementKey={exam.id}
                      titleBn={exam.titleBn}
                      type="exam_content"
                      initialData={{
                        id: exam.id,
                        titleBn: exam.titleBn,
                        titleEn: (exam as any).titleEn,
                        descriptionBn: exam.descriptionBn,
                        badgeText: exam.tagBn,
                        visibility: !(exam as any)._isHidden,
                      }}
                    >
                      <GlobalExamCard
                        serial={idx + 1}
                        categorySubtitle={exam.subjectNameBn || exam.tagBn || 'মডেল টেস্ট'}
                        title={exam.titleBn}
                        description={exam.descriptionBn}
                        badges={cardBadges}
                        canEdit={isAuthorizedEditor}
                        editTitle="পরীক্ষা পরিচালনায় সম্পাদনা করুন"
                        onEdit={() => onNavigate('admin_panel')}
                        fullMarks={totalMarks}
                        durationMinutes={exam.durationMinutes}
                        dateLabel={exam.startAt ? exam.startAt.slice(0, 10) : undefined}
                        passMarks={exam.passMarks}
                        statsMode="exam"
                        totalQuestions={summary.totalQuestions}
                        answeredCount={summary.answeredCount}
                        unansweredCount={summary.unansweredCount}
                        correctCount={summary.correctCount}
                        wrongCount={summary.wrongCount}
                        scorePercent={summary.scorePercent}
                        wrongPercent={summary.wrongPercent}
                        attemptsCount={examSubs.length > 0 ? examSubs.length : undefined}
                        onAnswerSheet={() =>
                          setAnswerSheetModalTarget({
                            exam,
                            titleBn: exam.titleBn,
                            submissions: examSubs,
                          })
                        }
                        onStartExam={() => setPreExamModalTarget(exam)}
                        primaryActionLabel="পরীক্ষা দিন"
                        onResult={() => {
                          if (latestSub) {
                            onViewResult(latestSub);
                          } else {
                            setResultModalTarget({
                              exam,
                              titleBn: exam.titleBn,
                              totalQuestions: summary.totalQuestions,
                              submissions: [],
                            });
                          }
                        }}
                        footerNote={
                          negativeMark > 0
                            ? `নেগেটিভ মার্ক: -${toBengaliDigits(negativeMark)}`
                            : undefined
                        }
                        publishStatus={exam.status}
                        showPublishBadgeReadOnly={isAuthorizedEditor}
                      />
                    </EditableElement>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 3: MY EXAM HISTORY                                            */}
        {/* ================================================================= */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            {historyList.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-emerald-100 shadow-xs">
                <History className="w-10 h-10 text-emerald-300 mx-auto mb-2" />
                <h3 className="text-sm font-bold text-slate-800">কোনো পরীক্ষার ইতিহাস নেই</h3>
                <p className="text-xs text-slate-500 mt-1">
                  আপনি এখনো কোনো পরীক্ষায় অংশ নেননি। একটি মডেল টেস্ট শুরু করুন!
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setActiveTab('portal')}
                  className="mt-4 font-bold text-xs bg-emerald-600 hover:bg-emerald-700"
                >
                  মডেল টেস্ট দেখুন
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {historyList.map((item, idx) => {
                  const matchedExam = examsList.find((e) => e.id === item.examId) || null;
                  const summary = computeExamAttemptSummary({
                    totalQuestions: item.totalQuestions || item.questions?.length || 0,
                    skippedCount: item.skippedCount ?? 0,
                    correctAnswersCount: item.correctAnswersCount,
                    incorrectAnswersCount: item.incorrectAnswersCount,
                    scorePercentage: item.accuracyPercentage,
                  });

                  return (
                    <GlobalExamCard
                      key={item.id}
                      serial={idx + 1}
                      categorySubtitle={`স্কোর: ${toBengaliDigits(item.score)}/${toBengaliDigits(item.totalMarks)}`}
                      title={item.examTitleBn}
                      badges={[
                        {
                          label: item.isPassed ? '✓ উত্তীর্ণ' : '✗ অনুত্তীর্ণ',
                          tone: item.isPassed ? 'emerald' : 'rose',
                        },
                      ]}
                      fullMarks={item.totalMarks}
                      dateLabel={item.submittedAt}
                      statsMode="exam"
                      totalQuestions={summary.totalQuestions}
                      answeredCount={summary.answeredCount}
                      unansweredCount={summary.unansweredCount}
                      correctCount={summary.correctCount}
                      wrongCount={summary.wrongCount}
                      scorePercent={summary.scorePercent}
                      wrongPercent={summary.wrongPercent}
                      onAnswerSheet={() =>
                        setAnswerSheetModalTarget({
                          exam: matchedExam,
                          titleBn: item.examTitleBn,
                          submissions: [item],
                        })
                      }
                      onStartExam={() => {
                        if (matchedExam) {
                          setPreExamModalTarget(matchedExam);
                        } else if (item.questions && item.questions.length > 0) {
                          const retakeCustom = examPortalService.buildModelTestExam({
                            titleBn: item.examTitleBn,
                            subjectNameBn: item.subjectNameBn,
                            category: item.category,
                            questions: item.questions,
                            questionCount: item.questions.length,
                            durationMinutes: Math.max(
                              5,
                              Math.round((item.timeTakenSeconds || 600) / 60)
                            ),
                            negativeMarking: item.negativeMark ?? 0.25,
                            randomize: false,
                          });
                          setPreExamModalTarget(retakeCustom);
                        } else {
                          onViewResult(item);
                        }
                      }}
                      primaryActionLabel={
                        matchedExam || (item.questions && item.questions.length > 0)
                          ? 'আবার পরীক্ষা দিন'
                          : 'ফলাফল ও সমাধান'
                      }
                      onResult={() => onViewResult(item)}
                      adminActionsSlot={
                        item.incorrectAnswersCount > 0 ? (
                          <button
                            type="button"
                            onClick={() => {
                              const wrongExam =
                                examService.createWrongQuestionsPracticeSession(item);
                              setPreExamModalTarget(wrongExam);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold cursor-pointer"
                          >
                            <Flame className="w-3.5 h-3.5" />
                            <span>
                              ভুল প্রশ্ন প্র্যাকটিস ({toBengaliDigits(item.incorrectAnswersCount)})
                            </span>
                          </button>
                        ) : undefined
                      }
                    />
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 4: LEADERBOARD                                                */}
        {/* ================================================================= */}
        {activeTab === 'leaderboard' && (
          <div className="bg-white rounded-3xl p-5 border border-emerald-100 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  জাতীয় মেধা তালিকা (Live Leaderboard)
                </h3>
                <p className="text-[11px] text-slate-500">
                  সারা দেশের শিক্ষার্থীদের সাথে আপনার মেধার অবস্থান তুলনা করুন
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {leaderboardList.map((entry) => (
                <div
                  key={entry.userId}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                    entry.isCurrentUser
                      ? 'bg-emerald-50 border-emerald-300 ring-2 ring-emerald-500/20'
                      : 'bg-slate-50/70 border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-7 h-7 rounded-xl flex items-center justify-center font-black text-xs font-english ${
                        entry.rank === 1
                          ? 'bg-amber-400 text-amber-950 shadow-xs'
                          : entry.rank === 2
                          ? 'bg-slate-300 text-slate-900'
                          : entry.rank === 3
                          ? 'bg-amber-700 text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {entry.rank}
                    </div>

                    <img
                      src={entry.avatarUrl}
                      alt={entry.userName}
                      className="w-9 h-9 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                    />

                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-xs text-slate-900">{entry.userName}</span>
                        {entry.isCurrentUser && (
                          <span className="px-1.5 py-0.2 rounded-md bg-emerald-600 text-white text-[9px] font-black">
                            আপনি
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500">{entry.classLevel}</span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-sm font-black text-emerald-700 font-english block">
                      {entry.score} নম্বর
                    </span>
                    <span className="text-[10px] text-slate-400 font-english">
                      {Math.floor(entry.timeTakenSeconds / 60)} মি. {entry.timeTakenSeconds % 60} সে.
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* INTERACTIVE PORTAL MODALS (SECTIONS A, B, C, D, E)                 */}
      {/* ================================================================= */}
      <FavoriteFolderModelTestModal
        isOpen={showFavFolderModal}
        onClose={() => setShowFavFolderModal(false)}
        currentUser={currentUser}
        onLaunchExam={handleLaunchConfiguredExam}
        onNavigate={onNavigate}
      />

      <CustomModelTestBuilderModal
        isOpen={customModalMode !== null}
        onClose={() => setCustomModalMode(null)}
        mode={customModalMode || 'custom'}
        currentUser={currentUser}
        onLaunchExam={handleLaunchConfiguredExam}
      />

      <CategoryModelTestModal
        isOpen={Boolean(selectedCategoryTarget)}
        onClose={() => setSelectedCategoryTarget(null)}
        category={selectedCategoryTarget?.category || null}
        sectionKind={selectedCategoryTarget?.kind || 'subject'}
        currentUser={currentUser}
        onLaunchExam={handleLaunchConfiguredExam}
        onNavigate={onNavigate}
        onOpenFullHub={handleOpenRecruitmentFullHub}
      />

      <ChapterModelTestModal
        isOpen={Boolean(selectedChapterSubject)}
        onClose={() => setSelectedChapterSubject(null)}
        subjectItem={selectedChapterSubject}
        onLaunchExam={handleLaunchConfiguredExam}
      />

      {/* Pre-Exam Instructions Modal */}
      {preExamModalTarget && (
        <PreExamInstructionsModal
          exam={preExamModalTarget}
          isOpen={Boolean(preExamModalTarget)}
          onClose={() => setPreExamModalTarget(null)}
          onStartExam={() => {
            const target = preExamModalTarget;
            setPreExamModalTarget(null);
            onSelectExam(target);
          }}
        />
      )}

      {/* Global Card OMR Answer Sheet Modal */}
      <BcsAnswerSheetModal
        isOpen={Boolean(answerSheetModalTarget)}
        onClose={() => setAnswerSheetModalTarget(null)}
        testTitle={answerSheetModalTarget?.titleBn || ''}
        attempts={
          answerSheetModalTarget
            ? mapSubmissionsToAttempts(answerSheetModalTarget.submissions)
            : []
        }
        onStartExam={() => {
          const ex = answerSheetModalTarget?.exam;
          if (ex) setPreExamModalTarget(ex);
        }}
      />

      {/* Empty Result Modal when unattempted exam's ফলাফল is clicked */}
      <BcsResultModal
        isOpen={Boolean(resultModalTarget)}
        onClose={() => setResultModalTarget(null)}
        testTitle={resultModalTarget?.titleBn || ''}
        totalConfiguredQuestions={resultModalTarget?.totalQuestions || 0}
        attempts={
          resultModalTarget
            ? mapSubmissionsToAttempts(resultModalTarget.submissions)
            : []
        }
        onOpenAnswerSheet={() => {
          if (resultModalTarget) {
            setAnswerSheetModalTarget({
              exam: resultModalTarget.exam,
              titleBn: resultModalTarget.titleBn,
              submissions: resultModalTarget.submissions,
            });
          }
        }}
        onRetakeExam={() => {
          const ex = resultModalTarget?.exam;
          if (ex) setPreExamModalTarget(ex);
        }}
      />
    </div>
  );
};
