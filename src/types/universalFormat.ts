/**
 * HasibLearn Universal Format Management System (A-to-Z)
 * Type Definitions for all platform content formats, sub-content, and editor controls
 */

export type FormatCategoryGroup =
  | 'job_solution'     // ৭টি বিসিএস, শিক্ষক নিয়োগ, ব্যাংক ইত্যাদি
  | 'subject_prep'    // ১১টি বিষয়ভিত্তিক
  | 'chapter_prep'    // ১১টি অধ্যায়ভিত্তিক
  | 'board_books'     // ১২টি বোর্ড বই শ্রেণি
  | 'academic'        // সিলেবাস স্তর ও জাতীয় কারিকুলাম
  | 'study_room'      // ৫টি অনলাইন স্টাডি রুম ফিচার
  | 'recent_affairs'  // ৪টি সাম্প্রতিক বিষয়াবলি
  | 'custom';         // ব্যবহারকারীর তৈরি নতুন যেকোনো ডায়নামিক ফরম্যাট

export type UniversalContentStatus = 'draft' | 'published' | 'hidden' | 'archived';
export type UniversalAccessLevel = 'free' | 'premium' | 'locked';

export type FormatSubContentType =
  | 'question'
  | 'explanation'
  | 'exam'
  | 'video'
  | 'pdf'
  | 'file';

export interface FormatQuestionItem {
  id: string;
  formatId: string;
  questionNumber?: number;
  questionBn: string;
  questionEn?: string;
  questionType: 'mcq' | 'written';
  optionsBn: string[];          // [ক, খ, গ, ঘ]
  optionsEn?: string[];
  correctAnswerBn: string;      // 'ক' বা নির্দিষ্ট উত্তর
  correctIndex?: number;        // 0, 1, 2, 3
  marks: number;                // ডিফল্ট ১
  negativeMarks?: number;       // ডিফল্ট ০.২৫ বা ০.৫
  difficulty?: 'easy' | 'medium' | 'hard';
  tags?: string[];
  explanationBn?: string;       // বিস্তারিত বাংলা ব্যাখ্যা
  explanationEn?: string;       // ইংরেজি ব্যাখ্যা
  shortcutFormulaBn?: string;   // শর্টকাট সূত্র বা সমাধান টেকনিক
  stepByStepSolutionBn?: string;// ধাপভিত্তিক সমাধান
  imageUrl?: string;            // প্রশ্নের ছবি / ডায়াগ্রাম URL
  examAppearances?: Array<{ examName: string; year: string; boardOrSet?: string }>;
  referenceBook?: string;       // রেফারেন্স বই / অধ্যায় / পৃষ্ঠা
  examSourceBn?: string;        // উৎস / বোর্ড
  status: UniversalContentStatus;
  order: number;
  isDeleted?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FormatExamItem {
  id: string;
  formatId: string;
  titleBn: string;
  titleEn?: string;
  examType: 'model_test' | 'live_exam' | 'subject_test' | 'daily_quiz' | 'written';
  durationMinutes: number;
  totalMarks: number;
  passMarks: number;
  negativeMarkRatio: number;    // e.g. 0.25
  questionIds: string[];        // যুক্ত করা প্রশ্নের আইডি
  instructionsBn?: string;
  accessLevel: UniversalAccessLevel;
  status: UniversalContentStatus;
  order: number;
  isDeleted?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FormatVideoItem {
  id: string;
  formatId: string;
  titleBn: string;
  titleEn?: string;
  descriptionBn?: string;
  videoProvider: 'youtube' | 'vimeo' | 'bunny' | 'storage' | 'hls' | 'custom';
  videoUrl: string;             // YouTube/Vimeo লিংক বা আপলোড করা ভিডিও URL
  durationMinutes: number;
  isFreePreview: boolean;
  order: number;
  status: UniversalContentStatus;
  isDeleted?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FormatPdfItem {
  id: string;
  formatId: string;
  titleBn: string;
  titleEn?: string;
  descriptionBn?: string;
  pdfUrl: string;               // ডাউনলোড লিংক বা আপলোড করা Data URL
  fileSize: string;             // যেমন: '৩.৮ MB'
  pagesCount: number;
  isPremium: boolean;
  order: number;
  status: UniversalContentStatus;
  isDeleted?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FormatFileItem {
  id: string;
  formatId: string;
  fileName: string;
  fileTitleBn: string;
  fileType: string;             // 'pdf' | 'image' | 'doc' | 'zip'
  fileUrl: string;
  fileSize: string;
  descriptionBn?: string;
  order: number;
  status: UniversalContentStatus;
  isDeleted?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UniversalFormatRecord {
  id: string;
  key: string;                  // ইউনিক সিস্টেম কী, যেমন: 'job_bcs_preli'
  categoryGroup: FormatCategoryGroup;
  titleBn: string;
  titleEn: string;
  subtitleBn?: string;
  subtitleEn?: string;
  descriptionBn?: string;
  iconName: string;
  themeColor?: string;
  order: number;
  accessLevel: UniversalAccessLevel;
  status: UniversalContentStatus;

  // দ্বি-মুখী ট্যাব নেভিগেশন (যেমন: সাল ভিত্তিক / পরীক্ষা ভিত্তিক)
  leftTabTitleBn?: string;
  rightTabTitleBn?: string;

  // কনটেন্ট উপ-শাখা
  questions: FormatQuestionItem[];
  exams: FormatExamItem[];
  videos: FormatVideoItem[];
  pdfs: FormatPdfItem[];
  files: FormatFileItem[];

  // মেটাডাটা
  metadata?: Record<string, any>;
  isSystemDefault: boolean;
  isDeleted?: boolean;
  createdAt: string;
  updatedAt: string;
  updatedBy?: string;
}

export type UniversalEditorTab =
  | 'overview'
  | 'questions'
  | 'explanations'
  | 'exams'
  | 'videos'
  | 'pdfs'
  | 'files'
  | 'settings'
  | 'title_desc'
  | 'preview'
  | 'publish';
