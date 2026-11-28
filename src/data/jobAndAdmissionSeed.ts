import { UniversalFormatRecord } from '../types/universalFormat';

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBnDigits(val: number | string): string {
  return String(val).replace(/[0-9]/g, (d) => BENGALI_DIGITS[Number(d)] ?? d);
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
    questions: [],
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
// PART 1: বিভিন্ন মন্ত্রণালয় ও অধিদপ্তর (MINISTRIES) — 14 Categories + 27 Years
// ============================================================================

export const MINISTRIES_CATEGORIES: UniversalFormatRecord[] = [
  { id: 'min_cat_nsi', titleBn: 'জাতীয় নিরাপত্তা গোয়েন্দা সংস্থা (NSI)', titleEn: 'National Security Intelligence (NSI)', iconName: 'Shield' },
  { id: 'min_cat_bbs', titleBn: 'বাংলাদেশ পরিসংখ্যান ব্যুরো', titleEn: 'Bangladesh Bureau of Statistics (BBS)', iconName: 'BarChart3' },
  { id: 'min_cat_bard', titleBn: 'বাংলাদেশ পল্লী উন্নয়ন বোর্ড(BARD)', titleEn: 'Bangladesh Rural Development Board (BARD)', iconName: 'Building2' },
  { id: 'min_cat_railway', titleBn: 'বাংলাদেশ রেলওয়ে', titleEn: 'Bangladesh Railway', iconName: 'Building2' },
  { id: 'min_cat_office_asst', titleBn: 'অফিস সহকারী কাম-কম্পিউটার অপারেটর', titleEn: 'Office Assistant Cum Computer Operator', iconName: 'FileText' },
  { id: 'min_cat_defense', titleBn: 'প্রতিরক্ষা মন্ত্রণালয়', titleEn: 'Ministry of Defence', iconName: 'Shield' },
  { id: 'min_cat_family_planning', titleBn: 'পরিবার পরিকল্পনা অধিদপ্তর', titleEn: 'Directorate General of Family Planning', iconName: 'Users' },
  { id: 'min_cat_psc_noncadre', titleBn: 'পিএসসি নন-ক্যাডার', titleEn: 'PSC Non-Cadre Recruitment', iconName: 'Award' },
  { id: 'min_cat_ecs', titleBn: 'নির্বাচন কমিশন', titleEn: 'Election Commission Secretariat', iconName: 'Landmark' },
  { id: 'min_cat_dgfood', titleBn: 'খাদ্য অধিদপ্তর', titleEn: 'Directorate General of Food', iconName: 'Building2' },
  { id: 'min_cat_dip', titleBn: 'পাসপোর্ট ও ইমিগ্রেশন অধিদপ্তর', titleEn: 'Department of Immigration and Passports', iconName: 'Globe' },
  { id: 'min_cat_dss', titleBn: 'সমাজসেবা অধিদপ্তর', titleEn: 'Department of Social Services', iconName: 'Users' },
  { id: 'min_cat_moa', titleBn: 'কৃষি মন্ত্রণালয়', titleEn: 'Ministry of Agriculture', iconName: 'BookOpen' },
  { id: 'min_cat_lged', titleBn: 'স্থানীয় সরকার প্রকৌশল অধিদপ্তর (LGED)', titleEn: 'Local Government Engineering Department (LGED)', iconName: 'Building2' },
].map((cat, idx) =>
  makeRecord({
    id: cat.id,
    titleBn: cat.titleBn,
    titleEn: cat.titleEn,
    subtitleBn: 'বিভিন্ন মন্ত্রণালয় ও অধিদপ্তরের বিগত পরীক্ষার প্রশ্ন ও সমাধান',
    iconName: cat.iconName,
    order: 501 + idx,
    accessLevel: 'free',
    metadata: { section: 'ministries', subType: 'category' },
  })
);

export const MINISTRIES_YEARS: UniversalFormatRecord[] = Array.from({ length: 27 }, (_, i) => {
  const year = 2026 - i;
  const accessLevel = year >= 2024 ? ('free' as const) : ('locked' as const);
  return makeRecord({
    id: `min_yr_${year}`,
    titleBn: `${toBnDigits(year)} সালের পরীক্ষার প্রশ্নপত্র`,
    titleEn: `${year} Ministries Recruitment Question Papers`,
    subtitleBn: `${year}`,
    iconName: 'Calendar',
    order: 520 + i,
    accessLevel,
    metadata: { section: 'ministries', subType: 'year', year },
  });
});

// ============================================================================
// PART 2: শিক্ষা অফিসার (EDUCATION OFFICER) — 3 Categories + 9 Years
// ============================================================================

export const EDU_OFFICER_CATEGORIES: UniversalFormatRecord[] = [
  makeRecord({
    id: 'edu_cat_upazila',
    titleBn: 'উপজেলা/থানা শিক্ষা অফিসার',
    titleEn: 'Upazila/Thana Education Officer',
    subtitleBn: 'উপজেলা ও থানা শিক্ষা অফিসার নিয়োগ পরীক্ষার প্রশ্ন ও সমাধান',
    iconName: 'GraduationCap',
    order: 601,
    accessLevel: 'free',
    metadata: { section: 'edu_officer', subType: 'category' },
  }),
  makeRecord({
    id: 'edu_cat_asst',
    titleBn: 'সহকারী শিক্ষা অফিসার',
    titleEn: 'Assistant Education Officer (ATEO)',
    subtitleBn: 'সহকারী উপজেলা/থানা শিক্ষা অফিসার নিয়োগ পরীক্ষা',
    iconName: 'Award',
    order: 602,
    accessLevel: 'locked',
    metadata: { section: 'edu_officer', subType: 'category' },
  }),
  makeRecord({
    id: 'edu_cat_pti',
    titleBn: 'পিটিআই ইন্সট্রাক্টর',
    titleEn: 'PTI Instructor',
    subtitleBn: 'প্রাইমারি টিচার্স ট্রেনিং ইনস্টিটিউট ইন্সট্রাক্টর নিয়োগ পরীক্ষা',
    iconName: 'BookOpen',
    order: 603,
    accessLevel: 'locked',
    metadata: { section: 'edu_officer', subType: 'category' },
  }),
];

export const EDU_OFFICER_YEARS: UniversalFormatRecord[] = [
  { year: 2025, access: 'free' as const },
  { year: 2016, access: 'free' as const },
  { year: 2015, access: 'free' as const },
  { year: 2012, access: 'locked' as const },
  { year: 2010, access: 'locked' as const },
  { year: 2009, access: 'locked' as const },
  { year: 2005, access: 'locked' as const },
  { year: 2004, access: 'locked' as const },
  { year: 2000, access: 'locked' as const },
].map((item, idx) =>
  makeRecord({
    id: `edu_yr_${item.year}`,
    titleBn: `${toBnDigits(item.year)} সালের পরীক্ষার প্রশ্নপত্র`,
    titleEn: `${item.year} Education Officer Question Papers`,
    subtitleBn: `${item.year}`,
    iconName: 'Calendar',
    order: 620 + idx,
    accessLevel: item.access,
    metadata: { section: 'edu_officer', subType: 'year', year: item.year },
  })
);

// ============================================================================
// PART 3: জুডিসিয়াল সার্ভিস (JUDICIAL SERVICE) — 2 Categories + 15 Years
// ============================================================================

export const JUDICIAL_CATEGORIES: UniversalFormatRecord[] = [
  makeRecord({
    id: 'jud_cat_advocateship',
    titleBn: 'এডভোকেটশিপ তালিকাভূক্তির পরীক্ষা',
    titleEn: 'Bangladesh Bar Council Advocateship Enrollment Exam',
    subtitleBn: 'বাংলাদেশ বার কাউন্সিল এডভোকেটশিপ তালিকাভুক্তি এমসিকিউ প্রশ্ন ও সমাধান',
    iconName: 'Scale',
    order: 701,
    accessLevel: 'free',
    metadata: { section: 'judicial', subType: 'category' },
  }),
  makeRecord({
    id: 'jud_cat_bjs',
    titleBn: 'বাংলাদেশ জুডিসিয়াল সার্ভিস পরীক্ষা',
    titleEn: 'Bangladesh Judicial Service (BJS) Exam',
    subtitleBn: 'সহকারী জজ নিয়োগ প্রিলিমিনারি পরীক্ষার প্রশ্ন ও সমাধান',
    iconName: 'Landmark',
    order: 702,
    accessLevel: 'free',
    metadata: { section: 'judicial', subType: 'category' },
  }),
];

export const JUDICIAL_YEARS: UniversalFormatRecord[] = [
  { year: 2025, access: 'free' as const },
  { year: 2024, access: 'free' as const },
  { year: 2023, access: 'free' as const },
  { year: 2022, access: 'locked' as const },
  { year: 2021, access: 'locked' as const },
  { year: 2020, access: 'locked' as const },
  { year: 2018, access: 'locked' as const },
  { year: 2015, access: 'locked' as const },
  { year: 2014, access: 'locked' as const },
  { year: 2013, access: 'locked' as const },
  { year: 2012, access: 'locked' as const },
  { year: 2011, access: 'locked' as const },
  { year: 2010, access: 'locked' as const },
  { year: 2009, access: 'locked' as const },
  { year: 2008, access: 'locked' as const },
].map((item, idx) =>
  makeRecord({
    id: `jud_yr_${item.year}`,
    titleBn: `${toBnDigits(item.year)} সালের পরীক্ষার প্রশ্নপত্র`,
    titleEn: `${item.year} Judicial Service Question Papers`,
    subtitleBn: `${item.year}`,
    iconName: 'Calendar',
    order: 720 + idx,
    accessLevel: item.access,
    metadata: { section: 'judicial', subType: 'year', year: item.year },
  })
);

// ============================================================================
// PART 4: ভর্তি পরীক্ষা (ADMISSION) — Exact 16 Categories + 27 Years
// ============================================================================

export const ADMISSION_CATEGORIES: UniversalFormatRecord[] = [
  { id: 'adm_cat_du', titleBn: 'ঢাকা বিশ্ববিদ্যালয়', titleEn: 'University of Dhaka (DU)', iconName: 'BookOpen' },
  { id: 'adm_cat_iu', titleBn: 'ইসলামী বিশ্ববিদ্যালয়', titleEn: 'Islamic University (IU)', iconName: 'BookOpen' },
  { id: 'adm_cat_bru', titleBn: 'বেগম রোকেয়া বিশ্ববিদ্যালয়', titleEn: 'Begum Rokeya University (BRUR)', iconName: 'BookOpen' },
  { id: 'adm_cat_hstu', titleBn: 'হাজী মোহাম্মদ দানেশ বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়', titleEn: 'Hajee Mohammad Danesh Science & Technology University (HSTU)', iconName: 'BookOpen' },
  { id: 'adm_cat_ru', titleBn: 'রাজশাহী বিশ্ববিদ্যালয়', titleEn: 'University of Rajshahi (RU)', iconName: 'BookOpen' },
  { id: 'adm_cat_cu', titleBn: 'চট্টগ্রাম বিশ্ববিদ্যালয়', titleEn: 'University of Chittagong (CU)', iconName: 'BookOpen' },
  { id: 'adm_cat_jnu', titleBn: 'জগন্নাথ বিশ্ববিদ্যালয়', titleEn: 'Jagannath University (JnU)', iconName: 'BookOpen' },
  { id: 'adm_cat_ju', titleBn: 'জাহাঙ্গীরনগর বিশ্ববিদ্যালয়', titleEn: 'Jahangirnagar University (JU)', iconName: 'BookOpen' },
  { id: 'adm_cat_bu', titleBn: 'বরিশাল বিশ্ববিদ্যালয়', titleEn: 'University of Barishal (BU)', iconName: 'BookOpen' },
  { id: 'adm_cat_sust', titleBn: 'শাহজালাল বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়', titleEn: 'Shahjalal University of Science & Technology (SUST)', iconName: 'BookOpen' },
  { id: 'adm_cat_cou', titleBn: 'কুমিল্লা বিশ্ববিদ্যালয়', titleEn: 'Comilla University (CoU)', iconName: 'BookOpen' },
  { id: 'adm_cat_ku', titleBn: 'খুলনা বিশ্ববিদ্যালয়', titleEn: 'Khulna University (KU)', iconName: 'BookOpen' },
  { id: 'adm_cat_nstu', titleBn: 'নোয়াখালী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়', titleEn: 'Noakhali Science & Technology University (NSTU)', iconName: 'BookOpen' },
  { id: 'adm_cat_mbstu', titleBn: 'মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়', titleEn: 'Mawlana Bhashani Science & Technology University (MBSTU)', iconName: 'BookOpen' },
  { id: 'adm_cat_medical', titleBn: 'মেডিকেল ভর্তি', titleEn: 'Medical & Dental Admission Test', iconName: 'Award' },
  { id: 'adm_cat_gst', titleBn: 'গুচ্ছ বিশ্ববিদ্যালয় (GST)', titleEn: 'GST Integrated Admission Test', iconName: 'GraduationCap' },
].map((cat, idx) =>
  makeRecord({
    id: cat.id,
    titleBn: cat.titleBn,
    titleEn: cat.titleEn,
    subtitleBn: 'বিগত বছরের ভর্তি পরীক্ষার প্রশ্নব্যাংক ও সমাধান',
    iconName: cat.iconName,
    order: 801 + idx,
    accessLevel: 'free',
    metadata: { section: 'admission', subType: 'category' },
  })
);

export const ADMISSION_YEARS: UniversalFormatRecord[] = Array.from({ length: 27 }, (_, i) => {
  const year = 2026 - i;
  const accessLevel = year >= 2024 ? ('free' as const) : ('locked' as const);
  return makeRecord({
    id: `adm_yr_${year}`,
    titleBn: `${toBnDigits(year)} সালের পরীক্ষার প্রশ্নপত্র`,
    titleEn: `${year} University Admission Question Papers`,
    subtitleBn: `${year}`,
    iconName: 'Calendar',
    order: 820 + i,
    accessLevel,
    metadata: { section: 'admission', subType: 'year', year },
  });
});

export const ALL_JOB_AND_ADMISSION_SEEDS: UniversalFormatRecord[] = [
  ...MINISTRIES_CATEGORIES,
  ...MINISTRIES_YEARS,
  ...EDU_OFFICER_CATEGORIES,
  ...EDU_OFFICER_YEARS,
  ...JUDICIAL_CATEGORIES,
  ...JUDICIAL_YEARS,
  ...ADMISSION_CATEGORIES,
  ...ADMISSION_YEARS,
];
