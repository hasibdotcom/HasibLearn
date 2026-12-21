/**
 * HasibLearn Global Home Content & Category Architecture Service
 * 
 * Centralized client-side service for:
 * 1. Job Solution (জব সমাধান — ৭টি ক্যাটাগরি, বামে সাল ভিত্তিক, ডানে পরীক্ষা ভিত্তিক)
 * 2. Subject-wise Preparation (বিষয়ভিত্তিক প্রস্তুতি — ১১টি বিষয়, বামে অধ্যায় ভিত্তিক, ডানে পরীক্ষা ভিত্তিক)
 * 3. Chapter-wise Preparation (অধ্যায় ভিত্তিক প্রস্তুতি — ১১টি ক্যাটাগরি, বামে অধ্যায় ভিত্তিক, ডানে আপডেট প্রশ্ন)
 * 
 * POLICY:
 * - NO fake questions, NO fake answers, NO fake question counts (shows 0 when empty).
 * - Administrator has full CRUD + reorder + text/icon customization + lock/visibility controls.
 * - Normal students only see published items with zero admin controls.
 */

import { safeApiFetch } from './apiConfig';
import { UserProfile } from '../types';
import { isSuperAdmin } from './authService';
import { liveUpdateService } from './liveUpdateService';

export type SectionType = 'job_solution' | 'subject_prep' | 'chapter_prep' | 'recent_affairs';
export type ContentStatus = 'draft' | 'published' | 'hidden' | 'archived';
export type AccessLevel = 'free' | 'locked' | 'premium';

export type JobContentStatus = ContentStatus;
export type JobAccessLevel = AccessLevel;

export interface JobCategory {
  id: string;
  parentId?: string;
  nameBn: string;
  nameEn?: string;
  subtitleBn?: string;
  descriptionBn?: string;
  iconName?: string;
  order: number;
  isActive: boolean;
  isLocked?: boolean;
  accessLevel?: JobAccessLevel;
  status: JobContentStatus;
}

export interface JobSubject {
  id: string;
  categoryId: string;
  parentCategoryId?: string;
  serialBn: string;
  nameBn: string;
  nameEn?: string;
  order: number;
  questionCount?: number;
  totalQuestions?: number;
  totalQuestionsBn?: string;
  isLocked?: boolean;
  accessLevel?: JobAccessLevel;
  status: JobContentStatus;
}

export interface JobYear {
  id: string;
  year: number;
  yearBn: string;
  order: number;
  isLocked?: boolean;
  status: JobContentStatus;
}

export interface JobQuestionPaper {
  id: string;
  categoryId: string;
  yearId?: string;
  subjectId?: string;
  titleBn: string;
  titleEn?: string;
  date?: string;
  totalQuestions: number;
  totalQuestionsBn: string;
  readBn?: string;
  progressBn?: string;
  progressPercent?: number;
  fullMarks?: number;
  durationMinutes?: number;
  isLocked?: boolean;
  accessLevel?: JobAccessLevel;
  status: JobContentStatus;
  order: number;
}

export interface JobQuestion {
  id: string;
  paperId?: string;
  categoryId?: string;
  subjectId?: string;
  questionTextBn: string;
  optionsBn: string[];
  correctAnswerBn: string;
  explanationBn?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  marks?: number;
  negativeMarks?: number;
  status: JobContentStatus;
}

export interface JobModelTest {
  id: string;
  categoryId: string;
  serialBn: string;
  title: string;
  titleBn?: string;
  subtitle?: string;
  subTitleBn?: string;
  totalQuestions: number;
  totalMarks: number;
  fullMarks?: number;
  durationMinutes: number;
  negativeMarking: number;
  negativeMarkRatio?: number;
  instructionsBn?: string;
  isLocked?: boolean;
  accessLevel?: JobAccessLevel;
  status: JobContentStatus;
  order: number;
  totalParticipants?: number;
  averageScore?: number;
}

export interface HomeCategory {
  id: string;
  sectionType: SectionType;
  titleBn: string;
  titleEn?: string;
  subtitleBn?: string;
  iconName: string;
  order: number;
  isActive: boolean;
  isLocked: boolean;
  accessLevel: AccessLevel;
  status: ContentStatus;
  leftTabTitle: string;  // e.g. "সাল ভিত্তিক" or "অধ্যায় ভিত্তিক"
  rightTabTitle: string; // e.g. "পরীক্ষা ভিত্তিক" or "আপডেট প্রশ্ন"
  questionCount: number; // Defaults to 0 (Authentic, no fake data)
  questionCountBn: string;
  descriptionBn?: string;
  createdAt: string;
  updatedAt: string;
}

export interface HubTabItem {
  id: string;
  categoryId: string;
  tabType: 'left' | 'right';
  serialBn: string;
  titleBn: string;
  subtitleBn?: string;
  year?: number;
  order: number;
  totalQuestions: number; // 0
  questionCountBn: string; // 'মোট প্রশ্ন : ০ টি'
  readCountBn: string;     // '০ টি'
  progressPercent: number; // 0
  isLocked: boolean;
  accessLevel: AccessLevel;
  status: ContentStatus;
  createdAt: string;
  updatedAt: string;
}

// Local Storage Keys
const STORAGE_KEYS = {
  CATEGORIES: 'hasiblearn_home_categories_v4',
  TAB_ITEMS: 'hasiblearn_home_tab_items_v4',
};

// ============================================================================
// INITIAL SEED DATA
// ============================================================================

// 1. জব সমাধান — ৭টি ক্যাটাগরি (Left: সাল ভিত্তিক, Right: পরীক্ষা ভিত্তিক)
const INITIAL_JOB_CATEGORIES: HomeCategory[] = [
  {
    id: 'job_bcs_preli',
    sectionType: 'job_solution',
    titleBn: 'বিসিএস প্রিলিমিনারি',
    titleEn: 'BCS Preliminary',
    subtitleBn: '১০ম থেকে ৫০তম বিসিএস প্রিলিমিনারি বিগত প্রশ্ন ও প্রস্তুতি',
    iconName: 'Award',
    order: 1,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'সাল ভিত্তিক',
    rightTabTitle: 'পরীক্ষা ভিত্তিক',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'job_teacher_recruit',
    sectionType: 'job_solution',
    titleBn: 'শিক্ষক নিয়োগ',
    titleEn: 'Teacher Recruitment',
    subtitleBn: 'মাধ্যমিক বিদ্যালয়, প্রাথমিক সহকারী ও এনটিআরসিএ নিবন্ধন',
    iconName: 'School',
    order: 2,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'সাল ভিত্তিক',
    rightTabTitle: 'পরীক্ষা ভিত্তিক',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'job_bank_jobs',
    sectionType: 'job_solution',
    titleBn: 'ব্যাংক জবস',
    titleEn: 'Bank Jobs',
    subtitleBn: 'বাংলাদেশ ব্যাংক, সমন্বিত সরকারি ব্যাংক ও অফিসার পদ',
    iconName: 'Landmark',
    order: 3,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'সাল ভিত্তিক',
    rightTabTitle: 'পরীক্ষা ভিত্তিক',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'job_ministries',
    sectionType: 'job_solution',
    titleBn: 'বিভিন্ন মন্ত্রণালয়',
    titleEn: 'Ministries & Departments',
    subtitleBn: '৯ম থেকে ২০তম গ্রেডের নন-ক্যাডার সরকারি নিয়োগ',
    iconName: 'Building2',
    order: 4,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'সাল ভিত্তিক',
    rightTabTitle: 'পরীক্ষা ভিত্তিক',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'job_edu_officer',
    sectionType: 'job_solution',
    titleBn: 'শিক্ষা অফিসার',
    titleEn: 'Education Officer',
    subtitleBn: 'উপজেলা শিক্ষা অফিসার ও শিক্ষা ক্যাডার প্রস্তুতি',
    iconName: 'GraduationCap',
    order: 5,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'সাল ভিত্তিক',
    rightTabTitle: 'পরীক্ষা ভিত্তিক',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'job_judicial',
    sectionType: 'job_solution',
    titleBn: 'জুডিসিয়াল সার্ভিস',
    titleEn: 'Judicial Service (BJS)',
    subtitleBn: 'বাংলাদেশ জুডিসিয়াল সার্ভিস কমিশন সহকারী জজ প্রিলি',
    iconName: 'Scale',
    order: 6,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'সাল ভিত্তিক',
    rightTabTitle: 'পরীক্ষা ভিত্তিক',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'job_admission',
    sectionType: 'job_solution',
    titleBn: 'ভর্তি পরীক্ষা',
    titleEn: 'University Admission',
    subtitleBn: 'বিশ্ববিদ্যালয়, মেডিকেল ও প্রকৌশল ভর্তি বিগত প্রশ্ন',
    iconName: 'BookOpen',
    order: 7,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'সাল ভিত্তিক',
    rightTabTitle: 'পরীক্ষা ভিত্তিক',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

// 2. বিষয়ভিত্তিক প্রস্তুতি — ১২টি বিষয় (সাধারণ বিজ্ঞান সহ)
// (Left: পরীক্ষা ভিত্তিক, Right: অধ্যায় ভিত্তিক)
const INITIAL_SUBJECT_CATEGORIES: HomeCategory[] = [
  {
    id: 'subj_prep_bangla',
    sectionType: 'subject_prep',
    titleBn: 'বাংলা ভাষা ও সাহিত্য',
    titleEn: 'Bangla Language & Literature',
    subtitleBn: 'প্রাচীন, মধ্য ও আধুনিক যুগ এবং বাংলা ব্যাকরণ',
    iconName: 'BookOpen',
    order: 1,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'পরীক্ষা ভিত্তিক',
    rightTabTitle: 'অধ্যায় ভিত্তিক',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'subj_prep_english',
    sectionType: 'subject_prep',
    titleBn: 'ইংরেজি ভাষা',
    titleEn: 'English Language',
    subtitleBn: 'Grammar, Vocabulary & Literature',
    iconName: 'Globe',
    order: 2,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'পরীক্ষা ভিত্তিক',
    rightTabTitle: 'অধ্যায় ভিত্তিক',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'subj_prep_math',
    sectionType: 'subject_prep',
    titleBn: 'গাণিতিক যুক্তি',
    titleEn: 'Mathematical Reasoning',
    subtitleBn: 'পাটিগণিত, বীজগণিত, জ্যামিতি ও স্থানাঙ্ক',
    iconName: 'Calculator',
    order: 3,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'পরীক্ষা ভিত্তিক',
    rightTabTitle: 'অধ্যায় ভিত্তিক',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'subj_prep_bangladesh',
    sectionType: 'subject_prep',
    titleBn: 'বাংলাদেশ বিষয়াবলী',
    titleEn: 'Bangladesh Affairs',
    subtitleBn: 'ইতিহাস, মুক্তিযুদ্ধ, সংবিধান ও অর্থনীতি',
    iconName: 'Landmark',
    order: 4,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'পরীক্ষা ভিত্তিক',
    rightTabTitle: 'অধ্যায় ভিত্তিক',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'subj_prep_international',
    sectionType: 'subject_prep',
    titleBn: 'আন্তর্জাতিক বিষয়াবলী',
    titleEn: 'International Affairs',
    subtitleBn: 'বৈশ্বিক ইতিহাস, ভূ-রাজনীতি ও আন্তর্জাতিক সংস্থা',
    iconName: 'Globe',
    order: 5,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'পরীক্ষা ভিত্তিক',
    rightTabTitle: 'অধ্যায় ভিত্তিক',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'subj_prep_science',
    sectionType: 'subject_prep',
    titleBn: 'সাধারণ বিজ্ঞান',
    titleEn: 'General Science',
    subtitleBn: 'ভৌত, জীব ও আধুনিক বিজ্ঞান',
    iconName: 'Sparkles',
    order: 6,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'পরীক্ষা ভিত্তিক',
    rightTabTitle: 'অধ্যায় ভিত্তিক',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'subj_prep_ict',
    sectionType: 'subject_prep',
    titleBn: 'কম্পিউটার ও তথ্য প্রযুক্তি',
    titleEn: 'Computer & ICT',
    subtitleBn: 'হার্ডওয়্যার, সফটওয়্যার, নেটওয়ার্কিং ও সাইবার সিকিউরিটি',
    iconName: 'Cpu',
    order: 7,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'পরীক্ষা ভিত্তিক',
    rightTabTitle: 'অধ্যায় ভিত্তিক',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'subj_prep_ethics',
    sectionType: 'subject_prep',
    titleBn: 'নৈতিকতা-মূল্যবোধ',
    titleEn: 'Ethics & Values',
    subtitleBn: 'নৈতিকতা, মূল্যবোধ ও সুশাসন',
    iconName: 'ShieldCheck',
    order: 8,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'পরীক্ষা ভিত্তিক',
    rightTabTitle: 'অধ্যায় ভিত্তিক',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'subj_prep_geography',
    sectionType: 'subject_prep',
    titleBn: 'ভূগোল ও পরিবেশ',
    titleEn: 'Geography & Environment',
    subtitleBn: 'প্রাকৃতিক দুর্যোগ ও পরিবেশ বিজ্ঞান',
    iconName: 'Compass',
    order: 9,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'পরীক্ষা ভিত্তিক',
    rightTabTitle: 'অধ্যায় ভিত্তিক',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'subj_prep_gk',
    sectionType: 'subject_prep',
    titleBn: 'সাধারণ জ্ঞান',
    titleEn: 'General Knowledge',
    subtitleBn: 'সর্বশেষ জাতীয় ও আন্তর্জাতিক সাধারণ জ্ঞান',
    iconName: 'Award',
    order: 10,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'পরীক্ষা ভিত্তিক',
    rightTabTitle: 'অধ্যায় ভিত্তিক',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'subj_prep_mental',
    sectionType: 'subject_prep',
    titleBn: 'মানসিক দক্ষতা',
    titleEn: 'Mental Ability',
    subtitleBn: 'ভাষাগত, যৌক্তিক ও সংখ্যাগত মানসিক দক্ষতা',
    iconName: 'Brain',
    order: 11,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'পরীক্ষা ভিত্তিক',
    rightTabTitle: 'অধ্যায় ভিত্তিক',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'subj_prep_law',
    sectionType: 'subject_prep',
    titleBn: 'আইন-কানুন',
    titleEn: 'Law & Regulations',
    subtitleBn: 'সংবিধান, দণ্ডবিধি ও আইনগত প্রস্তুতি',
    iconName: 'Scale',
    order: 12,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'পরীক্ষা ভিত্তিক',
    rightTabTitle: 'অধ্যায় ভিত্তিক',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

// 3. অধ্যায় ভিত্তিক প্রস্তুতি — ১১টি ক্যাটাগরি (Left: অধ্যায় ভিত্তিক, Right: আপডেট প্রশ্ন)
const INITIAL_CHAPTER_CATEGORIES: HomeCategory[] = [
  {
    id: 'chap_prep_bangla',
    sectionType: 'chapter_prep',
    titleBn: 'বাংলা ভাষা ও সাহিত্য',
    titleEn: 'Bangla Chapters',
    subtitleBn: 'অধ্যায়ভিত্তিক পূর্ণাঙ্গ অনুশীলন',
    iconName: 'BookOpen',
    order: 1,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'অধ্যায় ভিত্তিক',
    rightTabTitle: 'আপডেট প্রশ্ন',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'chap_prep_english',
    sectionType: 'chapter_prep',
    titleBn: 'ইংরেজি ভাষা',
    titleEn: 'English Chapters',
    subtitleBn: 'অধ্যায়ভিত্তিক ব্যাকরণ ও সাহিত্য অনুশীলন',
    iconName: 'Globe',
    order: 2,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'অধ্যায় ভিত্তিক',
    rightTabTitle: 'আপডেট প্রশ্ন',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'chap_prep_math',
    sectionType: 'chapter_prep',
    titleBn: 'গাণিতিক যুক্তি',
    titleEn: 'Math Chapters',
    subtitleBn: 'টপিক ও ফর্মুলাভিত্তিক গণিত অনুশীলন',
    iconName: 'Calculator',
    order: 3,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'অধ্যায় ভিত্তিক',
    rightTabTitle: 'আপডেট প্রশ্ন',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'chap_prep_bangladesh',
    sectionType: 'chapter_prep',
    titleBn: 'বাংলাদেশ বিষয়াবলী',
    titleEn: 'Bangladesh Chapters',
    subtitleBn: 'প্রাচীন যুগ থেকে বর্তমান বাংলাদেশ',
    iconName: 'Landmark',
    order: 4,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'অধ্যায় ভিত্তিক',
    rightTabTitle: 'আপডেট প্রশ্ন',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'chap_prep_international',
    sectionType: 'chapter_prep',
    titleBn: 'আন্তর্জাতিক বিষয়াবলী',
    titleEn: 'International Chapters',
    subtitleBn: 'বিশ্ব রাজনীতি ও আন্তর্জাতিক ঘটনাবলি',
    iconName: 'Globe',
    order: 5,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'অধ্যায় ভিত্তিক',
    rightTabTitle: 'আপডেট প্রশ্ন',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'chap_prep_science',
    sectionType: 'chapter_prep',
    titleBn: 'সাধারণ বিজ্ঞান',
    titleEn: 'General Science Chapters',
    subtitleBn: 'ভৌত, জীব ও আধুনিক বিজ্ঞান অধ্যায়',
    iconName: 'Sparkles',
    order: 6,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'অধ্যায় ভিত্তিক',
    rightTabTitle: 'আপডেট প্রশ্ন',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'chap_prep_gk',
    sectionType: 'chapter_prep',
    titleBn: 'সাধারণ জ্ঞান',
    titleEn: 'General Knowledge Chapters',
    subtitleBn: 'জ্ঞান-বিজ্ঞানের গুরুত্বপূর্ণ অধ্যায়',
    iconName: 'Award',
    order: 7,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'অধ্যায় ভিত্তিক',
    rightTabTitle: 'আপডেট প্রশ্ন',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'chap_prep_ict',
    sectionType: 'chapter_prep',
    titleBn: 'কম্পিউটার ও তথ্য প্রযুক্তি',
    titleEn: 'ICT Chapters',
    subtitleBn: 'আইসিটি অধ্যায় ও টার্মিনোলজি',
    iconName: 'Cpu',
    order: 8,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'অধ্যায় ভিত্তিক',
    rightTabTitle: 'আপডেট প্রশ্ন',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'chap_prep_ethics',
    sectionType: 'chapter_prep',
    titleBn: 'নৈতিকতা-মূল্যবোধ',
    titleEn: 'Ethics Chapters',
    subtitleBn: 'নৈতিকতা ও নাগরিক মূল্যবোধ অধ্যায়',
    iconName: 'ShieldCheck',
    order: 9,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'অধ্যায় ভিত্তিক',
    rightTabTitle: 'আপডেট প্রশ্ন',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'chap_prep_geography',
    sectionType: 'chapter_prep',
    titleBn: 'ভূগোল ও পরিবেশ',
    titleEn: 'Geography Chapters',
    subtitleBn: 'ভূ-প্রকৃতি, জলবায়ু ও পরিবেশ দূষণ',
    iconName: 'Compass',
    order: 9,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'অধ্যায় ভিত্তিক',
    rightTabTitle: 'আপডেট প্রশ্ন',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'chap_prep_mental',
    sectionType: 'chapter_prep',
    titleBn: 'মানসিক দক্ষতা',
    titleEn: 'Mental Ability Chapters',
    subtitleBn: 'লজিক্যাল রিজনিং ও পাজল অধ্যায়',
    iconName: 'Brain',
    order: 10,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'অধ্যায় ভিত্তিক',
    rightTabTitle: 'আপডেট প্রশ্ন',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'chap_prep_current_affairs',
    sectionType: 'chapter_prep',
    titleBn: 'সাম্প্রতিক বিষয়াবলী',
    titleEn: 'Recent Affairs Chapters',
    subtitleBn: 'সাম্প্রতিক বাংলাদেশ ও বিশ্ব আপডেট',
    iconName: 'Flame',
    order: 11,
    isActive: true,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    leftTabTitle: 'অধ্যায় ভিত্তিক',
    rightTabTitle: 'আপডেট প্রশ্ন',
    questionCount: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

// Helper to generate initial 20 years for Job Solution
const generateInitialYears = (categoryId: string): HubTabItem[] => {
  const years = [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015, 2014, 2013, 2012, 2011, 2010, 2009, 2008, 2007];
  return years.map((y, idx) => ({
    id: `${categoryId}_yr_${y}`,
    categoryId,
    tabType: 'left',
    serialBn: (idx + 1).toLocaleString('bn-BD'),
    titleBn: `${y.toLocaleString('bn-BD')} সালের পরীক্ষা`,
    year: y,
    order: idx + 1,
    totalQuestions: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    readCountBn: '০ টি',
    progressPercent: 0,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));
};

// Helper to generate initial chapters for Subject/Chapter-wise prep
const generateInitialChapters = (categoryId: string, subjectName: string): HubTabItem[] => {
  const chapterNames = [
    'মৌলিক ধারণা ও সূচনা',
    'গুরুত্বপূর্ণ নিয়ম ও তত্ত্ব',
    'বিগত পরীক্ষার মূল অংশ',
    'উচ্চ-ফলপ্রসূ টপিকসমূহ',
    'পরীক্ষাকেন্দ্রিক শর্টকাট',
  ];
  return chapterNames.map((name, idx) => ({
    id: `${categoryId}_ch_${idx + 1}`,
    categoryId,
    tabType: 'left',
    serialBn: (idx + 1).toLocaleString('bn-BD'),
    titleBn: `অধ্যায় ${(idx + 1).toLocaleString('bn-BD')}: ${name}`,
    order: idx + 1,
    totalQuestions: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    readCountBn: '০ টি',
    progressPercent: 0,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));
};

// Helper to generate realistic, category-specific exams for Right Tab
const generateInitialExams = (categoryId: string, categoryTitle: string): HubTabItem[] => {
  let examTitles: string[] = [];

  switch (categoryId) {
    case 'job_teacher_recruit':
      examTitles = [
        'প্রাথমিক শিক্ষক নিয়োগ (১ম ধাপ)',
        'প্রাথমিক শিক্ষক নিয়োগ (২য় ধাপ)',
        'প্রাথমিক শিক্ষক নিয়োগ (৩য় ধাপ)',
        'NTRCA সহকারী শিক্ষক',
        'NTRCA প্রভাষক',
        'প্রধান শিক্ষক নিয়োগ পরীক্ষা',
        'অন্যান্য সংশ্লিষ্ট শিক্ষক নিয়োগ পরীক্ষা',
      ];
      break;
    case 'job_bcs_preli':
      examTitles = [
        '৪৭তম বিসিএস প্রিলিমিনারি',
        '৪৬তম বিসিএস প্রিলিমিনারি',
        '৪৫তম বিসিএস প্রিলিমিনারি',
        '৪৪তম বিসিএস প্রিলিমিনারি',
        '৪৩তম বিসিএস প্রিলিমিনারি',
        '৪২তম বিসিএস (বিশেষ) প্রিলিমিনারি',
        '৪১তম বিসিএস প্রিলিমিনারি',
        '৪০তম বিসিএস প্রিলিমিনারি',
      ];
      break;
    case 'job_bank_jobs':
      examTitles = [
        'সিনিয়র অফিসার',
        'অফিসার জেনারেল',
        'অফিসার ক্যাশ',
        'সমন্বিত ৮ ব্যাংক',
        'বাংলাদেশ ব্যাংক সহকারী পরিচালক',
        'সমন্বিত ৫ ব্যাংক অফিসার',
      ];
      break;
    case 'job_ministries':
      examTitles = [
        'সহকারী পরিচালক / সমমান পদ',
        'প্রশাসনিক কর্মকর্তা (মন্ত্রণালয়)',
        'ব্যক্তিগত কর্মকর্তা (মন্ত্রণালয়)',
        'অফিস সহকারী কাম কম্পিউটার মুদ্রাক্ষরিক',
        'পরিবার পরিকল্পনা পরিদর্শক / সহকারী',
        'হিসাব সহকারী ও অডিটর',
      ];
      break;
    case 'job_edu_officer':
      examTitles = [
        'উপজেলা শিক্ষা অফিসার (UEO)',
        'সহকারী উপজেলা শিক্ষা অফিসার (AUEO)',
        'সহকারী থানা শিক্ষা অফিসার (ATEO)',
        'প্রাথমিক ও গণশিক্ষা অধিদপ্তর পরীক্ষা',
        'শিক্ষা ক্যাডার প্রভাষক পদ',
      ];
      break;
    case 'job_judicial':
      examTitles = [
        'বাংলাদেশ জুডিসিয়াল সার্ভিস (সহকারী জজ) প্রিলি',
        'বিজেএস সিনিয়র সহকারী জজ পরীক্ষা',
        'বিজেএস বিগত প্রশ্ন সংকলন',
      ];
      break;
    case 'job_admission':
      examTitles = [
        'ঢাকা বিশ্ববিদ্যালয় (ক, খ, গ ইউনিট)',
        'সরকারি মেডিকেল কলেজ ভর্তি পরীক্ষা',
        'বুয়েট ও প্রকৌশল বিশ্ববিদ্যালয় ভর্তি',
        'সমন্বিত জিএসটি গুচ্ছ বিশ্ববিদ্যালয় ভর্তি',
      ];
      break;
    default:
      examTitles = [
        `${categoryTitle} প্রিলিমিনারি পরীক্ষা`,
        `${categoryTitle} বিগত প্রশ্নপত্র সংগ্রহ`,
        `${categoryTitle} স্পেশাল মডেল টেস্ট`,
      ];
      break;
  }

  return examTitles.map((title, idx) => ({
    id: `${categoryId}_exam_${idx + 1}`,
    categoryId,
    tabType: 'right',
    serialBn: (idx + 1).toLocaleString('bn-BD'),
    titleBn: title,
    order: idx + 1,
    totalQuestions: 0,
    questionCountBn: 'মোট প্রশ্ন : ০ টি',
    readCountBn: '০ টি',
    progressPercent: 0,
    isLocked: false,
    accessLevel: 'free',
    status: 'published',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));
};

class HomeContentService {
  private categories: HomeCategory[] = [];
  private tabItems: HubTabItem[] = [];
  private listeners: (() => void)[] = [];
  private syncInProgress: boolean = false;

  constructor() {
    this.loadState();
    setTimeout(() => {
      this.syncFromBackend().catch(() => {});
    }, 0);
    liveUpdateService.subscribeToContentUpdates((event) => {
      if (
        event.type === 'full_refresh' ||
        event.type === 'content_version_changed' ||
        (event.type === 'content_updated' && event.payload?.entity === 'home_content')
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

  private notify() {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch {}
    });
  }

  private createSnapshot() {
    return {
      categories: this.categories.map((c) => ({ ...c })),
      tabItems: this.tabItems.map((i) => ({ ...i })),
    };
  }

  private restoreSnapshot(snap: { categories: HomeCategory[]; tabItems: HubTabItem[] }) {
    this.categories = snap.categories;
    this.tabItems = snap.tabItems;
    this.saveState();
    this.notify();
  }

  public async syncFromBackend(): Promise<void> {
    if (this.syncInProgress) return;
    this.syncInProgress = true;
    try {
      const res = await safeApiFetch('/api/home-content', { timeoutMs: 5000 });
      const hc = res?.data?.homeContent;
      if (res?.ok && res.data?.success && hc?.initialized) {
        if (Array.isArray(hc.categories)) this.categories = hc.categories;
        if (Array.isArray(hc.tabItems)) this.tabItems = hc.tabItems;
        this.saveState();
        this.notify();
      }
    } catch {
      // Keep local cache on offline failure
    } finally {
      this.syncInProgress = false;
    }
  }

  private async persistToBackend(): Promise<void> {
    const res = await safeApiFetch('/api/admin/home-content', {
      method: 'PUT',
      body: JSON.stringify({
        homeContent: {
          categories: this.categories,
          tabItems: this.tabItems,
        },
      }),
    });
    if (!res?.ok || !res.data?.success) {
      throw new Error(res?.data?.error || 'হোম কনটেন্ট সার্ভারে সংরক্ষণ করতে ব্যর্থ হয়েছে।');
    }
  }

  private loadState() {
    if (typeof window === 'undefined') return;
    try {
      const storedCats = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      if (storedCats) {
        const parsedCats: HomeCategory[] = JSON.parse(storedCats);
        const existingIds = new Set(parsedCats.map((c) => c.id));
        const allDefaults = [
          ...INITIAL_JOB_CATEGORIES,
          ...INITIAL_SUBJECT_CATEGORIES,
          ...INITIAL_CHAPTER_CATEGORIES,
        ];
        allDefaults.forEach((def) => {
          if (!existingIds.has(def.id)) {
            parsedCats.push(def);
          }
        });
        this.categories = parsedCats;
      } else {
        this.categories = [
          ...INITIAL_JOB_CATEGORIES,
          ...INITIAL_SUBJECT_CATEGORIES,
          ...INITIAL_CHAPTER_CATEGORIES,
        ];
      }

      const storedItems = localStorage.getItem(STORAGE_KEYS.TAB_ITEMS);
      if (storedItems) {
        this.tabItems = JSON.parse(storedItems);
      } else {
        // Initialize default tab items
        const defaultItems: HubTabItem[] = [];
        
        // 1. Job categories years & exams
        INITIAL_JOB_CATEGORIES.forEach((cat) => {
          defaultItems.push(...generateInitialYears(cat.id));
          defaultItems.push(...generateInitialExams(cat.id, cat.titleBn));
        });

        // 2. Subject categories chapters & exams
        INITIAL_SUBJECT_CATEGORIES.forEach((subj) => {
          defaultItems.push(...generateInitialChapters(subj.id, subj.titleBn));
          defaultItems.push(
            {
              id: `${subj.id}_exam_1`,
              categoryId: subj.id,
              tabType: 'right',
              serialBn: '১',
              titleBn: `${subj.titleBn} বিগত বিসিএস পরীক্ষা`,
              order: 1,
              totalQuestions: 0,
              questionCountBn: 'মোট প্রশ্ন : ০ টি',
              readCountBn: '০ টি',
              progressPercent: 0,
              isLocked: false,
              accessLevel: 'free',
              status: 'published',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            {
              id: `${subj.id}_exam_2`,
              categoryId: subj.id,
              tabType: 'right',
              serialBn: '২',
              titleBn: `${subj.titleBn} ব্যাংক ও শিক্ষক নিয়োগ প্রশ্ন`,
              order: 2,
              totalQuestions: 0,
              questionCountBn: 'মোট প্রশ্ন : ০ টি',
              readCountBn: '০ টি',
              progressPercent: 0,
              isLocked: false,
              accessLevel: 'free',
              status: 'published',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            }
          );
        });

        // 3. Chapter categories chapters & updated questions
        INITIAL_CHAPTER_CATEGORIES.forEach((chap) => {
          defaultItems.push(...generateInitialChapters(chap.id, chap.titleBn));
          defaultItems.push(
            {
              id: `${chap.id}_updated_1`,
              categoryId: chap.id,
              tabType: 'right',
              serialBn: '১',
              titleBn: `${chap.titleBn} সর্বশেষ আপডেট প্রশ্নপত্র`,
              order: 1,
              totalQuestions: 0,
              questionCountBn: 'মোট প্রশ্ন : ০ টি',
              readCountBn: '০ টি',
              progressPercent: 0,
              isLocked: false,
              accessLevel: 'free',
              status: 'published',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            {
              id: `${chap.id}_updated_2`,
              categoryId: chap.id,
              tabType: 'right',
              serialBn: '২',
              titleBn: `${chap.titleBn} গুরুত্বপূর্ণ সাম্প্রতিক প্রশ্নোত্তর`,
              order: 2,
              totalQuestions: 0,
              questionCountBn: 'মোট প্রশ্ন : ০ টি',
              readCountBn: '০ টি',
              progressPercent: 0,
              isLocked: false,
              accessLevel: 'free',
              status: 'published',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            }
          );
        });

        this.tabItems = defaultItems;
      }
    } catch {
      this.categories = [
        ...INITIAL_JOB_CATEGORIES,
        ...INITIAL_SUBJECT_CATEGORIES,
        ...INITIAL_CHAPTER_CATEGORIES,
      ];
      this.tabItems = [];
    }
  }

  private saveState() {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(this.categories));
      localStorage.setItem(STORAGE_KEYS.TAB_ITEMS, JSON.stringify(this.tabItems));
    } catch (e) {
      console.warn('HomeContentService: Failed to save to localStorage', e);
    }
    this.notify();
  }

  public isAdmin(user: UserProfile | null | undefined): boolean {
    if (!user) return false;
    return user.role === 'admin' || isSuperAdmin(user.email, user.uid || user.id);
  }

  private assertAdmin(user: UserProfile | null | undefined) {
    if (!this.isAdmin(user)) {
      throw new Error('অননুমোদিত অ্যাক্সেস: শুধুমাত্র অ্যাডমিন এই কাজটি সম্পাদন করতে পারেন।');
    }
  }

  // =========================================================================
  // CATEGORIES CRUD & ORDERING
  // =========================================================================
  public getCategoriesBySection(sectionType: SectionType, includeUnpublished = false): HomeCategory[] {
    return this.categories
      .filter((cat) => {
        const matchesSection = cat.sectionType === sectionType;
        const matchesStatus = includeUnpublished || cat.status === 'published';
        return matchesSection && matchesStatus;
      })
      .sort((a, b) => a.order - b.order);
  }

  public getCategoryById(id: string): HomeCategory | undefined {
    const direct = this.categories.find((c) => c.id === id);
    if (direct) return direct;
    const aliasMap: Record<string, string> = {
      f2_bangla: 'subj_prep_bangla',
      f2_english: 'subj_prep_english',
      f2_math: 'subj_prep_math',
      f2_bd_affairs: 'subj_prep_bangladesh',
      f2_intl_affairs: 'subj_prep_international',
      f2_general_science: 'subj_prep_science',
      f2_ict: 'subj_prep_ict',
      f2_ethics: 'subj_prep_ethics',
      f2_geography: 'subj_prep_geography',
      f2_gk: 'subj_prep_gk',
      f2_mental_ability: 'subj_prep_mental',
      f2_law: 'subj_prep_law',
      f4_bangla: 'chap_prep_bangla',
      f4_english: 'chap_prep_english',
      f4_math: 'chap_prep_math',
      f4_bd_affairs: 'chap_prep_bangladesh',
      f4_intl_affairs: 'chap_prep_international',
      f4_general_science: 'chap_prep_science',
      f4_gk: 'chap_prep_gk',
      f4_ict: 'chap_prep_ict',
      f4_ethics: 'chap_prep_ethics',
      f4_geography: 'chap_prep_geography',
      f4_mental_ability: 'chap_prep_mental',
      f4_current_affairs: 'chap_prep_current_affairs',
    };
    const mappedId = aliasMap[id];
    return mappedId ? this.categories.find((c) => c.id === mappedId) : undefined;
  }

  public createCategory(data: Partial<HomeCategory>, user: UserProfile | null): HomeCategory {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const order = data.order ?? this.categories.filter((c) => c.sectionType === data.sectionType).length + 1;
    const newCat: HomeCategory = {
      id: data.id || `cat_${data.sectionType}_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      sectionType: data.sectionType || 'job_solution',
      titleBn: data.titleBn || 'নতুন ক্যাটাগরি',
      titleEn: data.titleEn || '',
      subtitleBn: data.subtitleBn || '',
      iconName: data.iconName || 'Award',
      order: order,
      isActive: data.isActive ?? true,
      isLocked: data.isLocked ?? false,
      accessLevel: data.accessLevel || 'free',
      status: data.status || 'published',
      leftTabTitle: data.leftTabTitle || (data.sectionType === 'job_solution' ? 'সাল ভিত্তিক' : 'অধ্যায় ভিত্তিক'),
      rightTabTitle: data.rightTabTitle || (data.sectionType === 'chapter_prep' ? 'আপডেট প্রশ্ন' : 'পরীক্ষা ভিত্তিক'),
      questionCount: 0,
      questionCountBn: 'মোট প্রশ্ন : ০ টি',
      descriptionBn: data.descriptionBn || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.categories.push(newCat);
    this.saveState();
    this.persistToBackend().catch(() => this.restoreSnapshot(snap));
    return newCat;
  }

  public async createCategoryAsync(data: Partial<HomeCategory>, user: UserProfile | null): Promise<HomeCategory> {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const order = data.order ?? this.categories.filter((c) => c.sectionType === data.sectionType).length + 1;
    const newCat: HomeCategory = {
      id: data.id || `cat_${data.sectionType}_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      sectionType: data.sectionType || 'job_solution',
      titleBn: data.titleBn || 'নতুন ক্যাটাগরি',
      titleEn: data.titleEn || '',
      subtitleBn: data.subtitleBn || '',
      iconName: data.iconName || 'Award',
      order,
      isActive: data.isActive ?? true,
      isLocked: data.isLocked ?? false,
      accessLevel: data.accessLevel || 'free',
      status: data.status || 'published',
      leftTabTitle: data.leftTabTitle || (data.sectionType === 'job_solution' ? 'সাল ভিত্তিক' : 'অধ্যায় ভিত্তিক'),
      rightTabTitle: data.rightTabTitle || (data.sectionType === 'chapter_prep' ? 'আপডেট প্রশ্ন' : 'পরীক্ষা ভিত্তিক'),
      questionCount: 0,
      questionCountBn: 'মোট প্রশ্ন : ০ টি',
      descriptionBn: data.descriptionBn || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.categories.push(newCat);
    this.saveState();
    try {
      await this.persistToBackend();
      return newCat;
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public updateCategory(id: string, updates: Partial<HomeCategory>, user: UserProfile | null): HomeCategory {
    this.assertAdmin(user);
    const idx = this.categories.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('ক্যাটাগরি পাওয়া যায়নি');
    const snap = this.createSnapshot();
    this.categories[idx] = {
      ...this.categories[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.saveState();
    this.persistToBackend().catch(() => this.restoreSnapshot(snap));
    return this.categories[idx];
  }

  public async updateCategoryAsync(id: string, updates: Partial<HomeCategory>, user: UserProfile | null): Promise<HomeCategory> {
    this.assertAdmin(user);
    const idx = this.categories.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('ক্যাটাগরি পাওয়া যায়নি');
    const snap = this.createSnapshot();
    this.categories[idx] = { ...this.categories[idx], ...updates, updatedAt: new Date().toISOString() };
    this.saveState();
    try {
      await this.persistToBackend();
      return this.categories[idx];
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public deleteCategory(id: string, user: UserProfile | null): boolean {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const beforeCount = this.categories.length;
    this.categories = this.categories.filter((c) => c.id !== id);
    this.tabItems = this.tabItems.filter((item) => item.categoryId !== id);
    this.saveState();
    if (this.categories.length < beforeCount) {
      this.persistToBackend().catch(() => this.restoreSnapshot(snap));
    }
    return this.categories.length < beforeCount;
  }

  public async deleteCategoryAsync(id: string, user: UserProfile | null): Promise<boolean> {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const beforeCount = this.categories.length;
    this.categories = this.categories.filter((c) => c.id !== id);
    this.tabItems = this.tabItems.filter((item) => item.categoryId !== id);
    this.saveState();
    try {
      await this.persistToBackend();
      return this.categories.length < beforeCount;
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public reorderCategories(orderedIds: string[], user: UserProfile | null): void {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    orderedIds.forEach((id, index) => {
      const cat = this.categories.find((c) => c.id === id);
      if (cat) {
        cat.order = index + 1;
        cat.updatedAt = new Date().toISOString();
      }
    });
    this.saveState();
    this.persistToBackend().catch(() => this.restoreSnapshot(snap));
  }

  public async reorderCategoriesAsync(orderedIds: string[], user: UserProfile | null): Promise<void> {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    orderedIds.forEach((id, index) => {
      const cat = this.categories.find((c) => c.id === id);
      if (cat) {
        cat.order = index + 1;
        cat.updatedAt = new Date().toISOString();
      }
    });
    this.saveState();
    try {
      await this.persistToBackend();
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  // =========================================================================
  // TAB ITEMS CRUD & ORDERING (LEFT & RIGHT TABS)
  // =========================================================================
  public getTabItems(categoryId: string, tabType: 'left' | 'right', includeUnpublished = false): HubTabItem[] {
    return this.tabItems
      .filter((item) => {
        const matchesCategory = item.categoryId === categoryId;
        const matchesTab = item.tabType === tabType;
        const matchesStatus = includeUnpublished || item.status === 'published';
        return matchesCategory && matchesTab && matchesStatus;
      })
      .sort((a, b) => a.order - b.order);
  }

  public createTabItem(data: Partial<HubTabItem>, user: UserProfile | null): HubTabItem {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const existing = this.tabItems.filter((i) => i.categoryId === data.categoryId && i.tabType === data.tabType);
    const order = data.order ?? existing.length + 1;
    const newItem: HubTabItem = {
      id: data.id || `item_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      categoryId: data.categoryId || '',
      tabType: data.tabType || 'left',
      serialBn: data.serialBn || (order).toLocaleString('bn-BD'),
      titleBn: data.titleBn || 'নতুন আইটেম',
      subtitleBn: data.subtitleBn || '',
      year: data.year,
      order: order,
      totalQuestions: 0,
      questionCountBn: 'মোট প্রশ্ন : ০ টি',
      readCountBn: '০ টি',
      progressPercent: 0,
      isLocked: data.isLocked ?? false,
      accessLevel: data.accessLevel || 'free',
      status: data.status || 'published',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.tabItems.push(newItem);
    this.saveState();
    this.persistToBackend().catch(() => this.restoreSnapshot(snap));
    return newItem;
  }

  public async createTabItemAsync(data: Partial<HubTabItem>, user: UserProfile | null): Promise<HubTabItem> {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const existing = this.tabItems.filter((i) => i.categoryId === data.categoryId && i.tabType === data.tabType);
    const order = data.order ?? existing.length + 1;
    const newItem: HubTabItem = {
      id: data.id || `item_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      categoryId: data.categoryId || '',
      tabType: data.tabType || 'left',
      serialBn: data.serialBn || order.toLocaleString('bn-BD'),
      titleBn: data.titleBn || 'নতুন আইটেম',
      subtitleBn: data.subtitleBn || '',
      year: data.year,
      order,
      totalQuestions: 0,
      questionCountBn: 'মোট প্রশ্ন : ০ টি',
      readCountBn: '০ টি',
      progressPercent: 0,
      isLocked: data.isLocked ?? false,
      accessLevel: data.accessLevel || 'free',
      status: data.status || 'published',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.tabItems.push(newItem);
    this.saveState();
    try {
      await this.persistToBackend();
      return newItem;
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public updateTabItem(id: string, updates: Partial<HubTabItem>, user: UserProfile | null): HubTabItem {
    this.assertAdmin(user);
    const idx = this.tabItems.findIndex((i) => i.id === id);
    if (idx === -1) throw new Error('আইটেম পাওয়া যায়নি');
    const snap = this.createSnapshot();
    this.tabItems[idx] = {
      ...this.tabItems[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.saveState();
    this.persistToBackend().catch(() => this.restoreSnapshot(snap));
    return this.tabItems[idx];
  }

  public async updateTabItemAsync(id: string, updates: Partial<HubTabItem>, user: UserProfile | null): Promise<HubTabItem> {
    this.assertAdmin(user);
    const idx = this.tabItems.findIndex((i) => i.id === id);
    if (idx === -1) throw new Error('আইটেম পাওয়া যায়নি');
    const snap = this.createSnapshot();
    this.tabItems[idx] = { ...this.tabItems[idx], ...updates, updatedAt: new Date().toISOString() };
    this.saveState();
    try {
      await this.persistToBackend();
      return this.tabItems[idx];
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public deleteTabItem(id: string, user: UserProfile | null): boolean {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const beforeCount = this.tabItems.length;
    this.tabItems = this.tabItems.filter((i) => i.id !== id);
    this.saveState();
    if (this.tabItems.length < beforeCount) {
      this.persistToBackend().catch(() => this.restoreSnapshot(snap));
    }
    return this.tabItems.length < beforeCount;
  }

  public async deleteTabItemAsync(id: string, user: UserProfile | null): Promise<boolean> {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const beforeCount = this.tabItems.length;
    this.tabItems = this.tabItems.filter((i) => i.id !== id);
    this.saveState();
    try {
      await this.persistToBackend();
      return this.tabItems.length < beforeCount;
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public reorderTabItems(orderedIds: string[], user: UserProfile | null): void {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    orderedIds.forEach((id, index) => {
      const item = this.tabItems.find((i) => i.id === id);
      if (item) {
        item.order = index + 1;
        item.serialBn = (index + 1).toLocaleString('bn-BD');
        item.updatedAt = new Date().toISOString();
      }
    });
    this.saveState();
    this.persistToBackend().catch(() => this.restoreSnapshot(snap));
  }

  public async reorderTabItemsAsync(orderedIds: string[], user: UserProfile | null): Promise<void> {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    orderedIds.forEach((id, index) => {
      const item = this.tabItems.find((i) => i.id === id);
      if (item) {
        item.order = index + 1;
        item.serialBn = (index + 1).toLocaleString('bn-BD');
        item.updatedAt = new Date().toISOString();
      }
    });
    this.saveState();
    try {
      await this.persistToBackend();
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public async syncTabItemsFromBackend(_categoryId?: string, _includeDrafts = false): Promise<void> {
    await this.syncFromBackend();
  }

  public resetToDefaults(user: UserProfile | null): void {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    localStorage.removeItem(STORAGE_KEYS.CATEGORIES);
    localStorage.removeItem(STORAGE_KEYS.TAB_ITEMS);
    this.loadState();
    this.saveState();
    this.persistToBackend().catch(() => this.restoreSnapshot(snap));
  }

  public async resetToDefaultsAsync(user: UserProfile | null): Promise<void> {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    localStorage.removeItem(STORAGE_KEYS.CATEGORIES);
    localStorage.removeItem(STORAGE_KEYS.TAB_ITEMS);
    this.loadState();
    this.saveState();
    try {
      await this.persistToBackend();
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }
}

export const homeContentService = new HomeContentService();

class JobSolutionServiceImpl {
  private categories: JobCategory[] = [];
  private subjects: JobSubject[] = [];
  private years: JobYear[] = [];
  private papers: JobQuestionPaper[] = [];
  private questions: JobQuestion[] = [];
  private modelTests: JobModelTest[] = [];
  private listeners: (() => void)[] = [];
  private syncInProgress: boolean = false;

  constructor() {
    this.loadState();
    setTimeout(() => {
      this.syncFromBackend().catch(() => {});
    }, 0);
    liveUpdateService.subscribeToContentUpdates((event) => {
      if (
        event.type === 'full_refresh' ||
        event.type === 'content_version_changed' ||
        (event.type === 'content_updated' && event.payload?.entity === 'home_content')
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

  private notify() {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch {}
    });
  }

  private createSnapshot() {
    return {
      categories: this.categories.map((c) => ({ ...c })),
      subjects: this.subjects.map((s) => ({ ...s })),
      years: this.years.map((y) => ({ ...y })),
      papers: this.papers.map((p) => ({ ...p })),
      questions: this.questions.map((q) => ({ ...q })),
      modelTests: this.modelTests.map((m) => ({ ...m })),
    };
  }

  private restoreSnapshot(snap: {
    categories: JobCategory[];
    subjects: JobSubject[];
    years: JobYear[];
    papers: JobQuestionPaper[];
    questions: JobQuestion[];
    modelTests: JobModelTest[];
  }) {
    this.categories = snap.categories;
    this.subjects = snap.subjects;
    this.years = snap.years;
    this.papers = snap.papers;
    this.questions = snap.questions;
    this.modelTests = snap.modelTests;
    this.saveState();
  }

  public async syncFromBackend(): Promise<void> {
    if (this.syncInProgress) return;
    this.syncInProgress = true;
    try {
      const res = await safeApiFetch('/api/home-content', { timeoutMs: 5000 });
      const js = res?.data?.jobSolution;
      if (res?.ok && res.data?.success && js?.initialized) {
        if (Array.isArray(js.categories)) this.categories = js.categories;
        if (Array.isArray(js.subjects)) this.subjects = js.subjects;
        if (Array.isArray(js.years)) this.years = js.years;
        if (Array.isArray(js.papers)) this.papers = js.papers;
        if (Array.isArray(js.questions)) this.questions = js.questions;
        if (Array.isArray(js.modelTests)) this.modelTests = js.modelTests;
        this.saveState();
      }
    } catch {
      // Keep cached data when offline
    } finally {
      this.syncInProgress = false;
    }
  }

  private async persistToBackend(): Promise<void> {
    const res = await safeApiFetch('/api/admin/home-content', {
      method: 'PUT',
      body: JSON.stringify({
        jobSolution: {
          categories: this.categories,
          subjects: this.subjects,
          years: this.years,
          papers: this.papers,
          questions: this.questions,
          modelTests: this.modelTests,
        },
      }),
    });
    if (!res?.ok || !res.data?.success) {
      throw new Error(res?.data?.error || 'জব সলিউশন তথ্য সার্ভারে সংরক্ষণ করতে ব্যর্থ হয়েছে।');
    }
  }

  public isAdmin(user: UserProfile | null | undefined): boolean {
    if (!user) return false;
    return user.role === 'admin' || isSuperAdmin(user.email, user.uid || user.id);
  }

  private assertAdmin(user: UserProfile | null | undefined) {
    if (!this.isAdmin(user)) {
      throw new Error('অননুমোদিত অ্যাক্সেস: শুধুমাত্র অ্যাডমিনিস্ট্রেটর এই কাজটি করতে পারবেন।');
    }
  }

  private loadState() {
    if (typeof window === 'undefined') return;
    try {
      const storedCats = localStorage.getItem('hasiblearn_job_cats_v2');
      if (storedCats) {
        this.categories = JSON.parse(storedCats);
      } else {
        this.categories = [
          {
            id: 'cat_teacher_recruitment',
            nameBn: 'শিক্ষক নিয়োগ',
            nameEn: 'Teacher Recruitment',
            order: 1,
            isActive: true,
            status: 'published',
            accessLevel: 'free',
          },
          {
            id: 'cat_secondary_asst_teacher',
            parentId: 'cat_teacher_recruitment',
            nameBn: 'মাধ্যমিক বিদ্যালয় সহকারী শিক্ষক',
            nameEn: 'Secondary School Asst. Teacher',
            order: 1,
            isActive: true,
            status: 'published',
            accessLevel: 'free',
          },
          {
            id: 'cat_primary_asst_teacher',
            parentId: 'cat_teacher_recruitment',
            nameBn: 'সরকারি প্রাথমিক সহকারী শিক্ষক',
            nameEn: 'Primary Asst. Teacher',
            order: 2,
            isActive: true,
            status: 'published',
            accessLevel: 'free',
          },
          {
            id: 'cat_ntrca_school',
            parentId: 'cat_teacher_recruitment',
            nameBn: 'এনটিআরসিএ শিক্ষক নিবন্ধন (স্কুল)',
            nameEn: 'NTRCA School Level',
            order: 3,
            isActive: true,
            status: 'published',
            accessLevel: 'free',
          },
        ];
      }

      const storedSubs = localStorage.getItem('hasiblearn_job_subs_v2');
      if (storedSubs) {
        this.subjects = JSON.parse(storedSubs);
      } else {
        const defaultSubjectNames = [
          'বাংলা ভাষা ও সাহিত্য',
          'ইংরেজি ভাষা ও সাহিত্য',
          'সাধারণ গণিত',
          'বাংলাদেশ বিষয়াবলি',
          'আন্তর্জাতিক বিষয়াবলি',
          'সাধারণ বিজ্ঞান ও প্রযুক্তি',
        ];
        this.subjects = defaultSubjectNames.map((name, idx) => ({
          id: `job_sub_${idx + 1}`,
          categoryId: 'cat_secondary_asst_teacher',
          serialBn: (idx + 1).toLocaleString('bn-BD'),
          nameBn: name,
          order: idx + 1,
          totalQuestions: 0,
          totalQuestionsBn: '০ টি',
          isLocked: false,
          accessLevel: 'free',
          status: 'published',
        }));
      }

      const storedYears = localStorage.getItem('hasiblearn_job_years_v2');
      if (storedYears) {
        this.years = JSON.parse(storedYears);
      } else {
        const yrList = [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015, 2014, 2013, 2012, 2011, 2010, 2009, 2008, 2007, 2006, 2005];
        this.years = yrList.map((y, idx) => ({
          id: `yr_${y}`,
          year: y,
          yearBn: y.toLocaleString('bn-BD'),
          order: idx + 1,
          isLocked: false,
          status: 'published',
        }));
      }

      const storedPapers = localStorage.getItem('hasiblearn_job_papers_v2');
      if (storedPapers) {
        this.papers = JSON.parse(storedPapers);
      } else {
        this.papers = [
          {
            id: 'paper_sec_2023',
            categoryId: 'cat_secondary_asst_teacher',
            yearId: 'yr_2023',
            titleBn: 'মাধ্যমিক সহকারী শিক্ষক নিয়োগ পরীক্ষা ২০২৩',
            totalQuestions: 0,
            totalQuestionsBn: '০ টি',
            readBn: '০ টি',
            progressBn: '০%',
            progressPercent: 0,
            isLocked: false,
            accessLevel: 'free',
            status: 'published',
            order: 1,
          },
          {
            id: 'paper_sec_2020',
            categoryId: 'cat_secondary_asst_teacher',
            yearId: 'yr_2020',
            titleBn: 'মাধ্যমিক সহকারী শিক্ষক নিয়োগ পরীক্ষা ২০২০',
            totalQuestions: 0,
            totalQuestionsBn: '০ টি',
            readBn: '০ টি',
            progressBn: '০%',
            progressPercent: 0,
            isLocked: false,
            accessLevel: 'free',
            status: 'published',
            order: 2,
          },
        ];
      }

      const storedQuestions = localStorage.getItem('hasiblearn_job_questions_v2');
      if (storedQuestions) {
        this.questions = JSON.parse(storedQuestions);
      } else {
        this.questions = [];
      }

      const storedTests = localStorage.getItem('hasiblearn_job_tests_v2');
      if (storedTests) {
        this.modelTests = JSON.parse(storedTests);
      } else {
        this.modelTests = [
          {
            id: 'mt_01',
            categoryId: 'cat_secondary_asst_teacher',
            serialBn: '০১',
            title: 'স্পেশাল পূর্ণাঙ্গ মডেল টেস্ট ০১',
            totalQuestions: 0,
            totalMarks: 100,
            durationMinutes: 60,
            negativeMarking: 0.25,
            isLocked: false,
            accessLevel: 'free',
            status: 'published',
            order: 1,
            totalParticipants: 0,
            averageScore: 0,
          },
          {
            id: 'mt_02',
            categoryId: 'cat_secondary_asst_teacher',
            serialBn: '০২',
            title: 'স্পেশাল পূর্ণাঙ্গ মডেল টেস্ট ০২',
            totalQuestions: 0,
            totalMarks: 100,
            durationMinutes: 60,
            negativeMarking: 0.25,
            isLocked: false,
            accessLevel: 'free',
            status: 'published',
            order: 2,
            totalParticipants: 0,
            averageScore: 0,
          },
        ];
      }
    } catch {
      // Fallback
    }
  }

  private saveState() {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem('hasiblearn_job_cats_v2', JSON.stringify(this.categories));
      localStorage.setItem('hasiblearn_job_subs_v2', JSON.stringify(this.subjects));
      localStorage.setItem('hasiblearn_job_years_v2', JSON.stringify(this.years));
      localStorage.setItem('hasiblearn_job_papers_v2', JSON.stringify(this.papers));
      localStorage.setItem('hasiblearn_job_questions_v2', JSON.stringify(this.questions));
      localStorage.setItem('hasiblearn_job_tests_v2', JSON.stringify(this.modelTests));
    } catch {}
    this.notify();
  }

  public getCategories(parentId?: string, includeUnpublished = false): JobCategory[] {
    let list = this.categories;
    if (parentId !== undefined) {
      list = list.filter((c) => c.parentId === parentId || c.id === parentId);
    }
    if (!includeUnpublished) {
      list = list.filter((c) => c.status === 'published' && c.isActive);
    }
    return [...list].sort((a, b) => a.order - b.order);
  }

  public createCategory(data: any, user: UserProfile | null): JobCategory {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const newCat: JobCategory = {
      id: `cat_${Date.now()}`,
      parentId: data.parentId,
      nameBn: data.nameBn,
      nameEn: data.nameEn,
      subtitleBn: data.subtitleBn,
      descriptionBn: data.descriptionBn,
      iconName: data.iconName || 'Award',
      order: this.categories.length + 1,
      isActive: true,
      isLocked: data.isLocked ?? false,
      accessLevel: data.accessLevel || 'free',
      status: data.status || 'published',
    };
    this.categories.push(newCat);
    this.saveState();
    this.persistToBackend().catch(() => this.restoreSnapshot(snap));
    return newCat;
  }

  public async createCategoryAsync(data: any, user: UserProfile | null): Promise<JobCategory> {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const newCat: JobCategory = {
      id: `cat_${Date.now()}`,
      parentId: data.parentId,
      nameBn: data.nameBn,
      nameEn: data.nameEn,
      subtitleBn: data.subtitleBn,
      descriptionBn: data.descriptionBn,
      iconName: data.iconName || 'Award',
      order: this.categories.length + 1,
      isActive: true,
      isLocked: data.isLocked ?? false,
      accessLevel: data.accessLevel || 'free',
      status: data.status || 'published',
    };
    this.categories.push(newCat);
    this.saveState();
    try {
      await this.persistToBackend();
      return newCat;
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public updateCategory(id: string, updates: any, user: UserProfile | null): JobCategory {
    this.assertAdmin(user);
    const idx = this.categories.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('ক্যাটাগরি পাওয়া যায়নি');
    const snap = this.createSnapshot();
    this.categories[idx] = { ...this.categories[idx], ...updates };
    this.saveState();
    this.persistToBackend().catch(() => this.restoreSnapshot(snap));
    return this.categories[idx];
  }

  public async updateCategoryAsync(id: string, updates: any, user: UserProfile | null): Promise<JobCategory> {
    this.assertAdmin(user);
    const idx = this.categories.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('ক্যাটাগরি পাওয়া যায়নি');
    const snap = this.createSnapshot();
    this.categories[idx] = { ...this.categories[idx], ...updates };
    this.saveState();
    try {
      await this.persistToBackend();
      return this.categories[idx];
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public deleteCategory(id: string, user: UserProfile | null): boolean {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const before = this.categories.length;
    this.categories = this.categories.filter((c) => c.id !== id);
    this.saveState();
    if (this.categories.length < before) {
      this.persistToBackend().catch(() => this.restoreSnapshot(snap));
    }
    return this.categories.length < before;
  }

  public async deleteCategoryAsync(id: string, user: UserProfile | null): Promise<boolean> {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const before = this.categories.length;
    this.categories = this.categories.filter((c) => c.id !== id);
    this.saveState();
    try {
      await this.persistToBackend();
      return this.categories.length < before;
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public reorderCategories(orderedIds: string[], user: UserProfile | null): void {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    orderedIds.forEach((id, index) => {
      const cat = this.categories.find((c) => c.id === id);
      if (cat) cat.order = index + 1;
    });
    this.saveState();
    this.persistToBackend().catch(() => this.restoreSnapshot(snap));
  }

  public async reorderCategoriesAsync(orderedIds: string[], user: UserProfile | null): Promise<void> {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    orderedIds.forEach((id, index) => {
      const cat = this.categories.find((c) => c.id === id);
      if (cat) cat.order = index + 1;
    });
    this.saveState();
    try {
      await this.persistToBackend();
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public getSubjects(categoryId?: string, includeUnpublished = false): JobSubject[] {
    let list = this.subjects;
    if (categoryId) {
      list = list.filter((s) => s.categoryId === categoryId);
    }
    if (!includeUnpublished) {
      list = list.filter((s) => s.status === 'published');
    }
    return [...list].sort((a, b) => a.order - b.order);
  }

  public createSubject(data: any, user: UserProfile | null): JobSubject {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const newSub: JobSubject = {
      id: `sub_${Date.now()}`,
      categoryId: data.parentCategoryId || data.categoryId || 'cat_secondary_asst_teacher',
      parentCategoryId: data.parentCategoryId || data.categoryId,
      serialBn: (this.subjects.length + 1).toLocaleString('bn-BD'),
      nameBn: data.nameBn,
      nameEn: data.nameEn,
      order: this.subjects.length + 1,
      questionCount: 0,
      totalQuestions: 0,
      totalQuestionsBn: '০ টি',
      isLocked: data.isLocked ?? false,
      accessLevel: data.accessLevel || 'free',
      status: data.status || 'published',
    };
    this.subjects.push(newSub);
    this.saveState();
    this.persistToBackend().catch(() => this.restoreSnapshot(snap));
    return newSub;
  }

  public async createSubjectAsync(data: any, user: UserProfile | null): Promise<JobSubject> {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const newSub: JobSubject = {
      id: `sub_${Date.now()}`,
      categoryId: data.parentCategoryId || data.categoryId || 'cat_secondary_asst_teacher',
      parentCategoryId: data.parentCategoryId || data.categoryId,
      serialBn: (this.subjects.length + 1).toLocaleString('bn-BD'),
      nameBn: data.nameBn,
      nameEn: data.nameEn,
      order: this.subjects.length + 1,
      questionCount: 0,
      totalQuestions: 0,
      totalQuestionsBn: '০ টি',
      isLocked: data.isLocked ?? false,
      accessLevel: data.accessLevel || 'free',
      status: data.status || 'published',
    };
    this.subjects.push(newSub);
    this.saveState();
    try {
      await this.persistToBackend();
      return newSub;
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public updateSubject(id: string, updates: any, user: UserProfile | null): JobSubject {
    this.assertAdmin(user);
    const idx = this.subjects.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('বিষয় পাওয়া যায়নি');
    const snap = this.createSnapshot();
    this.subjects[idx] = { ...this.subjects[idx], ...updates };
    this.saveState();
    this.persistToBackend().catch(() => this.restoreSnapshot(snap));
    return this.subjects[idx];
  }

  public async updateSubjectAsync(id: string, updates: any, user: UserProfile | null): Promise<JobSubject> {
    this.assertAdmin(user);
    const idx = this.subjects.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('বিষয় পাওয়া যায়নি');
    const snap = this.createSnapshot();
    this.subjects[idx] = { ...this.subjects[idx], ...updates };
    this.saveState();
    try {
      await this.persistToBackend();
      return this.subjects[idx];
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public deleteSubject(id: string, user: UserProfile | null): boolean {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const before = this.subjects.length;
    this.subjects = this.subjects.filter((s) => s.id !== id);
    this.saveState();
    if (this.subjects.length < before) {
      this.persistToBackend().catch(() => this.restoreSnapshot(snap));
    }
    return this.subjects.length < before;
  }

  public async deleteSubjectAsync(id: string, user: UserProfile | null): Promise<boolean> {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const before = this.subjects.length;
    this.subjects = this.subjects.filter((s) => s.id !== id);
    this.saveState();
    try {
      await this.persistToBackend();
      return this.subjects.length < before;
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public reorderSubjects(orderedIds: string[], user: UserProfile | null): void {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    orderedIds.forEach((id, index) => {
      const sub = this.subjects.find((s) => s.id === id);
      if (sub) {
        sub.order = index + 1;
        sub.serialBn = (index + 1).toLocaleString('bn-BD');
      }
    });
    this.saveState();
    this.persistToBackend().catch(() => this.restoreSnapshot(snap));
  }

  public async reorderSubjectsAsync(orderedIds: string[], user: UserProfile | null): Promise<void> {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    orderedIds.forEach((id, index) => {
      const sub = this.subjects.find((s) => s.id === id);
      if (sub) {
        sub.order = index + 1;
        sub.serialBn = (index + 1).toLocaleString('bn-BD');
      }
    });
    this.saveState();
    try {
      await this.persistToBackend();
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public getYears(includeUnpublished = false): JobYear[] {
    let list = this.years;
    if (!includeUnpublished) {
      list = list.filter((y) => y.status === 'published');
    }
    return [...list].sort((a, b) => a.order - b.order);
  }

  public createYear(data: any, user: UserProfile | null): JobYear {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const newYear: JobYear = {
      id: `yr_${data.year}`,
      year: data.year,
      yearBn: data.year.toLocaleString('bn-BD'),
      order: this.years.length + 1,
      isLocked: data.isLocked ?? false,
      status: data.status || 'published',
    };
    this.years.push(newYear);
    this.saveState();
    this.persistToBackend().catch(() => this.restoreSnapshot(snap));
    return newYear;
  }

  public async createYearAsync(data: any, user: UserProfile | null): Promise<JobYear> {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const newYear: JobYear = {
      id: `yr_${data.year}`,
      year: data.year,
      yearBn: data.year.toLocaleString('bn-BD'),
      order: this.years.length + 1,
      isLocked: data.isLocked ?? false,
      status: data.status || 'published',
    };
    this.years.push(newYear);
    this.saveState();
    try {
      await this.persistToBackend();
      return newYear;
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public deleteYear(id: string, user: UserProfile | null): boolean {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const before = this.years.length;
    this.years = this.years.filter((y) => y.id !== id);
    this.saveState();
    if (this.years.length < before) {
      this.persistToBackend().catch(() => this.restoreSnapshot(snap));
    }
    return this.years.length < before;
  }

  public async deleteYearAsync(id: string, user: UserProfile | null): Promise<boolean> {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const before = this.years.length;
    this.years = this.years.filter((y) => y.id !== id);
    this.saveState();
    try {
      await this.persistToBackend();
      return this.years.length < before;
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public getQuestionPapers(categoryId?: string, includeUnpublished = false): JobQuestionPaper[] {
    let list = this.papers;
    if (categoryId) {
      list = list.filter((p) => p.categoryId === categoryId);
    }
    if (!includeUnpublished) {
      list = list.filter((p) => p.status === 'published');
    }
    return [...list].sort((a, b) => a.order - b.order);
  }

  public createQuestionPaper(data: any, user: UserProfile | null): JobQuestionPaper {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const newPaper: JobQuestionPaper = {
      id: `paper_${Date.now()}`,
      categoryId: data.categoryId || 'cat_secondary_asst_teacher',
      yearId: data.yearId,
      subjectId: data.subjectId,
      titleBn: data.titleBn,
      totalQuestions: 0,
      totalQuestionsBn: '০ টি',
      readBn: '০ টি',
      progressBn: '০%',
      progressPercent: 0,
      fullMarks: data.fullMarks || 100,
      durationMinutes: data.durationMinutes || 60,
      isLocked: false,
      accessLevel: data.accessLevel || 'free',
      status: data.status || 'draft',
      order: this.papers.length + 1,
    };
    this.papers.push(newPaper);
    this.saveState();
    this.persistToBackend().catch(() => this.restoreSnapshot(snap));
    return newPaper;
  }

  public async createQuestionPaperAsync(data: any, user: UserProfile | null): Promise<JobQuestionPaper> {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const newPaper: JobQuestionPaper = {
      id: `paper_${Date.now()}`,
      categoryId: data.categoryId || 'cat_secondary_asst_teacher',
      yearId: data.yearId,
      subjectId: data.subjectId,
      titleBn: data.titleBn,
      totalQuestions: 0,
      totalQuestionsBn: '০ টি',
      readBn: '০ টি',
      progressBn: '০%',
      progressPercent: 0,
      fullMarks: data.fullMarks || 100,
      durationMinutes: data.durationMinutes || 60,
      isLocked: false,
      accessLevel: data.accessLevel || 'free',
      status: data.status || 'draft',
      order: this.papers.length + 1,
    };
    this.papers.push(newPaper);
    this.saveState();
    try {
      await this.persistToBackend();
      return newPaper;
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public deleteQuestionPaper(id: string, user: UserProfile | null): boolean {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const before = this.papers.length;
    this.papers = this.papers.filter((p) => p.id !== id);
    this.saveState();
    if (this.papers.length < before) {
      this.persistToBackend().catch(() => this.restoreSnapshot(snap));
    }
    return this.papers.length < before;
  }

  public async deleteQuestionPaperAsync(id: string, user: UserProfile | null): Promise<boolean> {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const before = this.papers.length;
    this.papers = this.papers.filter((p) => p.id !== id);
    this.saveState();
    try {
      await this.persistToBackend();
      return this.papers.length < before;
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public getQuestions(paperId?: string): JobQuestion[] {
    if (paperId) {
      return this.questions.filter((q) => q.paperId === paperId);
    }
    return this.questions;
  }

  public addQuestion(data: any, user: UserProfile | null): JobQuestion {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const newQ: JobQuestion = {
      id: `job_q_${Date.now()}`,
      paperId: data.paperId,
      categoryId: data.categoryId,
      subjectId: data.subjectId,
      questionTextBn: data.questionTextBn,
      optionsBn: data.optionsBn || [],
      correctAnswerBn: data.correctAnswerBn || '',
      explanationBn: data.explanationBn,
      difficulty: data.difficulty || 'medium',
      marks: data.marks || 1,
      negativeMarks: data.negativeMarks ?? 0.25,
      status: data.status || 'published',
    };
    this.questions.push(newQ);
    if (data.paperId) {
      const p = this.papers.find((paper) => paper.id === data.paperId);
      if (p) {
        p.totalQuestions += 1;
        p.totalQuestionsBn = `${p.totalQuestions.toLocaleString('bn-BD')} টি`;
      }
    }
    this.saveState();
    this.persistToBackend().catch(() => this.restoreSnapshot(snap));
    return newQ;
  }

  public async addQuestionAsync(data: any, user: UserProfile | null): Promise<JobQuestion> {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const newQ: JobQuestion = {
      id: `job_q_${Date.now()}`,
      paperId: data.paperId,
      categoryId: data.categoryId,
      subjectId: data.subjectId,
      questionTextBn: data.questionTextBn,
      optionsBn: data.optionsBn || [],
      correctAnswerBn: data.correctAnswerBn || '',
      explanationBn: data.explanationBn,
      difficulty: data.difficulty || 'medium',
      marks: data.marks || 1,
      negativeMarks: data.negativeMarks ?? 0.25,
      status: data.status || 'published',
    };
    this.questions.push(newQ);
    if (data.paperId) {
      const p = this.papers.find((paper) => paper.id === data.paperId);
      if (p) {
        p.totalQuestions += 1;
        p.totalQuestionsBn = `${p.totalQuestions.toLocaleString('bn-BD')} টি`;
      }
    }
    this.saveState();
    try {
      await this.persistToBackend();
      return newQ;
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public getModelTests(categoryId?: string, includeUnpublished = false): JobModelTest[] {
    let list = this.modelTests;
    if (categoryId) {
      list = list.filter((m) => m.categoryId === categoryId);
    }
    if (!includeUnpublished) {
      list = list.filter((m) => m.status === 'published');
    }
    return [...list].sort((a, b) => a.order - b.order);
  }

  public createModelTest(data: any, user: UserProfile | null): JobModelTest {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const newMt: JobModelTest = {
      id: `mt_${Date.now()}`,
      categoryId: data.categoryId || 'cat_secondary_asst_teacher',
      serialBn: (this.modelTests.length + 1).toLocaleString('bn-BD'),
      title: data.titleBn || data.title,
      titleBn: data.titleBn || data.title,
      subtitle: data.subTitleBn || data.subtitle,
      subTitleBn: data.subTitleBn || data.subtitle,
      totalQuestions: 0,
      totalMarks: data.fullMarks || data.totalMarks || 100,
      fullMarks: data.fullMarks || data.totalMarks || 100,
      durationMinutes: data.durationMinutes || 60,
      negativeMarking: data.negativeMarkRatio ?? data.negativeMarking ?? 0.25,
      negativeMarkRatio: data.negativeMarkRatio ?? data.negativeMarking ?? 0.25,
      instructionsBn: data.instructionsBn,
      isLocked: false,
      accessLevel: data.accessLevel || 'free',
      status: data.status || 'published',
      order: this.modelTests.length + 1,
    };
    this.modelTests.push(newMt);
    this.saveState();
    this.persistToBackend().catch(() => this.restoreSnapshot(snap));
    return newMt;
  }

  public async createModelTestAsync(data: any, user: UserProfile | null): Promise<JobModelTest> {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const newMt: JobModelTest = {
      id: `mt_${Date.now()}`,
      categoryId: data.categoryId || 'cat_secondary_asst_teacher',
      serialBn: (this.modelTests.length + 1).toLocaleString('bn-BD'),
      title: data.titleBn || data.title,
      titleBn: data.titleBn || data.title,
      subtitle: data.subTitleBn || data.subtitle,
      subTitleBn: data.subTitleBn || data.subtitle,
      totalQuestions: 0,
      totalMarks: data.fullMarks || data.totalMarks || 100,
      fullMarks: data.fullMarks || data.totalMarks || 100,
      durationMinutes: data.durationMinutes || 60,
      negativeMarking: data.negativeMarkRatio ?? data.negativeMarking ?? 0.25,
      negativeMarkRatio: data.negativeMarkRatio ?? data.negativeMarking ?? 0.25,
      instructionsBn: data.instructionsBn,
      isLocked: false,
      accessLevel: data.accessLevel || 'free',
      status: data.status || 'published',
      order: this.modelTests.length + 1,
    };
    this.modelTests.push(newMt);
    this.saveState();
    try {
      await this.persistToBackend();
      return newMt;
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public updateModelTest(id: string, updates: any, user: UserProfile | null): JobModelTest {
    this.assertAdmin(user);
    const idx = this.modelTests.findIndex((m) => m.id === id);
    if (idx === -1) throw new Error('মডেল টেস্ট পাওয়া যায়নি');
    const snap = this.createSnapshot();
    this.modelTests[idx] = {
      ...this.modelTests[idx],
      ...updates,
      title: updates.titleBn || updates.title || this.modelTests[idx].title,
      titleBn: updates.titleBn || updates.title || this.modelTests[idx].titleBn,
      subtitle: updates.subTitleBn || updates.subtitle || this.modelTests[idx].subtitle,
      subTitleBn: updates.subTitleBn || updates.subtitle || this.modelTests[idx].subTitleBn,
      fullMarks: updates.fullMarks || updates.totalMarks || this.modelTests[idx].fullMarks,
      negativeMarkRatio: updates.negativeMarkRatio || updates.negativeMarking || this.modelTests[idx].negativeMarkRatio,
    };
    this.saveState();
    this.persistToBackend().catch(() => this.restoreSnapshot(snap));
    return this.modelTests[idx];
  }

  public async updateModelTestAsync(id: string, updates: any, user: UserProfile | null): Promise<JobModelTest> {
    this.assertAdmin(user);
    const idx = this.modelTests.findIndex((m) => m.id === id);
    if (idx === -1) throw new Error('মডেল টেস্ট পাওয়া যায়নি');
    const snap = this.createSnapshot();
    this.modelTests[idx] = {
      ...this.modelTests[idx],
      ...updates,
      title: updates.titleBn || updates.title || this.modelTests[idx].title,
      titleBn: updates.titleBn || updates.title || this.modelTests[idx].titleBn,
      subtitle: updates.subTitleBn || updates.subtitle || this.modelTests[idx].subtitle,
      subTitleBn: updates.subTitleBn || updates.subtitle || this.modelTests[idx].subTitleBn,
      fullMarks: updates.fullMarks || updates.totalMarks || this.modelTests[idx].fullMarks,
      negativeMarkRatio: updates.negativeMarkRatio || updates.negativeMarking || this.modelTests[idx].negativeMarkRatio,
    };
    this.saveState();
    try {
      await this.persistToBackend();
      return this.modelTests[idx];
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }

  public deleteModelTest(id: string, user: UserProfile | null): boolean {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const before = this.modelTests.length;
    this.modelTests = this.modelTests.filter((m) => m.id !== id);
    this.saveState();
    if (this.modelTests.length < before) {
      this.persistToBackend().catch(() => this.restoreSnapshot(snap));
    }
    return this.modelTests.length < before;
  }

  public async deleteModelTestAsync(id: string, user: UserProfile | null): Promise<boolean> {
    this.assertAdmin(user);
    const snap = this.createSnapshot();
    const before = this.modelTests.length;
    this.modelTests = this.modelTests.filter((m) => m.id !== id);
    this.saveState();
    try {
      await this.persistToBackend();
      return this.modelTests.length < before;
    } catch (err) {
      this.restoreSnapshot(snap);
      throw err;
    }
  }
}

export const jobSolutionService = new JobSolutionServiceImpl();
