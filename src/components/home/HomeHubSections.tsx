import React from 'react';
import {
  Flame,
  GraduationCap,
  Sparkles,
  Layers,
  HeartHandshake,
  Briefcase,
  Landmark,
  School,
  Users,
  Scale,
  Library,
  Stethoscope,
  HeartPulse,
  Compass,
  Download,
  Video,
  FileText,
  AlertCircle,
  Headphones,
  MessageCircle,
  ShoppingBag,
  Gamepad2,
  Search,
  LayoutGrid,
  Target,
  ListFilter,
  Database,
  AlertTriangle,
  Archive,
  Bookmark,
  Trophy,
  Crown,
  ChevronRight,
  Zap,
} from 'lucide-react';
import { ScreenType } from '../../types';
import { EditableElement } from '../cms/EditableElement';

export interface HubItem {
  id: string;
  titleBn: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBgColor?: string;
  iconColor?: string;
  hasNotificationDot?: boolean;
  badgeText?: string;
  badgeColor?: string;
  action?: () => void;
  targetScreen?: ScreenType;
}

interface HomeHubSectionsProps {
  onNavigate: (screen: ScreenType) => void;
  onItemClick?: (item: HubItem) => void;
}

export const HomeHubSections: React.FC<HomeHubSectionsProps> = ({
  onNavigate,
  onItemClick,
}) => {
  // 1. Exam Section Items (13 items exact match)
  const examSectionItems: HubItem[] = [
    {
      id: 'exam_free_weekly',
      titleBn: 'ফ্রি সাপ্তাহিক মডেল টেস্ট',
      icon: Flame,
      iconBgColor: 'bg-rose-50 border-rose-100',
      iconColor: 'text-rose-600',
      hasNotificationDot: true,
      badgeText: 'LIVE',
      badgeColor: 'bg-rose-500 text-white',
      targetScreen: 'exam_hub',
    },
    {
      id: 'exam_bcs_prep',
      titleBn: 'বিসিএস প্রস্তুতি',
      icon: GraduationCap,
      iconBgColor: 'bg-blue-50 border-blue-100',
      iconColor: 'text-blue-600',
      targetScreen: 'question_bank',
    },
    {
      id: 'exam_bcs_beginners',
      titleBn: 'নতুনদের বিসিএস প্রস্তুতি',
      icon: Sparkles,
      iconBgColor: 'bg-amber-50 border-amber-100',
      iconColor: 'text-amber-600',
      targetScreen: 'question_bank',
    },
    {
      id: 'exam_preli_written',
      titleBn: 'প্রিলি ও লিখিত সমন্বিত প্রস্তুতি',
      icon: Layers,
      iconBgColor: 'bg-purple-50 border-purple-100',
      iconColor: 'text-purple-600',
      targetScreen: 'exam_hub',
    },
    {
      id: 'exam_subject_care',
      titleBn: 'সাবজেক্ট কেয়ার',
      icon: HeartHandshake,
      iconBgColor: 'bg-emerald-50 border-emerald-100',
      iconColor: 'text-emerald-600',
      targetScreen: 'subjects',
    },
    {
      id: 'exam_job_solution',
      titleBn: 'জব সল্যুশন',
      icon: Briefcase,
      iconBgColor: 'bg-indigo-50 border-indigo-100',
      iconColor: 'text-indigo-600',
      targetScreen: 'question_bank',
    },
    {
      id: 'exam_bank_prep',
      titleBn: 'ব্যাংক নিয়োগ প্রস্তুতি',
      icon: Landmark,
      iconBgColor: 'bg-cyan-50 border-cyan-100',
      iconColor: 'text-cyan-600',
      targetScreen: 'question_bank',
    },
    {
      id: 'exam_teacher_recruit',
      titleBn: 'শিক্ষক নিয়োগ ও নিবন্ধন',
      icon: School,
      iconBgColor: 'bg-teal-50 border-teal-100',
      iconColor: 'text-teal-600',
      targetScreen: 'question_bank',
    },
    {
      id: 'exam_grade_9_20',
      titleBn: '৯তম-২০তম গ্রেডের প্রস্তুতি',
      icon: Users,
      iconBgColor: 'bg-slate-100 border-slate-200',
      iconColor: 'text-slate-700',
      targetScreen: 'question_bank',
    },
    {
      id: 'exam_bar_council',
      titleBn: 'বার কাউন্সিল ও বিজিএস',
      icon: Scale,
      iconBgColor: 'bg-amber-50 border-amber-100',
      iconColor: 'text-amber-700',
      targetScreen: 'question_bank',
    },
    {
      id: 'exam_special_bcs_edu',
      titleBn: 'স্পেশাল বিসিএস (শিক্ষা)',
      icon: Library,
      iconBgColor: 'bg-blue-50 border-blue-100',
      iconColor: 'text-blue-700',
      targetScreen: 'question_bank',
    },
    {
      id: 'exam_special_bcs_health',
      titleBn: 'স্পেশাল বিসিএস (স্বাস্থ্য)',
      icon: Stethoscope,
      iconBgColor: 'bg-rose-50 border-rose-100',
      iconColor: 'text-rose-600',
      targetScreen: 'question_bank',
    },
    {
      id: 'exam_nursing_midwifery',
      titleBn: 'নার্স ও মিডওয়াইফারি',
      icon: HeartPulse,
      iconBgColor: 'bg-emerald-50 border-emerald-100',
      iconColor: 'text-emerald-600',
      targetScreen: 'question_bank',
    },
  ];

  // 2. Study Section Items (8 items exact match)
  const studySectionItems: HubItem[] = [
    {
      id: 'study_compass',
      titleBn: 'Compass™',
      icon: Compass,
      iconBgColor: 'bg-indigo-50 border-indigo-100',
      iconColor: 'text-indigo-600',
      targetScreen: 'search',
    },
    {
      id: 'study_offline',
      titleBn: 'Offline Section',
      icon: Download,
      iconBgColor: 'bg-slate-100 border-slate-200',
      iconColor: 'text-slate-700',
      targetScreen: 'notes',
    },
    {
      id: 'study_video',
      titleBn: 'Video Section',
      icon: Video,
      iconBgColor: 'bg-rose-50 border-rose-100',
      iconColor: 'text-rose-600',
      targetScreen: 'courses',
    },
    {
      id: 'study_pdf',
      titleBn: 'PDF Section',
      icon: FileText,
      iconBgColor: 'bg-emerald-50 border-emerald-100',
      iconColor: 'text-emerald-600',
      targetScreen: 'notes',
    },
    {
      id: 'study_corrections',
      titleBn: 'সংশোধনী পোস্ট',
      icon: AlertCircle,
      iconBgColor: 'bg-amber-50 border-amber-100',
      iconColor: 'text-amber-600',
      hasNotificationDot: true,
      targetScreen: 'notifications',
    },
    {
      id: 'study_audio',
      titleBn: 'Audio Section',
      icon: Headphones,
      iconBgColor: 'bg-cyan-50 border-cyan-100',
      iconColor: 'text-cyan-600',
      targetScreen: 'courses',
    },
    {
      id: 'study_group',
      titleBn: 'Study Group',
      icon: MessageCircle,
      iconBgColor: 'bg-blue-50 border-blue-100',
      iconColor: 'text-blue-600',
      targetScreen: 'courses',
    },
    {
      id: 'study_book_store',
      titleBn: 'Book Store',
      icon: ShoppingBag,
      iconBgColor: 'bg-purple-50 border-purple-100',
      iconColor: 'text-purple-600',
      targetScreen: 'premium',
    },
  ];

  // 3. Premium Section Items (12 items exact match)
  const premiumSectionItems: HubItem[] = [
    {
      id: 'prem_smart_search',
      titleBn: 'স্মার্ট সার্চ',
      icon: Search,
      iconBgColor: 'bg-blue-50 border-blue-100',
      iconColor: 'text-blue-600',
      targetScreen: 'search',
    },
    {
      id: 'prem_dynamic_info',
      titleBn: 'Dynamic Info Panel',
      icon: LayoutGrid,
      iconBgColor: 'bg-purple-50 border-purple-100',
      iconColor: 'text-purple-600',
      targetScreen: 'progress',
    },
    {
      id: 'prem_topic_guru',
      titleBn: 'টপিক গুরু',
      icon: Target,
      iconBgColor: 'bg-emerald-50 border-emerald-100',
      iconColor: 'text-emerald-600',
      targetScreen: 'question_bank',
    },
    {
      id: 'prem_job_topicwise',
      titleBn: 'জব সল্যুশন (টপিকভিত্তিক)',
      icon: ListFilter,
      iconBgColor: 'bg-indigo-50 border-indigo-100',
      iconColor: 'text-indigo-600',
      targetScreen: 'question_bank',
    },
    {
      id: 'prem_central_job_sol',
      titleBn: 'সেন্ট্রাল জব সল্যুশন',
      icon: Database,
      iconBgColor: 'bg-cyan-50 border-cyan-100',
      iconColor: 'text-cyan-600',
      targetScreen: 'question_bank',
    },
    {
      id: 'prem_job_faculty',
      titleBn: 'জব সল্যুশন (কর্তৃপক্ষ/ফ্যাকাল্টি)',
      icon: Landmark,
      iconBgColor: 'bg-amber-50 border-amber-100',
      iconColor: 'text-amber-600',
      targetScreen: 'question_bank',
    },
    {
      id: 'prem_wrong_unanswered',
      titleBn: 'Wrong and Unanswered',
      icon: AlertTriangle,
      iconBgColor: 'bg-rose-50 border-rose-100',
      iconColor: 'text-rose-600',
      hasNotificationDot: true,
      targetScreen: 'bookmarks',
    },
    {
      id: 'prem_central_archive',
      titleBn: 'Central Archive',
      icon: Archive,
      iconBgColor: 'bg-slate-100 border-slate-200',
      iconColor: 'text-slate-700',
      targetScreen: 'notes',
    },
    {
      id: 'prem_central_favorite',
      titleBn: 'Central Favorite',
      icon: Bookmark,
      iconBgColor: 'bg-amber-50 border-amber-100',
      iconColor: 'text-amber-600',
      targetScreen: 'bookmarks',
    },
    {
      id: 'prem_central_results',
      titleBn: 'Central Results',
      icon: Trophy,
      iconBgColor: 'bg-yellow-50 border-yellow-100',
      iconColor: 'text-yellow-600',
      targetScreen: 'progress',
    },
    {
      id: 'prem_info_kosh',
      titleBn: 'তথ্যকোষ',
      icon: Library,
      iconBgColor: 'bg-teal-50 border-teal-100',
      iconColor: 'text-teal-600',
      targetScreen: 'notes',
    },
    {
      id: 'prem_quiz_master',
      titleBn: 'Quiz Master',
      icon: Crown,
      iconBgColor: 'bg-purple-50 border-purple-100',
      iconColor: 'text-purple-600',
      badgeText: 'PRO',
      badgeColor: 'bg-amber-500 text-slate-950 font-black',
      targetScreen: 'custom_exam_creator',
    },
  ];

  const handleCardClick = (item: HubItem) => {
    if (item.action) {
      item.action();
    } else if (item.targetScreen) {
      onNavigate(item.targetScreen);
    } else if (onItemClick) {
      onItemClick(item);
    } else {
      onNavigate('question_bank');
    }
  };

  const renderSectionHeader = (
    title: string,
    badgeText?: string,
    gradientClass: string = 'from-purple-800 via-indigo-800 to-blue-800'
  ) => (
    <div
      className={`bg-gradient-to-r ${gradientClass} text-white px-4 py-2.5 rounded-t-2xl shadow-xs flex items-center justify-between border-b border-white/10`}
    >
      <div className="flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-cyan-300 animate-pulse" />
        <h3 className="text-sm font-bold tracking-wide text-white">{title}</h3>
      </div>
      {badgeText && (
        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 bg-white/15 backdrop-blur-xs rounded-full border border-white/20 text-cyan-200">
          {badgeText}
        </span>
      )}
    </div>
  );

  const renderCard = (item: HubItem) => {
    const IconComponent = item.icon;
    const iconBg = item.iconBgColor || 'bg-slate-50 border-slate-100';
    const iconColor = item.iconColor || 'text-indigo-600';

    return (
      <div
        key={item.id}
        onClick={() => handleCardClick(item)}
        className="group relative bg-white hover:bg-slate-50/80 rounded-xl p-2.5 sm:p-3 border border-slate-200/90 hover:border-indigo-300 shadow-2xs hover:shadow-xs transition-all duration-150 cursor-pointer flex items-center justify-between gap-2 active:scale-[0.98] min-h-[50px]"
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div
            className={`w-8 h-8 rounded-lg ${iconBg} border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}
          >
            <IconComponent className={`w-4 h-4 ${iconColor}`} />
          </div>
          <span className="text-xs sm:text-xs font-semibold text-slate-800 group-hover:text-indigo-900 transition-colors leading-tight line-clamp-2">
            {item.titleBn}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {item.badgeText && (
            <span
              className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${
                item.badgeColor || 'bg-indigo-100 text-indigo-700'
              }`}
            >
              {item.badgeText}
            </span>
          )}
          {item.hasNotificationDot && (
            <span className="w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white animate-pulse" />
          )}
          <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all" />
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* ================= 1. EXAM SECTION ================= */}
      <EditableElement
        elementKey="home_hub_exam_section"
        titleBn="হোম এক্সাম হাব সেকশন (Exam Section)"
        type="section"
      >
        <section className="bg-slate-100/80 p-0.5 rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          {renderSectionHeader(
            'Exam Section',
            `${examSectionItems.length} টি ক্যাটাগরি`,
            'from-purple-800 via-indigo-800 to-blue-800'
          )}
          <div className="p-2 sm:p-2.5 grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-2">
            {examSectionItems.map(renderCard)}
          </div>
        </section>
      </EditableElement>

      {/* ================= 2. STUDY SECTION ================= */}
      <EditableElement
        elementKey="home_hub_study_section"
        titleBn="হোম স্টাডি হাব সেকশন (Study Section)"
        type="section"
      >
        <section className="bg-slate-100/80 p-0.5 rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          {renderSectionHeader(
            'Study Section',
            `${studySectionItems.length} টি ফিচার`,
            'from-indigo-800 via-blue-800 to-cyan-900'
          )}
          <div className="p-2 sm:p-2.5 grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-2">
            {studySectionItems.map(renderCard)}
          </div>
        </section>
      </EditableElement>

      {/* ================= 3. PREMIUM SECTION ================= */}
      <EditableElement
        elementKey="home_hub_premium_section"
        titleBn="হোম প্রিমিয়াম টুলস সেকশন (Premium Section)"
        type="section"
      >
        <section className="bg-slate-100/80 p-0.5 rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          {renderSectionHeader(
            'Premium Section',
            `${premiumSectionItems.length} টি স্পেশাল টুল`,
            'from-slate-900 via-indigo-950 to-purple-950'
          )}
          <div className="p-2 sm:p-2.5 grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-2">
            {premiumSectionItems.map(renderCard)}
          </div>
        </section>
      </EditableElement>
    </div>
  );
};
