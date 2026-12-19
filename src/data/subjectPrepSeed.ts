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
  | 'books'
  | 'english'
  | 'science'
  | 'bangla'
  | 'math'
  | 'interview'
  | 'ict'
  | 'bangladesh'
  | 'international'
  | 'geography'
  | 'ethics'
  | 'mental'
  | 'gk'
  | 'economy'
  | 'health'
  | 'agriculture'
  | 'history'
  | 'calendar'
  | 'quiz'
  | 'writing';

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
  subtitleBn?: string;
  studyNotesBn?: string[];
  questions?: FormatQuestionItem[];
  order: number;
}): UniversalFormatRecord {
  return {
    id: params.id,
    key: params.id,
    categoryGroup: 'recent_affairs',
    titleBn: params.titleBn,
    titleEn: params.titleBn,
    subtitleBn: params.subtitleBn || params.hubTitleBn,
    subtitleEn: params.hubTitleBn,
    descriptionBn: `${params.hubTitleBn} — ${params.titleBn}`,
    iconName: 'BookOpen',
    themeColor: 'from-amber-500 to-orange-600',
    order: params.order,
    accessLevel: 'free',
    status: 'published',
    leftTabTitleBn: 'টপিক তালিকা',
    rightTabTitleBn: 'টপিক তালিকা',
    questions: params.questions || [],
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
      studyNotesBn: params.studyNotesBn || [],
    },
    isSystemDefault: true,
    isDeleted: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

// ============================================================================
// স্পেশাল ফিচার — ৪টি অংশ (সাম্প্রতিক বিষয়াবলি, স্পেশাল টপিক্স, সাম্প্রতিক প্রশ্নোত্তর, অধ্যায় ভিত্তিক টপিক্স)
// ============================================================================
const SPECIAL_CURRENT_AFFAIRS_TOPICS: {
  titleBn: string;
  subtitleBn: string;
  studyNotesBn: string[];
  questions: FormatQuestionItem[];
}[] = [
  {
    titleBn: 'দৈনিক সাম্প্রতিক বিষয়াবলী',
    subtitleBn: 'জাতীয় উন্নয়ন, অর্থনীতি ও গুরুত্বপূর্ণ চুক্তি',
    studyNotesBn: [
      'বাংলাদেশ ২০২৬ সালে স্বল্পোন্নত দেশ (LDC) থেকে উন্নয়নশীল দেশে উত্তরণের চূড়ান্ত ধাপে রয়েছে।',
      'হযরত শাহজালাল আন্তর্জাতিক বিমানবন্দরের ৩য় টার্মিনাল ও মেট্রোরেল (MRT Line-6) জাতীয় যোগাযোগের অন্যতম মাইলফলক।',
      'বৈদেশিক মুদ্রার রিজার্ভ ও রেমিট্যান্স প্রবাহ বাংলাদেশের সামষ্টিক অর্থনীতির প্রধান চালিকাশক্তি।',
    ],
    questions: [
      makeQ(
        'sf_cur1_q1',
        'sf_current_1',
        1,
        'বাংলাদেশ আনুষ্ঠানিকভাবে স্বল্পোন্নত দেশ (LDC) থেকে কত সালে উত্তরণ ঘটতে যাচ্ছে?',
        ['২০২৫ সালে', '২০২৬ সালে', '২০২৮ সালে', '২০৩০ সালে'],
        1,
        'জাতিসংঘের সাধারণ পরিষদের প্রস্তাব অনুযায়ী বাংলাদেশ ২০২৬ সালের ২৪ নভেম্বর LDC থেকে উত্তরণ করবে।',
        ['সাম্প্রতিক বাংলাদেশ']
      ),
      makeQ(
        'sf_cur1_q2',
        'sf_current_1',
        2,
        'ঢাকা মেট্রোরেল (MRT Line-6) প্রথম কোন রুট দিয়ে বাণিজ্যিকভাবে যাত্রা শুরু করে?',
        ['মতিঝিল থেকে কমলাপুর', 'উত্তরা উত্তর থেকে আগারগাঁও', 'ফার্মগেট থেকে মতিঝিল', 'মিরপুর থেকে শাহবাগ'],
        1,
        '২৮ ডিসেম্বর ২০২২ তারিখে উত্তরা উত্তর থেকে আগারগাঁও পর্যন্ত মেট্রোরেল বাণিজ্যিক যাত্রা শুরু করে।',
        ['জাতীয় মেগা প্রকল্প']
      ),
      makeQ(
        'sf_cur1_q3',
        'sf_current_1',
        3,
        'বাংলাদেশের প্রথম গভীর সমুদ্রবন্দর কোথায় নির্মিত হচ্ছে?',
        ['পায়রা, পটুয়াখালী', 'মাতারবাড়ী, কক্সবাজার', 'মোংলা, বাগেরহাট', 'সোনাদিয়া, কক্সবাজার'],
        1,
        'কক্সবাজারের মহেশখালী উপজেলার মাতারবাড়ীতে বাংলাদেশের প্রথম গভীর সমুদ্রবন্দর নির্মিত হচ্ছে।',
        ['অবকাঠামো']
      ),
    ],
  },
  {
    titleBn: 'সাম্প্রতিক আলোচিত স্পেশাল টপিক্স',
    subtitleBn: 'বৈশ্বিক সম্মেলন, ব্রিকস ও জলবায়ু কূটনীতি',
    studyNotesBn: [
      'জাতিসংঘ জলবায়ু সম্মেলন (COP) প্রতিবছর বৈশ্বিক কার্বন নিঃসরণ হ্রাস ও লস অ্যান্ড ড্যামেজ তহবিল নিয়ে কাজ করে।',
      'BRICS জোট সম্প্রতি মিশর, ইথিওপিয়া, ইরান, সংযুক্ত আরব আমিরাত ও ইন্দোনেশিয়াকে যুক্ত করে সম্প্রসারিত হয়েছে।',
      'বাংলাদেশ ২০২৪ সালের সেপ্টেম্বর থেকে জাতিসংঘের বিভিন্ন উন্নয়ন ফোরামে সক্রিয় ভূমিকা পালন করছে।',
    ],
    questions: [
      makeQ(
        'sf_cur2_q1',
        'sf_current_2',
        1,
        'জাতিসংঘ জলবায়ু পরিবর্তন সম্মেলন COP-29 কোথায় অনুষ্ঠিত হয়েছিল?',
        ['দুবাই, আমিরাত', 'বাকু, আজারবাইজান', 'শার্ম আল শেইখ, মিশর', 'বেলেম, ব্রাজিল'],
        1,
        '২০২৪ সালের নভেম্বরে আজারবাইজানের রাজধানী বাকুতে COP-29 অনুষ্ঠিত হয়।',
        ['পরিবেশ ও জলবায়ু']
      ),
      makeQ(
        'sf_cur2_q2',
        'sf_current_2',
        2,
        '২০২৫ সালের শুরুতে কোন দক্ষিণ-পূর্ব এশীয় দেশ BRICS-এর পূর্ণ সদস্যপদ লাভ করে?',
        ['ভিয়েতনাম', 'মালয়েশিয়া', 'ইন্দোনেশিয়া', 'থাইল্যান্ড'],
        2,
        'জানুয়ারি ২০২৫-এ ইন্দোনেশিয়া আনুষ্ঠানিকভাবে BRICS-এর পূর্ণ সদস্য হিসেবে যুক্ত হয়।',
        ['আন্তর্জাতিক জোট']
      ),
      makeQ(
        'sf_cur2_q3',
        'sf_current_2',
        3,
        'COP-30 জলবায়ু সম্মেলন কোন শহরে অনুষ্ঠিত হওয়ার কথা নির্ধারিত হয়েছে?',
        ['বেলেম, ব্রাজিল', 'টোকিও, জাপান', 'প্যারিস, ফ্রান্স', 'নাইরোবি, কেনিয়া'],
        0,
        'ব্রাজিলের আমাজন অঞ্চলের বেলেম শহরে COP-30 আয়োজনের সিদ্ধান্ত গৃহীত হয়েছে।',
        ['জলবায়ু কূটনীতি']
      ),
    ],
  },
  {
    titleBn: 'জাতীয় ও আন্তর্জাতিক দিবস',
    subtitleBn: 'পরীক্ষায় সর্বাধিক আসা তারিখ ও প্রতিপাদ্য',
    studyNotesBn: [
      '২১ ফেব্রুয়ারি — আন্তর্জাতিক মাতৃভাষা দিবস (UNESCO ঘোষণা: ১৭ নভেম্বর ১৯৯৯; প্রথম পালিত: ২০০০)।',
      '৭ এপ্রিল — বিশ্ব স্বাস্থ্য দিবস (WHO প্রতিষ্ঠা দিবস ১৯৪৮)।',
      '৫ জুন — বিশ্ব পরিবেশ দিবস; ১০ ডিসেম্বর — বিশ্ব মানবাধিকার দিবস (১৯৪৮)।',
    ],
    questions: [
      makeQ(
        'sf_cur3_q1',
        'sf_current_3',
        1,
        'জাতিসংঘের শিক্ষা ও সংস্কৃতি সংস্থা UNESCO কবে ২১ ফেব্রুয়ারিকে আন্তর্জাতিক মাতৃভাষা দিবস ঘোষণা করে?',
        ['২১ ফেব্রুয়ারি ১৯৯৯', '১৭ নভেম্বর ১৯৯৯', '২১ ফেব্রুয়ারি ২০০০', '১৬ ডিসেম্বর ১৯৯৮'],
        1,
        '১৭ নভেম্বর ১৯৯৯ প্যারিসে ইউনেস্কোর ৩০তম সাধারণ অধিবেশনে ২১ ফেব্রুয়ারিকে আন্তর্জাতিক মাতৃভাষা দিবস ঘোষণা করা হয়।',
        ['দিবস']
      ),
      makeQ(
        'sf_cur3_q2',
        'sf_current_3',
        2,
        'বিশ্ব পরিবেশ দিবস প্রতিবছর কোন তারিখে পালিত হয়?',
        ['২২ এপ্রিল', '৫ জুন', '১৬ সেপ্টেম্বর', '১১ জুলাই'],
        1,
        '১৯৭২ সালের স্টকহোম সম্মেলনের স্মরণে ১৯৭৪ সাল থেকে প্রতিবছর ৫ জুন বিশ্ব পরিবেশ দিবস পালিত হয়।',
        ['আন্তর্জাতিক দিবস']
      ),
      makeQ(
        'sf_cur3_q3',
        'sf_current_3',
        3,
        'আন্তর্জাতিক মানবাধিকার দিবস কবে পালিত হয়?',
        ['২৪ অক্টোবর', '১ মে', '১০ ডিসেম্বর', '৮ মার্চ'],
        2,
        '১৯৪৮ সালের ১০ ডিসেম্বর জাতিসংঘ সাধারণ পরিষদে সর্বজনীন মানবাধিকার ঘোষণাপত্র গৃহীত হওয়ায় দিনটি পালিত হয়।',
        ['মানবাধিকার']
      ),
    ],
  },
  {
    titleBn: 'পদক, পুরস্কার ও সম্মাননা',
    subtitleBn: 'নোবেল, একুশে পদক, স্বাধীনতা পুরস্কার ও বুকার',
    studyNotesBn: [
      '২০২৪ সালে সাহিত্যে নোবেল পুরস্কার লাভ করেন দক্ষিণ কোরিয়ার লেখিকা হান কাং (Han Kang)।',
      '২০২৪ সালে শান্তিতে নোবেল পুরস্কার পায় জাপানের পারমাণবিক অস্ত্রবিরোধী সংগঠন নিহন হিদানকিও (Nihon Hidankyo)।',
      'বাংলাদেশের সর্বোচ্চ রাষ্ট্রীয় বেসামরিক সম্মাননা হলো স্বাধীনতা পুরস্কার (১৯৭৭ সাল থেকে প্রবর্তিত)।',
    ],
    questions: [
      makeQ(
        'sf_cur4_q1',
        'sf_current_4',
        1,
        '২০২৪ সালে সাহিত্যে নোবেল পুরস্কার লাভ করেন কে?',
        ['ইয়ন ফসে', 'হান কাং', 'অ্যানি আর্নো', 'আবদুলরাজাক গুরনাহ'],
        1,
        'দক্ষিণ কোরিয়ার কথাসাহিত্যিক হান কাং (The Vegetarian খ্যাত) ২০২৪ সালে সাহিত্যে নোবেল পুরস্কার লাভ করেন।',
        ['নোবেল ২০২৪']
      ),
      makeQ(
        'sf_cur4_q2',
        'sf_current_4',
        2,
        '২০২৪ সালে শান্তিতে নোবেল পুরস্কার অর্জন করে কোন প্রতিষ্ঠান?',
        ['রেড ক্রস', 'নিহন হিদানকিও', 'অ্যামনেস্টি ইন্টারন্যাশনাল', 'ডক্টরস উইদাউট বর্ডার্স'],
        1,
        'হিরোশিমা ও নাগাসাকি পারমাণবিক বোমা হামলা থেকে বেঁচে যাওয়া মানুষদের সংগঠন নিহন হিদানকিও ২০২৪ সালের শান্তি নোবেল পায়।',
        ['নোবেল শান্তি']
      ),
      makeQ(
        'sf_cur4_q3',
        'sf_current_4',
        3,
        'বাংলাদেশের সর্বোচ্চ বেসামরিক জাতীয় পুরস্কার কোনটি?',
        ['একুশে পদক', 'বাংলা একাডেমি পুরস্কার', 'স্বাধীনতা পুরস্কার', 'শিশু একাডেমি পুরস্কার'],
        2,
        '১৯৭৭ সাল থেকে প্রবর্তিত "স্বাধীনতা পুরস্কার" বাংলাদেশের সর্বোচ্চ রাষ্ট্রীয় বেসামরিক সম্মাননা।',
        ['জাতীয় পুরস্কার']
      ),
    ],
  },
  {
    titleBn: 'রিপোর্ট, সমীক্ষা, সূচক ও প্রতিবেদন',
    subtitleBn: 'HDI, বৈশ্বিক শান্তি সূচক, দুর্নীতি ও অর্থনৈতিক সমীক্ষা',
    studyNotesBn: [
      'মানব উন্নয়ন সূচক (HDI) প্রকাশ করে জাতিসংঘ উন্নয়ন কর্মসূচি (UNDP) — ৩টি সূচক: আয়ুষ্কাল, শিক্ষা ও মাথাপিছু আয়।',
      'Global Peace Index (বৈশ্বিক শান্তি সূচক) প্রকাশ করে Institute for Economics and Peace (IEP)।',
      'দুর্নীতি ধারণা সূচক (CPI) প্রকাশ করে বার্লিনভিত্তিক সংস্থা Transparency International (TI)।',
    ],
    questions: [
      makeQ(
        'sf_cur5_q1',
        'sf_current_5',
        1,
        'মানব উন্নয়ন সূচক (Human Development Index - HDI) প্রতিবছর কোন সংস্থা প্রকাশ করে?',
        ['বিশ্বব্যাংক', 'UNDP', 'IMF', 'UNESCO'],
        1,
        'জাতিসংঘ উন্নয়ন কর্মসূচি (UNDP) ১৯৯০ সাল থেকে মানব উন্নয়ন প্রতিবেদন ও HDI প্রকাশ করে আসছে।',
        ['আন্তর্জাতিক সূচক']
      ),
      makeQ(
        'sf_cur5_q2',
        'sf_current_5',
        2,
        'দুর্নীতি ধারণা সূচক (Corruption Perceptions Index - CPI) কোন সংস্থা প্রকাশ করে?',
        ['WEF', 'Transparency International', 'Amnesty International', 'Freedom House'],
        1,
        'জার্মানির বার্লিনভিত্তিক সংস্থা Transparency International (TI) প্রতিবছর CPI প্রতিবেদন প্রকাশ করে।',
        ['সূচক ও সংস্থা']
      ),
      makeQ(
        'sf_cur5_q3',
        'sf_current_5',
        3,
        'Global Hunger Index (বিশ্ব ক্ষুধা সূচক) ২০২৪-এ বাংলাদেশের অবস্থান ও প্রধান সূচক নির্ণায়ক সংস্থা কোনটি?',
        ['FAO ও WFP', 'Concern Worldwide ও Welthungerhilfe', 'UNICEF ও WHO', 'IMF ও ADB'],
        1,
        'আইরিশ সংস্থা Concern Worldwide এবং জার্মান সংস্থা Welthungerhilfe যৌথভাবে Global Hunger Index প্রকাশ করে।',
        ['বৈশ্বিক প্রতিবেদন']
      ),
    ],
  },
];

const SPECIAL_TOPICS_LIST: {
  titleBn: string;
  subtitleBn: string;
  studyNotesBn: string[];
  questions: FormatQuestionItem[];
}[] = [
  {
    titleBn: 'ইংরেজি ব্যাকরণ',
    subtitleBn: 'Conditional, Subjunctive, Inversion ও Preposition',
    studyNotesBn: [
      '2nd Conditional: If + Past Indefinite, Sub + would/could/might + V1 (যেমন: If I were a bird, I would fly).',
      '3rd Conditional: If + Past Perfect, Sub + would have + V3.',
      'Inversion Rule: Hardly had + Sub + V3 ... when + Past Indefinite; No sooner had ... than.',
    ],
    questions: [
      makeQ(
        'sf_sp1_q1',
        'sf_special_1',
        1,
        'If he had studied harder, he ____ the BCS examination.',
        ['will pass', 'would pass', 'would have passed', 'passed'],
        2,
        '3rd Conditional-এর নিয়ম অনুযায়ী If-clause Past Perfect হলে main clause-এ would have + V3 ব্যবহৃত হয়।',
        ['Grammar']
      ),
      makeQ(
        'sf_sp1_q2',
        'sf_special_1',
        2,
        'Scarcely had the train left the station ____ we arrived.',
        ['than', 'when', 'while', 'then'],
        1,
        'Hardly বা Scarcely যুক্ত বাক্যে সংযোগকারী শব্দ হিসেবে সর্বদা "when" বা "before" বসে; "No sooner"-এর সাথে "than" বসে।',
        ['Inversion']
      ),
    ],
  },
  {
    titleBn: 'গুরুত্বপূর্ণ সাধারণ বিজ্ঞান',
    subtitleBn: 'ভিটামিন, রোগ, আলো, শব্দ ও মৌলিক সূত্র',
    studyNotesBn: [
      'পানিতে দ্রবণীয় ভিটামিন: ভিটামিন B কমপ্লেক্স ও C; চর্বিতে দ্রবণীয়: A, D, E, K.',
      'মানবদেহের সবচেয়ে বড় গ্রন্থি যকৃত (Liver) এবং সবচেয়ে বড় অঙ্গ ত্বক (Skin)।',
      'শব্দের বেগ কঠিন মাধ্যমে সর্বাধিক এবং শূন্য মাধ্যমে শূন্য (শব্দ সঞ্চালনের জন্য মাধ্যম প্রয়োজন)।',
    ],
    questions: [
      makeQ(
        'sf_sp2_q1',
        'sf_special_2',
        1,
        'নিচের কোন ভিটামিনগুলো পানিতে দ্রবণীয়?',
        ['ভিটামিন A ও D', 'ভিটামিন B ও C', 'ভিটামিন E ও K', 'ভিটামিন A ও K'],
        1,
        'ভিটামিন B-কমপ্লেক্স এবং C পানিতে দ্রবণীয়; বাকি A, D, E, K চর্বিতে দ্রবণীয়।',
        ['জীববিজ্ঞান']
      ),
      makeQ(
        'sf_sp2_q2',
        'sf_special_2',
        2,
        'নিচের কোন মাধ্যমে শব্দের বেগ সবচেয়ে বেশি?',
        ['বায়ু', 'পানি', 'ইস্পাত (কঠিন)', 'শূন্য মাধ্যম'],
        2,
        'মাধ্যমের ঘনত্ব ও স্থিতিস্থাপকতা বেশি হওয়ায় কঠিন পদার্থে (যেমন ইস্পাত) শব্দের বেগ সবচেয়ে বেশি।',
        ['ভৌত বিজ্ঞান']
      ),
    ],
  },
  {
    titleBn: 'বাংলা ভাষা ও সাহিত্য',
    subtitleBn: 'চর্যাপদ, মধ্যযুগ, সন্ধি, সমাস ও রবীন্দ্র-নজরুল',
    studyNotesBn: [
      'বাংলা সাহিত্যের প্রাচীনতম নিদর্শন "চর্যাপদ" (আবিষ্কার ১৯০৭, প্রকাশ ১৯১৬ — হরপ্রসাদ শাস্ত্রী)।',
      'বাংলা ভাষার প্রথম প্রামাণ্য ব্যাকরণ লেখেন মনোএল দা আসসুম্পসাঁউ (১৭৪৩, পর্তুগিজ ভাষায়)।',
      'বাংলা ভাষায় প্রথম বাংলা হরফে রচিত ব্যাকরণ "গৌড়ীয় ব্যাকরণ" — রাজা রামমোহন রায়।',
    ],
    questions: [
      makeQ(
        'sf_sp3_q1',
        'sf_special_3',
        1,
        'বাংলা সাহিত্যের প্রাচীনতম নিদর্শন "চর্যাপদ" কত সালে আবিষ্কৃত হয়?',
        ['১৯০৫ সালে', '১৯০৭ সালে', '১৯১৬ সালে', '১৯২১ সালে'],
        1,
        'মহামহোপাধ্যায় হরপ্রসাদ শাস্ত্রী ১৯০৭ সালে নেপালের রাজদরবার গ্রন্থাগার থেকে চর্যাপদ আবিষ্কার করেন এবং ১৯১৬ সালে প্রকাশ করেন।',
        ['প্রাচীন যুগ']
      ),
      makeQ(
        'sf_sp3_q2',
        'sf_special_3',
        2,
        '"সন্ধি" বাংলা ব্যাকরণের কোন অংশে আলোচিত হয়?',
        ['শব্দতত্ত্ব', 'ধ্বনিতত্ত্ব', 'বাক্যতত্ত্ব', 'অর্থতত্ত্ব'],
        1,
        'পাশাপাশি দুটি ধ্বনির মিলনকে সন্ধি বলে; তাই এটি ধ্বনিতত্ত্বের আলোচ্য বিষয়।',
        ['বাংলা ব্যাকরণ']
      ),
    ],
  },
  {
    titleBn: 'চাকরির ইন্টারভিউ ও ভাইভা প্রস্তুতি',
    subtitleBn: 'নিজ পরিচিতি, আচরণবিধি ও ডিপার্টমেন্টাল প্রশ্ন',
    studyNotesBn: [
      'ভাইভা বোর্ডে প্রবেশের আগে দরজায় অনুমতি নিন, সালাম দিয়ে বসার অনুমতি না পাওয়া পর্যন্ত দাঁড়িয়ে থাকুন।',
      '"Tell us about yourself" প্রশ্নের উত্তর ১–১.৫ মিনিটের মধ্যে নাম, জেলা, শিক্ষাগত যোগ্যতা ও দক্ষতায় সীমাবদ্ধ রাখুন।',
      'নিজ জেলার বিখ্যাত ব্যক্তিত্ব, মুক্তিযুদ্ধে অবদান ও বর্তমান সাম্প্রতিক বিষয়ে পরিষ্কার ধারণা রাখুন।',
    ],
    questions: [
      makeQ(
        'sf_sp4_q1',
        'sf_special_4',
        1,
        'চাকরির ভাইভা বোর্ডে কোনো প্রশ্নের উত্তর জানা না থাকলে সবচেয়ে পেশাদার আচরণ কোনটি?',
        ['অনুমান করে ভুল উত্তর বলা', 'নীরব থেকে তাকিয়ে থাকা', 'বিনয়ের সাথে "স্যার, বিষয়টি এই মুহূর্তে মনে পড়ছে না" বলা', 'প্রশ্ন এড়িয়ে অন্য কথা বলা'],
        2,
        'ভাইভা বোর্ডে সততা ও আত্মবিশ্বাসের সাথে "দুঃখিত স্যার, এই মুহূর্তে বিষয়টি জানা নেই/মনে পড়ছে না" বলাই উত্তম পেশাদার শিষ্টাচার।',
        ['ভাইভা টিপস']
      ),
      makeQ(
        'sf_sp4_q2',
        'sf_special_4',
        2,
        'বিসিএস ও অন্যান্য প্রথম শ্রেণির ভাইভায় নিজের জেলা সম্পর্কে কোন তথ্যটি সবচেয়ে বেশি গুরুত্ব পায়?',
        ['জেলার জনপ্রিয় খাবার', 'মুক্তিযুদ্ধে জেলার সেক্টর, কীর্তিমান ব্যক্তিত্ব ও অর্থনৈতিক অবদান', 'শুধু আয়তন', 'টেলিফোন কোড'],
        1,
        'মুক্তিযুদ্ধে নিজ জেলার সেক্টর নম্বর, বিখ্যাত মনীষী, ঐতিহাসিক স্থান ও সাম্প্রতিক উন্নয়ন প্রকল্প ভাইভায় বারবার জিজ্ঞেস করা হয়।',
        ['ভাইভা প্রস্তুতি']
      ),
    ],
  },
  {
    titleBn: 'স্মার্ট স্পোকেন ইংলিশ',
    subtitleBn: 'দৈনন্দিন ফ্রেজ, Idioms ও প্রাকৃতিক কথোপকথন',
    studyNotesBn: [
      'কথোপকথনে ভদ্রভাবে অনুরোধ করতে "Could you please..." বা "Would you mind + V-ing..." ব্যবহার করুন।',
      '"Call it a day" অর্থ আজকের মতো কাজ শেষ করা; "Break the ice" অর্থ জড়তা কাটিয়ে কথা শুরু করা।',
      'মতামত দিতে "In my perspective..." বা "From my point of view..." স্মার্ট বিকল্প।',
    ],
    questions: [
      makeQ(
        'sf_sp5_q1',
        'sf_special_5',
        1,
        '"Would you mind ____ the window?" — বাক্যটির সঠিক শূন্যস্থান কোনটি?',
        ['open', 'to open', 'opening', 'opened'],
        2,
        '"Would you mind"-এর পর সর্বদা Verb-এর সাথে ing (Gerund) বসে।',
        ['Spoken English']
      ),
      makeQ(
        'sf_sp5_q2',
        'sf_special_5',
        2,
        '"Break the ice" বাগধারাটির প্রকৃত অর্থ কী?',
        ['বরফ ভেঙে ফেলা', 'কথোপকথনের জড়তা কাটানো', 'সম্পর্ক ছিন্ন করা', 'রাগ প্রকাশ করা'],
        1,
        '"Break the ice" অর্থ আনুষ্ঠানিক বা অপরিচিত পরিবেশে নীরবতা ও জড়তা কাটিয়ে আলোচনা শুরু করা।',
        ['Idioms']
      ),
    ],
  },
  {
    titleBn: 'স্পোকেন ইংলিশ ও রাইটিং ভোকাবুলারি',
    subtitleBn: 'High-Frequency Academic & Job Exam Words',
    studyNotesBn: [
      'Mitigate (প্রশমিত করা) ↔ Aggravate (বাড়িয়ে তোলা)।',
      'Pragmatic (বাস্তববাদী) = Realistic, Practical; Utopian (কল্পনাপ্রসূত)।',
      'Ubiquitous (সর্বব্যাপী) = Omnipresent, Pervasive।',
    ],
    questions: [
      makeQ(
        'sf_sp6_q1',
        'sf_special_6',
        1,
        'What is the closest synonym of the word "Pragmatic"?',
        ['Idealistic', 'Practical', 'Vague', 'Hostile'],
        1,
        '"Pragmatic" অর্থ বাস্তবসম্মত বা ব্যবহারিক, যার সমার্থক শব্দ হলো "Practical"।',
        ['Vocabulary']
      ),
      makeQ(
        'sf_sp6_q2',
        'sf_special_6',
        2,
        'Choose the correct antonym of "Mitigate".',
        ['Alleviate', 'Lessen', 'Aggravate', 'Soothe'],
        2,
        '"Mitigate" অর্থ কোনো কিছুর তীব্রতা কমানো বা প্রশমিত করা; বিপরীত শব্দ হলো "Aggravate" (আরও তীব্র বা খারাপ করা)।',
        ['Antonyms']
      ),
    ],
  },
  {
    titleBn: 'লিখিত পরীক্ষার স্পেশাল নোট',
    subtitleBn: 'বিসিএস ও চাকরির লিখিত পরীক্ষার কাঠামো ও কৌশল',
    studyNotesBn: [
      'রচনা বা Focus Writing-এ ভূমিকা → মূল তথ্য ও বিশ্লেষণ (বুলেট/উদ্ধৃতি/চার্টসহ) → চ্যালেঞ্জ ও সুপারিশ → উপসংহার ফরম্যাট অনুসরণ করুন।',
      'সংবিধানের অনুচ্ছেদ, অর্থনৈতিক সমীক্ষার হালনাগাদ পরিসংখ্যান ও জাতিসংঘ SDG লক্ষ্যমাত্রা লিখিত খাতায় বেশি নম্বর আনে।',
      'ইংরেজি থেকে বাংলা অনুবাদে আক্ষরিক না হয়ে ভাবানুবাদ ও প্রাঞ্জল বাক্যগঠন বজায় রাখুন।',
    ],
    questions: [
      makeQ(
        'sf_sp7_q1',
        'sf_special_7',
        1,
        'লিখিত পরীক্ষায় অনুবাদ করার সময় সবচেয়ে গুরুত্বপূর্ণ নীতি কোনটি?',
        ['প্রতিটি শব্দের আক্ষরিক অর্থ বসানো', 'মূল ভাব অক্ষুণ্ণ রেখে স্বাভাবিক ও প্রাঞ্জল ভাষায় প্রকাশ করা', 'বাক্য ছোট করে কিছু অংশ বাদ দেওয়া', 'বেশি বিদেশি শব্দ ব্যবহার করা'],
        1,
        'উত্তম অনুবাদের মূল শর্ত হলো মূল রচনার ভাব অক্ষুণ্ণ রেখে লক্ষ্য ভাষার স্বাভাবিক ও প্রাঞ্জল রীতিতে উপস্থাপন করা।',
        ['লিখিত পরীক্ষা']
      ),
      makeQ(
        'sf_sp7_q2',
        'sf_special_7',
        2,
        'একটি আদর্শ Focus Writing বা প্রবন্ধ রচনায় কোন উপাদানটি পরীক্ষকের দৃষ্টি আকর্ষণ করে?',
        ['অপ্রাসঙ্গিক দীর্ঘ ভূমিকা', 'প্রাসঙ্গিক পরিসংখ্যান, সংবিধান/নীতির রেফারেন্স ও সুস্পষ্ট অনুচ্ছেদ বিভাজন', 'একটানা প্যারাগ্রাফ লেখা', 'একই বাক্য বারবার লেখা'],
        1,
        'নির্ভরযোগ্য ডেটা, প্রাসঙ্গিক রেফারেন্স ও পরিচ্ছন্ন পয়েন্টভিত্তিক উপস্থাপনা লিখিত পরীক্ষার নম্বর বৃদ্ধিতে সহায়ক।',
        ['রচনা কৌশল']
      ),
    ],
  },
  {
    titleBn: 'সাধারণ জ্ঞান (বাংলাদেশ)',
    subtitleBn: 'সংবিধান, মুক্তিযুদ্ধ, ভৌগোলিক তথ্য ও প্রশাসন',
    studyNotesBn: [
      'বাংলাদেশের সংবিধান গৃহীত হয়: ৪ নভেম্বর ১৯৭২; কার্যকর হয়: ১৬ ডিসেম্বর ১৯৭২। মোট অনুচ্ছেদ: ১৫৩টি, ভাগ: ১১টি, তফসিল: ৭টি।',
      'মুক্তিযুদ্ধে বাংলাদেশকে ১১টি সেক্টরে ভাগ করা হয়েছিল; এর মধ্যে ১০ নং সেক্টর ছিল নৌ-সেক্টর (নিয়মিত সেক্টর কমান্ডার ছিল না)।',
      'সর্বশেষ সংবিধান সংশোধনী: সপ্তদশ সংশোধনী (২০১৮) — সংসদে সংরক্ষিত নারী আসনের মেয়াদ ২৫ বছর বৃদ্ধি।',
    ],
    questions: [
      makeQ(
        'sf_sp8_q1',
        'sf_special_8',
        1,
        'বাংলাদেশের সংবিধান কবে থেকে কার্যকর হয়?',
        ['৪ নভেম্বর ১৯৭২', '১৬ ডিসেম্বর ১৯৭২', '২৬ মার্চ ১৯৭১', '১০ এপ্রিল ১৯৭১'],
        1,
        'গণপরিষদে ৪ নভেম্বর ১৯৭২ সংবিধান গৃহীত হয় এবং ১৯৭২ সালের ১৬ ডিসেম্বর থেকে তা কার্যকর হয়।',
        ['সংবিধান']
      ),
      makeQ(
        'sf_sp8_q2',
        'sf_special_8',
        2,
        'মুক্তিযুদ্ধের কোন সেক্টরের অধীনে সমুদ্র ও নদীবন্দরগুলো পরিচালিত হতো এবং কোনো নিয়মিত সেক্টর কমান্ডার ছিল না?',
        ['৭ নং সেক্টর', '৯ নং সেক্টর', '১০ নং সেক্টর', '১১ নং সেক্টর'],
        2,
        '১০ নং সেক্টর ছিল নৌ-কমান্ডো সেক্টর, যেখানে নিয়মিত কোনো সেক্টর কমান্ডার ছিলেন না; নৌ-কমান্ডোরা অভিযানের দায়িত্ব পালন করতেন।',
        ['মুক্তিযুদ্ধ']
      ),
    ],
  },
  {
    titleBn: 'সাধারণ জ্ঞান (আন্তর্জাতিক)',
    subtitleBn: 'জাতিসংঘ, প্রণালী, রাজধানী ও বৈশ্বিক রাজনীতি',
    studyNotesBn: [
      'জাতিসংঘ প্রতিষ্ঠিত হয় ২৪ অক্টোবর ১৯৪৫; সদর দপ্তর নিউইয়র্ক (আন্তর্জাতিক আদালতের সদর দপ্তর হেগ, নেদারল্যান্ডস)।',
      'জাতিসংঘ নিরাপত্তা পরিষদের স্থায়ী সদস্য ৫টি (USA, UK, France, Russia, China) — এদের ভেটো ক্ষমতা রয়েছে।',
      'মালাক্কা প্রণালী পৃথক করেছে মালয়েশিয়া ও সুমাত্রা (ইন্দোনেশিয়া)-কে এবং সংযুক্ত করেছে আন্দামান সাগর ও দক্ষিণ চীন সাগরকে।',
    ],
    questions: [
      makeQ(
        'sf_sp9_q1',
        'sf_special_9',
        1,
        'জাতিসংঘের একমাত্র কোন অঙ্গসংস্থার সদর দপ্তর নিউইয়র্কের বাইরে নেদারল্যান্ডসের হেগে অবস্থিত?',
        ['নিরাপত্তা পরিষদ', 'সাধারণ পরিষদ', 'আন্তর্জাতিক বিচার আদালত (ICJ)', 'অছি পরিষদ'],
        2,
        'জাতিসংঘের ছয়টি প্রধান অঙ্গসংস্থার মধ্যে কেবল International Court of Justice (ICJ)-এর সদর দপ্তর নেদারল্যান্ডসের হেগ শহরে অবস্থিত।',
        ['জাতিসংঘ']
      ),
      makeQ(
        'sf_sp9_q2',
        'sf_special_9',
        2,
        'বেরিং প্রণালী কোন দুটি মহাদেশকে পৃথক করেছে?',
        ['এশিয়া ও ইউরোপ', 'এশিয়া ও উত্তর আমেরিকা', 'আফ্রিকা ও ইউরোপ', 'উত্তর ও দক্ষিণ আমেরিকা'],
        1,
        'বেরিং প্রণালী এশিয়া (রাশিয়া) ও উত্তর আমেরিকা (আলাস্কা, যুক্তরাষ্ট্র)-কে পৃথক করেছে।',
        ['প্রণালী']
      ),
    ],
  },
  {
    titleBn: 'কম্পিউটার ও তথ্যপ্রযুক্তি',
    subtitleBn: 'মেমোরি, নেটওয়ার্ক, OSI লেয়ার ও সাইবার নিরাপত্তা',
    studyNotesBn: [
      '১ বাইট = ৮ বিট; ১ নিবল = ৪ বিট। মেমোরির গতি ক্রম: Register > Cache > RAM > SSD/HDD.',
      'HTTP পোর্ট ৮০, HTTPS পোর্ট ৪৪৩। TCP/IP ও OSI মডেলে ৭টি লেয়ার রয়েছে।',
      'BIOS = Basic Input Output System (ROM-এ সংরক্ষিত ফার্মওয়্যার)।',
    ],
    questions: [
      makeQ(
        'sf_sp10_q1',
        'sf_special_10',
        1,
        'কম্পিউটারের কোন মেমোরিটি সবচেয়ে দ্রুতগতির?',
        ['RAM', 'Cache Memory', 'CPU Register', 'SSD'],
        2,
        'CPU-এর অভ্যন্তরে থাকা Register মেমোরি সবচেয়ে দ্রুতগতির; এর পর যথাক্রমে Cache এবং RAM।',
        ['হার্ডওয়্যার']
      ),
      makeQ(
        'sf_sp10_q2',
        'sf_special_10',
        2,
        'OSI নেটওয়ার্ক মডেলে মোট কয়টি লেয়ার (স্তর) থাকে?',
        ['৪টি', '৫টি', '৭টি', '৮টি'],
        2,
        'OSI (Open Systems Interconnection) মডেলে ৭টি স্তর রয়েছে: Physical, Data Link, Network, Transport, Session, Presentation, Application।',
        ['নেটওয়ার্কিং']
      ),
    ],
  },
  {
    titleBn: 'ব্যাংক জব প্রস্তুতির স্পেশাল নোট',
    subtitleBn: 'ব্যাংকিং পরিভাষা, বাংলাদেশ ব্যাংক ও গণিত শর্টকাট',
    studyNotesBn: [
      'বাংলাদেশ ব্যাংক প্রতিষ্ঠিত হয় ১৬ ডিসেম্বর ১৯৭১ (বাংলাদেশ ব্যাংক অর্ডার ১৯৭২ অনুযায়ী)।',
      'SWIFT = Society for Worldwide Interbank Financial Telecommunication.',
      'RTGS = Real Time Gross Settlement; BEFTN = Bangladesh Electronic Funds Transfer Network; Repo Rate দ্বারা কেন্দ্রীয় ব্যাংক তারল্য নিয়ন্ত্রণ করে।',
    ],
    questions: [
      makeQ(
        'sf_sp11_q1',
        'sf_special_11',
        1,
        'আন্তর্জাতিক ব্যাংকিং লেনদেনে ব্যবহৃত "SWIFT"-এর পূর্ণরূপ কী?',
        ['Society for Worldwide Interbank Financial Telecommunication', 'Standard Wire International Funds Transfer', 'System for World Interbank Finance Tracking', 'Secure Web Interbank Funds Transmission'],
        0,
        'SWIFT হলো আন্তঃব্যাংক আন্তর্জাতিক বার্তা আদান-প্রদান নেটওয়ার্ক: Society for Worldwide Interbank Financial Telecommunication।',
        ['ব্যাংকিং']
      ),
      makeQ(
        'sf_sp11_q2',
        'sf_special_11',
        2,
        'বাণিজ্যিক ব্যাংকগুলো যখন স্বল্পমেয়াদে বাংলাদেশ ব্যাংক থেকে টাকা ধার নেয়, তখন যে সুদের হার প্রযোজ্য হয় তাকে কী বলে?',
        ['Reverse Repo Rate', 'Repo Rate', 'Call Money Rate', 'Statutory Liquidity Ratio'],
        1,
        'বাণিজ্যিক ব্যাংকগুলো কেন্দ্রীয় ব্যাংক থেকে স্বল্পমেয়াদি ঋণ নেওয়ার ক্ষেত্রে Repo (Repurchase Agreement) Rate কার্যকর হয়।',
        ['আর্থিক নীতি']
      ),
    ],
  },
  {
    titleBn: 'গুরুত্বপূর্ণ ফোকাস রাইটিং',
    subtitleBn: 'ডিজিটাল অর্থনীতি, জলবায়ু ঝুঁকি ও তরুণ কর্মসংস্থান',
    studyNotesBn: [
      'গুরুত্বপূর্ণ ফোকাস রাইটিং টপিক: ১. স্মার্ট অর্থনীতি ও চতুর্থ শিল্প বিপ্লব (4IR), ২. জলবায়ু পরিবর্তন ও বাংলাদেশ, ৩. মুদ্রাস্ফীতি নিয়ন্ত্রণ ও ব্যাংকিং খাত সংস্কার, ৪. রেমিট্যান্স ও রপ্তানি বহুমুখীকরণ।',
      'প্রবন্ধের শুরুতে প্রভাবশালী একটি প্রাসঙ্গিক তথ্য বা সংজ্ঞা দিলে পাঠকের মনোযোগ বাড়ে।',
    ],
    questions: [
      makeQ(
        'sf_sp12_q1',
        'sf_special_12',
        1,
        'চতুর্থ শিল্প বিপ্লবের (4IR) প্রধান ভিত্তি কোন প্রযুক্তিগুলো?',
        ['বাষ্পীয় ইঞ্জিন ও রেলপথ', 'বিদ্যুৎ ও গণ-উৎপাদন', 'কৃত্রিম বুদ্ধিমত্তা (AI), IoT, রোবটিক্স ও বিগ ডেটা', 'শুধুমাত্র টেলিগ্রাফ'],
        2,
        'কৃত্রিম বুদ্ধিমত্তা (AI), Internet of Things (IoT), রোবটিক্স ও ব্লকচেইন হলো চতুর্থ শিল্প বিপ্লবের মূল চালিকাশক্তি।',
        ['ফোকাস রাইটিং']
      ),
      makeQ(
        'sf_sp12_q2',
        'sf_special_12',
        2,
        'বাংলাদেশের রপ্তানি আয়ের সিংহভাগ কোন খাত থেকে আসে এবং বহুমুখীকরণের জন্য কোন খাতটি সবচেয়ে সম্ভাবনাময়?',
        ['পাট ও চা; খনিজ সম্পদ', 'তৈরি পোশাক (RMG); সম্ভাবনাময় খাত: চামড়া, ওষুধ ও আইটি সেবা', 'মৎস্য; ভারী যন্ত্রপাতি', 'কৃষি; কয়লা'],
        1,
        'বাংলাদেশের মোট রপ্তানির প্রায় ৮০%+ তৈরি পোশাক খাত থেকে আসে; ওষুধ (Pharmaceuticals), চামড়াজাত পণ্য ও আইটি খাত রপ্তানি বহুমুখীকরণে অগ্রগণ্য।',
        ['অর্থনীতি রচনা']
      ),
    ],
  },
];

const SPECIAL_RECENT_QA_LIST: {
  titleBn: string;
  subtitleBn: string;
  studyNotesBn: string[];
  questions: FormatQuestionItem[];
}[] = [
  {
    titleBn: 'সাম্প্রতিক প্রশ্নোত্তর',
    subtitleBn: 'সাম্প্রতিক নিয়োগ পরীক্ষার বাছাইকৃত প্রশ্ন',
    studyNotesBn: [
      'সাম্প্রতিক বিভিন্ন মন্ত্রণালয়, ব্যাংক ও পিএসসি-র পরীক্ষায় আসা সর্বাধিক গুরুত্বপূর্ণ প্রশ্নোত্তর এখানে সংকলিত।',
      'প্রতিটি প্রশ্নের নিচে বিস্তারিত ব্যাখ্যা পড়ুন এবং উত্তর লুকিয়ে নিজেকে যাচাই করুন।',
    ],
    questions: [
      makeQ(
        'sf_qa1_q1',
        'sf_qa_1',
        1,
        'বাংলাদেশের অর্থনৈতিক সমীক্ষা অনুযায়ী দেশের সাক্ষরতার হার ও উন্নয়ন খাতের মূল চালিকাশক্তি কোন দুটি খাত?',
        ['কৃষি ও খনিজ', 'সেবা ও শিল্প খাত', 'পর্যটন ও পরিবহন', 'মৎস্য ও বন'],
        1,
        'সাম্প্রতিক অর্থনৈতিক সমীক্ষা অনুযায়ী বাংলাদেশের GDP-তে সেবা খাতের অবদান সর্বাধিক (প্রায় ৫১%+) এবং এর পরই শিল্প খাত।',
        ['অর্থনীতি']
      ),
      makeQ(
        'sf_qa1_q2',
        'sf_qa_1',
        2,
        'সম্প্রতি চালু হওয়া বাংলাদেশের প্রথম এক্সপ্রেসওয়ে কোন রুটে নির্মিত হয়েছে?',
        ['ঢাকা-সিলেট', 'ঢাকা-মাওয়া-ভাঙ্গা', 'ঢাকা-চট্টগ্রাম', 'ঢাকা-রাজশাহী'],
        1,
        'ঢাকা-মাওয়া-ভাঙ্গা এক্সপ্রেসওয়ে হলো বাংলাদেশের প্রথম আধুনিক এলিভেটেড ও এক্সপ্রেসওয়ে মহাসড়ক।',
        ['যোগাযোগ']
      ),
      makeQ(
        'sf_qa1_q3',
        'sf_qa_1',
        3,
        '২০২৪ সালের গ্রীষ্মকালীন অলিম্পিক গেমস কোন শহরে অনুষ্ঠিত হয়?',
        ['টোকিও', 'প্যারিস', 'লন্ডন', 'লস অ্যাঞ্জেলেস'],
        1,
        '২৬ জুলাই থেকে ১১ আগস্ট ২০২৪ ফ্রান্সের রাজধানী প্যারিসে ৩৩তম গ্রীষ্মকালীন অলিম্পিক গেমস অনুষ্ঠিত হয়।',
        ['ক্রীড়াঙ্গন']
      ),
    ],
  },
  {
    titleBn: 'সাম্প্রতিক সম্পূর্ণ প্রশ্ন',
    subtitleBn: 'সদ্য সমাপ্ত পরীক্ষার পূর্ণাঙ্গ সমাধান সেট',
    studyNotesBn: [
      'সদ্য সমাপ্ত সরকারি ও স্বায়ত্তশাসিত প্রতিষ্ঠানের নিয়োগ পরীক্ষার প্রশ্নপত্র অনুশীলন করে পরীক্ষার প্রশ্নের ধরন বুঝে নিন।',
    ],
    questions: [
      makeQ(
        'sf_qa2_q1',
        'sf_qa_2',
        1,
        '"অব্যয়ীভাব" সমাসে কোন পদের অর্থ প্রধান থাকে?',
        ['পরপদের অর্থ', 'পূর্বপদের অর্থ', 'উভয় পদের অর্থ', 'কোনো পদেরই নয়'],
        1,
        'অব্যয়ীভাব সমাসে পূর্বপদে অব্যয় থাকে এবং পূর্বপদের অর্থই প্রধান হয় (যেমন: কূলের সমীপে = উপকূল)।',
        ['বাংলা ব্যাকরণ']
      ),
      makeQ(
        'sf_qa2_q2',
        'sf_qa_2',
        2,
        'একটি আয়তক্ষেত্রের দৈর্ঘ্য ২০% বৃদ্ধি এবং প্রস্থ ১০% হ্রাস করা হলে ক্ষেত্রফল শতকরা কত পরিবর্তন হবে?',
        ['৮% বৃদ্ধি', '১০% বৃদ্ধি', '১২% বৃদ্ধি', '৮% হ্রাস'],
        0,
        'সূত্র: A + B + (AB)/100 = 20 - 10 + (20×(-10))/100 = 10 - 2 = +8% (অর্থাৎ ৮% বৃদ্ধি)।',
        ['গণিত'],
        'নেট পরিবর্তন = A + B + AB/100'
      ),
      makeQ(
        'sf_qa2_q3',
        'sf_qa_2',
        3,
        'The passive form of "Who taught you English?" is —',
        ['By whom was you taught English?', 'By whom were you taught English?', 'Who were you taught English by?', 'By whom English was taught you?'],
        1,
        '"Who" থাকলে Passive-এ "By whom" বসে এবং "you"-এর সাথে Past Tense-এ Auxiliary verb "were" বসে।',
        ['English Grammar']
      ),
    ],
  },
  {
    titleBn: 'সাম্প্রতিক চ্যাপটার্স',
    subtitleBn: 'অধ্যায়ভিত্তিক নতুন সংযোজিত প্রশ্নোত্তর',
    studyNotesBn: [
      'বিগত পরীক্ষার প্রশ্নের সাথে সামঞ্জস্যপূর্ণ নতুন সাম্প্রতিক অধ্যায়সমূহ নিয়মিত আপডেট করা হচ্ছে।',
    ],
    questions: [
      makeQ(
        'sf_qa3_q1',
        'sf_qa_3',
        1,
        'বাংলাদেশের সর্বপ্রথম কৃত্রিম উপগ্রহ "বাংলাদেশ স্যাটেলাইট-১" কোন রকেটের মাধ্যমে উৎক্ষেপণ করা হয়?',
        ['Ariane 5', 'Falcon 9', 'Soyuz', 'PSLV'],
        1,
        '২০১৮ সালের ১১ মে যুক্তরাষ্ট্রের কেনেডি স্পেস সেন্টার থেকে SpaceX-এর Falcon 9 রকেটে স্যাটেলাইটটি উৎক্ষেপণ করা হয়।',
        ['বিজ্ঞান ও প্রযুক্তি']
      ),
      makeQ(
        'sf_qa3_q2',
        'sf_qa_3',
        2,
        'পায়রা তাপবিদ্যুৎ কেন্দ্রটি বাংলাদেশের কোন জেলায় অবস্থিত?',
        ['বাগেরহাট', 'পটুয়াখালী', 'চট্টগ্রাম', 'কক্সবাজার'],
        1,
        '১,৩২০ মেগাওয়াট ক্ষমতাসম্পন্ন পায়রা তাপবিদ্যুৎ কেন্দ্র পটুয়াখালী জেলার কলাপাড়া উপজেলায় অবস্থিত।',
        ['জ্বালানি ও বিদ্যুৎ']
      ),
    ],
  },
];

const SPECIAL_CHAPTER_DETAILS_TOPICS: {
  titleBn: string;
  subtitleBn: string;
  studyNotesBn: string[];
  questions: FormatQuestionItem[];
}[] = [
  {
    titleBn: 'বাংলা ব্যাকরণ: সমাস, কারক ও ধ্বনি পরিবর্তন',
    subtitleBn: '১০০% কমন উপযোগী সংক্ষিপ্ত নিয়ম ও অনুশীলন',
    studyNotesBn: [
      'দ্বন্দ্ব সমাস = উভয় পদ প্রধান; তৎপুরুষ = পরপদ প্রধান; বহুব্রীহি = কোনো পদই প্রধান নয় (তৃতীয় অর্থ); অব্যয়ীভাব = পূর্বপদ প্রধান।',
      'কারক চেনার সহজ উপায়: ক্রিয়াকে "কে" দিয়ে প্রশ্ন → কর্তৃ, "কী/কাকে" → কর্ম, "কী দ্বারা" → করণ, "স্বত্ব ত্যাগ করে দান" → সম্প্রদান, "কোথা হতে" → অপাদান, "কোথায়/কখন" → অধিকরণ।',
    ],
    questions: [
      makeQ(
        'sf_ch1_q1',
        'sf_chap_1',
        1,
        '"তিলে তৈল আছে" — এখানে "তিলে" কোন কারকে কোন বিভক্তি?',
        ['অপাদানে ৭মী', 'অধিকরণে ৭মী', 'করণে ৭মী', 'কর্মে ৭মী'],
        1,
        'তিল হতে তেল বের হলে অপাদান হতো, কিন্তু তিলের মধ্যে তেল বিরাজমান থাকায় এটি আধার বা অধিকরণে ৭মী।',
        ['কারক ও বিভক্তি']
      ),
      makeQ(
        'sf_ch1_q2',
        'sf_chap_1',
        2,
        '"আশীবিষ" কোন সমাসের উদাহরণ?',
        ['কর্মধারয়', 'তৎপুরুষ', 'বহুব্রীহি', 'অব্যয়ীভাব'],
        2,
        'আশীতে (দাঁতে) বিষ যার = আশীবিষ (সাপ); ভিন্ন অর্থ বোঝানোয় এটি বহুব্রীহি সমাস।',
        ['সমাস']
      ),
    ],
  },
  {
    titleBn: 'English Grammar: Tense, Voice & Narration',
    subtitleBn: 'নিয়মভিত্তিক বিশ্লেষণ ও কমন প্রশ্ন',
    studyNotesBn: [
      'Sentence-এ "just, already, yet, recently, lately" থাকলে সাধারণত Present Perfect Tense হয়।',
      'Voice পরিবর্তনে Imperative Sentence (যেমন: Do the work) → Let + Obj + be + V3 (Let the work be done)।',
      'Narration-এ চিরন্তন সত্য (Universal Truth) থাকলে Indirect speech-এ Tense পরিবর্তন হয় না।',
    ],
    questions: [
      makeQ(
        'sf_ch2_q1',
        'sf_chap_2',
        1,
        'Identify the correct passive voice of: "Panic seized the writer."',
        ['The writer was seized by panic.', 'The writer was seized with panic.', 'The writer is seized with panic.', 'The writer had been seized by panic.'],
        1,
        'Seize verb-এর পর passive voice-এ "by"-এর পরিবর্তে "with" preposition বসে।',
        ['Voice Change']
      ),
      makeQ(
        'sf_ch2_q2',
        'sf_chap_2',
        2,
        'I ____ my homework just now.',
        ['finish', 'finished', 'have finished', 'had finished'],
        2,
        '"just", "just now", "already" থাকলে Present Perfect Tense ব্যবহৃত হয়।',
        ['Tense']
      ),
    ],
  },
  {
    titleBn: 'গাণিতিক যুক্তি: শতকরা, লাভ-ক্ষতি ও সুদকষা',
    subtitleBn: 'শর্টকাট সূত্র ও পরীক্ষার মডেল প্রশ্ন',
    studyNotesBn: [
      'শতকরা লাভ/ক্ষতি সর্বদা ক্রয়মূল্যের ওপর হিসাব করা হয়: লাভ% = (লাভ / ক্রয়মূল্য) × ১০০।',
      'সরল মুনাফা I = Pnr এবং চক্রবৃদ্ধি সবৃদ্ধিমূল C = P(1 + r)^n।',
      'যদি কোনো দ্রব্যের দাম x% বাড়ে, তবে খরচ অপরিবর্তিত রাখতে ব্যবহার কমাতে হবে = [x / (100 + x)] × 100%।',
    ],
    questions: [
      makeQ(
        'sf_ch3_q1',
        'sf_chap_3',
        1,
        'চিনির মূল্য ২৫% বৃদ্ধি পাওয়ায় একটি পরিবার চিনি খাওয়া শতকরা কত কমালে চিনি বাবদ খরচ অপরিবর্তিত থাকবে?',
        ['২০%', '২৫%', '১৫%', '৩০%'],
        0,
        'কমানোর হার = [২৫ / (১০০ + ২৫)] × ১০০% = (২৫/১২৫) × ১০০% = ২০%।',
        ['শতকরা'],
        '[x / (100 + x)] × 100%'
      ),
      makeQ(
        'sf_ch3_q2',
        'sf_chap_3',
        2,
        'বার্ষিক ১০% মুনাফায় কত টাকায় ৫ বছরের সরল মুনাফা ৫০০ টাকা হবে?',
        ['৮০০ টাকা', '১০০০ টাকা', '১২০০ টাকা', '১৫০০ টাকা'],
        1,
        'P = I / (nr) = 500 / (5 × 0.10) = 500 / 0.5 = 1000 টাকা।',
        ['সুদকষা'],
        'P = (I × 100) / (n × r)'
      ),
    ],
  },
  {
    titleBn: 'জ্যামিতি ও পরিমিতি: ত্রিভুজ, বৃত্ত ও আয়তক্ষেত্র',
    subtitleBn: 'গুরুত্বপূর্ণ উপপাদ্য ও ক্ষেত্রফলের সূত্র',
    studyNotesBn: [
      'সমবাহু ত্রিভুজের ক্ষেত্রফল = (√3 / 4) × a²; উচ্চতা = (√3 / 2) × a।',
      'বৃত্তের একই চাপের ওপর দণ্ডায়মান কেন্দ্রস্থ কোণ বৃত্তস্থ কোণের দ্বিগুণ।',
      'সুষম বহুভুজের প্রতিটি অন্তঃকোণ = [(n - 2) × 180°] / n; বহিঃকোণগুলোর সমষ্টি সর্বদা ৩৬০°।',
    ],
    questions: [
      makeQ(
        'sf_ch4_q1',
        'sf_chap_4',
        1,
        'একটি সুষম ষড়ভুজের প্রতিটি অন্তঃকোণের পরিমাণ কত ডিগ্রি?',
        ['৯০°', '১২০°', '১৩৫°', '১০৮°'],
        1,
        'ষড়ভুজ (n = 6): প্রতিটি অন্তঃকোণ = [(6 - 2) × 180°] / 6 = 720° / 6 = ১২০°।',
        ['জ্যামিতি'],
        '[(n - 2) × 180°] / n'
      ),
      makeQ(
        'sf_ch4_q2',
        'sf_chap_4',
        2,
        'বৃত্তের ব্যাসার্ধ দ্বিগুণ করা হলে ক্ষেত্রফল কত গুণ বৃদ্ধি পাবে?',
        ['২ গুণ', '৩ গুণ', '৪ গুণ', '৮ গুণ'],
        2,
        'বৃত্তের ক্ষেত্রফল πr²। ব্যাসার্ধ 2r হলে ক্ষেত্রফল π(2r)² = 4πr², অর্থাৎ ৪ গুণ হবে।',
        ['পরিমিতি']
      ),
    ],
  },
  {
    titleBn: 'বাংলাদেশের সংবিধান ও মৌলিক অধিকার',
    subtitleBn: 'গুরুত্বপূর্ণ অনুচ্ছেদ (১ থেকে ১৪৮) রিভিশন নোট',
    studyNotesBn: [
      'অনুচ্ছেদ ৭: প্রজাতন্ত্রের সকল ক্ষমতার মালিক জনগণ; অনুচ্ছেদ ১১: গণতন্ত্র ও মানবাধিকার।',
      'মৌলিক অধিকার: অনুচ্ছেদ ২৬ থেকে ৪৭ (আইনের দৃষ্টিতে সমতা: ২৭, সরকারি নিয়োগে সুযোগ: ২৯, চিন্তা ও বিবেকের স্বাধীনতা: ৩৯)।',
      'অনুচ্ছেদ ৭০: রাজনৈতিক দল থেকে পদত্যাগ বা দলের বিপক্ষে ভোট প্রদানের কারণে সংসদ সদস্যপদ শূন্য হওয়া।',
    ],
    questions: [
      makeQ(
        'sf_ch5_q1',
        'sf_chap_5',
        1,
        'বাংলাদেশের সংবিধানের কোন অনুচ্ছেদে "আইনের দৃষ্টিতে সমতা" বর্ণিত হয়েছে?',
        ['অনুচ্ছেদ ২৬', 'অনুচ্ছেদ ২৭', 'অনুচ্ছেদ ২৮', 'অনুচ্ছেদ ৩১'],
        1,
        'সংবিধানের ২৭ নং অনুচ্ছেদে বলা হয়েছে: সকল নাগরিক আইনের দৃষ্টিতে সমান এবং আইনের সমান আশ্রয় লাভের অধিকারী।',
        ['সংবিধান']
      ),
      makeQ(
        'sf_ch5_q2',
        'sf_chap_5',
        2,
        'সংবিধানের কোন অনুচ্ছেদ অনুযায়ী নির্বাচন কমিশন গঠিত হয়?',
        ['অনুচ্ছেদ ৭৭', 'অনুচ্ছেদ ১১৮', 'অনুচ্ছেদ ১২৬', 'অনুচ্ছেদ ১৩৭'],
        1,
        'সংবিধানের ১১৮ নং অনুচ্ছেদে নির্বাচন কমিশন প্রতিষ্ঠা ও নিয়োগের বিধান রয়েছে।',
        ['সাংবিধানিক প্রতিষ্ঠান']
      ),
    ],
  },
  {
    titleBn: 'বাংলাদেশের নদ-নদী, ভূ-প্রকৃতি ও সম্পদ',
    subtitleBn: 'উৎপত্তিস্থল, মিলনস্থল, পাহাড় ও খনিজ সম্পদ',
    studyNotesBn: [
      'পদ্মা গঙ্গার প্রধান শাখা; যমুনা ব্রহ্মপুত্রের প্রধান শাখা। পদ্মা ও যমুনা মিলিত হয়েছে গোয়ালন্দে।',
      'মেঘনা নদী ভৈরববাজারের কাছে পুরাতন ব্রহ্মপুত্রের সাথে এবং চাঁদপুরে পদ্মার সাথে মিলিত হয়েছে।',
      'বাংলাদেশের বৃহত্তম গ্যাসক্ষেত্র তিতাস (ব্রাহ্মণবাড়িয়া); একমাত্র পাথর খনি মধ্যপাড়া (দিনাজপুর) ও কয়লা খনি বড়পুকুরিয়া।',
    ],
    questions: [
      makeQ(
        'sf_ch6_q1',
        'sf_chap_6',
        1,
        'পদ্মা ও যমুনা নদী কোথায় মিলিত হয়েছে?',
        ['চাঁদপুর', 'গোয়ালন্দ', 'ভৈরব', 'আরিচা'],
        1,
        'পদ্মা ও যমুনা রাজবাড়ীর গোয়ালন্দে মিলিত হয়ে পদ্মা নামে প্রবাহিত হয়ে চাঁদপুরে মেঘনায় মিশেছে।',
        ['নদ-নদী']
      ),
      makeQ(
        'sf_ch6_q2',
        'sf_chap_6',
        2,
        'বাংলাদেশের একমাত্র কঠিন শিলা (পাথর) খনি কোথায় অবস্থিত?',
        ['বড়পুকুরিয়া, দিনাজপুর', 'মধ্যপাড়া, দিনাজপুর', 'বিজয়পুর, নেত্রকোনা', 'জাফলং, সিলেট'],
        1,
        'দিনাজপুর জেলার পার্বতীপুরের মধ্যপাড়ায় বাংলাদেশের একমাত্র ভূগর্ভস্থ কঠিন শিলা বা গ্রানাইট পাথর খনি অবস্থিত।',
        ['খনিজ সম্পদ']
      ),
    ],
  },
  {
    titleBn: 'মানসিক দক্ষতা: সংখ্যা সিরিজ, সম্পর্ক ও ঘড়ি',
    subtitleBn: 'BCS ও চাকরির পরীক্ষার দ্রুত সমাধান কৌশল',
    studyNotesBn: [
      'ঘড়ির কাঁটার মধ্যবর্তী কোণ নির্ণয়ের সূত্র: θ = |(60H - 11M) / 2| (যেখানে H = ঘণ্টা, M = মিনিট; ১৮০°-এর বেশি হলে ৩৬০° থেকে বিয়োগ)।',
      'আয়নায় প্রতিবিম্ব সময় নির্ণয়ে প্রদত্ত সময় ১১:৬০ থেকে বিয়োগ করুন।',
    ],
    questions: [
      makeQ(
        'sf_ch7_q1',
        'sf_chap_7',
        1,
        'ঘড়িতে যখন ২টা ৩০ মিনিট বাজে, তখন ঘণ্টা ও মিনিটের কাঁটার মধ্যবর্তী কোণ কত ডিগ্রি?',
        ['৯০°', '১০৫°', '১১৫°', '১২৫°'],
        1,
        'সূত্র θ = |(60×2 - 11×30) / 2| = |(120 - 330) / 2| = 210 / 2 = ১০৫°।',
        ['ঘড়ি'],
        '|60H - 11M| / 2'
      ),
      makeQ(
        'sf_ch7_q2',
        'sf_chap_7',
        2,
        '২, ৫, ১০, ১৭, ২৬, ____ ধারার পরবর্তী সংখ্যাটি কত?',
        ['৩৫', '৩৬', '৩৭', '৩৯'],
        2,
        'পার্থক্য যথাক্রমে +৩, +৫, +৭, +৯; তাই পরবর্তী পার্থক্য হবে +১১ → ২৬ + ১১ = ৩৭।',
        ['সংখ্যা ধারা']
      ),
    ],
  },
  {
    titleBn: 'নৈতিকতা, মূল্যবোধ ও সুশাসন অধ্যায়',
    subtitleBn: 'UN, বিশ্বব্যাংক সূচক ও প্রশাসনিক শুদ্ধাচার',
    studyNotesBn: [
      'বিশ্বব্যাংকের মতে সুশাসনের ৬টি সূচক ও UNDP-এর মতে সুশাসনের উপাদান ৮টি (বা ৯টি প্রচলিত)।',
      '"Good Governance" ধারণাটি বিশ্বব্যাংক প্রথম ব্যবহার করে ১৯৮৯ সালে আফ্রিকা বিষয়ক এক প্রতিবেদনে।',
    ],
    questions: [
      makeQ(
        'sf_ch8_q1',
        'sf_chap_8',
        1,
        'কোন সংস্থা সর্বপ্রথম "সুশাসন" (Good Governance) ধারণাটি প্রবর্তন করে?',
        ['জাতিসংঘ', 'বিশ্বব্যাংক', 'IMF', 'UNDP'],
        1,
        '১৯৮৯ সালে সাব-সাহারান আফ্রিকা বিষয়ক প্রতিবেদনে বিশ্বব্যাংক সর্বপ্রথম "Good Governance" প্রত্যয়টি ব্যবহার করে।',
        ['সুশাসন']
      ),
      makeQ(
        'sf_ch8_q2',
        'sf_chap_8',
        2,
        'সুশাসনের মূল স্তম্ভ ও চাবিকাঠি কোনটি?',
        ['বৃহৎ বাজেট', 'জবাবদিহিতা, স্বচ্ছতা ও আইনের শাসন', 'একদলীয় শাসন', 'আমলাতান্ত্রিক জটিলতা'],
        1,
        'জবাবদিহিতা, স্বচ্ছতা, আইনের শাসন এবং জনঅংশগ্রহণ হলো সুশাসনের অন্যতম প্রধান ভিত্তি।',
        ['মূল্যবোধ']
      ),
    ],
  },
];

export const DEFAULT_CONFUSION_FORMAT_SEED: UniversalFormatRecord = {
  id: 'fmt_confusion_qa_default',
  key: 'confusion_qa_default',
  categoryGroup: 'study_room',
  titleBn: 'গুরুত্বপূর্ণ কনফিউশন প্রশ্নোত্তর ব্যাংক',
  titleEn: 'Confusing Questions Bank',
  subtitleBn: 'সচরাচর ভুল হওয়া ও দ্বিমতপূর্ণ পরীক্ষার প্রশ্নের নির্ভুল সমাধান',
  descriptionBn: 'প্রার্থীরা যেসব প্রশ্নে সবচেয়ে বেশি বিভ্রান্ত হন, সেগুলোর সঠিক রেফারেন্স ও তুলনামূলক ব্যাখ্যা।',
  iconName: 'HelpCircle',
  themeColor: 'from-rose-500 to-amber-600',
  order: 9901,
  accessLevel: 'free',
  status: 'published',
  leftTabTitleBn: 'কনফিউশন সেট',
  rightTabTitleBn: 'সমাধান',
  questions: [
    makeQ(
      'conf_q1',
      'fmt_confusion_qa_default',
      1,
      'মুক্তিযুদ্ধের সময় বাংলাদেশকে মোট কয়টি সেক্টরে এবং কয়টি সাব-সেক্টরে বিভক্ত করা হয়েছিল?',
      ['১১টি সেক্টর ও ৬৪টি সাব-সেক্টর', '১১টি সেক্টর ও ৬০টি সাব-সেক্টর', '১০টি সেক্টর ও ৬৪টি সাব-সেক্টর', '১১টি সেক্টর ও ৬৮টি সাব-সেক্টর'],
      0,
      '১১টি সেক্টরের অধীনে মোট ৬৪টি সাব-সেক্টর ছিল (যদিও কোনো কোনো বইয়ে ৬৩/৬৪ উল্লেখ থাকে, প্রামাণ্য বোর্ড ও পিএসসি উত্তর ১১টি সেক্টর ও ৬৪টি সাব-সেক্টর)।',
      ['মুক্তিযুদ্ধ']
    ),
    makeQ(
      'conf_q2',
      'fmt_confusion_qa_default',
      2,
      '"সঞ্চয়িতা" ও "সঞ্চিতা" কাব্যগ্রন্থ দুটির রচয়িতা যথাক্রমে কে?',
      ['উভয়ের রচয়িতা রবীন্দ্রনাথ', 'রবীন্দ্রনাথ ঠাকুর ও কাজী নজরুল ইসলাম', 'কাজী নজরুল ইসলাম ও রবীন্দ্রনাথ ঠাকুর', 'মাইকেল মধুসূদন ও জসীমউদদীন'],
      1,
      'অনেকেই গুলিয়ে ফেলেন: "সঞ্চয়িতা" = রবীন্দ্রনাথ ঠাকুরের কাব্যসংকলন; "সঞ্চিতা" = কাজী নজরুল ইসলামের কাব্যসংকলন।',
      ['বাংলা সাহিত্য']
    ),
    makeQ(
      'conf_q3',
      'fmt_confusion_qa_default',
      3,
      '"কবর" নাটক ও "কবর" কবিতার রচয়িতা যথাক্রমে কে?',
      ['জসীমউদদীন ও মুনীর চৌধুরী', 'মুনীর চৌধুরী ও জসীমউদদীন', 'সৈয়দ শামসুল হক ও শামসুর রাহমান', 'মীর মশাররফ ও ফররুখ আহমদ'],
      1,
      'মনে রাখুন: "কবর" নাটক (১৯৫৩) লিখেছেন মুনীর চৌধুরী; আর বিখ্যাত "কবর" কবিতা (রাখালী কাব্যগ্রন্থ) লিখেছেন পল্লীকবি জসীমউদদীন।',
      ['বাংলা সাহিত্য']
    ),
    makeQ(
      'conf_q4',
      'fmt_confusion_qa_default',
      4,
      '১ কিউসেক (Cusec) বলতে কী বোঝায় — আয়তন নাকি প্রবাহের হার?',
      ['প্রতি মিনিটে ১ ঘনফুট পানি', 'প্রতি সেকেন্ডে ১ ঘনফুট পানি প্রবাহ', 'প্রতি সেকেন্ডে ১ লিটার পানি', '১ ঘনমিটার পানি'],
      1,
      'Cusec = Cubic feet per second। অর্থাৎ প্রতি সেকেন্ডে ১ ঘনফুট পানির প্রবাহকে ১ কিউসেক বলে।',
      ['বিজ্ঞান ও পরিমাপ']
    ),
    makeQ(
      'conf_q5',
      'fmt_confusion_qa_default',
      5,
      '"The number of students ____ present today." — এখানে Verb কী হবে?',
      ['are', 'is', 'were', 'have'],
      1,
      'সবাই "A number of" ও "The number of" গুলিয়ে ফেলেন। "The number of + Plural Noun" এর পর Singular Verb (is/was) বসে; কিন্তু "A number of + Plural Noun" এর পর Plural Verb (are/were) বসে।',
      ['English Grammar']
    ),
    makeQ(
      'conf_q6',
      'fmt_confusion_qa_default',
      6,
      'বাংলাদেশের সম্পূর্ণ অভ্যন্তরীণ বা নিজস্ব উৎপত্তিস্থলবিশিষ্ট বিখ্যাত নদী কোনটি?',
      ['পদ্মা ও মেঘনা', 'হালদা ও মাতামুহুরি', 'কর্ণফুলী ও তিস্তা', 'সুরমা ও কুশিয়ারা'],
      1,
      'পদ্মা, মেঘনা, তিস্তা, কর্ণফুলী, সুরমা ও কুশিয়ারার উৎস ভারতের বা মিয়ানমারের পাহাড়ে; কিন্তু হালদা ও মাতামুহুরি নদীর উৎপত্তিস্থল ও গতিপথ সম্পূর্ণ বাংলাদেশের ভেতরে।',
      ['বাংলাদেশ ভূগোল']
    ),
  ],
  exams: [],
  videos: [],
  pdfs: [],
  files: [],
  metadata: {
    subjectKey: 'f6_confusion',
    subjectTitleBn: 'কনফিউশন প্রশ্নোত্তর',
  },
  isSystemDefault: true,
  isDeleted: false,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

export const ALL_SPECIAL_FEATURE_SEEDS: UniversalFormatRecord[] = [
  ...SPECIAL_CURRENT_AFFAIRS_TOPICS.map((item, idx) =>
    makeSpecialFeatureRecord({
      id: `sf_current_${idx + 1}`,
      hubKey: 'f5_current_affairs',
      hubTitleBn: 'সাম্প্রতিক বিষয়াবলি',
      titleBn: item.titleBn,
      subtitleBn: item.subtitleBn,
      studyNotesBn: item.studyNotesBn,
      questions: item.questions,
      order: 8001 + idx,
    })
  ),
  ...SPECIAL_TOPICS_LIST.map((item, idx) =>
    makeSpecialFeatureRecord({
      id: `sf_special_${idx + 1}`,
      hubKey: 'f5_special_topics',
      hubTitleBn: 'স্পেশাল টপিক্স',
      titleBn: item.titleBn,
      subtitleBn: item.subtitleBn,
      studyNotesBn: item.studyNotesBn,
      questions: item.questions,
      order: 8101 + idx,
    })
  ),
  ...SPECIAL_RECENT_QA_LIST.map((item, idx) =>
    makeSpecialFeatureRecord({
      id: `sf_qa_${idx + 1}`,
      hubKey: 'f5_recent_qa',
      hubTitleBn: 'সাম্প্রতিক প্রশ্নোত্তর',
      titleBn: item.titleBn,
      subtitleBn: item.subtitleBn,
      studyNotesBn: item.studyNotesBn,
      questions: item.questions,
      order: 8201 + idx,
    })
  ),
  ...SPECIAL_CHAPTER_DETAILS_TOPICS.map((item, idx) =>
    makeSpecialFeatureRecord({
      id: `sf_chap_${idx + 1}`,
      hubKey: 'f5_chapter_details',
      hubTitleBn: 'অধ্যায় ভিত্তিক টপিক্স',
      titleBn: item.titleBn,
      subtitleBn: item.subtitleBn,
      studyNotesBn: item.studyNotesBn,
      questions: item.questions,
      order: 8301 + idx,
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
  DEFAULT_CONFUSION_FORMAT_SEED,
];
