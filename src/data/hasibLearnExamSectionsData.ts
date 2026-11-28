import {
  Briefcase,
  BookOpen,
  Layers,
  Sparkles,
  CreditCard,
  HelpCircle,
  Radio,
  Sliders,
  Trophy,
  Newspaper,
  Star,
  FileQuestion,
  Bookmark,
  Award,
  Landmark,
  School,
  Building2,
  GraduationCap,
  Scale,
  Compass,
  Globe,
  Calculator,
  Cpu,
  ShieldCheck,
  Brain,
  FileText,
  Flame,
  CheckCircle2,
  PenLine,
  ListPlus,
  RefreshCw,
  Zap,
  Bell,
} from 'lucide-react';
import { LucideIcon } from 'lucide-react';

export interface CategoryCardData {
  id: string;
  titleBn: string;
  questionCount: number;
  questionCountBn: string;
  icon: LucideIcon;
  iconBgColor: string;
  iconColor: string;
  filterParam?: string;
  subtitleBn?: string;
}

export interface SectionFeatureItem {
  id: string;
  titleBn: string;
  subtitleBn: string;
  icon: LucideIcon;
  iconBgColor: string;
  iconColor: string;
  badgeText?: string;
  badgeColor?: string;
  isPremium?: boolean;
}

// ============================================================================
// ৪. JOB SOLUTION DATASET (হুবহু প্রশ্ন সংখ্যা)
// ============================================================================
export const jobSolutionCategories: CategoryCardData[] = [
  {
    id: 'job_bcs_preli',
    titleBn: 'বিসিএস প্রিলিমিনারি',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন: ০ টি',
    icon: Award,
    iconBgColor: 'bg-emerald-50 text-emerald-600 border-emerald-200/70',
    iconColor: 'text-emerald-600',
    filterParam: 'BCS',
  },
  {
    id: 'job_teacher_recruit',
    titleBn: 'শিক্ষক নিয়োগ',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন: ০ টি',
    icon: School,
    iconBgColor: 'bg-teal-50 text-teal-600 border-teal-200/70',
    iconColor: 'text-teal-600',
    filterParam: 'Primary',
  },
  {
    id: 'job_bank_jobs',
    titleBn: 'ব্যাংক জবস',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন: ০ টি',
    icon: Landmark,
    iconBgColor: 'bg-cyan-50 text-cyan-600 border-cyan-200/70',
    iconColor: 'text-cyan-600',
    filterParam: 'Bank',
  },
  {
    id: 'job_ministries',
    titleBn: 'বিভিন্ন মন্ত্রণালয়',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন: ০ টি',
    icon: Building2,
    iconBgColor: 'bg-blue-50 text-blue-600 border-blue-200/70',
    iconColor: 'text-blue-600',
    filterParam: 'Job',
  },
  {
    id: 'job_edu_officer',
    titleBn: 'শিক্ষা অফিসার',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন: ০ টি',
    icon: GraduationCap,
    iconBgColor: 'bg-indigo-50 text-indigo-600 border-indigo-200/70',
    iconColor: 'text-indigo-600',
    filterParam: 'Job',
  },
  {
    id: 'job_judicial',
    titleBn: 'জুডিসিয়াল সার্ভিস',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন: ০ টি',
    icon: Scale,
    iconBgColor: 'bg-amber-50 text-amber-600 border-amber-200/70',
    iconColor: 'text-amber-600',
    filterParam: 'Job',
  },
  {
    id: 'job_admission',
    titleBn: 'ভর্তি পরীক্ষা',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন: ০ টি',
    icon: BookOpen,
    iconBgColor: 'bg-purple-50 text-purple-600 border-purple-200/70',
    iconColor: 'text-purple-600',
    filterParam: 'Admission',
  },
];

// ============================================================================
// ৫. FORMAT 2 — SUBJECT BASED PREPARATION (১২টি বিষয় — সাধারণ বিজ্ঞান সহ)
// ============================================================================
export const subjectPrepFormat2Data: CategoryCardData[] = [
  {
    id: 'f2_bangla',
    titleBn: 'বাংলা ভাষা ও সাহিত্য',
    questionCount: 29855,
    questionCountBn: 'প্রশ্ন ২৯৮৫৫',
    icon: BookOpen,
    iconBgColor: 'bg-emerald-50 text-emerald-600 border-emerald-200/70',
    iconColor: 'text-emerald-600',
    filterParam: 'bangla',
  },
  {
    id: 'f2_english',
    titleBn: 'ইংরেজি ভাষা',
    questionCount: 35578,
    questionCountBn: 'প্রশ্ন ৩৫৫৭৮',
    icon: Globe,
    iconBgColor: 'bg-blue-50 text-blue-600 border-blue-200/70',
    iconColor: 'text-blue-600',
    filterParam: 'english',
  },
  {
    id: 'f2_math',
    titleBn: 'গাণিতিক যুক্তি',
    questionCount: 19506,
    questionCountBn: 'প্রশ্ন ১৯৫০৬',
    icon: Calculator,
    iconBgColor: 'bg-cyan-50 text-cyan-600 border-cyan-200/70',
    iconColor: 'text-cyan-600',
    filterParam: 'math',
  },
  {
    id: 'f2_bd_affairs',
    titleBn: 'বাংলাদেশ বিষয়াবলী',
    questionCount: 1412,
    questionCountBn: 'প্রশ্ন ১৪১২',
    icon: Landmark,
    iconBgColor: 'bg-emerald-50 text-emerald-600 border-emerald-200/70',
    iconColor: 'text-emerald-600',
    filterParam: 'bangladesh',
  },
  {
    id: 'f2_intl_affairs',
    titleBn: 'আন্তর্জাতিক বিষয়াবলী',
    questionCount: 1445,
    questionCountBn: 'প্রশ্ন ১৪৪৫',
    icon: Globe,
    iconBgColor: 'bg-indigo-50 text-indigo-600 border-indigo-200/70',
    iconColor: 'text-indigo-600',
    filterParam: 'international',
  },
  {
    id: 'f2_general_science',
    titleBn: 'সাধারণ বিজ্ঞান',
    questionCount: 3888,
    questionCountBn: 'প্রশ্ন ৩৮৮৮',
    icon: Sparkles,
    iconBgColor: 'bg-teal-50 text-teal-600 border-teal-200/70',
    iconColor: 'text-teal-600',
    filterParam: 'science',
  },
  {
    id: 'f2_ict',
    titleBn: 'কম্পিউটার ও তথ্য প্রযুক্তি',
    questionCount: 2621,
    questionCountBn: 'প্রশ্ন ২৬২১',
    icon: Cpu,
    iconBgColor: 'bg-purple-50 text-purple-600 border-purple-200/70',
    iconColor: 'text-purple-600',
    filterParam: 'ict',
  },
  {
    id: 'f2_ethics',
    titleBn: 'নৈতিকতা-মূল্যবোধ',
    questionCount: 94,
    questionCountBn: 'প্রশ্ন ৯৪',
    icon: ShieldCheck,
    iconBgColor: 'bg-amber-50 text-amber-600 border-amber-200/70',
    iconColor: 'text-amber-600',
    filterParam: 'ethics',
  },
  {
    id: 'f2_geography',
    titleBn: 'ভূগোল ও পরিবেশ',
    questionCount: 265,
    questionCountBn: 'প্রশ্ন ২৬৫',
    icon: Compass,
    iconBgColor: 'bg-rose-50 text-rose-600 border-rose-200/70',
    iconColor: 'text-rose-600',
    filterParam: 'geography',
  },
  {
    id: 'f2_gk',
    titleBn: 'সাধারণ জ্ঞান',
    questionCount: 32543,
    questionCountBn: 'প্রশ্ন ৩২৫৪৩',
    icon: Award,
    iconBgColor: 'bg-blue-50 text-blue-600 border-blue-200/70',
    iconColor: 'text-blue-600',
    filterParam: 'general_knowledge',
  },
  {
    id: 'f2_mental_ability',
    titleBn: 'মানসিক দক্ষতা',
    questionCount: 480,
    questionCountBn: 'প্রশ্ন ৪৮০',
    icon: Brain,
    iconBgColor: 'bg-violet-50 text-violet-600 border-violet-200/70',
    iconColor: 'text-violet-600',
    filterParam: 'mental_ability',
  },
  {
    id: 'f2_law',
    titleBn: 'আইন-কানুন',
    questionCount: 1500,
    questionCountBn: 'প্রশ্ন ১৫০০',
    icon: Scale,
    iconBgColor: 'bg-amber-50 text-amber-600 border-amber-200/70',
    iconColor: 'text-amber-600',
    filterParam: 'law',
  },
];

// ============================================================================
// ৬. FORMAT 3 — SUBJECT BASED PREPARATION (আইন-কানুন — প্রশ্ন ১২০)
// ============================================================================
export const subjectPrepFormat3Data: CategoryCardData[] = [
  {
    id: 'f3_bangla',
    titleBn: 'বাংলা ভাষা ও সাহিত্য',
    questionCount: 29855,
    questionCountBn: 'প্রশ্ন ২৯৮৫৫',
    icon: BookOpen,
    iconBgColor: 'bg-emerald-50 text-emerald-600 border-emerald-200/70',
    iconColor: 'text-emerald-600',
    filterParam: 'bangla',
  },
  {
    id: 'f3_english',
    titleBn: 'ইংরেজি ভাষা',
    questionCount: 35578,
    questionCountBn: 'প্রশ্ন ৩৫৫৭৮',
    icon: Globe,
    iconBgColor: 'bg-blue-50 text-blue-600 border-blue-200/70',
    iconColor: 'text-blue-600',
    filterParam: 'english',
  },
  {
    id: 'f3_math',
    titleBn: 'গাণিতিক যুক্তি',
    questionCount: 19506,
    questionCountBn: 'প্রশ্ন ১৯৫০৬',
    icon: Calculator,
    iconBgColor: 'bg-cyan-50 text-cyan-600 border-cyan-200/70',
    iconColor: 'text-cyan-600',
    filterParam: 'math',
  },
  {
    id: 'f3_bd_affairs',
    titleBn: 'বাংলাদেশ বিষয়াবলি',
    questionCount: 1412,
    questionCountBn: 'প্রশ্ন ১৪১২',
    icon: Landmark,
    iconBgColor: 'bg-emerald-50 text-emerald-600 border-emerald-200/70',
    iconColor: 'text-emerald-600',
    filterParam: 'bangladesh',
  },
  {
    id: 'f3_intl_affairs',
    titleBn: 'আন্তর্জাতিক বিষয়াবলি',
    questionCount: 1445,
    questionCountBn: 'প্রশ্ন ১৪৪৫',
    icon: Globe,
    iconBgColor: 'bg-indigo-50 text-indigo-600 border-indigo-200/70',
    iconColor: 'text-indigo-600',
    filterParam: 'international',
  },
  {
    id: 'f3_general_science',
    titleBn: 'সাধারণ বিজ্ঞান',
    questionCount: 3888,
    questionCountBn: 'প্রশ্ন ৩৮৮৮',
    icon: Sparkles,
    iconBgColor: 'bg-teal-50 text-teal-600 border-teal-200/70',
    iconColor: 'text-teal-600',
    filterParam: 'science',
  },
  {
    id: 'f3_ict',
    titleBn: 'কম্পিউটার ও তথ্য প্রযুক্তি',
    questionCount: 2621,
    questionCountBn: 'প্রশ্ন ২৬২১',
    icon: Cpu,
    iconBgColor: 'bg-purple-50 text-purple-600 border-purple-200/70',
    iconColor: 'text-purple-600',
    filterParam: 'ict',
  },
  {
    id: 'f3_ethics',
    titleBn: 'নৈতিকতা-মূল্যবোধ',
    questionCount: 94,
    questionCountBn: 'প্রশ্ন ৯৪',
    icon: ShieldCheck,
    iconBgColor: 'bg-amber-50 text-amber-600 border-amber-200/70',
    iconColor: 'text-amber-600',
    filterParam: 'ethics',
  },
  {
    id: 'f3_geography',
    titleBn: 'ভূগোল ও পরিবেশ',
    questionCount: 265,
    questionCountBn: 'প্রশ্ন ২৬৫',
    icon: Compass,
    iconBgColor: 'bg-rose-50 text-rose-600 border-rose-200/70',
    iconColor: 'text-rose-600',
    filterParam: 'geography',
  },
  {
    id: 'f3_gk',
    titleBn: 'সাধারণ জ্ঞান',
    questionCount: 32543,
    questionCountBn: 'প্রশ্ন ৩২৫৪৩',
    icon: Award,
    iconBgColor: 'bg-blue-50 text-blue-600 border-blue-200/70',
    iconColor: 'text-blue-600',
    filterParam: 'general_knowledge',
  },
  {
    id: 'f3_mental_ability',
    titleBn: 'মানসিক দক্ষতা',
    questionCount: 480,
    questionCountBn: 'প্রশ্ন ৪৮০',
    icon: Brain,
    iconBgColor: 'bg-violet-50 text-violet-600 border-violet-200/70',
    iconColor: 'text-violet-600',
    filterParam: 'mental_ability',
  },
  {
    id: 'f3_law_rules',
    titleBn: 'আইন-কানুন',
    questionCount: 120,
    questionCountBn: 'প্রশ্ন ১২০',
    icon: Scale,
    iconBgColor: 'bg-amber-50 text-amber-600 border-amber-200/70',
    iconColor: 'text-amber-600',
    filterParam: 'law_rules',
  },
];

// ============================================================================
// ৭. FORMAT 4 — CHAPTER BASED PREPARATION (হুবহু প্রশ্ন সংখ্যা)
// ============================================================================
export const chapterPrepFormat4Data: CategoryCardData[] = [
  {
    id: 'f4_bangla',
    titleBn: 'বাংলা ভাষা ও সাহিত্য',
    questionCount: 20166,
    questionCountBn: 'প্রশ্ন ২০১৬৬',
    icon: BookOpen,
    iconBgColor: 'bg-emerald-50 text-emerald-600 border-emerald-200/70',
    iconColor: 'text-emerald-600',
    filterParam: 'bangla',
  },
  {
    id: 'f4_english',
    titleBn: 'ইংরেজি ভাষা',
    questionCount: 9010,
    questionCountBn: 'প্রশ্ন ৯০১০',
    icon: Globe,
    iconBgColor: 'bg-blue-50 text-blue-600 border-blue-200/70',
    iconColor: 'text-blue-600',
    filterParam: 'english',
  },
  {
    id: 'f4_math',
    titleBn: 'গাণিতিক যুক্তি',
    questionCount: 4924,
    questionCountBn: 'প্রশ্ন ৪৯২৪',
    icon: Calculator,
    iconBgColor: 'bg-cyan-50 text-cyan-600 border-cyan-200/70',
    iconColor: 'text-cyan-600',
    filterParam: 'math',
  },
  {
    id: 'f4_bd_affairs',
    titleBn: 'বাংলাদেশ বিষয়াবলি',
    questionCount: 7340,
    questionCountBn: 'প্রশ্ন ৭৩৪০',
    icon: Landmark,
    iconBgColor: 'bg-emerald-50 text-emerald-600 border-emerald-200/70',
    iconColor: 'text-emerald-600',
    filterParam: 'bangladesh',
  },
  {
    id: 'f4_intl_affairs',
    titleBn: 'আন্তর্জাতিক বিষয়াবলী',
    questionCount: 11460,
    questionCountBn: 'প্রশ্ন ১১৪৬০',
    icon: Globe,
    iconBgColor: 'bg-indigo-50 text-indigo-600 border-indigo-200/70',
    iconColor: 'text-indigo-600',
    filterParam: 'international',
  },
  {
    id: 'f4_general_science',
    titleBn: 'সাধারণ বিজ্ঞান',
    questionCount: 3888,
    questionCountBn: 'প্রশ্ন ৩৮৮৮',
    icon: Sparkles,
    iconBgColor: 'bg-teal-50 text-teal-600 border-teal-200/70',
    iconColor: 'text-teal-600',
    filterParam: 'science',
  },
  {
    id: 'f4_gk',
    titleBn: 'সাধারণ জ্ঞান',
    questionCount: 5579,
    questionCountBn: 'প্রশ্ন ৫৫৭৯',
    icon: Award,
    iconBgColor: 'bg-blue-50 text-blue-600 border-blue-200/70',
    iconColor: 'text-blue-600',
    filterParam: 'general_knowledge',
  },
  {
    id: 'f4_ict',
    titleBn: 'কম্পিউটার ও তথ্য প্রযুক্তি',
    questionCount: 5074,
    questionCountBn: 'প্রশ্ন ৫০৭৪',
    icon: Cpu,
    iconBgColor: 'bg-purple-50 text-purple-600 border-purple-200/70',
    iconColor: 'text-purple-600',
    filterParam: 'ict',
  },
  {
    id: 'f4_ethics',
    titleBn: 'নৈতিকতা-মূল্যবোধ',
    questionCount: 226,
    questionCountBn: 'প্রশ্ন ২২৬',
    icon: ShieldCheck,
    iconBgColor: 'bg-amber-50 text-amber-600 border-amber-200/70',
    iconColor: 'text-amber-600',
    filterParam: 'ethics',
  },
  {
    id: 'f4_geography',
    titleBn: 'ভূগোল ও পরিবেশ',
    questionCount: 1574,
    questionCountBn: 'প্রশ্ন ১৫৭৪',
    icon: Compass,
    iconBgColor: 'bg-rose-50 text-rose-600 border-rose-200/70',
    iconColor: 'text-rose-600',
    filterParam: 'geography',
  },
  {
    id: 'f4_mental_ability',
    titleBn: 'মানসিক দক্ষতা',
    questionCount: 678,
    questionCountBn: 'প্রশ্ন ৬৭৮',
    icon: Brain,
    iconBgColor: 'bg-violet-50 text-violet-600 border-violet-200/70',
    iconColor: 'text-violet-600',
    filterParam: 'mental_ability',
  },
  {
    id: 'f4_current_affairs',
    titleBn: 'সাম্প্রতিক বিষয়াবলি',
    questionCount: 10971,
    questionCountBn: 'প্রশ্ন ১০৯৭১',
    icon: Flame,
    iconBgColor: 'bg-orange-50 text-orange-600 border-orange-200/70',
    iconColor: 'text-orange-600',
    filterParam: 'recent',
  },
];

// ============================================================================
// ৩. EXAM SECTION — ৪টি ফিচার
// ============================================================================
export const examSectionFeatures: SectionFeatureItem[] = [
  {
    id: 'exam_feat_job_solution',
    titleBn: 'জব সল্যুশন',
    subtitleBn: '৭টি ক্যাটাগরি • বিগত ও মডেল',
    icon: Briefcase,
    iconBgColor: 'bg-blue-500/10 text-blue-600 border-blue-200/70',
    iconColor: 'text-blue-600',
  },
  {
    id: 'exam_feat_subject_prep_f2',
    titleBn: 'বিষয় ভিত্তিক প্রস্তুতি',
    subtitleBn: 'সাধারণ বিজ্ঞান ও আইন-কানুন সহ ১২টি বিষয়',
    icon: BookOpen,
    iconBgColor: 'bg-emerald-500/10 text-emerald-600 border-emerald-200/70',
    iconColor: 'text-emerald-600',
  },
  {
    id: 'exam_feat_subject_prep_f3',
    titleBn: 'বিষয় ভিত্তিক প্রস্তুতি',
    subtitleBn: 'আইন-কানুন সহ ১২টি বিষয়',
    icon: Layers,
    iconBgColor: 'bg-indigo-500/10 text-indigo-600 border-indigo-200/70',
    iconColor: 'text-indigo-600',
  },
  {
    id: 'exam_feat_chapter_prep_f4',
    titleBn: 'অধ্যায় ভিত্তিক প্রস্তুতি',
    subtitleBn: '১২টি বিষয়ের অধ্যায়ক্রম',
    icon: Bookmark,
    iconBgColor: 'bg-purple-500/10 text-purple-600 border-purple-200/70',
    iconColor: 'text-purple-600',
  },
];

// ============================================================================
// ৮. FORMAT 6: অনলাইন স্টাডি রুম (৫টি আইটেম)
// ============================================================================
export const studyRoomFormat6Data: SectionFeatureItem[] = [
  {
    id: 'f6_flashcards',
    titleBn: 'ফ্ল্যাশ কার্ড',
    subtitleBn: 'ডিজিটাল\nফ্লাশকার্ড',
    icon: CreditCard,
    iconBgColor: 'bg-emerald-50 text-emerald-600 border-emerald-200/70',
    iconColor: 'text-emerald-600',
  },
  {
    id: 'f6_confusion',
    titleBn: 'কনফিউশন প্রশ্নোত্তর',
    subtitleBn: 'অ্যাপ প্রশ্নোত্তর',
    icon: HelpCircle,
    iconBgColor: 'bg-rose-50 text-rose-600 border-rose-200/70',
    iconColor: 'text-rose-600',
  },
  {
    id: 'f6_live_qa',
    titleBn: 'লাইভ প্রশ্নোত্তর',
    subtitleBn: 'আপনাদের জিজ্ঞাসা',
    icon: Radio,
    iconBgColor: 'bg-red-50 text-red-600 border-red-200/70',
    iconColor: 'text-red-600',
  },
  {
    id: 'f6_create_mock',
    titleBn: 'ক্রিয়েট মডেল টেস্ট',
    subtitleBn: 'ফেভারিট দিয়ে',
    icon: Sliders,
    iconBgColor: 'bg-indigo-50 text-indigo-600 border-indigo-200/70',
    iconColor: 'text-indigo-600',
  },
  {
    id: 'f6_combined_mock',
    titleBn: 'সম্মিলিত মডেল টেস্ট',
    subtitleBn: 'ক্যাটাগরি ও\nসাবজেক্ট',
    icon: Trophy,
    iconBgColor: 'bg-amber-50 text-amber-600 border-amber-200/70',
    iconColor: 'text-amber-600',
  },
];

// Alias for backward compatibility if needed
export const studySectionFeatures = studyRoomFormat6Data;

// ============================================================================
// ৯. FORMAT 5: স্পেশাল ফিচার (৪টি আইটেম)
// ============================================================================
export const recentAffairsFormat5Data: SectionFeatureItem[] = [
  {
    id: 'f5_current_affairs',
    titleBn: 'সাম্প্রতিক বিষয়াবলি',
    subtitleBn: 'কারেন্ট অ্যাফেয়ার্স • ৫টি টপিক',
    icon: Newspaper,
    iconBgColor: 'bg-blue-50 text-blue-600 border-blue-200/70',
    iconColor: 'text-blue-600',
    isPremium: true,
  },
  {
    id: 'f5_special_topics',
    titleBn: 'স্পেশাল টপিক্স',
    subtitleBn: 'টপিক নোট • ১২টি টপিক',
    icon: Star,
    iconBgColor: 'bg-amber-50 text-amber-600 border-amber-200/70',
    iconColor: 'text-amber-600',
    isPremium: true,
  },
  {
    id: 'f5_recent_qa',
    titleBn: 'সাম্প্রতিক প্রশ্নোত্তর',
    subtitleBn: '৩টি প্রশ্নোত্তর সেট',
    icon: FileQuestion,
    iconBgColor: 'bg-emerald-50 text-emerald-600 border-emerald-200/70',
    iconColor: 'text-emerald-600',
    isPremium: true,
  },
  {
    id: 'f5_chapter_details',
    titleBn: 'অধ্যায় ভিত্তিক টপিক্স',
    subtitleBn: 'টপিক নোট',
    icon: BookOpen,
    iconBgColor: 'bg-purple-50 text-purple-600 border-purple-200/70',
    iconColor: 'text-purple-600',
    isPremium: true,
  },
];

// Alias for backward compatibility if needed
export const premiumSectionFeatures = recentAffairsFormat5Data;

// ============================================================================
// ১০. FORMAT G: যাবতীয় ফিচার সমূহ (১২টি ফিচার)
// Unique Accent: Premium Indigo / Violet (#6366F1 / #4F46E5)
// ============================================================================
export interface FormatGFeatureItem {
  id: string;
  titleBn: string;
  subtitleBn: string;
  icon: LucideIcon;
  iconColor: string;
  iconBgColor: string;
}

export const allFeaturesFormatGData: FormatGFeatureItem[] = [
  {
    id: 'g_recent',
    titleBn: 'সাম্প্রতিক',
    subtitleBn: 'কারেন্ট অ্যাফেয়ার্স ও আপডেট',
    icon: Newspaper,
    iconColor: '#7C3AED',
    iconBgColor: '#EDE9FE',
  },
  {
    id: 'g_special_topics',
    titleBn: 'স্পেশাল টপিক্স',
    subtitleBn: 'পরীক্ষা স্পেশাল টপিক',
    icon: Star,
    iconColor: '#8B5CF6',
    iconBgColor: '#EDE9FE',
  },
  {
    id: 'g_create_test',
    titleBn: 'ক্রিয়েট টেস্ট',
    subtitleBn: 'কাস্টম মডেল টেস্ট তৈরি',
    icon: Sliders,
    iconColor: '#6D28D9',
    iconBgColor: '#EDE9FE',
  },
  {
    id: 'g_with_explanation',
    titleBn: 'ব্যাখ্যা যুক্ত',
    subtitleBn: 'বিশদ ব্যাখ্যাসহ সমাধান',
    icon: BookOpen,
    iconColor: '#7C3AED',
    iconBgColor: '#EDE9FE',
  },
  {
    id: 'g_correction',
    titleBn: 'সংশোধন',
    subtitleBn: 'শুদ্ধিকরণ ও রিভিউ',
    icon: ShieldCheck,
    iconColor: '#8B5CF6',
    iconBgColor: '#EDE9FE',
  },
  {
    id: 'g_question_edit',
    titleBn: 'প্রশ্ন এডিট',
    subtitleBn: 'প্রশ্ন সম্পাদনা ও নোট',
    icon: PenLine,
    iconColor: '#6D28D9',
    iconBgColor: '#EDE9FE',
  },
  {
    id: 'g_add_option',
    titleBn: 'অপশন যুক্ত',
    subtitleBn: 'বহুনির্বাচনী অপশন সংযোজন',
    icon: ListPlus,
    iconColor: '#7C3AED',
    iconBgColor: '#EDE9FE',
  },
  {
    id: 'g_dynamic_qa',
    titleBn: 'পরিবর্তনশীল',
    subtitleBn: 'ডায়নামিক প্রশ্নব্যাংক',
    icon: RefreshCw,
    iconColor: '#8B5CF6',
    iconBgColor: '#EDE9FE',
  },
  {
    id: 'g_live_test',
    titleBn: 'লাইভ টেস্ট',
    subtitleBn: 'অনলাইন লাইভ পরীক্ষা',
    icon: Zap,
    iconColor: '#6D28D9',
    iconBgColor: '#EDE9FE',
  },
  {
    id: 'g_live_qa',
    titleBn: 'লাইভ প্রশ্ন',
    subtitleBn: 'সরাসরি প্রশ্নোত্তর ও জিজ্ঞাসা',
    icon: Radio,
    iconColor: '#7C3AED',
    iconBgColor: '#EDE9FE',
  },
  {
    id: 'g_confusion',
    titleBn: 'কনফিউশন',
    subtitleBn: 'দ্বিমতপূর্ণ প্রশ্নের সঠিক উত্তর',
    icon: HelpCircle,
    iconColor: '#8B5CF6',
    iconBgColor: '#EDE9FE',
  },
  {
    id: 'g_job_notice',
    titleBn: 'জব নোটিশ',
    subtitleBn: 'চাকরির নিয়োগ বিজ্ঞপ্তি',
    icon: Bell,
    iconColor: '#6D28D9',
    iconBgColor: '#EDE9FE',
  },
];


