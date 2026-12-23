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
  Landmark,
  Briefcase,
  Award,
  FileText,
  CalendarClock,
  ChevronRight,
  Bell,
} from 'lucide-react';
import { Course, ClassItem, LiveClassItem, ScreenType, UserProfile } from '../../types';
import { useAdminEdit } from '../../context/AdminEditContext';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
import { UniversalModal } from '../common/UniversalModal';

interface CoursesClassesScreenProps {
  user: UserProfile | null;
  onNavigate: (screen: ScreenType) => void;
  onSelectCourse: (course: Course) => void;
  onSelectClass: (classItem: ClassItem) => void;
  onSelectLiveClass: (liveClass: LiveClassItem) => void;
  onSelectTeacher?: (teacherId: string) => void;
}

type HubTab = 'courses' | 'recorded' | 'live' | 'my_courses';

interface FormatCardItem {
  id: string;
  titleBn: string;
  subtitleBn: string;
  metaBn: string;
  icon: React.FC<{ className?: string }>;
  accent: string;
  points: string[];
}

const TAB_META: Record<
  HubTab,
  {
    label: string;
    shortLabel: string;
    icon: React.FC<{ className?: string }>;
    accent: string;
    headline: string;
    subtitle: string;
    formats: FormatCardItem[];
  }
> = {
  courses: {
    label: 'কোর্সসমূহ',
    shortLabel: 'কোর্স',
    icon: GraduationCap,
    accent: 'from-emerald-500 to-teal-600',
    headline: 'পূর্ণাঙ্গ কোর্সসমূহ শিগগিরই আসছে',
    subtitle: 'আপনার প্রস্তুতিকে সাজাতে নতুন কোর্স ফরমেট তৈরি করা হচ্ছে',
    formats: [
      {
        id: 'fmt_bcs_foundation',
        titleBn: 'বিসিএস প্রিলিমিনারি ফাউন্ডেশন কোর্স',
        subtitleBn: 'সকল বিষয়ের পূর্ণাঙ্গ সিলেবাস ভিত্তিক সাজানো ব্যাচ',
        metaBn: '১০ বিষয় · পূর্ণাঙ্গ প্ল্যান',
        icon: Award,
        accent: 'from-emerald-500 to-teal-600',
        points: [
          'অধ্যায়ভিত্তিক ধারাবাহিক ক্লাস ও রিভিশন',
          'প্রতিটি ক্লাসের সাথে সংক্ষিপ্ত নোট ও কুইজ',
          'সাপ্তাহিক ও চূড়ান্ত মডেল টেস্ট সিরিজ',
        ],
      },
      {
        id: 'fmt_primary_course',
        titleBn: 'প্রাথমিক শিক্ষক নিয়োগ স্পেশাল ব্যাচ',
        subtitleBn: 'বাংলা, ইংরেজি, গণিত ও সাধারণ জ্ঞানের সম্পূর্ণ প্রস্তুতি',
        metaBn: '৪ বিষয় · ফোকাসড প্রস্তুতি',
        icon: BookOpen,
        accent: 'from-teal-500 to-cyan-600',
        points: [
          'বিগত সালের প্রশ্ন বিশ্লেষণ ও শর্টকাট নিয়ম',
          'দৈনিক অনুশীলন পরীক্ষা ও দুর্বল টপিক রিভিউ',
          'সহজ ভাষায় সাজানো লেকচার শিট',
        ],
      },
      {
        id: 'fmt_bank_course',
        titleBn: 'ব্যাংক জবস ও সমন্বিত ব্যাংক প্রস্তুতি',
        subtitleBn: 'গণিত, ইংরেজি, বিশ্লেষণাত্মক দক্ষতা ও ব্যাংকিং জ্ঞান',
        metaBn: 'প্রিলি + লিখিত গাইড',
        icon: Landmark,
        accent: 'from-indigo-500 to-blue-600',
        points: [
          'দ্রুত গণিত সমাধানের কৌশল ও প্র্যাকটিস',
          'ইংরেজি গ্রামার, ফোকাস রাইটিং ও ভোকাবুলারি',
          'সময় ব্যবস্থাপনা ভিত্তিক মডেল টেস্ট',
        ],
      },
      {
        id: 'fmt_ntrca_course',
        titleBn: 'এনটিআরসিএ ও সরকারি চাকরি কম্বো কোর্স',
        subtitleBn: 'মন্ত্রণালয়, দপ্তর ও নিবন্ধন পরীক্ষার সমন্বিত প্রস্তুতি',
        metaBn: 'মাল্টি-এক্সাম ফরমেট',
        icon: Briefcase,
        accent: 'from-amber-500 to-orange-500',
        points: [
          'এক কোর্সে একাধিক সরকারি পরীক্ষার প্রস্তুতি',
          'গুরুত্বপূর্ণ সাম্প্রতিক তথ্য ও সাজেশন',
          'পরীক্ষার আগে ফাইনাল রিভিশন সেট',
        ],
      },
    ],
  },
  recorded: {
    label: 'রেকর্ডেড ক্লাস',
    shortLabel: 'রেকর্ডেড',
    icon: Video,
    accent: 'from-teal-500 to-cyan-600',
    headline: 'রেকর্ডেড ক্লাস লাইব্রেরি শিগগিরই আসছে',
    subtitle: 'সুবিধামতো যেকোনো সময় রিভিশন করার জন্য সাজানো লেকচার ফরমেট',
    formats: [
      {
        id: 'rec_bangla',
        titleBn: 'বাংলা ভাষা ও সাহিত্য লেকচার সিরিজ',
        subtitleBn: 'ব্যাকরণ, প্রাচীন-মধ্য-আধুনিক যুগ ও সাহিত্যিক পরিচিতি',
        metaBn: 'অধ্যায়ভিত্তিক ফরমেট',
        icon: BookOpen,
        accent: 'from-emerald-500 to-teal-600',
        points: [
          'টপিক অনুযায়ী ছোট ও স্পষ্ট ক্লাস',
          'যেকোনো সময় পুনরায় দেখার সুবিধা',
          'গুরুত্বপূর্ণ নিয়ম ও শর্ট নোট সংযুক্তি',
        ],
      },
      {
        id: 'rec_english',
        titleBn: 'ইংরেজি গ্রামার ও ভোকাবুলারি ট্র্যাক',
        subtitleBn: 'Parts of Speech, Tense, Correction ও Literature',
        metaBn: 'সহজ ব্যাখ্যা ফরমেট',
        icon: FileText,
        accent: 'from-sky-500 to-blue-600',
        points: [
          'উদাহরণসহ প্রতিটি গ্রামার রুল আলোচনা',
          'পরীক্ষায় আসা ভোকাবুলারি রিভিশন',
          'ক্লাস শেষে দ্রুত প্র্যাকটিস কুইজ',
        ],
      },
      {
        id: 'rec_math',
        titleBn: 'গণিত ও মানসিক দক্ষতা শর্টকাট ক্লাস',
        subtitleBn: 'পাটিগণিত, বীজগণিত, জ্যামিতি ও সংখ্যা সিরিজ',
        metaBn: 'ধাপে ধাপে সমাধান',
        icon: Layers,
        accent: 'from-violet-500 to-indigo-600',
        points: [
          'বেসিক কনসেপ্ট থেকে শর্টকাট ট্রিকস',
          'গুরুত্বপূর্ণ সূত্রের আলাদা তালিকা',
          'বিগত পরীক্ষার অংক সমাধান',
        ],
      },
    ],
  },
  live: {
    label: 'লাইভ ক্লাস',
    shortLabel: 'লাইভ',
    icon: Radio,
    accent: 'from-indigo-500 to-blue-600',
    headline: 'লাইভ ক্লাস ও সেশন শিগগিরই আসছে',
    subtitle: 'নির্ধারিত রুটিনে সরাসরি আলোচনা ও প্রশ্নোত্তর ফরমেট',
    formats: [
      {
        id: 'live_routine',
        titleBn: 'সাপ্তাহিক রুটিনভিত্তিক লাইভ ক্লাস',
        subtitleBn: 'বিষয়ভিত্তিক ধারাবাহিক লাইভ পাঠদান ও রিভিশন',
        metaBn: 'নির্ধারিত সময়সূচি',
        icon: CalendarClock,
        accent: 'from-indigo-500 to-blue-600',
        points: [
          'ক্লাস শুরুর আগে মোবাইল নোটিফিকেশন রিমাইন্ডার',
          'সরাসরি কমেন্ট ও প্রশ্ন করার সুযোগ',
          'সেশন শেষে সংক্ষিপ্ত সারাংশ',
        ],
      },
      {
        id: 'live_qa',
        titleBn: 'ডাউট সলভিং ও প্রশ্নোত্তর সেশন',
        subtitleBn: 'কঠিন প্রশ্ন ও কনফিউশন সরাসরি সমাধানের ফরমেট',
        metaBn: 'ইন্টারঅ্যাক্টিভ সেশন',
        icon: Bell,
        accent: 'from-emerald-500 to-teal-600',
        points: [
          'শিক্ষার্থীদের জমা দেওয়া প্রশ্ন নিয়ে আলোচনা',
          'পরীক্ষার কৌশল ও সময় ব্যবস্থাপনা টিপস',
          'নিয়মিত ফলো-আপ কুইজ',
        ],
      },
    ],
  },
  my_courses: {
    label: 'আমার কোর্স',
    shortLabel: 'আমার কোর্স',
    icon: Layers,
    accent: 'from-amber-500 to-orange-500',
    headline: 'আপনার কোর্স ড্যাশবোর্ড শিগগিরই চালু হবে',
    subtitle: 'কোর্স চালু হলে এখানেই আপনার সব অগ্রগতি ও রুটিন থাকবে',
    formats: [
      {
        id: 'my_progress',
        titleBn: 'ব্যক্তিগত কোর্স অগ্রগতি ট্র্যাকার',
        subtitleBn: 'কতটি ক্লাস ও কুইজ শেষ হয়েছে এক নজরে দেখুন',
        metaBn: 'অটো-ট্র্যাকিং ফরমেট',
        icon: CheckCircle2,
        accent: 'from-amber-500 to-orange-500',
        points: [
          'অধ্যায়ভিত্তিক সম্পন্ন হওয়ার শতকরা হার',
          'শেষ দেখা টপিক থেকে দ্রুত শুরু করার সুবিধা',
          'দৈনিক পড়াশোনার লক্ষ্য রিমাইন্ডার',
        ],
      },
      {
        id: 'my_saved',
        titleBn: 'সংরক্ষিত রুটিন ও প্রস্তুতি তালিকা',
        subtitleBn: 'আপনার বাছাইকৃত কোর্স ও গুরুত্বপূর্ণ সেশনসমূহ',
        metaBn: 'পার্সোনালাইজড তালিকা',
        icon: BookOpen,
        accent: 'from-emerald-500 to-teal-600',
        points: [
          'প্রিয় কোর্স ও টপিক আলাদাভাবে সাজানো',
          'পরীক্ষার আগে দ্রুত রিভিশন লিস্ট',
          'নতুন আপডেট এলে নোটিফিকেশন এলার্ট',
        ],
      },
    ],
  },
};

export const CoursesClassesScreen: React.FC<CoursesClassesScreenProps> = ({
  onNavigate,
}) => {
  const { isAdmin, openAddModal } = useAdminEdit();
  useEditablePage({
    pageKey: 'courses',
    pageTitleBn: 'অনলাইন কোর্স ও ক্লাস',
    pageType: 'courses',
  });

  const [activeTab, setActiveTab] = useState<HubTab>('courses');
  const [selectedFormat, setSelectedFormat] = useState<FormatCardItem | null>(null);
  const currentTab = TAB_META[activeTab];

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
          <div className="pointer-events-none absolute -top-10 -right-10 w-40 h-40 rounded-full bg-[radial-gradient(circle,rgba(52,211,153,0.28)_0%,transparent_70%)]" />
          <div className="max-w-3xl mx-auto relative z-10 space-y-3">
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
                    ক্লাস ও কোর্স
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => openAddModal({ defaultType: 'card' })}
                    className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center text-white cursor-pointer transition-all"
                    title="নতুন ফরমেট যুক্ত করুন"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                )}
                <AdminQuickEditToggle tone="dark" compact />
              </div>
            </div>

            {/* Compact Tab Bar */}
            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-black/25 border border-white/10">
              {(['courses', 'recorded', 'live', 'my_courses'] as HubTab[]).map((tabKey) => {
                const tab = TAB_META[tabKey];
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

      {/* Main Content — Clean Structured Formats (Strictly NO Images or Videos) */}
      <div className="max-w-3xl mx-auto px-3 sm:px-4 pt-3.5 space-y-3">
        {/* Compact Coming Soon Banner */}
        <div
          key={`banner-${activeTab}`}
          className="relative overflow-hidden rounded-2xl bg-white dark:bg-[#111A2C] border border-emerald-200/75 dark:border-emerald-800/50 px-4 py-3 flex items-center justify-between gap-3 shadow-2xs hl-result-rise"
        >
          <div className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-500/[0.06] to-transparent hl-shimmer-sweep" />
          <div className="flex items-center gap-2.5 min-w-0 relative z-10">
            <div
              className={`w-10 h-10 rounded-xl bg-gradient-to-br ${currentTab.accent} text-white flex items-center justify-center shrink-0 shadow-xs`}
            >
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-tight truncate">
                {currentTab.headline}
              </h2>
              <p className="text-[10.5px] sm:text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                {currentTab.subtitle}
              </p>
            </div>
          </div>
          <span className="relative z-10 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200/80 dark:border-amber-800/70 text-amber-700 dark:text-amber-300 text-[10px] font-black shrink-0">
            শিগগিরই
          </span>
        </div>

        {/* Interactive Format Cards (Zero Images, Zero Videos) */}
        <div key={`grid-${activeTab}`} className="space-y-2.5 hl-page-enter-tab">
          {currentTab.formats.map((item, idx) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedFormat(item)}
                style={{ '--hl-delay': `${idx * 45}ms` } as React.CSSProperties}
                className="w-full text-left p-3.5 rounded-2xl bg-white dark:bg-[#111A2C] border border-slate-200/85 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-600 shadow-2xs transition-all active:scale-[0.99] cursor-pointer hl-card-pop group"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl bg-gradient-to-br ${item.accent} text-white flex items-center justify-center shadow-xs shrink-0`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[13px] sm:text-sm font-black text-slate-900 dark:text-white leading-snug group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                        {item.titleBn}
                      </h3>
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all shrink-0 mt-0.5" />
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                      {item.subtitleBn}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold">
                        {item.metaBn}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 border border-amber-200/70 dark:border-amber-800/60 text-amber-700 dark:text-amber-300 text-[10px] font-bold inline-flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        <span>শিগগিরই আসছে</span>
                      </span>
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Helpful Action Strip */}
        <div className="p-3 rounded-2xl bg-gradient-to-r from-emerald-50/90 to-teal-50/60 dark:from-[#0E241C] dark:to-[#102029] border border-emerald-200/75 dark:border-emerald-800/50 flex flex-wrap items-center justify-between gap-2.5">
          <p className="text-[11.5px] font-semibold text-emerald-900 dark:text-emerald-200">
            কোর্স চালু হওয়ার আগে প্রশ্নব্যাংক ও মডেল টেস্ট অনুশীলন করুন।
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('question_bank')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer transition-colors"
            >
              <span>প্রশ্নব্যাংক</span>
              <ArrowRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('exam_hub')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-bold cursor-pointer transition-colors"
            >
              <span>মডেল টেস্ট</span>
            </button>
          </div>
        </div>
      </div>

      {/* Coming Soon Format Detail Modal (Strictly No Images or Videos) */}
      <UniversalModal
        isOpen={Boolean(selectedFormat)}
        onClose={() => setSelectedFormat(null)}
        title={selectedFormat?.titleBn || 'ক্লাস ও কোর্স'}
        subtitle={selectedFormat?.metaBn || 'শিগগিরই আসছে'}
        icon={selectedFormat ? <selectedFormat.icon className="w-4.5 h-4.5" /> : <Sparkles className="w-4.5 h-4.5" />}
        themeColor="emerald"
        maxWidth="sm"
        footer={
          <button
            type="button"
            onClick={() => setSelectedFormat(null)}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 active:scale-[0.98] text-white text-xs font-black shadow-xs transition-all cursor-pointer"
          >
            বুঝেছি
          </button>
        }
      >
        {selectedFormat && (
          <div className="space-y-3 hl-result-rise">
            <div className="p-3 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 text-center space-y-1">
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 text-[10.5px] font-black">
                <Sparkles className="w-3 h-3" />
                <span>শিগগিরই আসছে!</span>
              </div>
              <p className="text-[11.5px] text-slate-700 dark:text-slate-200 leading-relaxed">
                এই ফরমেটটি প্রস্তুত করা হচ্ছে। কোনো ছবি বা ভিডিও এখনো যুক্ত করা হয়নি — চালু হলেই এখানে পাবেন।
              </p>
            </div>

            <div className="space-y-1.5">
              {selectedFormat.points.map((pt, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 text-[11.5px] font-semibold text-slate-700 dark:text-slate-200"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{pt}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </UniversalModal>
    </div>
  );
};
