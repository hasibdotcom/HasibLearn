import { FormatQuestionItem, UniversalFormatRecord } from '../types/universalFormat';

function makeJobQuestion(
  id: string,
  formatId: string,
  order: number,
  questionBn: string,
  optionsBn: [string, string, string, string],
  correctIndex: number,
  explanationBn: string,
  tags: string[]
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
    shortcutFormulaBn: '',
    status: 'published',
    order,
    isDeleted: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

function makeRecord(params: {
  id: string;
  titleBn: string;
  titleEn?: string;
  subtitleBn?: string;
  descriptionBn?: string;
  iconName?: string;
  order: number;
  accessLevel?: 'free' | 'locked' | 'premium';
  metadata: Record<string, any>;
  questions?: FormatQuestionItem[];
}): UniversalFormatRecord {
  return {
    id: params.id,
    key: params.id,
    categoryGroup: 'job_solution',
    titleBn: params.titleBn,
    titleEn: params.titleEn || params.titleBn,
    subtitleBn: params.subtitleBn || '',
    subtitleEn: params.subtitleBn || '',
    descriptionBn: params.descriptionBn || '',
    iconName: params.iconName || 'FileText',
    themeColor: 'from-emerald-600 to-teal-700',
    order: params.order,
    accessLevel: params.accessLevel || 'free',
    status: 'published',
    questions: params.questions || [],
    exams: [],
    videos: [],
    pdfs: [],
    files: [],
    metadata: params.metadata,
    isSystemDefault: true,
    isDeleted: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

// ============================================================================
// 1. শিক্ষক নিয়োগ (TEACHER RECRUITMENT) — Categories, Years, Question Papers
// ============================================================================

export const TEACHER_RECRUITMENT_CATEGORIES: UniversalFormatRecord[] = [
  makeRecord({
    id: 'tr_cat_secondary_asst',
    titleBn: 'মাধ্যমিক বিদ্যালয় সহকারী শিক্ষক',
    titleEn: 'Secondary School Assistant Teacher',
    subtitleBn: 'সরকারি মাধ্যমিক বিদ্যালয় সহকারী শিক্ষক নিয়োগ পরীক্ষা',
    iconName: 'School',
    order: 301,
    accessLevel: 'free',
    metadata: { section: 'teacher_recruitment', subType: 'category' },
  }),
  makeRecord({
    id: 'tr_cat_primary_head',
    titleBn: 'প্রাথমিক বিদ্যালয় প্রধান শিক্ষক',
    titleEn: 'Primary School Head Teacher',
    subtitleBn: 'সরকারি প্রাথমিক বিদ্যালয় প্রধান শিক্ষক নিয়োগ পরীক্ষা',
    iconName: 'Award',
    order: 302,
    accessLevel: 'free',
    metadata: { section: 'teacher_recruitment', subType: 'category' },
  }),
  makeRecord({
    id: 'tr_cat_primary_asst',
    titleBn: 'প্রাথমিক বিদ্যালয় সহকারী শিক্ষক',
    titleEn: 'Primary School Assistant Teacher',
    subtitleBn: 'সরকারি প্রাথমিক বিদ্যালয় সহকারী শিক্ষক নিয়োগ পরীক্ষা',
    iconName: 'GraduationCap',
    order: 303,
    accessLevel: 'locked',
    metadata: { section: 'teacher_recruitment', subType: 'category' },
  }),
  makeRecord({
    id: 'tr_cat_ntrca_school',
    titleBn: 'বেসরকারি শিক্ষক নিবন্ধন ও প্রত্যয়ন পরীক্ষা',
    titleEn: 'NTRCA School Level Registration Exam',
    subtitleBn: 'বেসরকারি শিক্ষা প্রতিষ্ঠানের স্কুল ও সমপর্যায়ের শিক্ষক নিবন্ধন',
    iconName: 'BookOpen',
    order: 304,
    accessLevel: 'locked',
    metadata: { section: 'teacher_recruitment', subType: 'category' },
  }),
  makeRecord({
    id: 'tr_cat_ntrca_lecturer',
    titleBn: 'বেসরকারি প্রভাষক নিবন্ধন ও প্রত্যয়ন পরীক্ষা',
    titleEn: 'NTRCA College Lecturer Registration Exam',
    subtitleBn: 'বেসরকারি কলেজ ও সমপর্যায়ের প্রভাষক নিবন্ধন পরীক্ষা',
    iconName: 'Briefcase',
    order: 305,
    accessLevel: 'locked',
    metadata: { section: 'teacher_recruitment', subType: 'category' },
  }),
];

export const TEACHER_RECRUITMENT_YEARS: UniversalFormatRecord[] = [
  { year: 2026, titleBn: '২০২৬ সালের পরীক্ষার প্রশ্নপত্র', access: 'free' as const, order: 320 },
  { year: 2025, titleBn: '২০২৫ সালের পরীক্ষার প্রশ্নপত্র', access: 'locked' as const, order: 321 },
  { year: 2024, titleBn: '২০২৪ সালের পরীক্ষার প্রশ্নপত্র', access: 'locked' as const, order: 322 },
  { year: 2023, titleBn: '২০২৩ সালের পরীক্ষার প্রশ্নপত্র', access: 'locked' as const, order: 323 },
  { year: 2022, titleBn: '২০২২ সালের পরীক্ষার প্রশ্নপত্র', access: 'locked' as const, order: 324 },
  { year: 2021, titleBn: '২০২১ সালের পরীক্ষার প্রশ্নপত্র', access: 'locked' as const, order: 325 },
  { year: 2020, titleBn: '২০২০ সালের পরীক্ষার প্রশ্নপত্র', access: 'locked' as const, order: 326 },
  { year: 2019, titleBn: '২০১৯ সালের পরীক্ষার প্রশ্নপত্র', access: 'locked' as const, order: 327 },
].map((y) =>
  makeRecord({
    id: `tr_yr_${y.year}`,
    titleBn: y.titleBn,
    titleEn: `${y.year} Teacher Recruitment Question Papers`,
    subtitleBn: `${y.year}`,
    iconName: 'Calendar',
    order: y.order,
    accessLevel: y.access,
    metadata: { section: 'teacher_recruitment', subType: 'year', year: y.year },
  })
);

export const TEACHER_RECRUITMENT_PAPERS: UniversalFormatRecord[] = [
  makeRecord({
    id: 'tr_paper_sec_2026',
    titleBn: 'মাধ্যমিক বিদ্যালয় সহকারী শিক্ষক নিয়োগ পরীক্ষা - ২০২৬',
    subtitleBn: '২০২৬ সাল • পূর্ণমান: ১০০',
    order: 341,
    accessLevel: 'free',
    metadata: {
      section: 'teacher_recruitment',
      subType: 'paper',
      categoryId: 'tr_cat_secondary_asst',
      year: 2026,
      examDate: 'মার্চ, ২০২৬',
    },
    questions: [
      makeJobQuestion(
        'q_tr_sec26_1',
        'tr_paper_sec_2026',
        1,
        '‘অগ্নিবীণা’ কাব্যগ্রন্থের প্রথম কবিতা কোনটি?',
        ['বিদ্রোহী', 'প্রলয়োল্লাস', 'কামাল পাশা', 'খেয়াপারের তরণী'],
        1,
        'কাজী নজরুল ইসলামের প্রথম কাব্যগ্রন্থ ‘অগ্নিবীণা’ (১৯২২)-এর প্রথম কবিতা হলো ‘প্রলয়োল্লাস’।',
        ['বাংলা সাহিত্য', 'কাজী নজরুল ইসলাম']
      ),
      makeJobQuestion(
        'q_tr_sec26_2',
        'tr_paper_sec_2026',
        2,
        'Choose the correct passive form of: "Who taught you English?"',
        [
          'By whom were you taught English?',
          'By whom was you taught English?',
          'Who was taught you English?',
          'By whom English was taught to you?',
        ],
        0,
        '"Who" দিয়ে শুরু হওয়া Interrogative বাক্যের Passive করার নিয়ম: By whom + auxiliary verb + object কে subject + V3।',
        ['English Grammar', 'Voice']
      ),
      makeJobQuestion(
        'q_tr_sec26_3',
        'tr_paper_sec_2026',
        3,
        '১ থেকে ১০০ পর্যন্ত মৌলিক সংখ্যা কয়টি?',
        ['২৪টি', '২৫টি', '২৬টি', '২৭টি'],
        1,
        '১ থেকে ১০০ পর্যন্ত মোট ২৫টি মৌলিক সংখ্যা রয়েছে (যেমন: ২, ৩, ৫, ৭, ..., ৯৭)।',
        ['গাণিতিক যুক্তি', 'মৌলিক সংখ্যা']
      ),
      makeJobQuestion(
        'q_tr_sec26_4',
        'tr_paper_sec_2026',
        4,
        'বাংলাদেশের জাতীয় শিক্ষানীতি কত সালে প্রণীত হয়?',
        ['২০০৯ সালে', '২০১০ সালে', '২০১২ সালে', '২০১৫ সালে'],
        1,
        'বর্তমান জাতীয় শিক্ষানীতি ২০১০ সালে জাতীয় সংসদে অনুমোদিত হয়।',
        ['বাংলাদেশ বিষয়াবলি', 'শিক্ষা']
      ),
    ],
  }),
  makeRecord({
    id: 'tr_paper_prim_head_2026',
    titleBn: 'প্রাথমিক বিদ্যালয় প্রধান শিক্ষক নিয়োগ পরীক্ষা - ২০২৬',
    subtitleBn: '২০২৬ সাল • সেট-ক',
    order: 342,
    accessLevel: 'free',
    metadata: {
      section: 'teacher_recruitment',
      subType: 'paper',
      categoryId: 'tr_cat_primary_head',
      year: 2026,
      examDate: 'ফেব্রুয়ারি, ২০২৬',
    },
    questions: [
      makeJobQuestion(
        'q_tr_ph26_1',
        'tr_paper_prim_head_2026',
        1,
        'সন্ধি বিচ্ছেদ করুন: ‘নাবিক’',
        ['না + ইক', 'নৌ + ইক', 'নো + ইক', 'ন + আবিক'],
        1,
        'স্বরসন্ধির নিয়ম অনুযায়ী নৌ + ইক = নাবিক (ঔ + ই = আব্‌ + ই)।',
        ['বাংলা ব্যাকরণ', 'সন্ধি']
      ),
      makeJobQuestion(
        'q_tr_ph26_2',
        'tr_paper_prim_head_2026',
        2,
        'Which one is a plural noun?',
        ['Mathematics', 'News', 'Cattle', 'Physics'],
        2,
        '"Cattle" দেখতে Singular হলেও এটি সর্বদা Plural Noun হিসেবে ব্যবহৃত হয়।',
        ['English Grammar', 'Number']
      ),
      makeJobQuestion(
        'q_tr_ph26_3',
        'tr_paper_prim_head_2026',
        3,
        'ত্রিভুজের তিন কোণের সমষ্টি কত ডিগ্রি?',
        ['৯০°', '১৮০°', '২৭০°', '৩৬০°'],
        1,
        'যেকোনো ইউক্লিডীয় ত্রিভুজের তিন অভ্যন্তরীণ কোণের সমষ্টি ১৮০° বা দুই সমকোণ।',
        ['গাণিতিক যুক্তি', 'জ্যামিতি']
      ),
    ],
  }),
  makeRecord({
    id: 'tr_paper_prim_asst_2025',
    titleBn: 'প্রাথমিক বিদ্যালয় সহকারী শিক্ষক নিয়োগ (১ম ধাপ - ২০২৫)',
    subtitleBn: '২০২৫ সাল • পূর্ণমান: ৮০',
    order: 343,
    accessLevel: 'free',
    metadata: {
      section: 'teacher_recruitment',
      subType: 'paper',
      categoryId: 'tr_cat_primary_asst',
      year: 2025,
      examDate: 'ডিসেম্বর, ২০২৫',
    },
    questions: [
      makeJobQuestion(
        'q_tr_pa25_1',
        'tr_paper_prim_asst_2025',
        1,
        '‘সবুজপত্র’ পত্রিকাটির সম্পাদক কে ছিলেন?',
        ['রবীন্দ্রনাথ ঠাকুর', 'প্রমথ চৌধুরী', 'সত্যেন্দ্রনাথ দত্ত', 'বঙ্কিমচন্দ্র চট্টোপাধ্যায়'],
        1,
        '১৯১৪ সালে প্রমথ চৌধুরীর সম্পাদনায় ‘সবুজপত্র’ পত্রিকাটি প্রকাশিত হয়। বাংলা চলিত রীতির প্রবর্তনে এর ভূমিকা অপরিসীম।',
        ['বাংলা সাহিত্য', 'পত্রিকা']
      ),
      makeJobQuestion(
        'q_tr_pa25_2',
        'tr_paper_prim_asst_2025',
        2,
        'দুটি সংখ্যার অনুপাত ৫ : ৭ এবং তাদের গ.সা.গু ৪ হলে, সংখ্যা দুটির ল.সা.গু কত?',
        ['১২০', '১৪০', '১৬০', '২০০'],
        1,
        'সংখ্যা দুটি ৫×৪ = ২০ এবং ৭×৪ = ২৮। ল.সা.গু = ৪ × ৫ × ৭ = ১৪০।',
        ['গাণিতিক যুক্তি', 'ল.সা.গু ও গ.সা.গু']
      ),
      makeJobQuestion(
        'q_tr_pa25_3',
        'tr_paper_prim_asst_2025',
        3,
        'The synonym of "Benevolent" is—',
        ['Cruel', 'Kind', 'Selfish', 'Hostile'],
        1,
        '"Benevolent" অর্থ পরোপকারী বা দয়ালু, যার সমার্থক শব্দ (Synonym) হলো "Kind"।',
        ['English Vocabulary', 'Synonym']
      ),
    ],
  }),
  makeRecord({
    id: 'tr_paper_ntrca_school_2024',
    titleBn: '১৮তম শিক্ষক নিবন্ধন পরীক্ষা (স্কুল পর্যায়) - ২০২৪',
    subtitleBn: '২০২৪ সাল • NTRCA',
    order: 344,
    accessLevel: 'free',
    metadata: {
      section: 'teacher_recruitment',
      subType: 'paper',
      categoryId: 'tr_cat_ntrca_school',
      year: 2024,
      examDate: '১৫ মার্চ, ২০২৪',
    },
    questions: [
      makeJobQuestion(
        'q_tr_nt18s_1',
        'tr_paper_ntrca_school_2024',
        1,
        '‘কারক’ শব্দের অর্থ কী?',
        ['যা ক্রিয়া সম্পাদন করে', 'যা বাক্য সাজায়', 'যা অর্থ প্রকাশ করে', 'যা শব্দ গঠন করে'],
        0,
        'কৃ + অক = কারক, যার ব্যুৎপত্তিগত অর্থ হলো—যা ক্রিয়া সম্পাদন করে।',
        ['বাংলা ব্যাকরণ', 'কারক']
      ),
      makeJobQuestion(
        'q_tr_nt18s_2',
        'tr_paper_ntrca_school_2024',
        2,
        'বাংলাদেশের দীর্ঘতম নদী কোনটি?',
        ['পদ্মা', 'মেঘনা', 'যমুনা', 'সুরমা'],
        1,
        'বাংলাদেশের অভ্যন্তরে প্রবাহিত দীর্ঘতম ও প্রশস্ততম নদী হলো মেঘনা।',
        ['বাংলাদেশ বিষয়াবলি', 'নদ-নদী']
      ),
    ],
  }),
  makeRecord({
    id: 'tr_paper_ntrca_lect_2023',
    titleBn: '১৭তম প্রভাষক নিবন্ধন পরীক্ষা (কলেজ পর্যায়) - ২০২৩',
    subtitleBn: '২০২৩ সাল • NTRCA',
    order: 345,
    accessLevel: 'free',
    metadata: {
      section: 'teacher_recruitment',
      subType: 'paper',
      categoryId: 'tr_cat_ntrca_lecturer',
      year: 2023,
      examDate: '৩০ ডিসেম্বর, ২০২৩',
    },
    questions: [
      makeJobQuestion(
        'q_tr_nt17l_1',
        'tr_paper_ntrca_lect_2023',
        1,
        'বাংলা সাহিত্যের অন্ধকার যুগ বলা হয় কোন সময়কালকে?',
        ['৬৫০–১২০০ খ্রি.', '১২০১–১৩৫০ খ্রি.', '১৩৫১–১৮০০ খ্রি.', '১৮০১–১৯০০ খ্রি.'],
        1,
        'বাংলা সাহিত্যের ১২০১ থেকে ১৩৫০ খ্রিস্টাব্দ পর্যন্ত সময়কালকে অন্ধকার যুগ বলা হয়।',
        ['বাংলা সাহিত্য', 'যুগবিভাগ']
      ),
      makeJobQuestion(
        'q_tr_nt17l_2',
        'tr_paper_ntrca_lect_2023',
        2,
        'He is good ___ mathematics.',
        ['in', 'at', 'on', 'for'],
        1,
        'কোনো বিষয়ে দক্ষতা বোঝাতে "good"-এর পর Appropriate Preposition হিসেবে "at" বসে।',
        ['English Grammar', 'Preposition']
      ),
    ],
  }),
  makeRecord({
    id: 'tr_paper_prim_asst_2022',
    titleBn: 'প্রাথমিক বিদ্যালয় সহকারী শিক্ষক নিয়োগ (৩য় ধাপ - ২০২২)',
    subtitleBn: '২০২২ সাল • পূর্ণমান: ৮০',
    order: 346,
    accessLevel: 'free',
    metadata: {
      section: 'teacher_recruitment',
      subType: 'paper',
      categoryId: 'tr_cat_primary_asst',
      year: 2022,
      examDate: '৩ জুন, ২০২২',
    },
    questions: [
      makeJobQuestion(
        'q_tr_pa22_1',
        'tr_paper_prim_asst_2022',
        1,
        'কোন বানানটি শুদ্ধ?',
        ['মুমূর্ষু', 'মুমুর্ষু', 'মুমূর্ষ', 'মমূর্ষু'],
        0,
        'শুদ্ধ বানান হলো ‘মুমূর্ষু’ (ম-এ হ্রস্ব-উ, ম-এ দীর্ঘ-ঊ, ষ-এ হ্রস্ব-উ রেফ)।',
        ['বাংলা ব্যাকরণ', 'বানান শুদ্ধি']
      ),
      makeJobQuestion(
        'q_tr_pa22_2',
        'tr_paper_prim_asst_2022',
        2,
        'a + b = 5 এবং a - b = 3 হলে, ab-এর মান কত?',
        ['2', '4', '6', '8'],
        1,
        'ab = {(a+b)/2}² - {(a-b)/2}² = (5/2)² - (3/2)² = 25/4 - 9/4 = 16/4 = 4।',
        ['গাণিতিক যুক্তি', 'বীজগণিত']
      ),
    ],
  }),
  makeRecord({
    id: 'tr_paper_sec_2019',
    titleBn: 'সরকারি মাধ্যমিক বিদ্যালয় সহকারী শিক্ষক নিয়োগ পরীক্ষা - ২০১৯',
    subtitleBn: '২০১৯ সাল • PSC',
    order: 347,
    accessLevel: 'free',
    metadata: {
      section: 'teacher_recruitment',
      subType: 'paper',
      categoryId: 'tr_cat_secondary_asst',
      year: 2019,
      examDate: '৬ সেপ্টেম্বর, ২০১৯',
    },
    questions: [
      makeJobQuestion(
        'q_tr_sec19_1',
        'tr_paper_sec_2019',
        1,
        '‘তাসের ঘর’ বাগধারাটির অর্থ কী?',
        ['দীর্ঘস্থায়ী', 'ক্ষণস্থায়ী', 'শক্তিশালী', 'সাজানো'],
        1,
        '‘তাসের ঘর’ বাগধারাটির অর্থ ক্ষণস্থায়ী বা ভঙ্গুর বস্তু।',
        ['বাংলা ব্যাকরণ', 'বাগধারা']
      ),
      makeJobQuestion(
        'q_tr_sec19_2',
        'tr_paper_sec_2019',
        2,
        'পানির রাসায়নিক সংকেত কোনটি?',
        ['H2O', 'CO2', 'NaCl', 'H2SO4'],
        0,
        'পানির অণু দুটি হাইড্রোজেন (H) ও একটি অক্সিজেন (O) পরমাণু নিয়ে গঠিত: H₂O।',
        ['সাধারণ বিজ্ঞান', 'রসায়ন']
      ),
    ],
  }),
];

// ============================================================================
// 2. ব্যাংক জবস (BANK JOBS) — Categories, Years, Question Papers
// ============================================================================

export const BANK_JOB_CATEGORIES: UniversalFormatRecord[] = [
  makeRecord({
    id: 'bank_cat_bb',
    titleBn: 'Bangladesh Bank',
    titleEn: 'Bangladesh Bank',
    subtitleBn: 'বাংলাদেশ ব্যাংক (AD, Officer General, Cash ও IT)',
    iconName: 'Landmark',
    order: 401,
    accessLevel: 'free',
    metadata: { section: 'bank_jobs', subType: 'category' },
  }),
  makeRecord({
    id: 'bank_cat_combined',
    titleBn: 'Combined Bank (সমন্বিত ব্যাংক)',
    titleEn: 'Combined Bank',
    subtitleBn: 'ব্যাংকার্স সিলেকশন কমিটি (BSC) সমন্বিত ব্যাংক নিয়োগ',
    iconName: 'Building2',
    order: 402,
    accessLevel: 'free',
    metadata: { section: 'bank_jobs', subType: 'category' },
  }),
  makeRecord({
    id: 'bank_cat_pubali',
    titleBn: 'Pubali Bank Ltd',
    titleEn: 'Pubali Bank Ltd',
    subtitleBn: 'পূবালী ব্যাংক পিএলসি নিয়োগ পরীক্ষা',
    iconName: 'Landmark',
    order: 403,
    accessLevel: 'locked',
    metadata: { section: 'bank_jobs', subType: 'category' },
  }),
  makeRecord({
    id: 'bank_cat_krishi',
    titleBn: 'Bangladesh Krishi Bank',
    titleEn: 'Bangladesh Krishi Bank',
    subtitleBn: 'বাংলাদেশ কৃষি ব্যাংক (BKB) নিয়োগ পরীক্ষা',
    iconName: 'Landmark',
    order: 404,
    accessLevel: 'locked',
    metadata: { section: 'bank_jobs', subType: 'category' },
  }),
  makeRecord({
    id: 'bank_cat_rupali',
    titleBn: 'Rupali Bank Ltd',
    titleEn: 'Rupali Bank Ltd',
    subtitleBn: 'রূপালী ব্যাংক পিএলসি নিয়োগ পরীক্ষা',
    iconName: 'Landmark',
    order: 405,
    accessLevel: 'locked',
    metadata: { section: 'bank_jobs', subType: 'category' },
  }),
  makeRecord({
    id: 'bank_cat_janata',
    titleBn: 'Janata Bank Ltd',
    titleEn: 'Janata Bank Ltd',
    subtitleBn: 'জনতা ব্যাংক পিএলসি (EO / AEO) নিয়োগ পরীক্ষা',
    iconName: 'Landmark',
    order: 406,
    accessLevel: 'locked',
    metadata: { section: 'bank_jobs', subType: 'category' },
  }),
  makeRecord({
    id: 'bank_cat_alarafah',
    titleBn: 'Al-Arafah Islami Bank Limited',
    titleEn: 'Al-Arafah Islami Bank Limited',
    subtitleBn: 'আল-আরাফাহ্ ইসলামী ব্যাংক লিমিটেড MTO ও অফিসার',
    iconName: 'Landmark',
    order: 407,
    accessLevel: 'locked',
    metadata: { section: 'bank_jobs', subType: 'category' },
  }),
  makeRecord({
    id: 'bank_cat_asia',
    titleBn: 'Bank Asia Ltd',
    titleEn: 'Bank Asia Ltd',
    subtitleBn: 'ব্যাংক এশিয়া পিএলসি নিয়োগ পরীক্ষা',
    iconName: 'Landmark',
    order: 408,
    accessLevel: 'locked',
    metadata: { section: 'bank_jobs', subType: 'category' },
  }),
  makeRecord({
    id: 'bank_cat_others',
    titleBn: 'অন্যান্য ব্যাংকের নিয়োগ পরীক্ষা',
    titleEn: 'Other Banks Recruitment Exams',
    subtitleBn: 'সোনালী, অগ্রণী, প্রাইম, ডাচ-বাংলা, ইসলামী ও অন্যান্য ব্যাংক',
    iconName: 'Briefcase',
    order: 409,
    accessLevel: 'locked',
    metadata: { section: 'bank_jobs', subType: 'category' },
  }),
];

export const BANK_JOB_YEARS: UniversalFormatRecord[] = [
  { year: 2026, titleBn: '২০২৬ সালের পরীক্ষার প্রশ্নপত্র', access: 'free' as const, order: 420 },
  { year: 2025, titleBn: '২০২৫ সালের পরীক্ষার প্রশ্নপত্র', access: 'locked' as const, order: 421 },
  { year: 2024, titleBn: '২০২৪ সালের পরীক্ষার প্রশ্নপত্র', access: 'locked' as const, order: 422 },
  { year: 2023, titleBn: '২০২৩ সালের পরীক্ষার প্রশ্নপত্র', access: 'locked' as const, order: 423 },
  { year: 2022, titleBn: '২০২২ সালের পরীক্ষার প্রশ্নপত্র', access: 'locked' as const, order: 424 },
  { year: 2021, titleBn: '২০২১ সালের পরীক্ষার প্রশ্নপত্র', access: 'locked' as const, order: 425 },
  { year: 2020, titleBn: '২০২০ সালের পরীক্ষার প্রশ্নপত্র', access: 'locked' as const, order: 426 },
  { year: 2019, titleBn: '২০১৯ সালের পরীক্ষার প্রশ্নপত্র', access: 'locked' as const, order: 427 },
  { year: 0, titleBn: 'অন্যান্য বছর', access: 'locked' as const, order: 428 },
].map((y) =>
  makeRecord({
    id: y.year === 0 ? 'bank_yr_other' : `bank_yr_${y.year}`,
    titleBn: y.titleBn,
    titleEn: y.year === 0 ? 'Other Years Bank Question Papers' : `${y.year} Bank Question Papers`,
    subtitleBn: y.year === 0 ? '২০১৯ পূর্ববর্তী সকল বছর' : `${y.year}`,
    iconName: 'Calendar',
    order: y.order,
    accessLevel: y.access,
    metadata: { section: 'bank_jobs', subType: 'year', year: y.year },
  })
);

export const BANK_JOB_PAPERS: UniversalFormatRecord[] = [
  makeRecord({
    id: 'bank_paper_bb_ad_2026',
    titleBn: 'Bangladesh Bank Assistant Director (AD) Preliminary - 2026',
    subtitleBn: '২০২৬ সাল • Bangladesh Bank',
    order: 441,
    accessLevel: 'free',
    metadata: {
      section: 'bank_jobs',
      subType: 'paper',
      categoryId: 'bank_cat_bb',
      year: 2026,
      examDate: 'এপ্রিল, ২০২৬',
    },
    questions: [
      makeJobQuestion(
        'q_bk_bb26_1',
        'bank_paper_bb_ad_2026',
        1,
        'What is the full form of "RTGS" in the banking system of Bangladesh?',
        [
          'Real Time Gross Settlement',
          'Rapid Transfer General System',
          'Real Time Gateway Service',
          'Reserve Transfer Gross System',
        ],
        0,
        'RTGS stands for Real Time Gross Settlement, used for instant high-value interbank fund transfers.',
        ['Banking Knowledge', 'Bangladesh Bank']
      ),
      makeJobQuestion(
        'q_bk_bb26_2',
        'bank_paper_bb_ad_2026',
        2,
        'If x + 1/x = 4, what is the value of x² + 1/x²?',
        ['12', '14', '16', '18'],
        1,
        'Formula: x² + 1/x² = (x + 1/x)² - 2 = 4² - 2 = 16 - 2 = 14.',
        ['Mathematics', 'Algebra']
      ),
      makeJobQuestion(
        'q_bk_bb26_3',
        'bank_paper_bb_ad_2026',
        3,
        'Which word is correctly spelled?',
        ['Accommodate', 'Acommodate', 'Accomodate', 'Acomodate'],
        0,
        '"Accommodate" contains double "c" and double "m".',
        ['English', 'Spelling']
      ),
      makeJobQuestion(
        'q_bk_bb26_4',
        'bank_paper_bb_ad_2026',
        4,
        'বাংলাদেশ ব্যাংকের বর্তমান প্রধান কার্যালয় কোথায় অবস্থিত?',
        ['মতিঝিল, ঢাকা', 'আগারগাঁও, ঢাকা', 'দিলকুশা, ঢাকা', 'কারওয়ান বাজার, ঢাকা'],
        0,
        'বাংলাদেশ ব্যাংকের প্রধান কার্যালয় ঢাকার মতিঝিল বাণিজ্যিক এলাকায় অবস্থিত।',
        ['সাধারণ জ্ঞান', 'ব্যাংকিং']
      ),
    ],
  }),
  makeRecord({
    id: 'bank_paper_combined_so_2026',
    titleBn: 'Combined Bank Senior Officer (SO) Preliminary - 2026',
    subtitleBn: '২০২৬ সাল • BSC',
    order: 442,
    accessLevel: 'free',
    metadata: {
      section: 'bank_jobs',
      subType: 'paper',
      categoryId: 'bank_cat_combined',
      year: 2026,
      examDate: 'ফেব্রুয়ারি, ২০২৬',
    },
    questions: [
      makeJobQuestion(
        'q_bk_cb26_1',
        'bank_paper_combined_so_2026',
        1,
        'A shopkeeper buys an article for Tk. 400 and sells it at a profit of 25%. What is the selling price?',
        ['Tk. 480', 'Tk. 500', 'Tk. 520', 'Tk. 525'],
        1,
        'Selling Price = 400 + (25% of 400) = 400 + 100 = Tk. 500.',
        ['Mathematics', 'Profit & Loss']
      ),
      makeJobQuestion(
        'q_bk_cb26_2',
        'bank_paper_combined_so_2026',
        2,
        'Which organization regulates the scheduled banks in Bangladesh?',
        ['BSEC', 'Bangladesh Bank', 'NBR', 'Ministry of Finance'],
        1,
        'Bangladesh Bank is the central bank and primary regulator of all scheduled banks in Bangladesh.',
        ['Banking', 'General Knowledge']
      ),
      makeJobQuestion(
        'q_bk_cb26_3',
        'bank_paper_combined_so_2026',
        3,
        '‘সবার উপরে মানুষ সত্য, তাহার উপরে নাই’ — চরণটির রচয়িতা কে?',
        ['চণ্ডীদাস', 'বিদ্যাপতি', 'জ্ঞানদাস', 'মুকুন্দরাম'],
        0,
        'মানবতাবাদী এই বিখ্যাত চরণটির রচয়িতা মধ্যযুগের কবি চণ্ডীদাস।',
        ['বাংলা সাহিত্য', 'মধ্যযুগ']
      ),
    ],
  }),
  makeRecord({
    id: 'bank_paper_combined_og_2025',
    titleBn: 'Combined Bank Officer (General) Exam - 2025',
    subtitleBn: '২০২৫ সাল • BSC',
    order: 443,
    accessLevel: 'free',
    metadata: {
      section: 'bank_jobs',
      subType: 'paper',
      categoryId: 'bank_cat_combined',
      year: 2025,
      examDate: 'নভেম্বর, ২০২৫',
    },
    questions: [
      makeJobQuestion(
        'q_bk_cb25_1',
        'bank_paper_combined_og_2025',
        1,
        'What is the interest on Tk. 1,000 for 2 years at 8% simple interest per annum?',
        ['Tk. 120', 'Tk. 150', 'Tk. 160', 'Tk. 180'],
        2,
        'Simple Interest I = P × r × t = 1000 × (8/100) × 2 = Tk. 160.',
        ['Mathematics', 'Interest']
      ),
      makeJobQuestion(
        'q_bk_cb25_2',
        'bank_paper_combined_og_2025',
        2,
        'In computer terminology, what does "URL" stand for?',
        [
          'Uniform Resource Locator',
          'Universal Reference Link',
          'Unified Resource Language',
          'User Retrieval Locator',
        ],
        0,
        'URL stands for Uniform Resource Locator, the address of a web resource.',
        ['Computer & ICT', 'Internet']
      ),
    ],
  }),
  makeRecord({
    id: 'bank_paper_pubali_2024',
    titleBn: 'Pubali Bank Ltd Junior Officer (Cash) Exam - 2024',
    subtitleBn: '২০২৪ সাল • Pubali Bank',
    order: 444,
    accessLevel: 'free',
    metadata: {
      section: 'bank_jobs',
      subType: 'paper',
      categoryId: 'bank_cat_pubali',
      year: 2024,
      examDate: 'আগস্ট, ২০২৪',
    },
    questions: [
      makeJobQuestion(
        'q_bk_pub24_1',
        'bank_paper_pubali_2024',
        1,
        'Choose the correct antonym of "Abundant".',
        ['Plentiful', 'Scarce', 'Ample', 'Rich'],
        1,
        '"Abundant" অর্থ প্রচুর বা পর্যাপ্ত; এর বিপরীত শব্দ (Antonym) হলো "Scarce" (দুর্লভ/অপ্রতুল)।',
        ['English Vocabulary', 'Antonym']
      ),
      makeJobQuestion(
        'q_bk_pub24_2',
        'bank_paper_pubali_2024',
        2,
        'What is 15% of 240?',
        ['32', '36', '40', '42'],
        1,
        '15% of 240 = (15 / 100) × 240 = 36.',
        ['Mathematics', 'Percentage']
      ),
    ],
  }),
  makeRecord({
    id: 'bank_paper_krishi_2023',
    titleBn: 'Bangladesh Krishi Bank Officer (Cash) Exam - 2023',
    subtitleBn: '২০২৩ সাল • BKB',
    order: 445,
    accessLevel: 'free',
    metadata: {
      section: 'bank_jobs',
      subType: 'paper',
      categoryId: 'bank_cat_krishi',
      year: 2023,
      examDate: 'মে, ২০২৩',
    },
    questions: [
      makeJobQuestion(
        'q_bk_bkb23_1',
        'bank_paper_krishi_2023',
        1,
        'বাংলাদেশ কৃষি ব্যাংক কত সালে প্রতিষ্ঠিত হয়?',
        ['১৯৭১ সালে', '১৯৭২ সালে', '১৯৭৩ সালে', '১৯৭৫ সালে'],
        2,
        'বাংলাদেশ কৃষি ব্যাংক ১৯৭৩ সালের ১ এপ্রিল রাষ্ট্রপতির আদেশ নং ২৭ অনুযায়ী প্রতিষ্ঠিত হয়।',
        ['ব্যাংকিং সাধারণ জ্ঞান']
      ),
    ],
  }),
  makeRecord({
    id: 'bank_paper_rupali_2022',
    titleBn: 'Rupali Bank Ltd Senior Officer Exam - 2022',
    subtitleBn: '২০২২ সাল • Rupali Bank',
    order: 446,
    accessLevel: 'free',
    metadata: {
      section: 'bank_jobs',
      subType: 'paper',
      categoryId: 'bank_cat_rupali',
      year: 2022,
      examDate: 'অক্টোবর, ২০২২',
    },
    questions: [
      makeJobQuestion(
        'q_bk_rup22_1',
        'bank_paper_rupali_2022',
        1,
        'If a train travels at 60 km/h, how much distance will it cover in 45 minutes?',
        ['40 km', '45 km', '50 km', '55 km'],
        1,
        '45 minutes = 3/4 hour. Distance = Speed × Time = 60 × (3/4) = 45 km.',
        ['Mathematics', 'Time & Distance']
      ),
    ],
  }),
  makeRecord({
    id: 'bank_paper_janata_2021',
    titleBn: 'Janata Bank Ltd Executive Officer (EO) Exam - 2021',
    subtitleBn: '২০২১ সাল • Janata Bank',
    order: 447,
    accessLevel: 'free',
    metadata: {
      section: 'bank_jobs',
      subType: 'paper',
      categoryId: 'bank_cat_janata',
      year: 2021,
      examDate: 'জুলাই, ২০২১',
    },
    questions: [
      makeJobQuestion(
        'q_bk_jan21_1',
        'bank_paper_janata_2021',
        1,
        'Which protocol is used to send emails over the internet?',
        ['HTTP', 'FTP', 'SMTP', 'SNMP'],
        2,
        'SMTP (Simple Mail Transfer Protocol) is used for sending email messages.',
        ['Computer & ICT', 'Networking']
      ),
    ],
  }),
  makeRecord({
    id: 'bank_paper_alarafah_2020',
    titleBn: 'Al-Arafah Islami Bank MTO Recruitment Exam - 2020',
    subtitleBn: '২০২০ সাল • AIBL',
    order: 448,
    accessLevel: 'free',
    metadata: {
      section: 'bank_jobs',
      subType: 'paper',
      categoryId: 'bank_cat_alarafah',
      year: 2020,
      examDate: 'ফেব্রুয়ারি, ২০২০',
    },
    questions: [
      makeJobQuestion(
        'q_bk_aib20_1',
        'bank_paper_alarafah_2020',
        1,
        'কোন সমাসটি দ্বিগু সমাসের উদাহরণ?',
        ['চৌরাস্তা', 'নীলপদ্ম', 'সিংহাসন', 'দম্পতি'],
        0,
        '‘চৌ (চার) রাস্তার সমাহার = চৌরাস্তা’ হলো সংখ্যাবাচক দ্বিগু সমাসের উদাহরণ।',
        ['বাংলা ব্যাকরণ', 'সমাস']
      ),
    ],
  }),
  makeRecord({
    id: 'bank_paper_asia_2019',
    titleBn: 'Bank Asia Ltd Management Trainee Officer (MTO) - 2019',
    subtitleBn: '২০১৯ সাল • Bank Asia',
    order: 449,
    accessLevel: 'free',
    metadata: {
      section: 'bank_jobs',
      subType: 'paper',
      categoryId: 'bank_cat_asia',
      year: 2019,
      examDate: 'ডিসেম্বর, ২০১৯',
    },
    questions: [
      makeJobQuestion(
        'q_bk_ba19_1',
        'bank_paper_asia_2019',
        1,
        'What is the currency of Japan?',
        ['Yuan', 'Yen', 'Won', 'Ringgit'],
        1,
        'The official currency of Japan is the Japanese Yen (JPY).',
        ['General Knowledge', 'Currency']
      ),
    ],
  }),
  makeRecord({
    id: 'bank_paper_other_2018',
    titleBn: 'Sonali Bank Officer (Cash) Question Paper - 2018',
    subtitleBn: '২০১৮ সাল • অন্যান্য বছর',
    order: 450,
    accessLevel: 'free',
    metadata: {
      section: 'bank_jobs',
      subType: 'paper',
      categoryId: 'bank_cat_others',
      year: 0,
      examDate: 'জুন, ২০১৮',
    },
    questions: [
      makeJobQuestion(
        'q_bk_oth18_1',
        'bank_paper_other_2018',
        1,
        'Which is the largest commercial bank in Bangladesh by branch network?',
        ['Sonali Bank PLC', 'Janata Bank PLC', 'Agrani Bank PLC', 'Islami Bank Bangladesh'],
        0,
        'Sonali Bank PLC is the largest state-owned commercial bank in Bangladesh by number of branches.',
        ['Banking Knowledge']
      ),
    ],
  }),
];

export const ALL_TEACHER_AND_BANK_SEEDS: UniversalFormatRecord[] = [
  ...TEACHER_RECRUITMENT_CATEGORIES,
  ...TEACHER_RECRUITMENT_YEARS,
  ...TEACHER_RECRUITMENT_PAPERS,
  ...BANK_JOB_CATEGORIES,
  ...BANK_JOB_YEARS,
  ...BANK_JOB_PAPERS,
];
