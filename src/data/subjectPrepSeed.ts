import { FormatQuestionItem, UniversalFormatRecord } from '../types/universalFormat';

export type TargetSubjectPrepKey =
  | 'subj_prep_bangla'
  | 'subj_prep_english'
  | 'subj_prep_math'
  | 'subj_prep_bangladesh'
  | 'subj_prep_international'
  | 'subj_prep_science'
  | 'subj_prep_ict'
  | 'subj_prep_ethics'
  | 'subj_prep_geography'
  | 'subj_prep_gk'
  | 'subj_prep_mental'
  | 'subj_prep_law';

export type PrepHubMode = 'subject_prep' | 'chapter_prep' | 'recent_affairs';

export type SubjectPrepIconKey =
  | 'bcs'
  | 'teacher'
  | 'bank'
  | 'ministry'
  | 'edu_officer'
  | 'judicial'
  | 'admission'
  | 'books';

export interface TargetSubjectConfig {
  key: TargetSubjectPrepKey;
  aliasIds: string[];
  titleBn: string;
  titleEn: string;
  subtitleBn: string;
  prefix: string;
}

export interface PrepHubConfig {
  key: string;
  mode: PrepHubMode;
  categoryGroup: 'subject_prep' | 'chapter_prep' | 'recent_affairs';
  aliasIds: string[];
  titleBn: string;
  titleEn: string;
  subtitleBn: string;
  breadcrumbParentBn: string;
  leftTabTitleBn: string;
  rightTabTitleBn: string;
  hasTabs: boolean;
  prefix: string;
}

export const SUBJECT_PREP_FIVE_CONFIGS: TargetSubjectConfig[] = [
  {
    key: 'subj_prep_bangla',
    aliasIds: ['f2_bangla', 'subj_prep_bangla', 'fmt_subj_prep_bangla'],
    titleBn: 'বাংলা ভাষা ও সাহিত্য',
    titleEn: 'Bangla Language & Literature',
    subtitleBn: 'পরীক্ষা ভিত্তিক ও অধ্যায় ভিত্তিক প্রস্তুতি',
    prefix: 'sp_bangla_',
  },
  {
    key: 'subj_prep_english',
    aliasIds: ['f2_english', 'subj_prep_english', 'fmt_subj_prep_english'],
    titleBn: 'ইংরেজি ভাষা',
    titleEn: 'English Language',
    subtitleBn: 'Grammar, Vocabulary & Literature',
    prefix: 'sp_english_',
  },
  {
    key: 'subj_prep_math',
    aliasIds: ['f2_math', 'subj_prep_math', 'fmt_subj_prep_math'],
    titleBn: 'গাণিতিক যুক্তি',
    titleEn: 'Mathematical Reasoning',
    subtitleBn: 'পাটিগণিত, বীজগণিত, জ্যামিতি ও পরিমিতি',
    prefix: 'sp_math_',
  },
  {
    key: 'subj_prep_bangladesh',
    aliasIds: ['f2_bd_affairs', 'subj_prep_bangladesh', 'fmt_subj_prep_bangladesh'],
    titleBn: 'বাংলাদেশ বিষয়াবলী',
    titleEn: 'Bangladesh Affairs',
    subtitleBn: 'জাতীয় বিষয়াবলি, সংবিধান, অর্থনীতি ও সরকার ব্যবস্থা',
    prefix: 'sp_bd_',
  },
  {
    key: 'subj_prep_international',
    aliasIds: ['f2_intl_affairs', 'subj_prep_international', 'fmt_subj_prep_international'],
    titleBn: 'আন্তর্জাতিক বিষয়াবলী',
    titleEn: 'International Affairs',
    subtitleBn: 'বৈশ্বিক ইতিহাস, ভূ-রাজনীতি ও আন্তর্জাতিক সংগঠন',
    prefix: 'sp_intl_',
  },
  {
    key: 'subj_prep_science',
    aliasIds: ['f2_general_science', 'f3_general_science', 'subj_prep_science', 'fmt_subj_prep_science'],
    titleBn: 'সাধারণ বিজ্ঞান',
    titleEn: 'General Science',
    subtitleBn: 'ভৌত, জীব ও আধুনিক বিজ্ঞান',
    prefix: 'sp_science_',
  },
  {
    key: 'subj_prep_ict',
    aliasIds: ['f2_ict', 'subj_prep_ict', 'fmt_subj_prep_ict'],
    titleBn: 'কম্পিউটার ও তথ্য প্রযুক্তি',
    titleEn: 'Computer & ICT',
    subtitleBn: 'হার্ডওয়্যার, সফটওয়্যার, নেটওয়ার্কিং ও সাইবার সিকিউরিটি',
    prefix: 'sp_ict_',
  },
  {
    key: 'subj_prep_ethics',
    aliasIds: ['f2_ethics', 'subj_prep_ethics', 'fmt_subj_prep_ethics'],
    titleBn: 'নৈতিকতা-মূল্যবোধ',
    titleEn: 'Ethics & Values',
    subtitleBn: 'নৈতিকতা, মূল্যবোধ ও সুশাসন',
    prefix: 'sp_ethics_',
  },
  {
    key: 'subj_prep_geography',
    aliasIds: ['f2_geography', 'subj_prep_geography', 'fmt_subj_prep_geography'],
    titleBn: 'ভূগোল ও পরিবেশ',
    titleEn: 'Geography & Environment',
    subtitleBn: 'প্রাকৃতিক দুর্যোগ ও পরিবেশ বিজ্ঞান',
    prefix: 'sp_geo_',
  },
  {
    key: 'subj_prep_gk',
    aliasIds: ['f2_gk', 'subj_prep_gk', 'fmt_subj_prep_gk'],
    titleBn: 'সাধারণ জ্ঞান',
    titleEn: 'General Knowledge',
    subtitleBn: 'সর্বশেষ জাতীয় ও আন্তর্জাতিক সাধারণ জ্ঞান',
    prefix: 'sp_gk_',
  },
  {
    key: 'subj_prep_mental',
    aliasIds: ['f2_mental_ability', 'subj_prep_mental', 'fmt_subj_prep_mental'],
    titleBn: 'মানসিক দক্ষতা',
    titleEn: 'Mental Ability',
    subtitleBn: 'ভাষাগত, যৌক্তিক ও সংখ্যাগত মানসিক দক্ষতা',
    prefix: 'sp_mental_',
  },
  {
    key: 'subj_prep_law',
    aliasIds: ['f2_law', 'f3_law_rules', 'subj_prep_law', 'fmt_subj_prep_law'],
    titleBn: 'আইন-কানুন',
    titleEn: 'Law & Regulations',
    subtitleBn: 'সংবিধান, দণ্ডবিধি ও আইনগত প্রস্তুতি',
    prefix: 'sp_law_',
  },
];

export const SUBJECT_PREP_HUB_CONFIGS: PrepHubConfig[] = SUBJECT_PREP_FIVE_CONFIGS.map((cfg) => ({
  key: cfg.key,
  mode: 'subject_prep',
  categoryGroup: 'subject_prep',
  aliasIds: cfg.aliasIds,
  titleBn: cfg.titleBn,
  titleEn: cfg.titleEn,
  subtitleBn: cfg.subtitleBn,
  breadcrumbParentBn: 'বিষয়ভিত্তিক প্রস্তুতি',
  leftTabTitleBn: 'পরীক্ষা ভিত্তিক',
  rightTabTitleBn: 'অধ্যায় ভিত্তিক',
  hasTabs: true,
  prefix: cfg.prefix,
}));

export const CHAPTER_PREP_HUB_CONFIGS: PrepHubConfig[] = [
  {
    key: 'chap_prep_bangla',
    mode: 'chapter_prep',
    categoryGroup: 'chapter_prep',
    aliasIds: ['f4_bangla', 'chap_prep_bangla', 'fmt_chap_prep_bangla'],
    titleBn: 'বাংলা ভাষা ও সাহিত্য',
    titleEn: 'Bangla Chapters',
    subtitleBn: 'অধ্যায় ভিত্তিক ও আপডেট প্রশ্ন অনুশীলন',
    breadcrumbParentBn: 'অধ্যায় ভিত্তিক প্রস্তুতি',
    leftTabTitleBn: 'অধ্যায় ভিত্তিক',
    rightTabTitleBn: 'আপডেট প্রশ্ন',
    hasTabs: true,
    prefix: 'cp_bangla_',
  },
  {
    key: 'chap_prep_english',
    mode: 'chapter_prep',
    categoryGroup: 'chapter_prep',
    aliasIds: ['f4_english', 'chap_prep_english', 'fmt_chap_prep_english'],
    titleBn: 'ইংরেজি ভাষা',
    titleEn: 'English Chapters',
    subtitleBn: 'অধ্যায় ভিত্তিক ও আপডেট প্রশ্ন অনুশীলন',
    breadcrumbParentBn: 'অধ্যায় ভিত্তিক প্রস্তুতি',
    leftTabTitleBn: 'অধ্যায় ভিত্তিক',
    rightTabTitleBn: 'আপডেট প্রশ্ন',
    hasTabs: true,
    prefix: 'cp_english_',
  },
  {
    key: 'chap_prep_math',
    mode: 'chapter_prep',
    categoryGroup: 'chapter_prep',
    aliasIds: ['f4_math', 'chap_prep_math', 'fmt_chap_prep_math'],
    titleBn: 'গাণিতিক যুক্তি',
    titleEn: 'Math Chapters',
    subtitleBn: 'অধ্যায় ভিত্তিক ও আপডেট প্রশ্ন অনুশীলন',
    breadcrumbParentBn: 'অধ্যায় ভিত্তিক প্রস্তুতি',
    leftTabTitleBn: 'অধ্যায় ভিত্তিক',
    rightTabTitleBn: 'আপডেট প্রশ্ন',
    hasTabs: true,
    prefix: 'cp_math_',
  },
  {
    key: 'chap_prep_bangladesh',
    mode: 'chapter_prep',
    categoryGroup: 'chapter_prep',
    aliasIds: ['f4_bd_affairs', 'chap_prep_bangladesh', 'fmt_chap_prep_bangladesh'],
    titleBn: 'বাংলাদেশ বিষয়াবলি',
    titleEn: 'Bangladesh Affairs Chapters',
    subtitleBn: 'অধ্যায় ভিত্তিক ও আপডেট প্রশ্ন অনুশীলন',
    breadcrumbParentBn: 'অধ্যায় ভিত্তিক প্রস্তুতি',
    leftTabTitleBn: 'অধ্যায় ভিত্তিক',
    rightTabTitleBn: 'আপডেট প্রশ্ন',
    hasTabs: true,
    prefix: 'cp_bd_',
  },
  {
    key: 'chap_prep_international',
    mode: 'chapter_prep',
    categoryGroup: 'chapter_prep',
    aliasIds: ['f4_intl_affairs', 'chap_prep_international', 'fmt_chap_prep_international'],
    titleBn: 'আন্তর্জাতিক বিষয়াবলি',
    titleEn: 'International Affairs Chapters',
    subtitleBn: 'অধ্যায় ভিত্তিক ও আপডেট প্রশ্ন অনুশীলন',
    breadcrumbParentBn: 'অধ্যায় ভিত্তিক প্রস্তুতি',
    leftTabTitleBn: 'অধ্যায় ভিত্তিক',
    rightTabTitleBn: 'আপডেট প্রশ্ন',
    hasTabs: true,
    prefix: 'cp_intl_',
  },
  {
    key: 'chap_prep_science',
    mode: 'chapter_prep',
    categoryGroup: 'chapter_prep',
    aliasIds: ['f4_general_science', 'chap_prep_science', 'fmt_chap_prep_science'],
    titleBn: 'সাধারণ বিজ্ঞান',
    titleEn: 'General Science Chapters',
    subtitleBn: 'অধ্যায় ভিত্তিক ও আপডেট প্রশ্ন অনুশীলন',
    breadcrumbParentBn: 'অধ্যায় ভিত্তিক প্রস্তুতি',
    leftTabTitleBn: 'অধ্যায় ভিত্তিক',
    rightTabTitleBn: 'আপডেট প্রশ্ন',
    hasTabs: true,
    prefix: 'cp_science_',
  },
  {
    key: 'chap_prep_ict',
    mode: 'chapter_prep',
    categoryGroup: 'chapter_prep',
    aliasIds: ['f4_ict', 'chap_prep_ict', 'fmt_chap_prep_ict'],
    titleBn: 'কম্পিউটার ও তথ্য প্রযুক্তি',
    titleEn: 'ICT Chapters',
    subtitleBn: 'অধ্যায় ভিত্তিক ও আপডেট প্রশ্ন অনুশীলন',
    breadcrumbParentBn: 'অধ্যায় ভিত্তিক প্রস্তুতি',
    leftTabTitleBn: 'অধ্যায় ভিত্তিক',
    rightTabTitleBn: 'আপডেট প্রশ্ন',
    hasTabs: true,
    prefix: 'cp_ict_',
  },
  {
    key: 'chap_prep_ethics',
    mode: 'chapter_prep',
    categoryGroup: 'chapter_prep',
    aliasIds: ['f4_ethics', 'chap_prep_ethics', 'fmt_chap_prep_ethics'],
    titleBn: 'নৈতিকতা-মূল্যবোধ',
    titleEn: 'Ethics Chapters',
    subtitleBn: 'অধ্যায় ভিত্তিক ও আপডেট প্রশ্ন অনুশীলন',
    breadcrumbParentBn: 'অধ্যায় ভিত্তিক প্রস্তুতি',
    leftTabTitleBn: 'অধ্যায় ভিত্তিক',
    rightTabTitleBn: 'আপডেট প্রশ্ন',
    hasTabs: true,
    prefix: 'cp_ethics_',
  },
  {
    key: 'chap_prep_geography',
    mode: 'chapter_prep',
    categoryGroup: 'chapter_prep',
    aliasIds: ['f4_geography', 'chap_prep_geography', 'fmt_chap_prep_geography'],
    titleBn: 'ভূগোল ও পরিবেশ',
    titleEn: 'Geography Chapters',
    subtitleBn: 'অধ্যায় ভিত্তিক ও আপডেট প্রশ্ন অনুশীলন',
    breadcrumbParentBn: 'অধ্যায় ভিত্তিক প্রস্তুতি',
    leftTabTitleBn: 'অধ্যায় ভিত্তিক',
    rightTabTitleBn: 'আপডেট প্রশ্ন',
    hasTabs: true,
    prefix: 'cp_geo_',
  },
  {
    key: 'chap_prep_gk',
    mode: 'chapter_prep',
    categoryGroup: 'chapter_prep',
    aliasIds: ['f4_gk', 'chap_prep_gk', 'fmt_chap_prep_gk'],
    titleBn: 'সাধারণ জ্ঞান',
    titleEn: 'General Knowledge Chapters',
    subtitleBn: 'অধ্যায় ভিত্তিক ও আপডেট প্রশ্ন অনুশীলন',
    breadcrumbParentBn: 'অধ্যায় ভিত্তিক প্রস্তুতি',
    leftTabTitleBn: 'অধ্যায় ভিত্তিক',
    rightTabTitleBn: 'আপডেট প্রশ্ন',
    hasTabs: true,
    prefix: 'cp_gk_',
  },
  {
    key: 'chap_prep_mental',
    mode: 'chapter_prep',
    categoryGroup: 'chapter_prep',
    aliasIds: ['f4_mental_ability', 'chap_prep_mental', 'fmt_chap_prep_mental'],
    titleBn: 'মানসিক দক্ষতা',
    titleEn: 'Mental Ability Chapters',
    subtitleBn: 'অধ্যায় ভিত্তিক ও আপডেট প্রশ্ন অনুশীলন',
    breadcrumbParentBn: 'অধ্যায় ভিত্তিক প্রস্তুতি',
    leftTabTitleBn: 'অধ্যায় ভিত্তিক',
    rightTabTitleBn: 'আপডেট প্রশ্ন',
    hasTabs: true,
    prefix: 'cp_mental_',
  },
  {
    key: 'chap_prep_current_affairs',
    mode: 'chapter_prep',
    categoryGroup: 'chapter_prep',
    aliasIds: ['f4_current_affairs', 'chap_prep_current_affairs', 'fmt_chap_prep_current_affairs'],
    titleBn: 'সাম্প্রতিক বিষয়াবলি',
    titleEn: 'Recent Affairs Chapters',
    subtitleBn: 'অধ্যায় ভিত্তিক ও আপডেট প্রশ্ন অনুশীলন',
    breadcrumbParentBn: 'অধ্যায় ভিত্তিক প্রস্তুতি',
    leftTabTitleBn: 'অধ্যায় ভিত্তিক',
    rightTabTitleBn: 'আপডেট প্রশ্ন',
    hasTabs: true,
    prefix: 'cp_recent_',
  },
];

export const SPECIAL_FEATURE_HUB_CONFIGS: PrepHubConfig[] = [
  {
    key: 'f5_current_affairs',
    mode: 'recent_affairs',
    categoryGroup: 'recent_affairs',
    aliasIds: ['f5_current_affairs', 'fmt_f5_current_affairs'],
    titleBn: 'সাম্প্রতিক বিষয়াবলি',
    titleEn: 'Current Affairs',
    subtitleBn: 'দৈনিক কারেন্ট অ্যাফেয়ার্স ও সমসাময়িক তথ্য',
    breadcrumbParentBn: 'স্পেশাল ফিচার',
    leftTabTitleBn: 'টপিক তালিকা',
    rightTabTitleBn: 'টপিক তালিকা',
    hasTabs: false,
    prefix: 'sf_current_',
  },
  {
    key: 'f5_special_topics',
    mode: 'recent_affairs',
    categoryGroup: 'recent_affairs',
    aliasIds: ['f5_special_topics', 'fmt_f5_special_topics'],
    titleBn: 'স্পেশাল টপিক্স',
    titleEn: 'Special Topics',
    subtitleBn: 'বিষয়ভিত্তিক স্পেশাল নোট ও প্রস্তুতি',
    breadcrumbParentBn: 'স্পেশাল ফিচার',
    leftTabTitleBn: 'টপিক তালিকা',
    rightTabTitleBn: 'টপিক তালিকা',
    hasTabs: false,
    prefix: 'sf_special_',
  },
  {
    key: 'f5_recent_qa',
    mode: 'recent_affairs',
    categoryGroup: 'recent_affairs',
    aliasIds: ['f5_recent_qa', 'fmt_f5_recent_qbank'],
    titleBn: 'সাম্প্রতিক প্রশ্নোত্তর',
    titleEn: 'Recent Q&A',
    subtitleBn: 'সাম্প্রতিক প্রশ্নোত্তর, সম্পূর্ণ প্রশ্ন ও চ্যাপটার্স',
    breadcrumbParentBn: 'স্পেশাল ফিচার',
    leftTabTitleBn: 'টপিক তালিকা',
    rightTabTitleBn: 'টপিক তালিকা',
    hasTabs: false,
    prefix: 'sf_qa_',
  },
  {
    key: 'f5_chapter_details',
    mode: 'recent_affairs',
    categoryGroup: 'recent_affairs',
    aliasIds: ['f5_chapter_details', 'fmt_f5_chapter_details'],
    titleBn: 'অধ্যায় ভিত্তিক টপিক্স',
    titleEn: 'Chapter Topics',
    subtitleBn: 'অধ্যায় ভিত্তিক স্পেশাল টপিক্স ও নোট',
    breadcrumbParentBn: 'স্পেশাল ফিচার',
    leftTabTitleBn: 'টপিক তালিকা',
    rightTabTitleBn: 'টপিক তালিকা',
    hasTabs: false,
    prefix: 'sf_chap_',
  },
];

export function resolveSubjectPrepTargetKey(categoryId?: string): TargetSubjectPrepKey | null {
  if (!categoryId) return null;
  const clean = categoryId.trim();
  for (const cfg of SUBJECT_PREP_FIVE_CONFIGS) {
    if (cfg.key === clean || cfg.aliasIds.includes(clean)) {
      return cfg.key;
    }
  }
  return null;
}

export function getTargetSubjectConfig(key: TargetSubjectPrepKey): TargetSubjectConfig {
  return (
    SUBJECT_PREP_FIVE_CONFIGS.find((c) => c.key === key) || SUBJECT_PREP_FIVE_CONFIGS[0]
  );
}

export function getPrepHubConfigsByMode(mode: PrepHubMode): PrepHubConfig[] {
  if (mode === 'subject_prep') return SUBJECT_PREP_HUB_CONFIGS;
  if (mode === 'chapter_prep') return CHAPTER_PREP_HUB_CONFIGS;
  return SPECIAL_FEATURE_HUB_CONFIGS;
}

export function resolvePrepHubConfig(sectionType?: string, categoryId?: string): PrepHubConfig | null {
  if (!categoryId) return null;
  const clean = categoryId.trim();
  const pool =
    sectionType === 'subject_prep'
      ? SUBJECT_PREP_HUB_CONFIGS
      : sectionType === 'chapter_prep'
        ? CHAPTER_PREP_HUB_CONFIGS
        : sectionType === 'recent_affairs'
          ? SPECIAL_FEATURE_HUB_CONFIGS
          : [...SUBJECT_PREP_HUB_CONFIGS, ...CHAPTER_PREP_HUB_CONFIGS, ...SPECIAL_FEATURE_HUB_CONFIGS];

  for (const cfg of pool) {
    if (cfg.key === clean || cfg.aliasIds.includes(clean)) {
      return cfg;
    }
  }
  return null;
}

function makeQ(
  id: string,
  formatId: string,
  order: number,
  questionBn: string,
  optionsBn: [string, string, string, string],
  correctIndex: number,
  explanationBn: string,
  tags: string[],
  shortcutFormulaBn?: string
): FormatQuestionItem {
  return {
    id,
    formatId,
    questionNumber: order,
    questionBn,
    questionType: 'mcq',
    optionsBn,
    correctAnswerBn: optionsBn[correctIndex] || optionsBn[0],
    correctIndex,
    marks: 1,
    negativeMarks: 0.25,
    difficulty: 'medium',
    tags,
    explanationBn,
    shortcutFormulaBn: shortcutFormulaBn || '',
    status: 'published',
    order,
    isDeleted: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

function makeSubjectPrepRecord(params: {
  id: string;
  subjectKey: TargetSubjectPrepKey;
  subType: 'exam' | 'year';
  titleBn: string;
  titleEn?: string;
  subtitleBn?: string;
  iconKey: SubjectPrepIconKey;
  order: number;
  accessLevel: 'free' | 'locked' | 'premium';
  entryKind?: 'exam' | 'year' | 'chapter';
  questions?: FormatQuestionItem[];
}): UniversalFormatRecord {
  const cfg = getTargetSubjectConfig(params.subjectKey);
  return {
    id: params.id,
    key: params.id,
    categoryGroup: 'subject_prep',
    titleBn: params.titleBn,
    titleEn: params.titleEn || params.titleBn,
    subtitleBn: params.subtitleBn || cfg.titleBn,
    subtitleEn: params.subtitleBn || cfg.titleEn,
    descriptionBn: `${cfg.titleBn} — ${params.titleBn}`,
    iconName: params.subType === 'year' ? 'BookOpen' : 'Award',
    themeColor: 'from-emerald-600 to-teal-700',
    order: params.order,
    accessLevel: params.accessLevel,
    status: 'published',
    leftTabTitleBn: 'পরীক্ষা ভিত্তিক',
    rightTabTitleBn: 'অধ্যায় ভিত্তিক',
    questions: params.questions || [],
    exams: [],
    videos: [],
    pdfs: [],
    files: [],
    metadata: {
      subjectKey: params.subjectKey,
      subjectTitleBn: cfg.titleBn,
      subType: params.subType,
      tabType: params.subType === 'exam' ? 'left' : 'right',
      iconKey: params.iconKey,
      entryKind: params.entryKind || (params.subType === 'exam' ? 'exam' : 'chapter'),
    },
    isSystemDefault: true,
    isDeleted: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

// ============================================================================
// 1. বাংলা ভাষা ও সাহিত্য (7 Exams + 5 Year/Chapters)
// ============================================================================
const BANGLA_SEEDS: UniversalFormatRecord[] = [
  makeSubjectPrepRecord({
    id: 'sp_bangla_exam_bcs',
    subjectKey: 'subj_prep_bangla',
    subType: 'exam',
    titleBn: 'বিসিএস প্রিলিমিনারি',
    iconKey: 'bcs',
    order: 1001,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_bn_bcs_q1',
        'sp_bangla_exam_bcs',
        1,
        'চর্যাপদের কোন পদটি খণ্ডিত আকারে পাওয়া গেছে?',
        ['২১ নম্বর পদ', '২৩ নম্বর পদ', '২৫ নম্বর পদ', '৪৮ নম্বর পদ'],
        1,
        'চর্যাপদের ২৩ নম্বর পদটি (ভুসুকুপা রচিত) খণ্ডিত আকারে পাওয়া গেছে; এর শেষ চারটি চরণ পাওয়া যায়নি।',
        ['বাংলা সাহিত্য', 'প্রাচীন যুগ', 'BCS']
      ),
      makeQ(
        'sp_bn_bcs_q2',
        'sp_bangla_exam_bcs',
        2,
        'বাংলা ভাষায় ব্যবহৃত মৌলিক স্বরধ্বনি কয়টি?',
        ['৭টি', '৯টি', '১১টি', '১২টি'],
        0,
        'বাংলা ভাষায় মৌলিক স্বরধ্বনি ৭টি (অ, আ, ই, উ, এ, ও, অ্যা)।',
        ['বাংলা ব্যাকরণ', 'ধ্বনিতত্ত্ব', 'BCS']
      ),
      makeQ(
        'sp_bn_bcs_q3',
        'sp_bangla_exam_bcs',
        3,
        '‘খনার বচন’ এর মূল ভাব কী?',
        ['শুদ্ধ জীবনযাপন নীতি', 'রাষ্ট্রব্যবস্থা', 'সামাজিক ও কৃষিতত্ত্ব', 'তান্ত্রিক সাধনা'],
        2,
        'খনার বচন মূলত কৃষি, আবহাওয়া ও গ্রামীণ সমাজজীবন বিষয়ক ছড়াবদ্ধ প্রবচন।',
        ['বাংলা সাহিত্য', 'মধ্যযুগ', 'BCS']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_bangla_exam_teacher',
    subjectKey: 'subj_prep_bangla',
    subType: 'exam',
    titleBn: 'শিক্ষক নিয়োগ',
    iconKey: 'teacher',
    order: 1002,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_bn_tr_q1',
        'sp_bangla_exam_teacher',
        1,
        '‘উৎকর্ষ’ শব্দের সঠিক বিপরীত শব্দ কোনটি?',
        ['অপকর্ষ', 'নিকৃষ্ট', 'বিকর্ষ', 'সংকর্ষ'],
        0,
        '‘উৎকর্ষ’ শব্দের বিপরীত শব্দ ‘অপকর্ষ’।',
        ['ব্যাকরণ', 'বিপরীত শব্দ', 'শিক্ষক নিয়োগ']
      ),
      makeQ(
        'sp_bn_tr_q2',
        'sp_bangla_exam_teacher',
        2,
        '‘সন্ধি’ ব্যাকরণের কোন অংশে আলোচিত হয়?',
        ['রূপতত্ত্ব', 'ধ্বনিতত্ত্ব', 'বাক্যতত্ত্ব', 'অর্থতত্ত্ব'],
        1,
        'পাশাপাশি দুটি ধ্বনির মিলনকে সন্ধি বলে; তাই সন্ধি ধ্বনিতত্ত্বের আলোচ্য বিষয়।',
        ['ব্যাকরণ', 'সন্ধি', 'শিক্ষক নিয়োগ']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_bangla_exam_bank',
    subjectKey: 'subj_prep_bangla',
    subType: 'exam',
    titleBn: 'ব্যাংক জবস',
    iconKey: 'bank',
    order: 1003,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_bn_bk_q1',
        'sp_bangla_exam_bank',
        1,
        'কোন বানানটি শুদ্ধ?',
        ['সমীচীন', 'সমিচীন', 'সমীচিন', 'সমিচিন'],
        0,
        'শুদ্ধ বানান ‘সমীচীন’ (উভয় ঈ-কার)।',
        ['বানান শুদ্ধি', 'ব্যাংক জবস']
      ),
      makeQ(
        'sp_bn_bk_q2',
        'sp_bangla_exam_bank',
        2,
        '‘অগ্নিবীণা’ কাব্যগ্রন্থের প্রথম কবিতা কোনটি?',
        ['বিদ্রোহী', 'প্রলয়োল্লাস', 'কামাল পাশা', 'ধূমকেতু'],
        1,
        'কাজী নজরুল ইসলামের ‘অগ্নিবীণা’ (১৯২২) কাব্যগ্রন্থের প্রথম কবিতা ‘প্রলয়োল্লাস’।',
        ['আধুনিক যুগ', 'নজরুল', 'ব্যাংক জবস']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_bangla_exam_ministry',
    subjectKey: 'subj_prep_bangla',
    subType: 'exam',
    titleBn: 'বিভিন্ন মন্ত্রণালয়',
    iconKey: 'ministry',
    order: 1004,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_bn_mn_q1',
        'sp_bangla_exam_ministry',
        1,
        '‘কবর’ নাটকটির রচয়িতা কে?',
        ['মুনীর চৌধুরী', 'জসীমউদ্দীন', 'সৈয়দ ওয়ালীউল্লাহ', 'সেলিম আল দীন'],
        0,
        'ভাষা আন্দোলনের পটভূমিতে রচিত ‘কবর’ (১৯৫৩) নাটকটির রচয়িতা মুনীর চৌধুরী।',
        ['আধুনিক যুগ', 'নাটক', 'মন্ত্রণালয়']
      ),
      makeQ(
        'sp_bn_mn_q2',
        'sp_bangla_exam_ministry',
        2,
        '‘আকাশ’ শব্দের সমার্থক শব্দ নয় কোনটি?',
        ['অম্বর', 'গগন', 'ব্যোম', 'অবনী'],
        3,
        '‘অবনী’ অর্থ পৃথিবী; অম্বর, গগন ও ব্যোম অর্থ আকাশ।',
        ['ব্যাকরণ', 'সমার্থক শব্দ', 'মন্ত্রণালয়']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_bangla_exam_edu_officer',
    subjectKey: 'subj_prep_bangla',
    subType: 'exam',
    titleBn: 'শিক্ষা অফিসার',
    iconKey: 'edu_officer',
    order: 1005,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_bn_eo_q1',
        'sp_bangla_exam_edu_officer',
        1,
        'বাংলা সাহিত্যের প্রথম সার্থক উপন্যাস কোনটি?',
        ['আলালের ঘরের দুলাল', 'দুর্গেশনন্দিনী', 'কপালকুণ্ডলা', 'বিষবৃক্ষ'],
        1,
        'বঙ্কিমচন্দ্র চট্টোপাধ্যায় রচিত ‘দুর্গেশনন্দিনী’ (১৮৬৫) বাংলা সাহিত্যের প্রথম সার্থক উপন্যাস।',
        ['আধুনিক যুগ', 'উপন্যাস', 'শিক্ষা অফিসার']
      ),
      makeQ(
        'sp_bn_eo_q2',
        'sp_bangla_exam_edu_officer',
        2,
        '‘ণ-ত্ব ও ষ-ত্ব বিধান’ বাংলা ব্যাকরণের কোন অংশে আলোচিত হয়?',
        ['রূপতত্ত্ব', 'ধ্বনিতত্ত্ব', 'অর্থতত্ত্ব', 'বাক্যতত্ত্ব'],
        1,
        'ধ্বনির লিখিত রূপ ও বর্ণবিন্যাসের নিয়ম ধ্বনিতত্ত্বের অন্তর্ভুক্ত।',
        ['ব্যাকরণ', 'শিক্ষা অফিসার']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_bangla_exam_judicial',
    subjectKey: 'subj_prep_bangla',
    subType: 'exam',
    titleBn: 'জুডিসিয়াল সার্ভিস',
    iconKey: 'judicial',
    order: 1006,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_bn_jd_q1',
        'sp_bangla_exam_judicial',
        1,
        '‘হরতাল’ কোন ভাষার শব্দ?',
        ['ফারসি', 'আরবি', 'গুজরাটি', 'পর্তুগিজ'],
        2,
        '‘হরতাল’ শব্দটি গুজরাটি ভাষা থেকে বাংলায় এসেছে।',
        ['শব্দ ভাণ্ডার', 'জুডিসিয়াল']
      ),
      makeQ(
        'sp_bn_jd_q2',
        'sp_bangla_exam_judicial',
        2,
        '‘মেঘনাদবধ কাব্য’ কতটি সর্গে বিভক্ত?',
        ['৭টি', '৯টি', '১১টি', '১২টি'],
        1,
        'মাইকেল মধুসূদন দত্তের ‘মেঘনাদবধ কাব্য’ (১৮৬১) ৯টি সর্গে বিভক্ত।',
        ['মহাকাব্য', 'জুডিসিয়াল']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_bangla_exam_admission',
    subjectKey: 'subj_prep_bangla',
    subType: 'exam',
    titleBn: 'ভর্তি পরীক্ষা',
    iconKey: 'admission',
    order: 1007,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_bn_ad_q1',
        'sp_bangla_exam_admission',
        1,
        '‘মনমাঝি’ কোন সমাসের উদাহরণ?',
        ['উপমিত কর্মধারয়', 'রূপক কর্মধারয়', 'উপমান কর্মধারয়', 'তৎপুরুষ'],
        1,
        'মন রূপ মাঝি = মনমাঝি (রূপক কর্মধারয় সমাস)।',
        ['সমাস', 'ভর্তি পরীক্ষা']
      ),
      makeQ(
        'sp_bn_ad_q2',
        'sp_bangla_exam_admission',
        2,
        'রবীন্দ্রনাথ ঠাকুরের ‘গীতাঞ্জলি’ কাব্যগ্রন্থ প্রকাশিত হয় কত সালে?',
        ['১৯১০', '১৯১২', '১৯১৩', '১৯১৪'],
        0,
        'গীতাঞ্জলি বাংলায় প্রকাশিত হয় ১৯১০ সালে; ইংরেজি অনুবাদ Song Offerings-এর জন্য ১৯১৩ সালে নোবেল পান।',
        ['রবীন্দ্রনাথ', 'ভর্তি পরীক্ষা']
      ),
    ],
  }),

  // বাংলা সাল / অধ্যায় ভিত্তিক (5 locked items)
  makeSubjectPrepRecord({
    id: 'sp_bangla_year_ancient',
    subjectKey: 'subj_prep_bangla',
    subType: 'year',
    titleBn: 'প্রাচিন যুগ-২',
    iconKey: 'books',
    order: 1501,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_bn_y1_q1',
        'sp_bangla_year_ancient',
        1,
        'চর্যাপদের আদি কবি কে?',
        ['কাহ্নপা', 'লুইপা', 'সরহপা', 'ভুসুকুপা'],
        1,
        'ড. মুহম্মদ শহীদুল্লাহ ও হরপ্রসাদ শাস্ত্রীর মতে চর্যাপদের আদি কবি লুইপা।',
        ['প্রাচীন যুগ']
      ),
      makeQ(
        'sp_bn_y1_q2',
        'sp_bangla_year_ancient',
        2,
        'চর্যাপদ কোন ছন্দে রচিত?',
        ['অক্ষরবৃত্ত', 'মাত্রাবৃত্ত', 'স্বরবৃত্ত', 'গদ্যছন্দ'],
        1,
        'চর্যাপদের পদগুলো মূলত মাত্রাবৃত্ত ছন্দে রচিত।',
        ['প্রাচীন যুগ']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_bangla_year_medieval',
    subjectKey: 'subj_prep_bangla',
    subType: 'year',
    titleBn: 'মধ্য যুগ-৩',
    iconKey: 'books',
    order: 1502,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_bn_y2_q1',
        'sp_bangla_year_medieval',
        1,
        'বাংলা সাহিত্যের মধ্যযুগের প্রথম নিদর্শন কোনটি?',
        ['শ্রীকৃষ্ণকীর্তন', 'মনসামঙ্গল', 'পদ্মাবতী', 'ইউসুফ-জোলেখা'],
        0,
        'বড়ু চণ্ডীদাস রচিত ‘শ্রীকৃষ্ণকীর্তন’ মধ্যযুগের প্রথম কাব্য।',
        ['মধ্যযুগ']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_bangla_year_modern',
    subjectKey: 'subj_prep_bangla',
    subType: 'year',
    titleBn: 'আধুনিক যুগ-১০',
    iconKey: 'books',
    order: 1503,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_bn_y3_q1',
        'sp_bangla_year_modern',
        1,
        'বাংলা গদ্যের জনক বলা হয় কাকে?',
        ['রামমোহন রায়', 'ঈশ্বরচন্দ্র বিদ্যাসাগর', 'মৃত্যুঞ্জয় বিদ্যালঙ্কার', 'বঙ্কিমচন্দ্র'],
        1,
        'বাংলা গদ্যে যতিচিহ্ন প্রবর্তন ও শৈলী গঠনের জন্য ঈশ্বরচন্দ্র বিদ্যাসাগরকে বাংলা গদ্যের জনক বলা হয়।',
        ['আধুনিক যুগ']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_bangla_year_exclusive',
    subjectKey: 'subj_prep_bangla',
    subType: 'year',
    titleBn: 'সাহিত্যের এক্সক্লুসিভ -৫',
    iconKey: 'books',
    order: 1504,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_bn_y4_q1',
        'sp_bangla_year_exclusive',
        1,
        '‘পথের পাঁচালী’ উপন্যাসের রচয়িতা কে?',
        ['মানিক বন্দ্যোপাধ্যায়', 'তারাশঙ্কর বন্দ্যোপাধ্যায়', 'বিভূতিভূষণ বন্দ্যোপাধ্যায়', 'শরৎচন্দ্র'],
        2,
        'বিভূতিভূষণ বন্দ্যোপাধ্যায় ১৯২৯ সালে ‘পথের পাঁচালী’ রচনা করেন।',
        ['সাহিত্য']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_bangla_year_grammar',
    subjectKey: 'subj_prep_bangla',
    subType: 'year',
    titleBn: 'ব্যাকরণ-১৫',
    iconKey: 'books',
    order: 1505,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_bn_y5_q1',
        'sp_bangla_year_grammar',
        1,
        '‘ক্ষ’ যুক্তবর্ণটি কোন দুটি বর্ণের সমন্বয়ে গঠিত?',
        ['ক + স', 'ক + ষ', 'খ + ষ', 'গ + ষ'],
        1,
        'যুক্তবর্ণ ‘ক্ষ’ = ক্ + ষ।',
        ['ব্যাকরণ']
      ),
    ],
  }),
];

// ============================================================================
// 2. ইংরেজি ভাষা (7 Exams + 6 Year/Chapters)
// ============================================================================
const ENGLISH_SEEDS: UniversalFormatRecord[] = [
  makeSubjectPrepRecord({
    id: 'sp_english_exam_bcs',
    subjectKey: 'subj_prep_english',
    subType: 'exam',
    titleBn: 'বিসিএস প্রিলিমিনারি',
    iconKey: 'bcs',
    order: 2001,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_en_bcs_q1',
        'sp_english_exam_bcs',
        1,
        'Who wrote the famous tragedy "Macbeth"?',
        ['Christopher Marlowe', 'William Shakespeare', 'John Milton', 'Ben Jonson'],
        1,
        '"Macbeth" is one of the four great tragedies written by William Shakespeare.',
        ['English Literature', 'BCS']
      ),
      makeQ(
        'sp_en_bcs_q2',
        'sp_english_exam_bcs',
        2,
        'Identify the correct passive form of: "Who taught you English?"',
        [
          'By whom were you taught English?',
          'By whom was you taught English?',
          'Who were you taught English by?',
          'Both A and C are acceptable, formally A',
        ],
        0,
        'Interrogative passive starting with "Who" transforms formally into "By whom + auxiliary + subject + V3".',
        ['Voice', 'Grammar', 'BCS']
      ),
      makeQ(
        'sp_en_bcs_q3',
        'sp_english_exam_bcs',
        3,
        'The idiom "A bolt from the blue" means—',
        [
          'A pleasant surprise',
          'A complete unexpected shock',
          'Heavy thunderstorm',
          'A bright sunny sky',
        ],
        1,
        '"A bolt from the blue" refers to an unexpected and unpleasant surprise or shock.',
        ['Idioms', 'BCS']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_english_exam_teacher',
    subjectKey: 'subj_prep_english',
    subType: 'exam',
    titleBn: 'শিক্ষক নিয়োগ',
    iconKey: 'teacher',
    order: 2002,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_en_tr_q1',
        'sp_english_exam_teacher',
        1,
        'Choose the correct preposition: He died ___ overeating.',
        ['of', 'from', 'by', 'with'],
        1,
        'Die of (disease/hunger), die from (overeating/overwork/injury), die for (country).',
        ['Preposition', 'শিক্ষক নিয়োগ']
      ),
      makeQ(
        'sp_en_tr_q2',
        'sp_english_exam_teacher',
        2,
        'What is the noun form of "Accept"?',
        ['Acceptable', 'Acceptance', 'Acceptably', 'Accepted'],
        1,
        '"Acceptance" is the abstract noun form of the verb "accept".',
        ['Parts of Speech', 'শিক্ষক নিয়োগ']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_english_exam_bank',
    subjectKey: 'subj_prep_english',
    subType: 'exam',
    titleBn: 'ব্যাংক জবস',
    iconKey: 'bank',
    order: 2003,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_en_bk_q1',
        'sp_english_exam_bank',
        1,
        'Choose the synonym of "Ephemeral":',
        ['Permanent', 'Transitory', 'Eternal', 'Robust'],
        1,
        '"Ephemeral" means lasting for a very short time — synonymous with "transitory".',
        ['Vocabulary', 'Bank Jobs']
      ),
      makeQ(
        'sp_en_bk_q2',
        'sp_english_exam_bank',
        2,
        'Hardly had we reached the station ___ the train left.',
        ['then', 'than', 'when', 'while'],
        2,
        'Correlative conjunction pair: "Hardly / Scarcely ... when", whereas "No sooner ... than".',
        ['Grammar', 'Bank Jobs']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_english_exam_ministry',
    subjectKey: 'subj_prep_english',
    subType: 'exam',
    titleBn: 'বিভিন্ন মন্ত্রণালয়',
    iconKey: 'ministry',
    order: 2004,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_en_mn_q1',
        'sp_english_exam_ministry',
        1,
        'Which spelling is correct?',
        ['Comittee', 'Commitee', 'Committee', 'Comitee'],
        2,
        'Correct spelling is "Committee" (double m, double t, double e).',
        ['Spelling', 'মন্ত্রণালয়']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_english_exam_edu_officer',
    subjectKey: 'subj_prep_english',
    subType: 'exam',
    titleBn: 'শিক্ষা অফিসার',
    iconKey: 'edu_officer',
    order: 2005,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_en_eo_q1',
        'sp_english_exam_edu_officer',
        1,
        'Slow and steady ___ the race.',
        ['win', 'wins', 'winning', 'have won'],
        1,
        'Compound subject expressing a single idea takes a singular verb: "wins".',
        ['Subject-Verb Agreement']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_english_exam_judicial',
    subjectKey: 'subj_prep_english',
    subType: 'exam',
    titleBn: 'জুডিসিয়াল সার্ভিস',
    iconKey: 'judicial',
    order: 2006,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_en_jd_q1',
        'sp_english_exam_judicial',
        1,
        'The phrase "bona fide" means—',
        ['In bad faith', 'In good faith', 'Temporary', 'Illegal'],
        1,
        '"Bona fide" is a Latin legal phrase meaning genuine or in good faith.',
        ['Legal Terms', 'Judicial']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_english_exam_admission',
    subjectKey: 'subj_prep_english',
    subType: 'exam',
    titleBn: 'ভর্তি পরীক্ষা',
    iconKey: 'admission',
    order: 2007,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_en_ad_q1',
        'sp_english_exam_admission',
        1,
        'If I ___ a bird, I would fly in the sky.',
        ['am', 'was', 'were', 'had been'],
        2,
        'Second conditional unreal imagination uses "were" for all subjects.',
        ['Conditional', 'Admission']
      ),
    ],
  }),

  // ইংরেজি সাল / অধ্যায় ভিত্তিক (6 locked items matching Screenshot 4)
  makeSubjectPrepRecord({
    id: 'sp_english_year_geometry2',
    subjectKey: 'subj_prep_english',
    subType: 'year',
    titleBn: 'জ্যামিতি_2',
    iconKey: 'books',
    order: 2501,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_en_y1_q1',
        'sp_english_year_geometry2',
        1,
        'A triangle with all three sides equal is called—',
        ['Isosceles', 'Scalene', 'Equilateral', 'Obtuse'],
        2,
        'An equilateral triangle has three equal sides and three 60-degree angles.',
        ['English Terms']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_english_year_words10',
    subjectKey: 'subj_prep_english',
    subType: 'year',
    titleBn: 'Words_10',
    iconKey: 'books',
    order: 2502,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_en_y2_q1',
        'sp_english_year_words10',
        1,
        'Antonym of "Benevolent" is—',
        ['Kind', 'Malevolent', 'Generous', 'Charitable'],
        1,
        'Benevolent = kind; Malevolent = wishing evil to others.',
        ['Words']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_english_year_literature15',
    subjectKey: 'subj_prep_english',
    subType: 'year',
    titleBn: 'Literature_15',
    iconKey: 'books',
    order: 2503,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_en_y3_q1',
        'sp_english_year_literature15',
        1,
        'Who is called the "Poet of Nature" in English Literature?',
        ['John Keats', 'William Wordsworth', 'P.B. Shelley', 'S.T. Coleridge'],
        1,
        'William Wordsworth is celebrated as the Poet of Nature.',
        ['Literature']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_english_year_grammar5',
    subjectKey: 'subj_prep_english',
    subType: 'year',
    titleBn: 'Grammar_5',
    iconKey: 'books',
    order: 2504,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_en_y4_q1',
        'sp_english_year_grammar5',
        1,
        'Reading books ___ a good habit.',
        ['are', 'is', 'were', 'have'],
        1,
        'A gerund phrase ("Reading books") as subject takes a singular verb.',
        ['Grammar']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_english_year_corrections5',
    subjectKey: 'subj_prep_english',
    subType: 'year',
    titleBn: 'Corrections_5',
    iconKey: 'books',
    order: 2505,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_en_y5_q1',
        'sp_english_year_corrections5',
        1,
        'Which sentence is correct?',
        [
          'He insisted me to go.',
          'He insisted on my going.',
          'He insisted that I going.',
          'He insisted for my go.',
        ],
        1,
        '"Insist" is followed by the preposition "on" + possessive/gerund.',
        ['Corrections']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_english_year_misc',
    subjectKey: 'subj_prep_english',
    subType: 'year',
    titleBn: 'Miscellaneous',
    iconKey: 'books',
    order: 2506,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_en_y6_q1',
        'sp_english_year_misc',
        1,
        'One who studies the evolution of mankind is called—',
        ['Sociologist', 'Anthropologist', 'Archaeologist', 'Biologist'],
        1,
        'An anthropologist studies human societies, cultures, and biological evolution.',
        ['One Word Substitution']
      ),
    ],
  }),
];

// ============================================================================
// 3. গাণিতিক যুক্তি (7 Exams + 6 Year/Chapters)
// ============================================================================
const MATH_SEEDS: UniversalFormatRecord[] = [
  makeSubjectPrepRecord({
    id: 'sp_math_exam_bcs',
    subjectKey: 'subj_prep_math',
    subType: 'exam',
    titleBn: 'বিসিএস প্রিলিমিনারি',
    iconKey: 'bcs',
    order: 3001,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_mt_bcs_q1',
        'sp_math_exam_bcs',
        1,
        'দুটি সংখ্যার অনুপাত ৫ : ৮ এবং উভয়ের সাথে ২ যোগ করলে অনুপাত ২ : ৩ হয়। সংখ্যা দুটি কী কী?',
        ['১০ ও ১৬', '১৫ ও ২৪', '২০ ও ৩২', '২৫ ও ৪০'],
        0,
        'ধরি সংখ্যা দুটি 5x ও 8x। শর্তমতে (5x+2)/(8x+2) = 2/3 => 15x+6 = 16x+4 => x = 2। সংখ্যা দুটি ১০ ও ১৬।',
        ['অনুপাত', 'BCS'],
        'x = (c(b₂) - ...) বা অপশন টেস্টে ১০+২=১২, ১৬+২=১৮ -> ১২:১৮ = ২:৩'
      ),
      makeQ(
        'sp_mt_bcs_q2',
        'sp_math_exam_bcs',
        2,
        'a + b = 5 এবং ab = 6 হলে, a² + b² এর মান কত?',
        ['১১', '১২', '১৩', '১৯'],
        2,
        'a² + b² = (a + b)² - 2ab = 5² - 2(6) = 25 - 12 = 13।',
        ['বীজগণিত', 'BCS']
      ),
      makeQ(
        'sp_mt_bcs_q3',
        'sp_math_exam_bcs',
        3,
        'একটি সমকোণী ত্রিভুজের অতিভুজ ১৩ সে.মি. এবং ভূমি ১২ সে.মি. হলে লম্ব কত?',
        ['৪ সে.মি.', '৫ সে.মি.', '৬ সে.মি.', '৭ সে.মি.'],
        1,
        'লম্ব = √(১৩² - ১২²) = √(১৬৯ - ১৪৪) = √২৫ = ৫ সে.মি.।',
        ['জ্যামিতি', 'পিথাগোরাস', 'BCS']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_math_exam_teacher',
    subjectKey: 'subj_prep_math',
    subType: 'exam',
    titleBn: 'শিক্ষক নিয়োগ',
    iconKey: 'teacher',
    order: 3002,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_mt_tr_q1',
        'sp_math_exam_teacher',
        1,
        'শতকরা বার্ষিক কত হার সুদে যেকোনো আসল ১০ বছরে সুদে-আসলে দ্বিগুণ হবে?',
        ['৫%', '৮%', '১০%', '১২%'],
        2,
        'সরল মুনাফায় দ্বিগুণ হলে r = ১০০ / সময় = ১০০ / ১০ = ১০%।',
        ['মুনাফা', 'শিক্ষক নিয়োগ'],
        'r = 100(n - 1) / t'
      ),
      makeQ(
        'sp_mt_tr_q2',
        'sp_math_exam_teacher',
        2,
        'পিতা ও পুত্রের বয়সের সমষ্টি ৬০ বছর। পিতার বয়স পুত্রের বয়সের ৩ গুণ হলে পুত্রের বয়স কত?',
        ['১২ বছর', '১৫ বছর', '১৮ বছর', '২০ বছর'],
        1,
        'মোট অনুপাত = ৩ + ১ = ৪ অংশ। পুত্রের বয়স = ৬০ ÷ ৪ = ১৫ বছর।',
        ['বয়স সংক্রান্ত', 'শিক্ষক নিয়োগ']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_math_exam_bank',
    subjectKey: 'subj_prep_math',
    subType: 'exam',
    titleBn: 'ব্যাংক জবস',
    iconKey: 'bank',
    order: 3003,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_mt_bk_q1',
        'sp_math_exam_bank',
        1,
        'একটি পণ্য ২০% ক্ষতিতে বিক্রি করা হলো। যদি ৬০ টাকা বেশি দামে বিক্রি করা হতো তবে ১০% লাভ হতো। ক্রয়মূল্য কত?',
        ['১৫০ টাকা', '১৮০ টাকা', '২০০ টাকা', '২৫০ টাকা'],
        2,
        'মোট পার্থক্য = ২০% + ১০% = ৩০%। ৩০% = ৬০ টাকা => ১০০% = (৬০ × ১০০) / ৩০ = ২০০ টাকা।',
        ['লাভ-ক্ষতি', 'ব্যাংক জবস']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_math_exam_ministry',
    subjectKey: 'subj_prep_math',
    subType: 'exam',
    titleBn: 'বিভিন্ন মন্ত্রণালয়',
    iconKey: 'ministry',
    order: 3004,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_mt_mn_q1',
        'sp_math_exam_ministry',
        1,
        '১ থেকে ১০০ পর্যন্ত সংখ্যাগুলোর যোগফল কত?',
        ['৪৯৫০', '৫০০০', '৫০৫০', '৫১০০'],
        2,
        'n(n+1)/2 = 100 × 101 / 2 = 5050।',
        ['ধারা', 'মন্ত্রণালয়']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_math_exam_edu_officer',
    subjectKey: 'subj_prep_math',
    subType: 'exam',
    titleBn: 'শিক্ষা অফিসার',
    iconKey: 'edu_officer',
    order: 3005,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_mt_eo_q1',
        'sp_math_exam_edu_officer',
        1,
        'বৃত্তের ব্যাস ৩ গুণ বৃদ্ধি করলে ক্ষেত্রফল কত গুণ বৃদ্ধি পাবে?',
        ['৩ গুণ', '৬ গুণ', '৯ গুণ', '১২ গুণ'],
        2,
        'ব্যাস বা ব্যাসার্ধ n গুণ হলে ক্ষেত্রফল n² = 3² = 9 গুণ হয়।',
        ['পরিমিতি', 'শিক্ষা অফিসার']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_math_exam_judicial',
    subjectKey: 'subj_prep_math',
    subType: 'exam',
    titleBn: 'জুডিসিয়াল সার্ভিস',
    iconKey: 'judicial',
    order: 3006,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_mt_jd_q1',
        'sp_math_exam_judicial',
        1,
        'log₂(32) এর মান কত?',
        ['৪', '৫', '৬', '৮'],
        1,
        '32 = 2⁵, সুতরাং log₂(2⁵) = 5।',
        ['লগারিদম', 'জুডিসিয়াল']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_math_exam_admission',
    subjectKey: 'subj_prep_math',
    subType: 'exam',
    titleBn: 'ভর্তি পরীক্ষা',
    iconKey: 'admission',
    order: 3007,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_mt_ad_q1',
        'sp_math_exam_admission',
        1,
        'যদি x - 1/x = 3 হয়, তবে x² + 1/x² এর মান কত?',
        ['৭', '৯', '১১', '১৩'],
        2,
        'x² + 1/x² = (x - 1/x)² + 2 = 3² + 2 = 11।',
        ['বীজগণিত', 'ভর্তি পরীক্ষা']
      ),
    ],
  }),

  // গাণিতিক যুক্তি সাল / অধ্যায় ভিত্তিক (6 locked items matching Screenshot 6)
  makeSubjectPrepRecord({
    id: 'sp_math_year_arithmetic',
    subjectKey: 'subj_prep_math',
    subType: 'year',
    titleBn: 'পাটিগণিত_4',
    iconKey: 'books',
    order: 3501,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_mt_y1_q1',
        'sp_math_year_arithmetic',
        1,
        'দুটি সংখ্যার ল.সা.গু. ৬০ ও গ.সা.গু. ৩। একটি সংখ্যা ১২ হলে অপর সংখ্যাটি কত?',
        ['১২', '১৫', '১৮', '২০'],
        1,
        'অপর সংখ্যা = (ল.সা.গু. × গ.সা.গু.) / প্রদত্ত সংখ্যা = (৬০ × ৩) / ১২ = ১৫।',
        ['পাটিগণিত']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_math_year_algebra',
    subjectKey: 'subj_prep_math',
    subType: 'year',
    titleBn: 'বীজগণিত_3',
    iconKey: 'books',
    order: 3502,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_mt_y2_q1',
        'sp_math_year_algebra',
        1,
        'x² - 5x + 6 = 0 সমীকরণের মূলদ্বয় কী কী?',
        ['১, ৬', '২, ৩', '-২, -৩', '২, -৩'],
        1,
        '(x - 2)(x - 3) = 0 => x = 2, 3।',
        ['বীজগণিত']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_math_year_log_series',
    subjectKey: 'subj_prep_math',
    subType: 'year',
    titleBn: 'সূচক-লগারিদম ও ধারা_3',
    iconKey: 'books',
    order: 3503,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_mt_y3_q1',
        'sp_math_year_log_series',
        1,
        '২ + ৪ + ৮ + ১৬ + ... ধারাটির ৭ম পদ কত?',
        ['৬৪', '১২৮', '২৫৬', '৩২'],
        1,
        'গুণোত্তর ধারার ৭ম পদ = ar⁶ = 2 × 2⁶ = 128।',
        ['ধারা']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_math_year_probability',
    subjectKey: 'subj_prep_math',
    subType: 'year',
    titleBn: 'সম্ভাব্যতা ও বিন্যাস-সমাবেশ_2',
    iconKey: 'books',
    order: 3504,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_mt_y4_q1',
        'sp_math_year_probability',
        1,
        'একটি নিরপেক্ষ ছক্কা নিক্ষেপে জোড় সংখ্যা আসার সম্ভাবনা কত?',
        ['১/৬', '১/৩', '১/২', '২/৩'],
        2,
        'জোড় সংখ্যা {২, ৪, ৬} মোট ৩টি। সম্ভাবনা = ৩/৬ = ১/২।',
        ['সম্ভাব্যতা']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_math_year_geometry',
    subjectKey: 'subj_prep_math',
    subType: 'year',
    titleBn: 'জ্যামিতি_2',
    iconKey: 'books',
    order: 3505,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_mt_y5_q1',
        'sp_math_year_geometry',
        1,
        'ত্রিভুজের তিন কোণের সমষ্টি কত ডিগ্রি?',
        ['৯০°', '১৮০°', '২৭০°', '৩৬০°'],
        1,
        'যেকোনো ইউক্লিডীয় ত্রিভুজের তিন অন্তঃস্থ কোণের সমষ্টি ১৮০°।',
        ['জ্যামিতি']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_math_year_trig',
    subjectKey: 'subj_prep_math',
    subType: 'year',
    titleBn: 'ত্রিকোণমিতি-পরিমিতি ও অন্যান্য_2',
    iconKey: 'books',
    order: 3506,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_mt_y6_q1',
        'sp_math_year_trig',
        1,
        'sin²θ + cos²θ এর মান কত?',
        ['০', '১', '২', '-১'],
        1,
        'মৌলিক ত্রিকোণমিতিক অভেদ অনুযায়ী sin²θ + cos²θ = 1।',
        ['ত্রিকোণমিতি']
      ),
    ],
  }),
];

// ============================================================================
// 4. বাংলাদেশ বিষয়াবলী (5 Exams + 9 Year/Chapters)
// ============================================================================
const BANGLADESH_SEEDS: UniversalFormatRecord[] = [
  makeSubjectPrepRecord({
    id: 'sp_bd_exam_bcs',
    subjectKey: 'subj_prep_bangladesh',
    subType: 'exam',
    titleBn: 'বিসিএস প্রিলিমিনারি',
    iconKey: 'bcs',
    order: 4001,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_bd_bcs_q1',
        'sp_bd_exam_bcs',
        1,
        'গণপ্রজাতন্ত্রী বাংলাদেশের সংবিধান কার্যকর হয় কোন তারিখে?',
        ['৪ নভেম্বর ১৯৭২', '১৬ ডিসেম্বর ১৯৭২', '২৬ মার্চ ১৯৭২', '১০ এপ্রিল ১৯৭১'],
        1,
        '১৯৭২ সালের ৪ নভেম্বর সংবিধান গৃহীত হয় এবং ১৬ ডিসেম্বর ১৯৭২ কার্যকর হয়।',
        ['সংবিধান', 'BCS']
      ),
      makeQ(
        'sp_bd_bcs_q2',
        'sp_bd_exam_bcs',
        2,
        'মুজিবনগর সরকারের অস্থায়ী রাষ্ট্রপতি কে ছিলেন?',
        ['বঙ্গবন্ধু শেখ মুজিবুর রহমান', 'সৈয়দ নজরুল ইসলাম', 'তাজউদ্দীন আহমদ', 'ক্যাপ্টেন এম মনসুর আলী'],
        1,
        'বঙ্গবন্ধু রাষ্ট্রপতি ছিলেন এবং তাঁর অনুপস্থিতিতে সৈয়দ নজরুল ইসলাম অস্থায়ী রাষ্ট্রপতির দায়িত্ব পালন করেন।',
        ['মুক্তিযুদ্ধ', 'BCS']
      ),
      makeQ(
        'sp_bd_bcs_q3',
        'sp_bd_exam_bcs',
        3,
        'পদ্মা সেতুর মূল দৈর্ঘ্য কত কিলোমিটার?',
        ['৫.১৫ কি.মি.', '৬.১৫ কি.মি.', '৬.৮৫ কি.মি.', '৭.১৫ কি.মি.'],
        1,
        'মূল পদ্মা বহুমুখী সেতুর দৈর্ঘ্য ৬.১৫ কিলোমিটার এবং প্রস্থ ১৮.১০ মিটার।',
        ['জাতীয় বিষয়াবলি', 'BCS']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_bd_exam_teacher',
    subjectKey: 'subj_prep_bangladesh',
    subType: 'exam',
    titleBn: 'শিক্ষক নিয়োগ',
    iconKey: 'teacher',
    order: 4002,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_bd_tr_q1',
        'sp_bd_exam_teacher',
        1,
        'বাংলাদেশের জাতীয় সংসদের মোট আসন সংখ্যা কতটি?',
        ['৩০০টি', '৩৩০টি', '৩৪৫টি', '৩৫০টি'],
        3,
        'সাধারণ আসন ৩০০টি এবং সংরক্ষিত মহিলা আসন ৫০টি — মোট ৩৫০টি আসন।',
        ['সরকার ব্যবস্থা', 'শিক্ষক নিয়োগ']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_bd_exam_bank',
    subjectKey: 'subj_prep_bangladesh',
    subType: 'exam',
    titleBn: 'ব্যাংক জবস',
    iconKey: 'bank',
    order: 4003,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_bd_bk_q1',
        'sp_bd_exam_bank',
        1,
        'বাংলাদেশ ব্যাংক প্রতিষ্ঠিত হয় কোন সালে?',
        ['১৯৭১', '১৯৭২', '১৯৭৩', '১৯৭৪'],
        0,
        'বাংলাদেশ ব্যাংক ১৬ ডিসেম্বর ১৯৭১ সালে (বাংলাদেশ ব্যাংক আদেশ ১৯৭২ অনুযায়ী কার্যকর) প্রতিষ্ঠিত হয়।',
        ['অর্থনীতি', 'ব্যাংক জবস']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_bd_exam_ministry',
    subjectKey: 'subj_prep_bangladesh',
    subType: 'exam',
    titleBn: 'বিভিন্ন মন্ত্রণালয়',
    iconKey: 'ministry',
    order: 4004,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_bd_mn_q1',
        'sp_bd_exam_ministry',
        1,
        'বাংলাদেশের বৃহত্তম স্থলবন্দর কোনটি?',
        ['হিলি', 'সোনামসজিদ', 'বেনাপোল', 'আখাউড়া'],
        2,
        'যশোর জেলার বেনাপোল বাংলাদেশের বৃহত্তম ও ব্যস্ততম স্থলবন্দর।',
        ['বাণিজ্য', 'মন্ত্রণালয়']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_bd_exam_admission',
    subjectKey: 'subj_prep_bangladesh',
    subType: 'exam',
    titleBn: 'ভর্তি পরীক্ষা',
    iconKey: 'admission',
    order: 4005,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_bd_ad_q1',
        'sp_bd_exam_admission',
        1,
        'বাংলাদেশের প্রথম ও বৃহত্তম সার কারখানা কোনটি?',
        ['যমুনা', 'আশুগঞ্জ', 'ফেঞ্চুগঞ্জ', 'ঘোড়াশাল'],
        2,
        'সিলেটের ফেঞ্চুগঞ্জ প্রাকৃতিক গ্যাস সার কারখানা দেশের প্রথম সার কারখানা।',
        ['শিল্প', 'ভর্তি পরীক্ষা']
      ),
    ],
  }),

  // বাংলাদেশ সাল / অধ্যায় ভিত্তিক (9 locked items matching Screenshot 8)
  makeSubjectPrepRecord({
    id: 'sp_bd_year_national',
    subjectKey: 'subj_prep_bangladesh',
    subType: 'year',
    titleBn: 'বাংলাদেশের জাতীয় বিষয়াবলি (৬)',
    iconKey: 'books',
    order: 4501,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_bd_y1_q1',
        'sp_bd_year_national',
        1,
        'জাতীয় স্মৃতিসৌধের স্থপতি কে?',
        ['হামিদুর রহমান', 'মইনুল হোসেন', 'নিতুন কুণ্ডু', 'শামীম শিকদার'],
        1,
        'সাভারের জাতীয় স্মৃতিসৌধের স্থপতি সৈয়দ মইনুল হোসেন।',
        ['জাতীয় বিষয়াবলি']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_bd_year_agri',
    subjectKey: 'subj_prep_bangladesh',
    subType: 'year',
    titleBn: 'বাংলাদেশের কৃষিজ সম্পদ (৩)',
    iconKey: 'books',
    order: 4502,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_bd_y2_q1',
        'sp_bd_year_agri',
        1,
        'বাংলাদেশে ‘সোনালী আঁশ’ বলা হয় কোন ফসলকে?',
        ['তুলা', 'পাট', 'রেশম', 'ইক্ষু'],
        1,
        'পাটকে বাংলাদেশের সোনালী আঁশ বলা হয়।',
        ['কৃষি']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_bd_year_population',
    subjectKey: 'subj_prep_bangladesh',
    subType: 'year',
    titleBn: 'বাংলাদেশের জনসংখ্যা(৩)',
    iconKey: 'books',
    order: 4503,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_bd_y3_q1',
        'sp_bd_year_population',
        1,
        'বাংলাদেশে সর্বশেষ ডিজিটাল জনশুমারি ও গৃহগণনা অনুষ্ঠিত হয় কত সালে?',
        ['২০১৯', '২০২১', '২০২২', '২০২৩'],
        2,
        '২০২২ সালের ১৫-২১ জুন ৬ষ্ঠ জনশুমারি ও গৃহগণনা অনুষ্ঠিত হয়।',
        ['জনসংখ্যা']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_bd_year_economy',
    subjectKey: 'subj_prep_bangladesh',
    subType: 'year',
    titleBn: 'বাংলাদেশের অর্থ নীতি (৩)',
    iconKey: 'books',
    order: 4504,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_bd_y4_q1',
        'sp_bd_year_economy',
        1,
        'বাংলাদেশের বৈদেশিক মুদ্রা অর্জনের প্রধান খাত কোনটি?',
        ['চা রপ্তানি', 'তৈরি পোশাক শিল্প', 'পাটজাত দ্রব্য', 'চামড়া শিল্প'],
        1,
        'তৈরি পোশাক (RMG) খাত বাংলাদেশের প্রধান রপ্তানি আয়ের উৎস।',
        ['অর্থনীতি']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_bd_year_industry',
    subjectKey: 'subj_prep_bangladesh',
    subType: 'year',
    titleBn: 'বাংলাদেশের শিল্প ও বাণিজ্য(৩)',
    iconKey: 'books',
    order: 4505,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_bd_y5_q1',
        'sp_bd_year_industry',
        1,
        'বাংলাদেশের প্রথম ইপিজেড (EPZ) কোথায় স্থাপিত হয়?',
        ['ঢাকা', 'চট্টগ্রাম', 'মোংলা', 'কুমিল্লা'],
        1,
        '১৯৮৩ সালে চট্টগ্রাম ইপিজেড স্থাপিত হয়।',
        ['শিল্প ও বাণিজ্য']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_bd_year_constitution',
    subjectKey: 'subj_prep_bangladesh',
    subType: 'year',
    titleBn: 'বাংলাদেশের সংবিধান (৩)',
    iconKey: 'books',
    order: 4506,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_bd_y6_q1',
        'sp_bd_year_constitution',
        1,
        'বাংলাদেশের সংবিধানের কোন অনুচ্ছেদে ‘চলাফেরার স্বাধীনতা’ বর্ণিত আছে?',
        ['৩২ অনুচ্ছেদ', '৩৬ অনুচ্ছেদ', '৩৭ অনুচ্ছেদ', '৩৯ অনুচ্ছেদ'],
        1,
        'অনুচ্ছেদ ৩৬-এ চলাফেরার স্বাধীনতা নিশ্চিত করা হয়েছে।',
        ['সংবিধান']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_bd_year_global',
    subjectKey: 'subj_prep_bangladesh',
    subType: 'year',
    titleBn: 'আন্তর্জাতিক অঙ্গনে বাংলাদেশ (৩)',
    iconKey: 'books',
    order: 4507,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_bd_y7_q1',
        'sp_bd_year_global',
        1,
        'বাংলাদেশ কত সালে জাতিসংঘের সদস্যপদ লাভ করে?',
        ['১৯৭২', '১৯৭৩', '১৯৭৪', '১৯৭৫'],
        2,
        '১৭ সেপ্টেম্বর ১৯৭৪ সালে বাংলাদেশ ১৩৬তম সদস্য হিসেবে জাতিসংঘে যোগ দেয়।',
        ['জাতিসংঘ']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_bd_year_govt',
    subjectKey: 'subj_prep_bangladesh',
    subType: 'year',
    titleBn: 'বাংলাদেশের সরকার ব্যবস্থা (৩)',
    iconKey: 'books',
    order: 4508,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_bd_y8_q1',
        'sp_bd_year_govt',
        1,
        'বাংলাদেশে প্রচলিত শাসনব্যবস্থা কোন ধরনের?',
        ['রাষ্ট্রপতি শাসিত', 'সংসদীয় গণতন্ত্র', 'যুক্তরাষ্ট্রীয়', 'রাজতান্ত্রিক'],
        1,
        'সংবিধানের দ্বাদশ সংশোধনীর মাধ্যমে বাংলাদেশে সংসদীয় গণতন্ত্র পুনঃপ্রবর্তিত হয়।',
        ['সরকার ব্যবস্থা']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_bd_year_subjects',
    subjectKey: 'subj_prep_bangladesh',
    subType: 'year',
    titleBn: 'বাংলাদেশের জাতীয় বিষয় সমূহ(৩)',
    iconKey: 'books',
    order: 4509,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_bd_y9_q1',
        'sp_bd_year_subjects',
        1,
        'বাংলাদেশের জাতীয় পাখি কোনটি?',
        ['টিয়া', 'দোয়েল', 'শালিক', 'বক'],
        1,
        'দোয়েল বাংলাদেশের জাতীয় পাখি।',
        ['জাতীয় প্রতীক']
      ),
    ],
  }),
];

// ============================================================================
// 5. আন্তর্জাতিক বিষয়াবলী (5 Exams + 7 Year/Chapters)
// ============================================================================
const INTERNATIONAL_SEEDS: UniversalFormatRecord[] = [
  makeSubjectPrepRecord({
    id: 'sp_intl_exam_bcs',
    subjectKey: 'subj_prep_international',
    subType: 'exam',
    titleBn: 'বিসিএস প্রিলিমিনারি',
    iconKey: 'bcs',
    order: 5001,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_in_bcs_q1',
        'sp_intl_exam_bcs',
        1,
        'জাতিসংঘের সদর দপ্তর কোথায় অবস্থিত?',
        ['জেনেভা', 'নিউইয়র্ক', 'ভিয়েনা', 'প্যারিস'],
        1,
        'জাতিসংঘের সদর দপ্তর যুক্তরাষ্ট্রের নিউইয়র্কে অবস্থিত।',
        ['জাতিসংঘ', 'BCS']
      ),
      makeQ(
        'sp_in_bcs_q2',
        'sp_intl_exam_bcs',
        2,
        'বিশ্ব বাণিজ্য সংস্থা (WTO) কত সালে যাত্রা শুরু করে?',
        ['১৯৯৩', '১৯৯৫', '১৯৯৭', '২০০০'],
        1,
        '১ জানুয়ারি ১৯৯৫ সালে GATT-এর উত্তরসূরি হিসেবে WTO গঠিত হয়।',
        ['অর্থনৈতিক প্রতিষ্ঠান', 'BCS']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_intl_exam_teacher',
    subjectKey: 'subj_prep_international',
    subType: 'exam',
    titleBn: 'শিক্ষক নিয়োগ',
    iconKey: 'teacher',
    order: 5002,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_in_tr_q1',
        'sp_intl_exam_teacher',
        1,
        'বিশ্বের গভীরতম হ্রদ কোনটি?',
        ['কাস্পিয়ান সাগর', 'বৈকাল হ্রদ', 'সুপিরিয়র হ্রদ', 'ভিক্টোরিয়া হ্রদ'],
        1,
        'রাশিয়ার সাইবেরিয়ায় অবস্থিত বৈকাল হ্রদ পৃথিবীর গভীরতম হ্রদ।',
        ['ভূ-রাজনীতি', 'শিক্ষক নিয়োগ']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_intl_exam_bank',
    subjectKey: 'subj_prep_international',
    subType: 'exam',
    titleBn: 'ব্যাংক জবস',
    iconKey: 'bank',
    order: 5003,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_in_bk_q1',
        'sp_intl_exam_bank',
        1,
        'আন্তর্জাতিক মুদ্রা তহবিল (IMF)-এর সদর দপ্তর কোথায়?',
        ['ওয়াশিংটন ডিসি', 'লন্ডন', 'ফ্রাঙ্কফুর্ট', 'জেনেভা'],
        0,
        'ব্রেটন উডস সম্মেলনের মাধ্যমে গঠিত IMF ও বিশ্বব্যাংকের সদর দপ্তর ওয়াশিংটন ডিসিতে।',
        ['IMF', 'ব্যাংক জবস']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_intl_exam_ministry',
    subjectKey: 'subj_prep_international',
    subType: 'exam',
    titleBn: 'বিভিন্ন মন্ত্রণালয়',
    iconKey: 'ministry',
    order: 5004,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_in_mn_q1',
        'sp_intl_exam_ministry',
        1,
        'আন্তর্জাতিক আদালতের (ICJ) সদর দপ্তর কোথায় অবস্থিত?',
        ['দ্য হেগ', 'ব্রাসেলস', 'ভিয়েনা', 'রোম'],
        0,
        'নেদারল্যান্ডসের দ্য হেগ শহরে আন্তর্জাতিক আদালতের সদর দপ্তর অবস্থিত।',
        ['আন্তর্জাতিক সংস্থা', 'মন্ত্রণালয়']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_intl_exam_admission',
    subjectKey: 'subj_prep_international',
    subType: 'exam',
    titleBn: 'ভর্তি পরীক্ষা',
    iconKey: 'admission',
    order: 5005,
    accessLevel: 'free',
    questions: [
      makeQ(
        'sp_in_ad_q1',
        'sp_intl_exam_admission',
        1,
        'প্রথম বিশ্বযুদ্ধ শুরু হয় কত সালে?',
        ['১৯১২', '১৯১৪', '১৯১৬', '১৯১৮'],
        1,
        '১৯১৪ সালের ২৮ জুলাই প্রথম বিশ্বযুদ্ধ শুরু হয়ে ১৯১৮ সালে শেষ হয়।',
        ['বৈশ্বিক ইতিহাস', 'ভর্তি পরীক্ষা']
      ),
    ],
  }),

  // আন্তর্জাতিক সাল / অধ্যায় ভিত্তিক (7 locked items matching Screenshot 10)
  makeSubjectPrepRecord({
    id: 'sp_intl_year_env_4',
    subjectKey: 'subj_prep_international',
    subType: 'year',
    titleBn: 'আন্তর্জাতিক পরিবেশগত ইস্যু ও কূটনীতি_4',
    iconKey: 'books',
    order: 5501,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_in_y1_q1',
        'sp_intl_year_env_4',
        1,
        'প্যারিস জলবায়ু চুক্তি স্বাক্ষরিত হয় কোন সালে?',
        ['২০১৩', '২০১৫', '২০১৭', '২০১৯'],
        1,
        'COP-21 সম্মেলনে ২০১৫ সালে ঐতিহাসিক প্যারিস জলবায়ু চুক্তি গৃহীত হয়।',
        ['পরিবেশ ও কূটনীতি']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_intl_year_history_4',
    subjectKey: 'subj_prep_international',
    subType: 'year',
    titleBn: 'বৈশ্বিক ইতিহাস, আঞ্চলিক ও ভূ-রাজনীতি_4',
    iconKey: 'books',
    order: 5502,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_in_y2_q1',
        'sp_intl_year_history_4',
        1,
        'ম্যাগনাকার্টা সনদ কত সালে স্বাক্ষরিত হয়?',
        ['১২১৫', '১২৫০', '১৪৯২', '১৬৮৮'],
        0,
        '১৫ জুন ১২১৫ সালে ইংল্যান্ডের রাজা জন ম্যাগনাকার্টা সনদে স্বাক্ষর করেন।',
        ['বৈশ্বিক ইতিহাস']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_intl_year_security_4',
    subjectKey: 'subj_prep_international',
    subType: 'year',
    titleBn: 'আন্তর্জাতিক নিরাপত্তা ও আন্তঃরাষ্ট্রীয় ক্ষমতা সম্পর্ক_4',
    iconKey: 'books',
    order: 5503,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_in_y3_q1',
        'sp_intl_year_security_4',
        1,
        'ন্যাটো (NATO) কত সালে প্রতিষ্ঠিত হয়?',
        ['১৯৪৫', '১৯৪৭', '১৯৪৯', '১৯৫১'],
        2,
        '৪ এপ্রিল ১৯৪৯ সালে ওয়াশিংটন ডিসিতে NATO প্রতিষ্ঠিত হয়।',
        ['নিরাপত্তা']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_intl_year_awards_2',
    subjectKey: 'subj_prep_international',
    subType: 'year',
    titleBn: 'আন্তর্জাতিক পদক, পুরস্কার, বিখ্যাত ব্যক্তি ও অন্যান্য_2',
    iconKey: 'books',
    order: 5504,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_in_y4_q1',
        'sp_intl_year_awards_2',
        1,
        'নোবেল পুরস্কার প্রবর্তন করা হয় কত সাল থেকে?',
        ['১৮৯৫', '১৯০০', '১৯০১', '১৯০৫'],
        2,
        'আলফ্রেড নোবেলের উইল অনুসারে ১৯০১ সাল থেকে নোবেল পুরস্কার দেওয়া শুরু হয়।',
        ['পুরস্কার ও ব্যক্তি']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_intl_year_orgs_4',
    subjectKey: 'subj_prep_international',
    subType: 'year',
    titleBn: 'আন্তর্জাতিক সংগঠনসমূহ ও অর্থনৈতিক প্রতিষ্ঠানাদি_4',
    iconKey: 'books',
    order: 5505,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_in_y5_q1',
        'sp_intl_year_orgs_4',
        1,
        'সার্ক (SAARC) কত সালে প্রতিষ্ঠিত হয়?',
        ['১৯৮৩', '১৯৮৫', '১৯৮৭', '১৯৮৯'],
        1,
        '৮ ডিসেম্বর ১৯৮৫ সালে ঢাকায় সার্ক প্রতিষ্ঠিত হয়।',
        ['আন্তর্জাতিক সংগঠন']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_intl_year_env_2',
    subjectKey: 'subj_prep_international',
    subType: 'year',
    titleBn: 'আন্তর্জাতিক পরিবেশগত ইস্যু ও কূটনীতি_2',
    iconKey: 'books',
    order: 5506,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_in_y6_q1',
        'sp_intl_year_env_2',
        1,
        'মন্ট্রিল প্রোটোকল কোন বিষয়ের সাথে সম্পর্কিত?',
        ['ওজোন স্তর রক্ষা', 'প্লাস্টিক বর্জন', 'অরণ্য সংরক্ষণ', 'নদী দূষণ'],
        0,
        '১৯৮৭ সালের মন্ট্রিল প্রোটোকল ওজোন স্তর ক্ষয়কারী পদার্থ নিয়ন্ত্রণে গৃহীত হয়।',
        ['পরিবেশ']
      ),
    ],
  }),
  makeSubjectPrepRecord({
    id: 'sp_intl_year_recent_4',
    subjectKey: 'subj_prep_international',
    subType: 'year',
    titleBn: 'বিশ্বের সাম্প্রতিক ও চলমান ঘটনাপ্রবাহ_4',
    iconKey: 'books',
    order: 5507,
    accessLevel: 'locked',
    questions: [
      makeQ(
        'sp_in_y7_q1',
        'sp_intl_year_recent_4',
        1,
        'আফ্রিকান ইউনিয়ন সম্প্রতি কোন জোটের স্থায়ী সদস্যপদ লাভ করেছে?',
        ['G7', 'G20', 'BRICS', 'ASEAN'],
        1,
        '২০২৩ সালের নয়াদিল্লি G20 শীর্ষ সম্মেলনে আফ্রিকান ইউনিয়ন স্থায়ী সদস্যপদ পায়।',
        ['সাম্প্রতিক বিশ্ব']
      ),
    ],
  }),
];

function makeSpecialFeatureRecord(params: {
  id: string;
  hubKey: string;
  hubTitleBn: string;
  titleBn: string;
  order: number;
}): UniversalFormatRecord {
  return {
    id: params.id,
    key: params.id,
    categoryGroup: 'recent_affairs',
    titleBn: params.titleBn,
    titleEn: params.titleBn,
    subtitleBn: params.hubTitleBn,
    subtitleEn: params.hubTitleBn,
    descriptionBn: `${params.hubTitleBn} — ${params.titleBn}`,
    iconName: 'BookOpen',
    themeColor: 'from-amber-500 to-orange-600',
    order: params.order,
    accessLevel: 'free',
    status: 'published',
    leftTabTitleBn: 'টপিক তালিকা',
    rightTabTitleBn: 'টপিক তালিকা',
    questions: [],
    exams: [],
    videos: [],
    pdfs: [],
    files: [],
    metadata: {
      subjectKey: params.hubKey,
      subjectTitleBn: params.hubTitleBn,
      subType: 'exam',
      tabType: 'left',
      iconKey: 'books',
      entryKind: 'topic',
    },
    isSystemDefault: true,
    isDeleted: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

// ============================================================================
// স্পেশাল ফিচার — সাম্প্রতিক বিষয়াবলি (৫টি), স্পেশাল টপিক্স (১২টি), সাম্প্রতিক প্রশ্নোত্তর (৩টি)
// ============================================================================
const SPECIAL_CURRENT_AFFAIRS_TOPICS = [
  'দৈনিক সাম্প্রতিক বিষয়াবলী',
  'সাম্প্রতিক আলোচিত স্পেশাল টপিক্স',
  'জাতীয় ও আন্তর্জাতিক দিবস',
  'পদক, পুরুস্কার ও সম্মাননা',
  'রিপোর্ট সমীক্ষা, সূচক ও প্রিতিবেদন',
];

const SPECIAL_TOPICS_LIST = [
  'ইংরেজি ব্যাকরণ',
  'গুরুত্বপূর্ণ সাধারণ বিজ্ঞান',
  'বাংলা ভাষা ও সাহিত্য',
  'চাকরির ইন্টারভিউ ও ভাইভা প্রস্তুতি',
  'স্মার্ট স্পোকেন ইংলিশ',
  'স্পোকেন ইংলিশ ও রাইটাং ভোকাবুলারি',
  'লিখিত পরীক্ষার স্পেশাল নোট',
  'সাধারণ জ্ঞান (বাংলাদেশ)',
  'সাধারণ জ্ঞান (আন্তর্জাতিক)',
  'কম্পিউটার ও তথ্যপ্রযুক্তি',
  'ব্যাংক জব প্রস্ততির স্পেশাল নোট',
  'গুরুত্বপূর্ণ ফোকাস রাইটিং',
];

const SPECIAL_RECENT_QA_LIST = [
  'সাম্প্রতিক প্রশ্নোত্তর',
  'সাম্প্রতিক সম্পূর্ণ প্রশ্ন',
  'সাম্প্রতিক চ্যাপটার্স',
];

export const ALL_SPECIAL_FEATURE_SEEDS: UniversalFormatRecord[] = [
  ...SPECIAL_CURRENT_AFFAIRS_TOPICS.map((titleBn, idx) =>
    makeSpecialFeatureRecord({
      id: `sf_current_${idx + 1}`,
      hubKey: 'f5_current_affairs',
      hubTitleBn: 'সাম্প্রতিক বিষয়াবলি',
      titleBn,
      order: 8001 + idx,
    })
  ),
  ...SPECIAL_TOPICS_LIST.map((titleBn, idx) =>
    makeSpecialFeatureRecord({
      id: `sf_special_${idx + 1}`,
      hubKey: 'f5_special_topics',
      hubTitleBn: 'স্পেশাল টপিক্স',
      titleBn,
      order: 8101 + idx,
    })
  ),
  ...SPECIAL_RECENT_QA_LIST.map((titleBn, idx) =>
    makeSpecialFeatureRecord({
      id: `sf_qa_${idx + 1}`,
      hubKey: 'f5_recent_qa',
      hubTitleBn: 'সাম্প্রতিক প্রশ্নোত্তর',
      titleBn,
      order: 8201 + idx,
    })
  ),
];

const STANDARD_EXAM_CARDS: {
  slug: string;
  titleBn: string;
  iconKey: SubjectPrepIconKey;
}[] = [
  { slug: 'bcs', titleBn: 'বিসিএস প্রিলিমিনারি', iconKey: 'bcs' },
  { slug: 'teacher', titleBn: 'শিক্ষক নিয়োগ', iconKey: 'teacher' },
  { slug: 'bank', titleBn: 'ব্যাংক জবস', iconKey: 'bank' },
  { slug: 'ministry', titleBn: 'বিভিন্ন মন্ত্রণালয়', iconKey: 'ministry' },
  { slug: 'edu_officer', titleBn: 'শিক্ষা অফিসার', iconKey: 'edu_officer' },
  { slug: 'judicial', titleBn: 'জুডিসিয়াল সার্ভিস', iconKey: 'judicial' },
  { slug: 'admission', titleBn: 'ভর্তি পরীক্ষা', iconKey: 'admission' },
];

function makeExamCardsForSubject(
  subjectKey: TargetSubjectPrepKey,
  prefix: string,
  orderBase: number
): UniversalFormatRecord[] {
  return STANDARD_EXAM_CARDS.map((card, idx) =>
    makeSubjectPrepRecord({
      id: `${prefix}exam_${card.slug}`,
      subjectKey,
      subType: 'exam',
      titleBn: card.titleBn,
      iconKey: card.iconKey,
      order: orderBase + idx + 1,
      accessLevel: 'free',
      questions: [],
    })
  );
}

function makeYearChapterCardsForSubject(
  subjectKey: TargetSubjectPrepKey,
  prefix: string,
  orderBase: number,
  titles: string[]
): UniversalFormatRecord[] {
  return titles.map((titleBn, idx) =>
    makeSubjectPrepRecord({
      id: `${prefix}year_${idx + 1}`,
      subjectKey,
      subType: 'year',
      titleBn,
      iconKey: 'books',
      order: orderBase + idx + 1,
      accessLevel: 'free',
      questions: [],
    })
  );
}

// ============================================================================
// 6. সাধারণ বিজ্ঞান (7 Exams + 6 Chapters)
// ============================================================================
const SCIENCE_SEEDS: UniversalFormatRecord[] = [
  ...makeExamCardsForSubject('subj_prep_science', 'sp_science_', 6000),
  ...makeYearChapterCardsForSubject('subj_prep_science', 'sp_science_', 6500, [
    'ভৌত বিজ্ঞান_৩',
    'জীব বিজ্ঞান_৩',
    'আধুনিক বিজ্ঞান_৩',
    'রসায়ন বিজ্ঞান_২',
    'আমাদের জীবনে বিজ্ঞান_২',
    'তথ্য, যোগাযোগ ও ইলেকট্রনিক্স প্রযুক্তি_২',
  ]),
];

// ============================================================================
// 7. কম্পিউটার ও তথ্য প্রযুক্তি (7 Exams + 9 Chapters)
// ============================================================================
const ICT_SEEDS: UniversalFormatRecord[] = [
  ...makeExamCardsForSubject('subj_prep_ict', 'sp_ict_', 7000),
  ...makeYearChapterCardsForSubject('subj_prep_ict', 'sp_ict_', 7500, [
    'পাটিগণিত_4',
    'Miscellaneous',
    'কম্পিউটারের ইতিহাস ও প্রকারভেদ',
    'সোশ্যাল নেটওয়ার্কিং',
    'সংখ্যা পদ্ধতি ও প্রোগ্রামিং',
    'কম্পিউটারের অঙ্গসংগঠন',
    'অফিস ও গ্রাফিক্স',
    'তথ্য ও যোগাযোগ প্রযুক্তি ও বাংলাদেশ',
    'দৈনন্দিন জীবনে কম্পিউটার ও তথ্যপ্রযুক্তি',
  ]),
];

// ============================================================================
// 8. নৈতিকতা-মূল্যবোধ (7 Exams + 4 Chapters)
// ============================================================================
const ETHICS_SEEDS: UniversalFormatRecord[] = [
  ...makeExamCardsForSubject('subj_prep_ethics', 'sp_ethics_', 9000),
  ...makeYearChapterCardsForSubject('subj_prep_ethics', 'sp_ethics_', 9500, [
    'নৈতিকতা',
    'সুশাসন',
    'মুল্যবোধ',
    'মৌলিকতা',
  ]),
];

// ============================================================================
// 9. ভূগোল ও পরিবেশ (7 Exams + 6 Chapters)
// ============================================================================
const GEOGRAPHY_SEEDS: UniversalFormatRecord[] = [
  ...makeExamCardsForSubject('subj_prep_geography', 'sp_geo_', 10000),
  ...makeYearChapterCardsForSubject('subj_prep_geography', 'sp_geo_', 10500, [
    'বাংলাদেশ ও অঞ্চলভিত্তিক ভৌগোলিক অবস্থান_২',
    'ভৌত পরিবেশ (ভূ-প্রাকৃতিক)_০২',
    'বাংলাদেশ ও বৈশ্বিক পরিবেশ পরিবর্তন_২',
    'পরিবেশ প্রকৃতি ও সম্পদ_২',
    'প্রাকৃতিক দুর্যোগ ও ব্যবস্থাপনা_০২',
    'বাংলাদেশের পরিবেশ _০২',
  ]),
];

// ============================================================================
// 10. সাধারণ জ্ঞান (7 Exams)
// ============================================================================
const GK_SEEDS: UniversalFormatRecord[] = [
  ...makeExamCardsForSubject('subj_prep_gk', 'sp_gk_', 11000),
];

// ============================================================================
// 11. মানসিক দক্ষতা (7 Exams)
// ============================================================================
const MENTAL_SEEDS: UniversalFormatRecord[] = [
  ...makeExamCardsForSubject('subj_prep_mental', 'sp_mental_', 12000),
];

// ============================================================================
// 12. আইন-কানুন (7 Exams)
// ============================================================================
const LAW_SEEDS: UniversalFormatRecord[] = [
  ...makeExamCardsForSubject('subj_prep_law', 'sp_law_', 13000),
];

export const ALL_SUBJECT_PREP_FIVE_SEEDS: UniversalFormatRecord[] = [
  ...BANGLA_SEEDS,
  ...ENGLISH_SEEDS,
  ...MATH_SEEDS,
  ...BANGLADESH_SEEDS,
  ...INTERNATIONAL_SEEDS,
  ...SCIENCE_SEEDS,
  ...ICT_SEEDS,
  ...ETHICS_SEEDS,
  ...GEOGRAPHY_SEEDS,
  ...GK_SEEDS,
  ...MENTAL_SEEDS,
  ...LAW_SEEDS,
  ...ALL_SPECIAL_FEATURE_SEEDS,
];
