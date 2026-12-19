import React, { useState, useEffect, useCallback } from 'react';
import {
  Play,
  ArrowRight,
  Award,
  ChevronRight,
  TrendingUp,
  Clock,
  BookMarked,
  BookOpen,
  Calendar,
  Zap,
  Layers,
  Video,
  Sliders,
  FileText,
  Shield,
  GraduationCap,
  Target,
  Flame,
  BarChart3,
  Lightbulb,
  ShieldCheck,
  Share2,
} from 'lucide-react';
import {
  ScreenType,
  UserProfile,
  Subject,
  Exam,
  StudentProgress,
  DailyGoal,
  StudyStreak,
  LeaderboardUser,
  StudyItem,
} from '../../types';
import { Button } from '../common/Button';
import { SyllabusHomeSection } from '../syllabus/SyllabusHomeSection';
import { HasibLearnHomeSections } from '../home/HasibLearnHomeSections';
import { subjectsData } from '../../data/mockData';
import { examService } from '../../services/examService';
import { progressGamificationService } from '../../services/progressGamificationService';
import { studyTrackerService } from '../../services/studyTrackerService';
import { contentService } from '../../services/contentService';
import { CategoryHubContext } from './DynamicCategoryHubScreen';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { DynamicCmsIcon } from '../cms/DynamicCmsIcon';
import { cmsService } from '../../services/cmsService';
import { useAdminEdit } from '../../context/AdminEditContext';
import { settingsService, PublicAdminProfile } from '../../services/settingsService';
import {
  PublicAdminProfileModal,
  getSocialPlatformMeta,
  renderSocialPlatformIcon,
  sanitizeExternalSocialHref,
} from '../common/PublicAdminProfileModal';
import { sanitizeAvatarSrc } from '../../constants/defaultAvatars';
import { SafeAvatar } from '../common/SafeAvatar';

interface HomeScreenProps {
  user: UserProfile | null;
  onNavigate: (screen: ScreenType) => void;
  onSelectSubject: (subject: Subject) => void;
  onStartExam: (exam: Exam) => void;
  onOpenCategoryHub?: (ctx: CategoryHubContext) => void;
  onOpenSyllabus?: (levelId?: string) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  user,
  onNavigate,
  onSelectSubject,
  onStartExam,
  onOpenCategoryHub,
  onOpenSyllabus,
}) => {
  const { isAdmin } = useAdminEdit();
  const { isEditModeActive } = useEditablePage(
    {
      pageKey: 'home',
      pageTitleBn: 'হোম পেজ',
      pageType: 'home',
    },
    {
      pageTitleBn: 'হোম পেজ',
      pageType: 'home',
    }
  );

  const [realExams, setRealExams] = useState<Exam[]>(() => examService.getAllExams());
  const todayQuiz = realExams.find((e) => e.isTodayQuiz) || realExams[0];
  const recentExam = realExams[1] || realExams[0];

  const [progress, setProgress] = useState<StudentProgress | null>(null);
  const [dailyGoal, setDailyGoal] = useState<DailyGoal | null>(null);
  const [streak, setStreak] = useState<StudyStreak | null>(null);
  const [topRankers, setTopRankers] = useState<LeaderboardUser[]>([]);
  const [studySummary, setStudySummary] = useState<{
    overallPercentage: number;
    continueItem: StudyItem | null;
    totalItems: number;
  }>({ overallPercentage: 0, continueItem: null, totalItems: 0 });
  const [notesCount, setNotesCount] = useState<number>(() => contentService.getAllNotes().length);
  const [publicAdminProfile, setPublicAdminProfile] = useState<PublicAdminProfile>(() =>
    settingsService.getPublicAdminProfileSync()
  );
  const [showAdminProfileModal, setShowAdminProfileModal] = useState(false);
  const [, setCmsTick] = useState(0);

  const loadRealHomeStats = useCallback(async () => {
    const items = studyTrackerService.getAllStudyItems(user);
    const trackerSummary = studyTrackerService.getSummaryStats(items, user);
    setStudySummary({
      overallPercentage: trackerSummary.overallPercentage,
      continueItem: trackerSummary.continueItem,
      totalItems: trackerSummary.totalItems,
    });
    setNotesCount(contentService.getAllNotes().length);

    if (!user) {
      setProgress(null);
      setDailyGoal(null);
      setStreak(null);
    } else {
      const [p, g, s] = await Promise.all([
        progressGamificationService.getProgress(),
        progressGamificationService.getDailyGoal(),
        progressGamificationService.getStreak(),
      ]);
      setProgress(p);
      setDailyGoal(g);
      setStreak(s);
    }

    const lb = await progressGamificationService.getLeaderboard('global', user);
    setTopRankers(lb);
  }, [user]);

  useEffect(() => {
    void loadRealHomeStats();
    const unsubProgress = progressGamificationService.subscribe(() => {
      void loadRealHomeStats();
    });
    const unsubTracker = studyTrackerService.subscribe(() => {
      const items = studyTrackerService.getAllStudyItems(user);
      const trackerSummary = studyTrackerService.getSummaryStats(items, user);
      setStudySummary({
        overallPercentage: trackerSummary.overallPercentage,
        continueItem: trackerSummary.continueItem,
        totalItems: trackerSummary.totalItems,
      });
    });
    const unsubContent = contentService.subscribe(() => {
      setNotesCount(contentService.getAllNotes().length);
    });
    const unsubExams = examService.subscribe(() => {
      setRealExams(examService.getAllExams());
    });
    const unsubCms = cmsService.subscribe(() => {
      setCmsTick((v) => v + 1);
    });
    const unsubAdminProfile = settingsService.subscribePublicAdminProfile(setPublicAdminProfile);
    settingsService.fetchPublicAdminProfile().catch(() => {});
    return () => {
      unsubProgress();
      unsubTracker();
      unsubContent();
      unsubExams();
      unsubCms();
      unsubAdminProfile();
    };
  }, [loadRealHomeStats, user]);

  const shortcutPalette = [
    {
      iconBox: 'bg-gradient-to-br from-blue-600 to-sky-500 text-white shadow-xs shadow-blue-500/30',
      cardBg: 'bg-gradient-to-br from-blue-50/95 via-white to-sky-50/90 dark:from-blue-950/60 dark:via-[#111D35] dark:to-sky-950/50 border-blue-200/85 dark:border-blue-700/50 hover:border-blue-400',
      subColor: 'text-blue-700/80 dark:text-blue-300/85',
    },
    {
      iconBox: 'bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-xs shadow-rose-500/30',
      cardBg: 'bg-gradient-to-br from-rose-50/95 via-white to-pink-50/90 dark:from-rose-950/55 dark:via-[#231424] dark:to-pink-950/45 border-rose-200/85 dark:border-rose-700/50 hover:border-rose-400',
      subColor: 'text-rose-700/80 dark:text-rose-300/85',
    },
    {
      iconBox: 'bg-gradient-to-br from-violet-600 to-purple-600 text-white shadow-xs shadow-violet-500/30',
      cardBg: 'bg-gradient-to-br from-violet-50/95 via-white to-purple-50/90 dark:from-violet-950/60 dark:via-[#191532] dark:to-purple-950/50 border-violet-200/85 dark:border-violet-700/50 hover:border-violet-400',
      subColor: 'text-violet-700/80 dark:text-violet-300/85',
    },
    {
      iconBox: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-xs shadow-emerald-500/30',
      cardBg: 'bg-gradient-to-br from-emerald-50/95 via-white to-teal-50/90 dark:from-emerald-950/55 dark:via-[#102226] dark:to-teal-950/45 border-emerald-200/85 dark:border-emerald-700/50 hover:border-emerald-400',
      subColor: 'text-emerald-700/80 dark:text-emerald-300/85',
    },
  ];

  const defaultShortcuts = [
    {
      id: 'qbank',
      title: 'প্রশ্নব্যাংক',
      subtitle: 'বিগত বোর্ড ও ভর্তি পরীক্ষার জন্য।',
      icon: Layers,
      iconName: 'Layers',
      color: shortcutPalette[0].iconBox,
      cardBg: shortcutPalette[0].cardBg,
      subColor: shortcutPalette[0].subColor,
      hoverBorder: '',
      action: () => onNavigate('question_bank'),
    },
    {
      id: 'courses',
      title: 'অনলাইন ক্লাস',
      subtitle: 'লাইভ ও রেকর্ডেড ক্লাসের সুবিধা।',
      icon: Video,
      iconName: 'Video',
      color: shortcutPalette[1].iconBox,
      cardBg: shortcutPalette[1].cardBg,
      subColor: shortcutPalette[1].subColor,
      hoverBorder: '',
      action: () => onNavigate('courses'),
    },
    {
      id: 'custom_exam',
      title: 'কাস্টম পরীক্ষা',
      subtitle: 'পছন্দমতো টেস্ট দেওয়ার অপশন।',
      icon: Sliders,
      iconName: 'Sliders',
      color: shortcutPalette[2].iconBox,
      cardBg: shortcutPalette[2].cardBg,
      subColor: shortcutPalette[2].subColor,
      hoverBorder: '',
      action: () => onNavigate('custom_exam_creator'),
    },
    {
      id: 'notes',
      title: 'হ্যান্ডনোট/PDF',
      subtitle: 'লেকচার শিট ডাউনলোডের সুবিধা।',
      icon: FileText,
      iconName: 'FileText',
      color: shortcutPalette[3].iconBox,
      cardBg: shortcutPalette[3].cardBg,
      subColor: shortcutPalette[3].subColor,
      hoverBorder: '',
      action: () => onNavigate('notes'),
    },
  ];

  const quickShortcuts = cmsService.mergeContentList('home', defaultShortcuts, {
    isAdmin,
    itemMapper: (elem) => ({
      id: elem.id,
      title: elem.titleBn,
      subtitle: elem.subtitleBn || '',
      icon: Layers,
      iconName: elem.icon || 'Sparkles',
      color: shortcutPalette[0].iconBox,
      cardBg: shortcutPalette[0].cardBg,
      subColor: shortcutPalette[0].subColor,
      hoverBorder: '',
      action: () => {
        if (elem.actionScreen) onNavigate(elem.actionScreen as any);
        else if (elem.actionUrl) window.location.href = elem.actionUrl;
      },
    }),
  });

  return (
    <div className={`flex-1 bg-[#F1F4F8] dark:bg-[#0B1220] text-[#1F2937] dark:text-slate-100 ${isAdmin ? 'pb-36 sm:pb-24' : 'pb-28 sm:pb-16'}`}>
      <div className="px-3.5 sm:px-4 pt-2.5 sm:pt-3.5 space-y-4 sm:space-y-4.5 max-w-4xl mx-auto">
        {/* Role Switch Callout Banner if Teacher or Admin */}
        {isAdmin && (
          <div
            onClick={() => onNavigate('admin_panel')}
            className="hl-premier-stagger hl-premier-card bg-white dark:bg-[#161F33] text-[#1F2937] dark:text-slate-100 p-2.5 rounded-xl border border-rose-200 dark:border-rose-800/60 flex items-center justify-between cursor-pointer shadow-[0_2px_8px_rgba(30,41,59,0.05)] hover:border-rose-300 dark:hover:border-rose-600/80"
          >
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-100 dark:border-rose-800/60 rounded-lg text-rose-600 dark:text-rose-400">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-[#1F2937] dark:text-slate-100">অ্যাডমিন কন্ট্রোল প্যানেল</h4>
                <p className="text-[10.5px] text-[#64748B] dark:text-slate-400">প্রশ্ন নিরীক্ষণ, নোটিশ সম্প্রচার ও সিস্টেম ড্যাশবোর্ড</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-rose-400" />
          </div>
        )}

        {user?.role === 'teacher' && (
          <div
            onClick={() => onNavigate('teacher_dashboard')}
            className="bg-white dark:bg-[#161F33] text-[#1F2937] dark:text-slate-100 p-2.5 rounded-xl border border-[#BFEBD8] dark:border-emerald-800/60 flex items-center justify-between cursor-pointer shadow-[0_2px_8px_rgba(30,41,59,0.05)] hover:border-[#16A36F] dark:hover:border-emerald-600/80 transition-all"
          >
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-[#E2F7EE] dark:bg-emerald-950/50 border border-[#BFEBD8] dark:border-emerald-800/60 rounded-lg text-[#22A476] dark:text-emerald-400">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-[#1F2937] dark:text-slate-100">শিক্ষক ড্যাশবোর্ড ও ক্রিয়েটর</h4>
                <p className="text-[10.5px] text-[#64748B] dark:text-slate-400">নতুন প্রশ্ন তৈরি, প্রশ্নব্যাংক ও ক্লাস পরিচালনা</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#22A476] dark:text-emerald-400" />
          </div>
        )}

        {/* 2. সিলেবাস সেকশন (Syllabus Header with Target Shortcut -> Search -> Hero Card -> 3 Summary Cards) */}
        <SyllabusHomeSection
          onOpenSyllabus={(levelId) => (onOpenSyllabus ? onOpenSyllabus(levelId) : onNavigate('syllabus'))}
          onContinueLearning={() => (onOpenSyllabus ? onOpenSyllabus() : onNavigate('syllabus'))}
          onSelectSubject={onSelectSubject}
          onNavigate={onNavigate}
          user={user}
        />

        {/* 3, 4, 5, 6. TOP FEATURE SECTION: প্রশ্ন ব্যাংক, অনলাইন ক্লাস, কাস্টম পরীক্ষা, হ্যান্ড নোট (Airy 2x2 Grid) */}
        <div className="grid grid-cols-2 gap-3 sm:gap-3.5 pt-0.5">
          {quickShortcuts.map((sc, idx) => {
            const Icon = sc.icon;
            const fallback = shortcutPalette[idx % shortcutPalette.length];
            const cardBg = (sc as any).cardBg || fallback.cardBg;
            const iconBox = sc.color || fallback.iconBox;
            const subColor = (sc as any).subColor || fallback.subColor;
            return (
              <EditableElement
                key={sc.id}
                elementKey={sc.id}
                titleBn={sc.title}
                type="structure"
                initialData={{
                  id: sc.id,
                  titleBn: sc.title,
                  subtitleBn: sc.subtitle,
                  icon: (sc as any).iconName,
                  visibility: !(sc as any)._isHidden,
                }}
              >
                <div
                  onClick={sc.action}
                  style={{ '--hl-stagger': Math.min(idx + 1, 6) } as React.CSSProperties}
                  className={`hl-premier-stagger hl-premier-card p-3.5 sm:p-4 min-h-[112px] rounded-2xl border ${cardBg} shadow-[0_3px_12px_rgba(30,41,59,0.06)] cursor-pointer flex flex-col justify-between gap-2.5 h-full group`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <div className={`w-10 h-10 rounded-xl ${iconBox} flex items-center justify-center shrink-0`}>
                      <DynamicCmsIcon iconName={(sc as any).iconName} defaultIcon={Icon} className="w-[18px] h-[18px]" />
                    </div>
                    <ChevronRight className={`w-4 h-4 shrink-0 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all ${subColor}`} />
                  </div>
                  <div className="min-w-0 w-full">
                    <h4 className="text-[13px] font-extrabold text-slate-900 dark:text-slate-100 leading-[1.3]">
                      {sc.title}
                    </h4>
                    <p className={`text-[11px] font-medium leading-[1.4] mt-1 line-clamp-2 ${subColor}`}>
                      {sc.subtitle}
                    </p>
                  </div>
                </div>
              </EditableElement>
            );
          })}
        </div>

        {/* ========================================================================= */}
        {/* HOMEPAGE CORE SECTIONS: FORMAT 1 TO FORMAT 6 (জব সল্যুশন, বিষয় ভিত্তিক প্রস্তুতি, অধ্যায় ভিত্তিক প্রস্তুতি, সাম্প্রতিক বিষয়াবলি, অনলাইন স্টাডি রুম) */}
        {/* ========================================================================= */}
        <EditableElement elementKey="home_core_sections" titleBn="হোম স্টাডি ক্যাটাগরি ও সেকশন" type="structure">
          <HasibLearnHomeSections
            onNavigate={onNavigate}
            onSelectSubject={onSelectSubject}
            onOpenCategoryHub={onOpenCategoryHub}
          />
        </EditableElement>

        {/* ================= আপনার অগ্রগতি ও অ্যানালিটিক্স (PREMIUM 9-CARD DASHBOARD) ================= */}
        <EditableElement elementKey="home_analytics_section" titleBn="আপনার অগ্রগতি ও অ্যানালিটিক্স" type="section">
        <div
          style={{ '--hl-stagger': 4 } as React.CSSProperties}
          className="hl-premier-stagger p-2.5 sm:p-3.5 rounded-2xl bg-gradient-to-br from-slate-50 via-white to-indigo-50/70 dark:from-[#121B31] dark:via-[#11192D] dark:to-[#161F3B] border border-indigo-200/80 dark:border-indigo-700/50 shadow-[0_4px_16px_rgba(79,70,229,0.08)] space-y-2.5"
        >
          {/* Main Container Header */}
          <div className="flex items-center justify-between px-2 py-1.5 rounded-xl bg-gradient-to-r from-indigo-100/75 via-blue-50/80 to-indigo-100/75 dark:from-indigo-900/40 dark:via-slate-900/60 dark:to-blue-900/40 border border-indigo-200/70 dark:border-indigo-700/40">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs shadow-indigo-500/30">
                <TrendingUp className="w-4 h-4 stroke-[2.2]" />
              </div>
              <h3 className="text-[13.5px] sm:text-sm font-extrabold text-indigo-950 dark:text-indigo-50 tracking-tight">
                আপনার অগ্রগতি ও অ্যানালিটিক্স
              </h3>
            </div>
            <button
              onClick={() => onNavigate('progress')}
              className="text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 flex items-center gap-0.5 group cursor-pointer transition-colors"
            >
              <span>বিস্তারিত</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>

          {/* 3x3 Compact Analytics Cards Grid (Row 1, Row 2, Row 3 — 100% Real Data with Varied Jewel Tints) */}
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            {/* ROW 1 - CARD 1: পড়াশোনা সম্পন্ন */}
            <div
              onClick={() => onNavigate('progress')}
              className="hl-premier-card group p-2 rounded-xl bg-gradient-to-br from-blue-50/90 to-sky-50/90 dark:from-blue-950/55 dark:to-sky-950/45 border border-blue-200/80 dark:border-blue-700/50 hover:border-blue-400 flex flex-col items-center justify-center text-center cursor-pointer min-h-[64px] sm:min-h-[70px]"
            >
              <span className="text-sm sm:text-base font-black text-blue-700 dark:text-blue-300 font-english tabular-nums block leading-tight group-hover:scale-105 transition-transform">
                {user ? (studySummary.overallPercentage || progress?.courseCompletionPercentage || 0) : 0}%
              </span>
              <p className="text-[10px] sm:text-[11px] text-blue-900/75 dark:text-blue-200/85 font-semibold leading-tight mt-0.5">
                পড়াশোনা সম্পন্ন
              </p>
            </div>

            {/* ROW 1 - CARD 2: বর্তমান অধ্যায় */}
            <div
              onClick={() => {
                if (studySummary.continueItem) {
                  onNavigate('study');
                } else {
                  onNavigate('subjects');
                }
              }}
              className="hl-premier-card group p-2 rounded-xl bg-gradient-to-br from-violet-50/90 to-purple-50/90 dark:from-violet-950/55 dark:to-purple-950/45 border border-violet-200/80 dark:border-violet-700/50 hover:border-violet-400 flex flex-col items-center justify-center text-center cursor-pointer min-h-[64px] sm:min-h-[70px]"
            >
              <span className="text-[11px] sm:text-xs font-bold text-violet-900 dark:text-violet-100 group-hover:text-violet-700 line-clamp-2 leading-tight block">
                {user && studySummary.continueItem
                  ? studySummary.continueItem.chapterNameBn || studySummary.continueItem.titleBn
                  : 'এখনো শুরু হয়নি'}
              </span>
              <p className="text-[10px] sm:text-[11px] text-violet-800/75 dark:text-violet-300/85 font-semibold leading-tight mt-0.5">
                বর্তমান অধ্যায়
              </p>
            </div>

            {/* ROW 1 - CARD 3: অধ্যায়ভিত্তিক বিষয়/টপিক অনুশীলন */}
            <div
              onClick={() => onNavigate('progress')}
              className="hl-premier-card group p-2 rounded-xl bg-gradient-to-br from-fuchsia-50/90 to-pink-50/90 dark:from-fuchsia-950/50 dark:to-pink-950/40 border border-fuchsia-200/80 dark:border-fuchsia-700/50 hover:border-fuchsia-400 flex flex-col items-center justify-center text-center cursor-pointer min-h-[64px] sm:min-h-[70px]"
            >
              <span className="text-xs sm:text-sm font-black text-fuchsia-700 dark:text-fuchsia-300 tabular-nums block leading-tight group-hover:scale-105 transition-transform">
                {user ? (progress?.subjectPerformance?.length || studySummary.totalItems || 0) : 0}টি
              </span>
              <p className="text-[10px] sm:text-[11px] text-fuchsia-900/75 dark:text-fuchsia-200/85 font-semibold leading-tight mt-0.5">
                অধ্যায়ভিত্তিক টপিক
              </p>
            </div>

            {/* ROW 2 - CARD 4: হ্যান্ডনোট */}
            <div
              onClick={() => onNavigate('notes')}
              className="hl-premier-card group p-2 rounded-xl bg-gradient-to-br from-teal-50/90 to-emerald-50/90 dark:from-teal-950/55 dark:to-emerald-950/45 border border-teal-200/80 dark:border-teal-700/50 hover:border-teal-400 flex flex-col items-center justify-center text-center cursor-pointer min-h-[64px] sm:min-h-[70px]"
            >
              <span className="text-xs sm:text-sm font-black text-teal-700 dark:text-teal-300 tabular-nums block leading-tight group-hover:scale-105 transition-transform">
                {notesCount}টি হ্যান্ডনোট
              </span>
              <p className="text-[10px] sm:text-[11px] text-teal-900/75 dark:text-teal-200/85 font-semibold leading-tight mt-0.5">
                হ্যান্ডনোট
              </p>
            </div>

            {/* ROW 2 - CARD 5: সাম্প্রতিক মডেল টেস্ট */}
            <div
              onClick={() => (recentExam ? onStartExam(recentExam) : onNavigate('exam_hub'))}
              className="hl-premier-card group p-2 rounded-xl bg-gradient-to-br from-indigo-50/90 to-blue-50/90 dark:from-indigo-950/55 dark:to-blue-950/45 border border-indigo-200/80 dark:border-indigo-700/50 hover:border-indigo-400 flex flex-col items-center justify-center text-center cursor-pointer min-h-[64px] sm:min-h-[70px]"
            >
              <span className="text-[11px] sm:text-xs font-bold text-indigo-900 dark:text-indigo-100 group-hover:text-indigo-700 line-clamp-2 leading-tight tabular-nums block">
                {user && progress && progress.completedExams > 0
                  ? `${progress.totalQuestionsSolved} প্রশ্ন / ${progress.totalStudyTimeMinutes} মি.`
                  : '০টি সম্পন্ন'}
              </span>
              <p className="text-[10px] sm:text-[11px] text-indigo-800/75 dark:text-indigo-300/85 font-semibold leading-tight mt-0.5">
                সাম্প্রতিক মডেল টেস্ট
              </p>
            </div>

            {/* ROW 2 - CARD 6: আজকের পড়ার লক্ষ্য */}
            <div
              onClick={() => onNavigate('question_bank')}
              className="hl-premier-card group p-2 rounded-xl bg-gradient-to-br from-cyan-50/90 to-sky-50/90 dark:from-cyan-950/55 dark:to-sky-950/45 border border-cyan-200/80 dark:border-cyan-700/50 hover:border-cyan-400 flex flex-col items-center justify-center text-center cursor-pointer min-h-[64px] sm:min-h-[70px]"
            >
              <span className="text-sm sm:text-base font-black text-cyan-700 dark:text-cyan-300 font-english tabular-nums block leading-tight group-hover:scale-105 transition-transform">
                {user ? (dailyGoal?.completedQuestions ?? 0) : 0} / {user ? (dailyGoal?.targetQuestions ?? 20) : 20}
              </span>
              <p className="text-[10px] sm:text-[11px] text-cyan-900/75 dark:text-cyan-200/85 font-semibold leading-tight mt-0.5">
                আজকের পড়ার লক্ষ্য
              </p>
            </div>

            {/* ROW 3 - CARD 7: চলতি স্ট্রিক */}
            <div
              onClick={() => (todayQuiz ? onStartExam(todayQuiz) : onNavigate('progress'))}
              className="hl-premier-card group p-2 rounded-xl bg-gradient-to-br from-amber-50/95 to-orange-50/90 dark:from-amber-950/55 dark:to-orange-950/45 border border-amber-200/85 dark:border-amber-700/50 hover:border-amber-400 flex flex-col items-center justify-center text-center cursor-pointer min-h-[64px] sm:min-h-[70px]"
            >
              <span className="text-sm sm:text-base font-black text-amber-600 dark:text-amber-300 font-english tabular-nums block leading-tight group-hover:scale-105 transition-transform">
                {user ? (streak?.currentStreak ?? progress?.currentStreak ?? user.streakDays ?? 0) : 0} দিন
              </span>
              <p className="text-[10px] sm:text-[11px] text-amber-900/75 dark:text-amber-200/85 font-semibold leading-tight mt-0.5">
                চলতি স্ট্রিক
              </p>
            </div>

            {/* ROW 3 - CARD 8: গড় নির্ভুলতা / মডেল টেস্ট স্কোর */}
            <div
              onClick={() => onNavigate('progress')}
              className="hl-premier-card group p-2 rounded-xl bg-gradient-to-br from-emerald-50/95 to-green-50/90 dark:from-emerald-950/55 dark:to-green-950/45 border border-emerald-200/85 dark:border-emerald-700/50 hover:border-emerald-400 flex flex-col items-center justify-center text-center cursor-pointer min-h-[64px] sm:min-h-[70px]"
            >
              <span className="text-sm sm:text-base font-black text-emerald-700 dark:text-emerald-300 font-english tabular-nums block leading-tight group-hover:scale-105 transition-transform">
                {user ? (progress?.accuracy ?? user.avgAccuracy ?? 0) : 0}%
              </span>
              <p className="text-[10px] sm:text-[11px] text-emerald-900/75 dark:text-emerald-200/85 font-semibold leading-tight mt-0.5">
                সর্বশেষ নির্ভুলতা স্কোর
              </p>
            </div>

            {/* ROW 3 - CARD 9: কুইজ সম্পন্ন */}
            <div
              onClick={() => onNavigate('exam_hub')}
              className="hl-premier-card group p-2 rounded-xl bg-gradient-to-br from-rose-50/90 to-pink-50/90 dark:from-rose-950/55 dark:to-pink-950/45 border border-rose-200/80 dark:border-rose-700/50 hover:border-rose-400 flex flex-col items-center justify-center text-center cursor-pointer min-h-[64px] sm:min-h-[70px]"
            >
              <span className="text-sm sm:text-base font-black text-rose-600 dark:text-rose-300 font-english tabular-nums block leading-tight group-hover:scale-105 transition-transform">
                {user ? (progress?.completedExams ?? user.examsTaken ?? 0) : 0}
              </span>
              <p className="text-[10px] sm:text-[11px] text-rose-900/75 dark:text-rose-200/85 font-semibold leading-tight mt-0.5">
                কুইজ সম্পন্ন
              </p>
            </div>
          </div>
        </div>
        </EditableElement>

        {/* Leaderboard Preview Card (Premier Champagne Gold & Warm Amber) */}
        <EditableElement elementKey="home_leaderboard_section" titleBn="টপ র‍্যাঙ্কার্স" type="section">
        <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-50/85 via-white to-orange-50/75 dark:from-[#231B13] dark:via-[#171622] dark:to-[#221711] border border-amber-300/75 dark:border-amber-700/45 shadow-[0_4px_16px_rgba(217,119,6,0.08)]">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-xs shadow-amber-500/25">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-amber-950 dark:text-amber-50">টপ র‍্যাঙ্কার্স (বাংলাদেশ)</h3>
                <p className="text-[11px] text-amber-800/80 dark:text-amber-300/90 font-medium tabular-nums">
                  {user && user.rank > 0
                    ? `আপনার বর্তমান র‍্যাংক: #${user.rank}`
                    : 'আপনার বর্তমান র‍্যাংক: —'}
                </p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('leaderboard')}
              className="text-xs font-bold text-amber-700 dark:text-amber-300 hover:text-amber-900 cursor-pointer"
            >
              সম্পূর্ণ তালিকা
            </button>
          </div>

          {topRankers.length === 0 ? (
            <div className="p-4 rounded-xl bg-[#FAFBFD] dark:bg-slate-800/75 border border-[#E7ECF2] dark:border-slate-700/60 text-center space-y-1">
              <p className="text-xs font-semibold text-[#475569] dark:text-slate-300">
                এখনো কোনো শিক্ষার্থী র‍্যাংকিংয়ে পয়েন্ট অর্জন করেনি
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                প্রশ্ন অনুশীলন বা পরীক্ষা দিয়ে প্রথম শীর্ষস্থানে আসুন!
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {topRankers.slice(0, 3).map((item, idx) => {
                const initial = (item.name || 'শ').trim().charAt(0);
                return (
                  <div
                    key={item.userId}
                    style={{ '--hl-stagger': idx } as React.CSSProperties}
                    className="hl-premier-stagger hl-premier-card flex items-center justify-between p-2 rounded-xl bg-[#FAFBFD] hover:bg-white dark:bg-[#1D1A2B]/80 dark:hover:bg-[#232036] border border-[#E7ECF2] dark:border-amber-700/40 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center font-bold text-xs tabular-nums shrink-0 ${
                          item.rank === 1
                            ? 'bg-amber-400 text-amber-950'
                            : item.rank === 2
                            ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                            : 'bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200'
                        }`}
                      >
                        {item.rank}
                      </span>
                      <SafeAvatar
                        name={item.name}
                        src={item.avatarUrl}
                        className="w-7 h-7 rounded-xl border border-[#E1E7EE] dark:border-slate-700 shrink-0"
                        fallbackClassName="bg-gradient-to-br from-[#0A5363] to-[#059669] text-white font-bold text-[11px]"
                      />
                      <div className="min-w-0">
                        <span className="font-bold text-[#1F2937] dark:text-slate-100 block truncate">{item.name}</span>
                        <span className="text-[10px] text-[#64748B] dark:text-slate-400 truncate block">{item.classLevel}</span>
                      </div>
                    </div>
                    <span className="font-extrabold text-[#059669] dark:text-emerald-400 font-english tabular-nums shrink-0">
                      {item.points} XP
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        </EditableElement>

        {/* Public Founder & Admin Profile + Direct Social Connect Card */}
        <EditableElement
          elementKey="home_public_admin_profile"
          titleBn="প্রতিষ্ঠাতা ও অ্যাডমিন প্রোফাইল কার্ড"
          type="card"
          disableDirectClick
        >
        {(() => {
          const activeLinks = (publicAdminProfile.socialLinks || []).filter(
            (l) => l.enabled !== false && l.url
          );
          const avatarSrc = sanitizeAvatarSrc(publicAdminProfile.avatarUrl);
          return (
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/75 dark:from-[#0E2226] dark:via-[#111A2E] dark:to-[#102029] border border-emerald-200/80 dark:border-emerald-800/50 shadow-[0_4px_16px_rgba(5,150,105,0.06)] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAdminProfileModal(true)}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer group"
                >
                  <SafeAvatar
                    name={publicAdminProfile.name}
                    src={avatarSrc}
                    className="w-12 h-12 rounded-2xl border-2 border-emerald-200 dark:border-emerald-700 shrink-0 shadow-xs"
                    fallbackClassName="bg-gradient-to-br from-[#0A5363] to-[#059669] text-white font-black text-base"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                        {publicAdminProfile.name}
                      </h4>
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    </div>
                    <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 truncate">
                      {publicAdminProfile.titleBn}
                    </p>
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400 line-clamp-1">
                      প্রতিষ্ঠাতা ও অ্যাডমিনের সাথে সরাসরি যুক্ত হোন
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setShowAdminProfileModal(true)}
                  className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 shadow-xs cursor-pointer transition-colors"
                >
                  <span>প্রোফাইল ও সোশ্যাল দেখুন</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {activeLinks.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-emerald-100/80 dark:border-emerald-900/50">
                  {activeLinks.slice(0, 4).map((link) => {
                    const meta = getSocialPlatformMeta(link.platform);
                    return (
                      <a
                        key={link.id}
                        href={sanitizeExternalSocialHref(link.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/95 dark:bg-[#162238] border border-slate-200/80 dark:border-slate-700 hover:border-emerald-400 text-[11px] font-bold text-slate-700 dark:text-slate-200 transition-all"
                      >
                        <span className={`w-5 h-5 rounded-lg flex items-center justify-center ${meta.colorClass}`}>
                          {renderSocialPlatformIcon(link.platform, 'w-3 h-3')}
                        </span>
                        <span className="truncate max-w-[110px]">{link.labelBn || meta.label}</span>
                      </a>
                    );
                  })}
                  {activeLinks.length > 4 && (
                    <button
                      type="button"
                      onClick={() => setShowAdminProfileModal(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer"
                    >
                      <Share2 className="w-3 h-3" />
                      <span>+{activeLinks.length - 4}টি</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })()}
        </EditableElement>
      </div>

      <PublicAdminProfileModal
        isOpen={showAdminProfileModal}
        onClose={() => setShowAdminProfileModal(false)}
        isAdmin={isAdmin}
        onOpenOwnProfile={() => {
          try {
            sessionStorage.setItem('hl_settings_auto_action', 'profile');
          } catch {}
          onNavigate('settings');
        }}
        onOpenSettings={() => {
          try {
            sessionStorage.setItem('hl_settings_auto_action', 'social');
          } catch {}
          onNavigate('settings');
        }}
      />
    </div>
  );
};
