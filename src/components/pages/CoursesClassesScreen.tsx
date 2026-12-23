import React, { useState } from 'react';
import {
  BookOpen,
  Clock,
  GraduationCap,
  Layers,
  Radio,
  Sparkles,
  Video,
  CheckCircle2,
  ArrowRight,
  Plus,
} from 'lucide-react';
import { Course, ClassItem, LiveClassItem, ScreenType, UserProfile } from '../../types';
import { useAdminEdit } from '../../context/AdminEditContext';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';

interface CoursesClassesScreenProps {
  user: UserProfile | null;
  onNavigate: (screen: ScreenType) => void;
  onSelectCourse: (course: Course) => void;
  onSelectClass: (classItem: ClassItem) => void;
  onSelectLiveClass: (liveClass: LiveClassItem) => void;
  onSelectTeacher?: (teacherId: string) => void;
}

type HubTab = 'courses' | 'recorded' | 'live' | 'my_courses';

const TAB_DETAILS: Record<
  HubTab,
  {
    label: string;
    shortLabel: string;
    icon: React.FC<{ className?: string }>;
    accent: string;
    headline: string;
    description: string;
    features: string[];
  }
> = {
  courses: {
    label: 'কোর্সসমূহ',
    shortLabel: 'কোর্স',
    icon: GraduationCap,
    accent: 'from-emerald-500 to-teal-600',
    headline: 'সাজানো কোর্সসমূহ শিগগিরই আসছে',
    description:
      'বিসিএস, ব্যাংক, প্রাইমারি ও সরকারি চাকরির পূর্ণাঙ্গ সাজানো কোর্স তৈরি করা হচ্ছে। প্রস্তুত হলেই এখানে যুক্ত করা হবে।',
    features: [
      'অধ্যায়ভিত্তিক পূর্ণাঙ্গ সিলেবাস কাভারেজ',
      'বিষয়ভিত্তিক নোট ও প্র্যাকটিস সেট',
      'প্রতিটি কোর্সের সাথে মডেল টেস্ট ও মূল্যায়ন',
    ],
  },
  recorded: {
    label: 'রেকর্ডেড ক্লাস',
    shortLabel: 'রেকর্ডেড',
    icon: Video,
    accent: 'from-teal-500 to-cyan-600',
    headline: 'রেকর্ডেড ক্লাস শিগগিরই আসছে',
    description:
      'যে কোনো সময় সুবিধামতো দেখার উপযোগী সহজ ও পরিষ্কার রেকর্ডেড ক্লাসগুলো খুব দ্রুতই চালু হবে।',
    features: [
      'টপিকভিত্তিক সংক্ষিপ্ত ও সহজ লেকচার',
      'যেকোনো সময় পুনরায় রিভিশনের সুবিধা',
      'অধ্যায় অনুযায়ী সাজানো ক্লাস তালিকা',
    ],
  },
  live: {
    label: 'লাইভ ক্লাস',
    shortLabel: 'লাইভ',
    icon: Radio,
    accent: 'from-indigo-500 to-blue-600',
    headline: 'লাইভ ক্লাস শিগগিরই আসছে',
    description:
      'রুটিনভিত্তিক সরাসরি লাইভ ক্লাস ও প্রশ্নোত্তর সেশন খুব শিগগিরই এখানে শুরু হবে।',
    features: [
      'নির্ধারিত সময়সূচি অনুযায়ী লাইভ সেশন',
      'ক্লাস শুরুর আগে রিমাইন্ডার সুবিধা',
      'সরাসরি প্রশ্ন করার সুযোগ',
    ],
  },
  my_courses: {
    label: 'আমার কোর্স',
    shortLabel: 'আমার কোর্স',
    icon: Layers,
    accent: 'from-amber-500 to-orange-500',
    headline: 'আপনার কোর্স তালিকা শিগগিরই চালু হবে',
    description:
      'নতুন কোর্স যুক্ত হলেই আপনি এনরোল করে এখান থেকে আপনার সম্পূর্ণ অগ্রগতি ট্র্যাক করতে পারবেন।',
    features: [
      'ব্যক্তিগত কোর্স অগ্রগতি ট্র্যাকিং',
      'শেষ দেখা ক্লাস থেকে দ্রুত শুরু',
      'নিয়মিত রিভিশন রিমাইন্ডার',
    ],
  },
};

export const CoursesClassesScreen: React.FC<CoursesClassesScreenProps> = ({
  onNavigate,
}) => {
  const { isAdmin, openAddModal } = useAdminEdit();
  useEditablePage({
    pageKey: 'courses',
    pageTitleBn: 'অনলাইন কোর্স ও ভিডিও ক্লাস',
    pageType: 'courses',
  });

  const [activeTab, setActiveTab] = useState<HubTab>('courses');
  const currentTab = TAB_DETAILS[activeTab];
  const CurrentIcon = currentTab.icon;

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#F3F6FA] dark:bg-[#09111F] pb-24 font-hind">
      {/* Compact Header */}
      <EditableElement
        elementKey="courses_header"
        titleBn="কোর্স ও ক্লাস হাব হেডার"
        type="header"
        initialData={{ titleBn: 'অনলাইন ক্লাস ও কোর্স', subtitleBn: 'শিগগিরই আসছে' }}
        disableDirectClick
      >
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-teal-900 to-emerald-800 text-white px-3.5 sm:px-6 pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+1rem)] pb-4 rounded-b-[1.5rem] shadow-md">
          <div className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-emerald-400/20 blur-2xl" />
          <div className="max-w-4xl mx-auto relative z-10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white/12 border border-white/20 flex items-center justify-center shrink-0">
                  <GraduationCap className="w-5 h-5 text-emerald-200" />
                </div>
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1 text-[9.5px] font-bold tracking-wide bg-amber-400/20 text-amber-200 border border-amber-300/30 px-2 py-0.5 rounded-full leading-none">
                    <Clock className="w-2.5 h-2.5" />
                    <span>শিগগিরই আসছে</span>
                  </div>
                  <h1 className="text-[15.5px] sm:text-lg font-black text-white leading-tight truncate mt-0.5">
                    ক্লাস ও কোর্স হাব
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => openAddModal({ defaultType: 'card' })}
                    className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center text-white cursor-pointer transition-all"
                    title="নতুন আইটেম যুক্ত করুন"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                )}
                <AdminQuickEditToggle tone="dark" compact />
              </div>
            </div>

            {/* Compact Tab Bar */}
            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-black/20 backdrop-blur-xs border border-white/10">
              {(['courses', 'recorded', 'live', 'my_courses'] as HubTab[]).map((tabKey) => {
                const tab = TAB_DETAILS[tabKey];
                const isActive = activeTab === tabKey;
                return (
                  <button
                    key={tabKey}
                    type="button"
                    onClick={() => setActiveTab(tabKey)}
                    className={`py-1.5 px-1 rounded-lg text-[10.5px] sm:text-xs font-bold transition-all truncate cursor-pointer ${
                      isActive
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-white/80 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {tab.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </EditableElement>

      {/* Main Coming Soon Content (STRICTLY NO IMAGES OR VIDEOS) */}
      <div className="max-w-4xl mx-auto px-3 sm:px-5 pt-4 space-y-3.5">
        {/* Primary Animated Coming Soon Card */}
        <div
          key={activeTab}
          className="relative overflow-hidden rounded-2xl bg-white dark:bg-[#111A2C] border border-slate-200/85 dark:border-slate-800 shadow-sm p-5 sm:p-6 text-center space-y-3.5 hl-result-rise"
        >
          {/* Subtle shimmer sweep */}
          <div
            className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-500/[0.06] to-transparent hl-shimmer-sweep"
            aria-hidden="true"
          />

          <div className="relative z-10 flex flex-col items-center gap-2.5">
            <div
              className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${currentTab.accent} text-white flex items-center justify-center shadow-lg hl-result-pop`}
            >
              <CurrentIcon className="w-7 h-7" />
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800/70 text-amber-700 dark:text-amber-300 text-[11px] font-black">
              <Sparkles className="w-3.5 h-3.5" />
              <span>শিগগিরই আসছে</span>
            </div>

            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug">
              {currentTab.headline}
            </h2>

            <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 max-w-md leading-relaxed">
              {currentTab.description}
            </p>
          </div>

          {/* Upcoming Feature Points (Icon-based, zero media) */}
          <div className="relative z-10 max-w-md mx-auto pt-1 grid gap-1.5 text-left">
            {currentTab.features.map((feat, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 text-[11.5px] font-semibold text-slate-700 dark:text-slate-200"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{feat}</span>
              </div>
            ))}
          </div>

          {/* Helpful Action Buttons */}
          <div className="relative z-10 flex flex-wrap items-center justify-center gap-2 pt-1.5">
            <button
              type="button"
              onClick={() => onNavigate('question_bank')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 active:scale-[0.98] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>প্রশ্নব্যাংক পড়ুন</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('exam_hub')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-[0.98] text-slate-800 dark:text-slate-100 text-xs font-bold transition-all cursor-pointer border border-slate-200 dark:border-slate-700"
            >
              <span>মডেল টেস্ট দিন</span>
            </button>
          </div>
        </div>

        {/* Upcoming Tracks Preview Grid (Clean Icon Slots — No Images or Videos) */}
        <div className="space-y-2">
          <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
            আসন্ন বিভাগসমূহ
          </h3>

          <div className="grid grid-cols-2 gap-2.5">
            {(['courses', 'recorded', 'live', 'my_courses'] as HubTab[]).map((tabKey, idx) => {
              const item = TAB_DETAILS[tabKey];
              const Icon = item.icon;
              const isSelected = activeTab === tabKey;

              return (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => setActiveTab(tabKey)}
                  className={`text-left p-3 rounded-2xl border transition-all cursor-pointer hl-result-rise ${
                    isSelected
                      ? 'bg-white dark:bg-[#111A2C] border-emerald-400/80 dark:border-emerald-600/70 shadow-sm ring-1 ring-emerald-400/20'
                      : 'bg-white/85 dark:bg-[#111A2C]/85 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                  style={{ '--hl-delay': `${idx * 45}ms` } as React.CSSProperties}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div
                      className={`w-9 h-9 rounded-xl bg-gradient-to-br ${item.accent} text-white flex items-center justify-center shadow-2xs shrink-0`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="px-1.5 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60 text-[9px] font-bold shrink-0">
                      শিগগিরই
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                    {item.label}
                  </p>
                  <p className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                    শিগগিরই আসছে
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
