import { Exam, MCQQuestion, QuestionDifficulty, Subject, Topic } from '../types';
import { UniversalFormatRecord } from '../types/universalFormat';
import { questionBankService } from './questionBankService';
import { universalFormatService } from './universalFormatService';
import { hierarchyService } from './hierarchyService';
import { examService } from './examService';
import { toBengaliDigits } from '../utils/bengali';

export interface PortalCategorySpec {
  id: string;
  titleBn: string;
  shortTitleBn?: string;
  subtitleBn: string;
  illustrationKey: string;
  subjectIds: string[];
  formatKeys: string[];
  keywords: string[];
  hubScreen?:
    | 'bcs_preli'
    | 'teacher_recruitment'
    | 'bank_jobs'
    | 'ministries'
    | 'edu_officer'
    | 'judicial'
    | 'admission'
    | 'category_hub';
  hubCategoryKey?: string;
}

export interface PortalCategoryWithCount extends PortalCategorySpec {
  questionCount: number;
  questions: MCQQuestion[];
}

export interface ChapterItemWithCount {
  topic: Topic;
  questionCount: number;
  questions: MCQQuestion[];
}

export interface ChapterSubjectWithCount {
  subject: Subject;
  illustrationKey: string;
  questionCount: number;
  chaptersCount: number;
}

export const SUBJECT_PORTAL_CATEGORIES: PortalCategorySpec[] = [
  {
    id: 'bangla',
    titleBn: 'বাংলা ভাষা ও সাহিত্য',
    shortTitleBn: 'বাংলা ভাষা ও সা...',
    subtitleBn: 'ব্যাকরণ, ধ্বনি-বর্ণ, সন্ধি, সমাস ও সাহিত্য',
    illustrationKey: 'subj_bangla',
    subjectIds: ['bangla'],
    formatKeys: ['subj_prep_bangla', 'chap_prep_bangla'],
    keywords: ['বাংলা', 'ব্যাকরণ', 'সাহিত্য', 'স্বরধ্বনি', 'বানান', 'bangla', 'চর্যাপদ', 'সন্ধি', 'সমাস'],
  },
  {
    id: 'english',
    titleBn: 'English Language',
    shortTitleBn: 'English Langua...',
    subtitleBn: 'Grammar, Vocabulary, Preposition & Literature',
    illustrationKey: 'subj_english',
    subjectIds: ['english'],
    formatKeys: ['subj_prep_english', 'chap_prep_english'],
    keywords: ['english', 'grammar', 'vocabulary', 'literature', 'shakespeare', 'preposition', 'ইংরেজি', 'drama'],
  },
  {
    id: 'math',
    titleBn: 'গাণিতিক যুক্তি',
    shortTitleBn: 'গাণিতিক যুক্তি',
    subtitleBn: 'পাটিগণিত, বীজগণিত, জ্যামিতি ও পরিমিতি',
    illustrationKey: 'subj_math',
    subjectIds: ['math'],
    formatKeys: ['subj_prep_math', 'chap_prep_math'],
    keywords: ['গণিত', 'গাণিতিক', 'বীজগণিত', 'জ্যামিতি', 'শতকরা', 'math', 'mathematics', 'algebra', 'ত্রিকোণমিতি'],
  },
  {
    id: 'bd_affairs',
    titleBn: 'বাংলাদেশ বিষয়াবলি',
    shortTitleBn: 'বাংলাদেশ বিষয়াবলি',
    subtitleBn: 'ইতিহাস, মুক্তিযুদ্ধ, সংবিধান ও অর্থনীতি',
    illustrationKey: 'subj_bd_affairs',
    subjectIds: ['bd_affairs'],
    formatKeys: ['subj_prep_bangladesh', 'chap_prep_bangladesh'],
    keywords: ['বাংলাদেশ বিষয়াবলি', 'বাংলাদেশ বিষয়াবলি', 'সংবিধান', 'মুক্তিযুদ্ধ', 'শিক্ষা কমিশন', 'bangladesh affairs'],
  },
  {
    id: 'intl_affairs',
    titleBn: 'আন্তর্জাতিক বিষয়াবলি',
    shortTitleBn: 'আন্তর্জাতিক বিষয়া...',
    subtitleBn: 'বিশ্ব রাজনীতি, সংস্থা, চুক্তি ও ভূ-রাজনীতি',
    illustrationKey: 'subj_intl_affairs',
    subjectIds: ['intl_affairs'],
    formatKeys: ['subj_prep_international', 'chap_prep_international'],
    keywords: ['আন্তর্জাতিক', 'জাতিসংঘ', 'বিশ্ব', 'চুক্তি', 'international'],
  },
  {
    id: 'science',
    titleBn: 'সাধারণ বিজ্ঞান',
    shortTitleBn: 'সাধারণ বিজ্ঞান',
    subtitleBn: 'পদার্থ, রসায়ন, জীববিজ্ঞান ও দৈনন্দিন বিজ্ঞান',
    illustrationKey: 'subj_science',
    subjectIds: ['science'],
    formatKeys: ['subj_prep_science', 'chap_prep_science'],
    keywords: ['বিজ্ঞান', 'পদার্থ', 'রসায়ন', 'জীববিজ্ঞান', 'মানবদেহ', 'ইনসুলিন', 'রক্ত', 'science', 'physics', 'chemistry', 'biology'],
  },
  {
    id: 'ict',
    titleBn: 'কম্পিউটার ও তথ্যপ্রযুক্তি',
    shortTitleBn: 'কম্পিউটার ও তথ...',
    subtitleBn: 'হার্ডওয়্যার, সফটওয়্যার, নেটওয়ার্ক ও প্রোগ্রামিং',
    illustrationKey: 'subj_ict',
    subjectIds: ['ict'],
    formatKeys: ['subj_prep_ict', 'chap_prep_ict'],
    keywords: ['কম্পিউটার', 'তথ্যপ্রযুক্তি', 'তথ্য ও যোগাযোগ', 'আইসিটি', 'ict', 'computer', 'ডিজিটাল', 'বাইনারি'],
  },
  {
    id: 'ethics',
    titleBn: 'নৈতিকতা-মূল্যবোধ',
    shortTitleBn: 'নৈতিকতা-মূল্যবোধ',
    subtitleBn: 'নৈতিকতা, মূল্যবোধ ও সুশাসন',
    illustrationKey: 'subj_ethics',
    subjectIds: ['ethics'],
    formatKeys: ['subj_prep_ethics', 'chap_prep_ethics'],
    keywords: ['নৈতিকতা', 'মূল্যবোধ', 'সুশাসন', 'ethics', 'governance'],
  },
  {
    id: 'geography',
    titleBn: 'ভূগোল ও পরিবেশ',
    shortTitleBn: 'ভূগোল ও পরিবেশ',
    subtitleBn: 'ভূ-প্রকৃতি, জলবায়ু ও দুর্যোগ ব্যবস্থাপনা',
    illustrationKey: 'subj_geography',
    subjectIds: ['geography'],
    formatKeys: ['subj_prep_geography', 'chap_prep_geography'],
    keywords: ['ভূগোল', 'পরিবেশ', 'দুর্যোগ', 'জলবায়ু', 'geography', 'environment'],
  },
  {
    id: 'gk',
    titleBn: 'সাধারণ জ্ঞান',
    shortTitleBn: 'সাধারণ জ্ঞান',
    subtitleBn: 'মৌলিক বাংলাদেশ ও বিশ্ব সাধারণ জ্ঞান',
    illustrationKey: 'subj_gk',
    subjectIds: ['gk'],
    formatKeys: ['subj_prep_gk', 'chap_prep_gk'],
    keywords: ['সাধারণ জ্ঞান', 'general knowledge', 'gk'],
  },
  {
    id: 'mental_ability',
    titleBn: 'মানসিক দক্ষতা',
    shortTitleBn: 'মানসিক দক্ষতা',
    subtitleBn: 'যুক্তি, সংখ্যা ধারা, ঘড়ি ও বিশ্লেষণ',
    illustrationKey: 'subj_mental_ability',
    subjectIds: ['mental_ability'],
    formatKeys: ['subj_prep_mental', 'chap_prep_mental'],
    keywords: ['মানসিক দক্ষতা', 'সংখ্যা ধারা', 'বৈসাদৃশ্য', 'ঘড়ি', 'mental ability'],
  },
  {
    id: 'law',
    titleBn: 'আইন-কানুন',
    shortTitleBn: 'আইন-কানুন',
    subtitleBn: 'সংবিধান, দণ্ডবিধি, দেওয়ানি ও বিচারিক আইন',
    illustrationKey: 'subj_law',
    subjectIds: ['law'],
    formatKeys: ['subj_prep_law'],
    keywords: ['আইন', 'দণ্ডবিধি', 'বিচারিক', 'সিপিসি', 'সিআরপিসি', 'law', 'judicial', 'অনুচ্ছেদ'],
  },
  {
    id: 'current_affairs',
    titleBn: 'সাম্প্রতিক বিষয়াবলি',
    shortTitleBn: 'সাম্প্রতিক বিষয়াবলি',
    subtitleBn: 'সর্বশেষ জাতীয় ও আন্তর্জাতিক ঘটনাবলি',
    illustrationKey: 'subj_current_affairs',
    subjectIds: ['current_affairs'],
    formatKeys: ['chap_prep_current', 'f5_current_affairs', 'f5_special_topics', 'f5_recent_qbank', 'f5_daily_quiz'],
    keywords: ['সাম্প্রতিক', 'কারেন্ট অ্যাফেয়ার্স', 'current affairs', 'বাজেট', 'নোবেল', '২০২৬'],
  },
];

export const RECRUITMENT_PORTAL_CATEGORIES: PortalCategorySpec[] = [
  {
    id: 'bcs_preli',
    titleBn: 'বিসিএস প্রিলিমিনারি',
    subtitleBn: '১০ম থেকে ৫০তম বিসিএস প্রিলিমিনারি প্রশ্ন ও মক টেস্ট',
    illustrationKey: 'rec_bcs',
    subjectIds: ['job_prep'],
    formatKeys: ['job_bcs_preli', 'bcs_prev_', 'bcs_'],
    keywords: ['bcs', 'বিসিএস'],
    hubScreen: 'bcs_preli',
  },
  {
    id: 'teacher_recruit',
    titleBn: 'শিক্ষক নিয়োগ',
    subtitleBn: 'প্রাথমিক সহকারী শিক্ষক ও NTRCA নিবন্ধন পরীক্ষা',
    illustrationKey: 'rec_teacher',
    subjectIds: [],
    formatKeys: ['job_teacher_recruit', 'teacher_'],
    keywords: ['শিক্ষক', 'প্রাথমিক', 'ntrca', 'primary', 'teacher'],
    hubScreen: 'teacher_recruitment',
  },
  {
    id: 'bank_jobs',
    titleBn: 'ব্যাংক জবস',
    subtitleBn: 'বাংলাদেশ ব্যাংক ও সমন্বিত সরকারি ব্যাংক নিয়োগ',
    illustrationKey: 'rec_bank',
    subjectIds: [],
    formatKeys: ['job_bank_jobs', 'bank_'],
    keywords: ['ব্যাংক', 'bank'],
    hubScreen: 'bank_jobs',
  },
  {
    id: 'ministries',
    titleBn: 'বিভিন্ন মন্ত্রণালয়',
    subtitleBn: '৯ম থেকে ২০তম গ্রেডের নন-ক্যাডার সরকারি নিয়োগ',
    illustrationKey: 'rec_ministry',
    subjectIds: [],
    formatKeys: ['job_ministries', 'ministry_', 'min_'],
    keywords: ['মন্ত্রণালয়', 'অধিদপ্তর', 'নন-ক্যাডার', 'ministry'],
    hubScreen: 'ministries',
  },
  {
    id: 'edu_officer',
    titleBn: 'শিক্ষা অফিসার',
    subtitleBn: 'উপজেলা শিক্ষা অফিসার (ATEO) ও শিক্ষা প্রশাসন',
    illustrationKey: 'rec_edu_officer',
    subjectIds: [],
    formatKeys: ['job_edu_officer', 'edu_'],
    keywords: ['শিক্ষা অফিসার', 'ateo', 'education officer'],
    hubScreen: 'edu_officer',
  },
  {
    id: 'judicial',
    titleBn: 'জুডিশিয়াল সার্ভিস',
    subtitleBn: 'সহকারী জজ নিয়োগ (BJS Preliminary) প্রস্তুতি',
    illustrationKey: 'rec_judicial',
    subjectIds: ['law'],
    formatKeys: ['job_judicial', 'subj_prep_law', 'jud_'],
    keywords: ['জুডিসিয়াল', 'জুডিশিয়াল', 'bjs', 'সহকারী জজ', 'judicial'],
    hubScreen: 'judicial',
  },
  {
    id: 'admission',
    titleBn: 'ভর্তি পরীক্ষা',
    subtitleBn: 'ঢাবি, মেডিকেল, বুয়েট ও সমন্বিত গুচ্ছ ভর্তি',
    illustrationKey: 'rec_admission',
    subjectIds: ['admission'],
    formatKeys: ['job_admission', 'level_admission', 'adm_'],
    keywords: ['ভর্তি', 'admission', 'মেডিকেল', 'বিশ্ববিদ্যালয়', 'বুয়েট', 'ঢাবি'],
    hubScreen: 'admission',
  },
];

function inferSubjectIdFromTags(tags: string[], formatKey: string, text: string): string {
  const haystack = [...tags, formatKey, text].join(' ').toLowerCase();
  if (formatKey.includes('bangla') && !formatKey.includes('bangladesh')) return 'bangla';
  if (formatKey.includes('english')) return 'english';
  if (formatKey.includes('math')) return 'math';
  if (formatKey.includes('bangladesh')) return 'bd_affairs';
  if (formatKey.includes('international')) return 'intl_affairs';
  if (formatKey.includes('ict')) return 'ict';
  if (formatKey.includes('ethics')) return 'ethics';
  if (formatKey.includes('geography')) return 'geography';
  if (formatKey.includes('mental')) return 'mental_ability';
  if (formatKey.includes('law') || formatKey.includes('judicial')) return 'law';
  if (formatKey.includes('current') || formatKey.includes('f5_')) return 'current_affairs';
  if (formatKey.includes('gk')) return 'gk';
  if (formatKey.includes('admission')) return 'admission';

  if (haystack.includes('মানসিক দক্ষতা') || haystack.includes('mental')) return 'mental_ability';
  if (haystack.includes('বাংলা ভাষা') || haystack.includes('বাংলা সাহিত্য') || haystack.includes('ব্যাকরণ')) return 'bangla';
  if (haystack.includes('english') || haystack.includes('shakespeare') || haystack.includes('grammar')) return 'english';
  if (haystack.includes('সাধারণ বিজ্ঞান') || haystack.includes('জীববিজ্ঞান') || haystack.includes('পদার্থ') || haystack.includes('রসায়ন')) return 'science';
  if (haystack.includes('বাংলাদেশ বিষয়াবলি') || haystack.includes('বাংলাদেশ বিষয়াবলি') || haystack.includes('সংবিধান')) return 'bd_affairs';
  if (haystack.includes('আন্তর্জাতিক')) return 'intl_affairs';
  if (haystack.includes('কম্পিউটার') || haystack.includes('ict') || haystack.includes('তথ্যপ্রযুক্তি')) return 'ict';
  if (haystack.includes('নৈতিকতা') || haystack.includes('মূল্যবোধ') || haystack.includes('সুশাসন')) return 'ethics';
  if (haystack.includes('ভূগোল') || haystack.includes('পরিবেশ')) return 'geography';
  if (haystack.includes('গাণিতিক') || haystack.includes('গণিত') || haystack.includes('বীজগণিত')) return 'math';
  if (haystack.includes('আইন') || haystack.includes('দণ্ডবিধি')) return 'law';
  if (haystack.includes('সাম্প্রতিক')) return 'current_affairs';
  return 'gk';
}

function mapFormatRecordQuestions(fmt: UniversalFormatRecord): MCQQuestion[] {
  if (!fmt || fmt.isDeleted || fmt.status !== 'published') return [];
  const items = Array.isArray(fmt.questions) ? fmt.questions : [];
  return items
    .filter((q) => q && !q.isDeleted && (q.status === 'published' || !q.status))
    .map((q, idx) => {
      const optsRaw = Array.isArray(q.optionsBn) && q.optionsBn.length > 0 ? q.optionsBn : ['ক', 'খ', 'গ', 'ঘ'];
      const options: [string, string, string, string] = [
        optsRaw[0] || 'ক',
        optsRaw[1] || 'খ',
        optsRaw[2] || 'গ',
        optsRaw[3] || 'ঘ',
      ];
      let correctIdx = typeof q.correctIndex === 'number' ? q.correctIndex : -1;
      if (correctIdx < 0 || correctIdx >= options.length) {
        const matched = options.findIndex((o) => o === q.correctAnswerBn);
        correctIdx = matched >= 0 ? matched : 0;
      }
      const tags = Array.isArray(q.tags) ? q.tags : [];
      const inferredSubjectId = inferSubjectIdFromTags(tags, `${fmt.key} ${fmt.id}`, q.questionBn || '');
      const isBcs = fmt.id.startsWith('bcs_') || fmt.key.startsWith('bcs_') || tags.some((t) => t.toLowerCase().includes('bcs'));
      const diffMap: Record<string, QuestionDifficulty> = {
        easy: 'সহজ',
        medium: 'মাঝারি',
        hard: 'কঠিন',
      };

      return {
        id: q.id,
        questionId: q.id,
        questionType: fmt.id.includes('model') || fmt.key.includes('model') ? 'practice' : 'previous',
        examType: isBcs ? 'BCS' : fmt.categoryGroup === 'job_solution' ? 'Job' : 'Practice',
        examCategory: fmt.titleBn,
        subjectId: inferredSubjectId,
        subjectNameBn: hierarchyService.getSubjectById(inferredSubjectId)?.nameBn || fmt.titleBn,
        topicId: tags[0] || fmt.key,
        topicNameBn: tags[1] || tags[0] || fmt.titleBn,
        chapterId: tags[0] || fmt.key,
        chapterNameBn: fmt.titleBn,
        questionText: q.questionBn,
        questionBn: q.questionBn,
        options,
        optionsBn: options,
        correctAnswer: correctIdx,
        correctOptionIndex: correctIdx,
        explanation: q.explanationBn || 'কোনো ব্যাখ্যা দেওয়া হয়নি।',
        explanationBn: q.explanationBn || 'কোনো ব্যাখ্যা দেওয়া হয়নি।',
        difficulty: diffMap[q.difficulty || 'medium'] || 'মাঝারি',
        tags: [...tags, fmt.key, fmt.id, fmt.titleBn],
        source: fmt.titleBn,
        status: 'published',
        questionNumber: q.order || idx + 1,
      };
    });
}

function matchesCategory(q: MCQQuestion, spec: PortalCategorySpec): boolean {
  if (
    spec.subjectIds.includes(q.subjectId) ||
    Boolean(q.subjectIds?.some((sid) => spec.subjectIds.includes(sid)))
  ) {
    return true;
  }

  const qTags = (q.tags || []).join(' ').toLowerCase();
  const qSource = [
    q.source || '',
    q.examCategory || '',
    q.examName || '',
    q.examType || '',
    q.bcsYear || '',
    q.examYear || '',
    q.subjectNameBn || '',
    q.topicNameBn || '',
    q.chapterNameBn || '',
    ...(q.examCategories || []),
    ...(q.examNames || []),
    ...(q.examTypes || []),
    ...(q.bcsYears || []),
    ...(q.examYears || []),
  ]
    .join(' ')
    .toLowerCase();
  const qFormatKey = `${q.topicId || ''} ${q.chapterId || ''} ${(q.topicIds || []).join(' ')} ${(q.targetFormatIds || []).join(' ')} ${qTags}`.toLowerCase();

  for (const fk of spec.formatKeys) {
    if (qFormatKey.includes(fk.toLowerCase()) || qSource.includes(fk.toLowerCase())) {
      return true;
    }
  }
  for (const kw of spec.keywords) {
    const k = kw.toLowerCase();
    if (qTags.includes(k) || qSource.includes(k)) {
      return true;
    }
  }
  return false;
}

function matchesTopic(q: MCQQuestion, topic: Topic): boolean {
  if (q.topicId === topic.id || q.chapterId === topic.id || q.topicIds?.includes(topic.id)) return true;
  if (q.subjectId !== topic.subjectId && !q.subjectIds?.includes(topic.subjectId)) return false;
  const topicWords = `${topic.nameBn} ${topic.nameEn || ''}`
    .toLowerCase()
    .split(/[\s,()/-]+/)
    .filter((w) => w.length >= 3);
  const qHaystack = `${q.topicNameBn || ''} ${q.chapterNameBn || ''} ${(q.tags || []).join(' ')} ${q.questionText || q.questionBn || ''}`.toLowerCase();
  return topicWords.some((w) => qHaystack.includes(w));
}

class ExamPortalService {
  /**
   * Collects all unique real published MCQ questions across Question Bank, Universal Formats, and Exams.
   */
  public getAllRealQuestions(): MCQQuestion[] {
    const byId = new Map<string, MCQQuestion>();
    const seenText = new Set<string>();

    const addQuestion = (q: MCQQuestion) => {
      if (!q || (!q.questionText && !q.questionBn)) return;
      if (q.status === 'rejected' || q.status === 'unpublished' || q.status === 'draft') return;
      const textKey = (q.questionText || q.questionBn || '').trim().toLowerCase();
      if (!byId.has(q.id) && !seenText.has(textKey)) {
        byId.set(q.id, {
          ...q,
          isBookmarked: q.isBookmarked || questionBankService.isBookmarked(q.id),
        });
        seenText.add(textKey);
      }
    };

    // 1. Central Question Bank
    questionBankService.getQuestions({ status: 'published' }).forEach(addQuestion);

    // 2. Universal Formats (BCS Preliminary, Subject Prep, Job Formats, etc.)
    universalFormatService
      .getAllFormats(false)
      .forEach((fmt) => mapFormatRecordQuestions(fmt).forEach(addQuestion));

    // 3. Published Exams
    examService.getAllExams('student').forEach((exam) => {
      (exam.questions || []).forEach(addQuestion);
    });

    return Array.from(byId.values());
  }

  public getSubjectCategoriesWithCounts(): PortalCategoryWithCount[] {
    const allQ = this.getAllRealQuestions();
    return SUBJECT_PORTAL_CATEGORIES.map((spec) => {
      const matched = allQ.filter((q) => matchesCategory(q, spec));
      return {
        ...spec,
        questionCount: matched.length,
        questions: matched,
      };
    });
  }

  public getRecruitmentCategoriesWithCounts(): PortalCategoryWithCount[] {
    const allQ = this.getAllRealQuestions();
    return RECRUITMENT_PORTAL_CATEGORIES.map((spec) => {
      const matched = allQ.filter((q) => matchesCategory(q, spec));
      return {
        ...spec,
        questionCount: matched.length,
        questions: matched,
      };
    });
  }

  public getChapterSubjectsWithCounts(): ChapterSubjectWithCount[] {
    const allQ = this.getAllRealQuestions();
    const subjects = hierarchyService.getSubjects();
    const illustrationBySubjId: Record<string, string> = {
      bangla: 'subj_bangla',
      english: 'subj_english',
      math: 'subj_math',
      bd_affairs: 'subj_bd_affairs',
      intl_affairs: 'subj_intl_affairs',
      science: 'subj_science',
      ict: 'subj_ict',
      ethics: 'subj_ethics',
      geography: 'subj_geography',
      gk: 'subj_gk',
      mental_ability: 'subj_mental_ability',
      job_prep: 'rec_bcs',
      admission: 'rec_admission',
    };

    return subjects.map((subject) => {
      const matchedSpec = SUBJECT_PORTAL_CATEGORIES.find((s) => s.subjectIds.includes(subject.id));
      const matchedQ = matchedSpec
        ? allQ.filter((q) => matchesCategory(q, matchedSpec))
        : allQ.filter((q) => q.subjectId === subject.id || q.subjectIds?.includes(subject.id));
      const topics = hierarchyService.getTopics(subject.id);

      return {
        subject,
        illustrationKey: illustrationBySubjId[subject.id] || 'subj_gk',
        questionCount: matchedQ.length,
        chaptersCount: topics.length,
      };
    });
  }

  public getChaptersForSubjectWithCounts(subjectId: string): {
    subject: Subject | undefined;
    subjectQuestions: MCQQuestion[];
    chapters: ChapterItemWithCount[];
  } {
    const subject = hierarchyService.getSubjectById(subjectId);
    const topics = hierarchyService.getTopics(subjectId);
    const allQ = this.getAllRealQuestions();
    const matchedSpec = SUBJECT_PORTAL_CATEGORIES.find((s) => s.subjectIds.includes(subjectId));
    const subjectQuestions = matchedSpec
      ? allQ.filter((q) => matchesCategory(q, matchedSpec))
      : allQ.filter((q) => q.subjectId === subjectId || q.subjectIds?.includes(subjectId));

    const chapters: ChapterItemWithCount[] = topics.map((topic) => {
      const qList = subjectQuestions.filter((q) => matchesTopic(q, topic));
      return {
        topic,
        questionCount: qList.length,
        questions: qList,
      };
    });

    return {
      subject,
      subjectQuestions,
      chapters,
    };
  }

  public filterQuestionsForCustomExam(params: {
    subjectIds?: string[];
    topicIds?: string[];
    questionType?: 'all' | 'previous' | 'practice' | 'favorites';
    difficulty?: QuestionDifficulty | 'all';
    favoriteQuestionIds?: Set<string>;
  }): MCQQuestion[] {
    let pool = this.getAllRealQuestions();

    if (params.subjectIds && params.subjectIds.length > 0) {
      const specs = SUBJECT_PORTAL_CATEGORIES.filter((s) => params.subjectIds!.includes(s.id));
      pool = pool.filter(
        (q) =>
          params.subjectIds!.includes(q.subjectId) ||
          Boolean(q.subjectIds?.some((sid) => params.subjectIds!.includes(sid))) ||
          specs.some((spec) => matchesCategory(q, spec))
      );
    }

    if (params.topicIds && params.topicIds.length > 0) {
      const selectedTopics = params.topicIds
        .map((id) => hierarchyService.getTopicById(id))
        .filter((t): t is Topic => Boolean(t));
      pool = pool.filter(
        (q) =>
          params.topicIds!.includes(q.topicId) ||
          params.topicIds!.includes(q.chapterId || '') ||
          Boolean(q.topicIds?.some((tid) => params.topicIds!.includes(tid))) ||
          selectedTopics.some((t) => matchesTopic(q, t))
      );
    }

    if (params.questionType === 'previous') {
      pool = pool.filter((q) => q.questionType !== 'practice' || Boolean(q.questionTypes?.includes('previous')));
    } else if (params.questionType === 'practice') {
      pool = pool.filter((q) => q.questionType === 'practice' || Boolean(q.questionTypes?.includes('practice')));
    } else if (params.questionType === 'favorites') {
      pool = pool.filter(
        (q) =>
          questionBankService.isBookmarked(q.id) ||
          Boolean(params.favoriteQuestionIds?.has(q.id))
      );
    }

    if (params.difficulty && params.difficulty !== 'all') {
      pool = pool.filter((q) => q.difficulty === params.difficulty);
    }

    return pool;
  }

  public buildModelTestExam(params: {
    titleBn: string;
    descriptionBn?: string;
    subjectId?: string;
    subjectNameBn?: string;
    category?: Exam['category'];
    tagBn?: string;
    questions: MCQQuestion[];
    questionCount: number;
    durationMinutes: number;
    negativeMarking: number;
    randomize?: boolean;
  }): Exam {
    let pool = [...params.questions];
    if (params.randomize !== false) {
      pool = pool.sort(() => Math.random() - 0.5);
    }
    const targetCount = Math.min(Math.max(1, params.questionCount), pool.length);
    const chosen = pool.slice(0, targetCount);
    const totalQ = chosen.length;
    const durationMins = Math.max(1, params.durationMinutes || Math.max(5, Math.ceil(totalQ * 1.2)));
    const neg = Math.max(0, params.negativeMarking ?? 0.25);

    return {
      id: `custom_model_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      titleBn: params.titleBn,
      descriptionBn:
        params.descriptionBn ||
        `${toBengaliDigits(totalQ)}টি প্রশ্নের সমন্বিত মডেল টেস্ট`,
      subjectId: params.subjectId,
      subjectNameBn: params.subjectNameBn || 'মডেল টেস্ট',
      category: params.category || 'model_test',
      tagBn: params.tagBn || 'মডেল টেস্ট',
      durationMinutes: durationMins,
      durationSeconds: durationMins * 60,
      totalQuestions: totalQ,
      questionCount: totalQ,
      totalMarks: totalQ,
      marksPerQuestion: 1,
      negativeMark: neg,
      negativeMarking: neg,
      passMarks: Math.ceil(totalQ * 0.5),
      passingMarks: Math.ceil(totalQ * 0.5),
      randomizeQuestions: params.randomize !== false,
      randomizeOptions: false,
      status: 'published',
      leaderboardEnabled: false,
      questions: chosen,
      questionIds: chosen.map((q) => q.id),
      instructionsBn: [
        `মোট প্রশ্ন: ${toBengaliDigits(totalQ)}টি • পূর্ণমান: ${toBengaliDigits(totalQ)} • সময়: ${toBengaliDigits(durationMins)} মিনিট।`,
        neg > 0
          ? `প্রতিটি ভুল উত্তরের জন্য ${toBengaliDigits(neg)} নম্বর কাটা যাবে।`
          : 'এই পরীক্ষায় কোনো নেগেটিভ মার্কিং নেই।',
        'সময় শেষ হলে পরীক্ষা স্বয়ংক্রিয়ভাবে জমা হয়ে যাবে।',
      ],
    };
  }
}

export const examPortalService = new ExamPortalService();
