/**
 * Data structures and definitions for HasibLearn:
 * জব সমাধান → শিক্ষক নিয়োগ (Teacher Recruitment)
 * 
 * IMPORTANT:
 * UI Format / Structure only.
 * No mock/dummy question content, answers, or explanations are added.
 * Data structures are prepared for future question content insertion.
 */

export interface TeacherRecruitmentExamItem {
  id: string;
  serialBn: string;
  titleBn: string;
  shortCode: string;
  category: 'primary' | 'ntrca' | 'head_teacher' | 'pre_primary' | 'special';
  totalQuestions: number;
  totalQuestionsBn: string;
  isLocked?: boolean;
  dateOrPhaseBn?: string;
}

export interface TeacherRecruitmentYearItem {
  id: string;
  serialBn: string;
  year: number;
  yearBn: string;
  titleBn: string;
  totalQuestions: number;
  totalQuestionsBn: string;
  isLocked?: boolean;
}

/**
 * Standard representation for question paper schema
 * To be populated when content is provided in subsequent tasks.
 */
export interface TeacherRecruitmentQuestionPaper {
  id: string;
  examId?: string;
  yearId?: string;
  title: string;
  titleBn: string;
  year: number;
  yearBn: string;
  totalMarks: number;
  durationMinutes: number;
  negativeMarkRatio: number;
  questions: unknown[];
  status: 'structure_ready' | 'published';
}

// ============================================================================
// ১. পরীক্ষা ভিত্তিক (EXAM-BASED STRUCTURE)
// ============================================================================
export const teacherRecruitmentExamsList: TeacherRecruitmentExamItem[] = [
  {
    id: 'exam_pri_assistant',
    serialBn: '১',
    titleBn: 'প্রাথমিক সহকারী শিক্ষক নিয়োগ পরীক্ষা',
    shortCode: 'PRIMARY_ASST',
    category: 'primary',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
    dateOrPhaseBn: '১ম, ২য় ও ৩য় ধাপ',
  },
  {
    id: 'exam_ntrca_18th',
    serialBn: '২',
    titleBn: '১৮তম শিক্ষক নিবন্ধন পরীক্ষা (NTRCA)',
    shortCode: 'NTRCA_18',
    category: 'ntrca',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
    dateOrPhaseBn: 'প্রিলিমিনারি টেস্ট',
  },
  {
    id: 'exam_ntrca_17th',
    serialBn: '৩',
    titleBn: '১৭তম শিক্ষক নিবন্ধন পরীক্ষা (NTRCA)',
    shortCode: 'NTRCA_17',
    category: 'ntrca',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
    dateOrPhaseBn: 'প্রিলিমিনারি টেস্ট',
  },
  {
    id: 'exam_ntrca_16th',
    serialBn: '৪',
    titleBn: '১৬তম শিক্ষক নিবন্ধন পরীক্ষা (NTRCA)',
    shortCode: 'NTRCA_16',
    category: 'ntrca',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
    dateOrPhaseBn: 'প্রিলিমিনারি টেস্ট',
  },
  {
    id: 'exam_ntrca_15th',
    serialBn: '৫',
    titleBn: '১৫তম শিক্ষক নিবন্ধন পরীক্ষা (NTRCA)',
    shortCode: 'NTRCA_15',
    category: 'ntrca',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
    dateOrPhaseBn: 'প্রিলিমিনারি টেস্ট',
  },
  {
    id: 'exam_ntrca_school',
    serialBn: '৬',
    titleBn: 'শিক্ষক নিবন্ধন: স্কুল পর্যায়',
    shortCode: 'NTRCA_SCHOOL',
    category: 'ntrca',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
    dateOrPhaseBn: 'স্কুল পর্যায় বিগত প্রশ্ন',
  },
  {
    id: 'exam_ntrca_school_2',
    serialBn: '৭',
    titleBn: 'শিক্ষক নিবন্ধন: স্কুল পর্যায়-২ (মাদ্রাসা ও কারিগরি)',
    shortCode: 'NTRCA_SCHOOL_2',
    category: 'ntrca',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
    dateOrPhaseBn: 'দাখিল ও ভোকেশনাল',
  },
  {
    id: 'exam_ntrca_college',
    serialBn: '৮',
    titleBn: 'শিক্ষক নিবন্ধন: কলেজ পর্যায়',
    shortCode: 'NTRCA_COLLEGE',
    category: 'ntrca',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
    dateOrPhaseBn: 'উচ্চ মাধ্যমিক ও ডিগ্রি কলেজ',
  },
  {
    id: 'exam_head_teacher',
    serialBn: '৯',
    titleBn: 'সরকারি প্রাথমিক বিদ্যালয় প্রধান শিক্ষক নিয়োগ',
    shortCode: 'HEAD_TEACHER',
    category: 'head_teacher',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
    dateOrPhaseBn: 'পিএসসি নন-ক্যাডার',
  },
  {
    id: 'exam_pre_primary',
    serialBn: '১০',
    titleBn: 'প্রাক-প্রাথমিক সহকারী শিক্ষক নিয়োগ পরীক্ষা',
    shortCode: 'PRE_PRIMARY',
    category: 'pre_primary',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
    dateOrPhaseBn: 'প্রাক-প্রাথমিক পর্যায়',
  },
  {
    id: 'exam_special_recruitment',
    serialBn: '১১',
    titleBn: 'বিশেষ শিক্ষক নিয়োগ পরীক্ষা',
    shortCode: 'SPECIAL_TEACHER',
    category: 'special',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
    dateOrPhaseBn: 'বিশেষ নিয়োগ ও কোটা',
  },
  {
    id: 'exam_non_cadre_teacher',
    serialBn: '১২',
    titleBn: 'সরকারি মাধ্যমিক সহকারী শিক্ষক নিয়োগ (নন-ক্যাডার)',
    shortCode: 'NON_CADRE_SEC',
    category: 'special',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
    dateOrPhaseBn: 'বিপিএসসি মাধ্যমিক বিদ্যালয়',
  },
];

// ============================================================================
// ২. সাল ভিত্তিক (YEAR-BASED STRUCTURE — EXACTLY 20 YEARS)
// ============================================================================
export const teacherRecruitmentYearsList: TeacherRecruitmentYearItem[] = [
  {
    id: 'year_2024',
    serialBn: '১',
    year: 2024,
    yearBn: '২০২৪',
    titleBn: '২০২৪ সালের শিক্ষক নিয়োগ পরীক্ষা',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
  },
  {
    id: 'year_2023',
    serialBn: '২',
    year: 2023,
    yearBn: '২০২৩',
    titleBn: '২০২৩ সালের শিক্ষক নিয়োগ পরীক্ষা',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
  },
  {
    id: 'year_2022',
    serialBn: '৩',
    year: 2022,
    yearBn: '২০২২',
    titleBn: '২০২২ সালের শিক্ষক নিয়োগ পরীক্ষা',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
  },
  {
    id: 'year_2021',
    serialBn: '৪',
    year: 2021,
    yearBn: '২০২১',
    titleBn: '২০২১ সালের শিক্ষক নিয়োগ পরীক্ষা',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
  },
  {
    id: 'year_2020',
    serialBn: '৫',
    year: 2020,
    yearBn: '২০২০',
    titleBn: '২০২০ সালের শিক্ষক নিয়োগ পরীক্ষা',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
  },
  {
    id: 'year_2019',
    serialBn: '৬',
    year: 2019,
    yearBn: '২০১৯',
    titleBn: '২০১৯ সালের শিক্ষক নিয়োগ পরীক্ষা',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
  },
  {
    id: 'year_2018',
    serialBn: '৭',
    year: 2018,
    yearBn: '২০১৮',
    titleBn: '২০১৮ সালের শিক্ষক নিয়োগ পরীক্ষা',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
  },
  {
    id: 'year_2017',
    serialBn: '৮',
    year: 2017,
    yearBn: '২০১৭',
    titleBn: '২০১৭ সালের শিক্ষক নিয়োগ পরীক্ষা',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
  },
  {
    id: 'year_2016',
    serialBn: '৯',
    year: 2016,
    yearBn: '২০১৬',
    titleBn: '২০১৬ সালের শিক্ষক নিয়োগ পরীক্ষা',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
  },
  {
    id: 'year_2015',
    serialBn: '১০',
    year: 2015,
    yearBn: '২০১৫',
    titleBn: '২০১৫ সালের শিক্ষক নিয়োগ পরীক্ষা',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
  },
  {
    id: 'year_2014',
    serialBn: '১১',
    year: 2014,
    yearBn: '২০১৪',
    titleBn: '২০১৪ সালের শিক্ষক নিয়োগ পরীক্ষা',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
  },
  {
    id: 'year_2013',
    serialBn: '১২',
    year: 2013,
    yearBn: '২০১৩',
    titleBn: '২০১৩ সালের শিক্ষক নিয়োগ পরীক্ষা',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
  },
  {
    id: 'year_2012',
    serialBn: '১৩',
    year: 2012,
    yearBn: '২০১২',
    titleBn: '২০১২ সালের শিক্ষক নিয়োগ পরীক্ষা',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
  },
  {
    id: 'year_2011',
    serialBn: '১৪',
    year: 2011,
    yearBn: '২০১১',
    titleBn: '২০১১ সালের শিক্ষক নিয়োগ পরীক্ষা',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
  },
  {
    id: 'year_2010',
    serialBn: '১৫',
    year: 2010,
    yearBn: '২০১০',
    titleBn: '২০১০ সালের শিক্ষক নিয়োগ পরীক্ষা',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
  },
  {
    id: 'year_2009',
    serialBn: '১৬',
    year: 2009,
    yearBn: '২০০৯',
    titleBn: '২০০৯ সালের শিক্ষক নিয়োগ পরীক্ষা',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
  },
  {
    id: 'year_2008',
    serialBn: '১৭',
    year: 2008,
    yearBn: '২০০৮',
    titleBn: '২০০৮ সালের শিক্ষক নিয়োগ পরীক্ষা',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
  },
  {
    id: 'year_2007',
    serialBn: '১৮',
    year: 2007,
    yearBn: '২০০৭',
    titleBn: '২০০৭ সালের শিক্ষক নিয়োগ পরীক্ষা',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
  },
  {
    id: 'year_2006',
    serialBn: '১৯',
    year: 2006,
    yearBn: '২০০৬',
    titleBn: '২০০৬ সালের শিক্ষক নিয়োগ পরীক্ষা',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
  },
  {
    id: 'year_2005',
    serialBn: '২০',
    year: 2005,
    yearBn: '২০০৫',
    titleBn: '২০০৫ সালের শিক্ষক নিয়োগ পরীক্ষা',
    totalQuestions: 0,
    totalQuestionsBn: 'মোট প্রশ্ন ০ টি',
    isLocked: false,
  },
];
