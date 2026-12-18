import { MCQQuestion } from '../types';
import { FormatQuestionItem, UniversalFormatRecord } from '../types/universalFormat';
import { universalFormatService } from './universalFormatService';
import { examService } from './examService';
import { hierarchyService } from './hierarchyService';
import { toBengaliDigits } from '../utils/bengali';

export interface ExamCategoryPreset {
  id: string;
  value: string;
  labelBn: string;
  shortBn: string;
  keywords: string[];
}

export interface DestinationGroup {
  id: string;
  titleBn: string;
  subtitleBn: string;
  formats: UniversalFormatRecord[];
}

export const QUESTION_RULE_OPTIONS: Array<{
  value: 'previous' | 'practice';
  labelBn: string;
  descBn: string;
}> = [
  {
    value: 'previous',
    labelBn: 'বিগত পরীক্ষা (Previous Question)',
    descBn: 'বিসিএস, জব সল্যুশন ও বিগত সালের প্রশ্নব্যাংকে দেখাবে',
  },
  {
    value: 'practice',
    labelBn: 'মডেল অনুশীলন (Practice / Model)',
    descBn: 'বিষয়ভিত্তিক, অধ্যায়ভিত্তিক ও মডেল টেস্ট অনুশীলনে দেখাবে',
  },
];

export const EXAM_PORTAL_FORMAT_IDS: string[] = ['fmt_f6_combined_mock', 'fmt_f6_create_mock'];

export const EXAM_CATEGORY_PRESETS: ExamCategoryPreset[] = [
  { id: 'bcs', value: 'BCS', labelBn: 'বিসিএস পরীক্ষা (BCS)', shortBn: 'বিসিএস', keywords: ['bcs', 'বিসিএস'] },
  { id: 'primary', value: 'Primary', labelBn: 'প্রাইমারি শিক্ষক (Primary)', shortBn: 'প্রাইমারি', keywords: ['primary', 'প্রাথমিক', 'সহকারী শিক্ষক', 'শিক্ষক নিয়োগ', 'teacher'] },
  { id: 'bank', value: 'Bank', labelBn: 'ব্যাংক জবস (Bank)', shortBn: 'ব্যাংক', keywords: ['bank', 'ব্যাংক'] },
  { id: 'judicial', value: 'Judicial', labelBn: 'জুডিশিয়াল সার্ভিস (BJS)', shortBn: 'জুডিশিয়াল', keywords: ['judicial', 'bjs', 'জুডিশিয়াল', 'জুডিসিয়াল', 'সহকারী জজ', 'জজ', 'law'] },
  { id: 'ntrca', value: 'NTRCA', labelBn: 'শিক্ষক নিবন্ধন (NTRCA)', shortBn: 'NTRCA', keywords: ['ntrca', 'নিবন্ধন', 'শিক্ষক নিয়োগ', 'teacher'] },
  { id: 'ministries', value: 'Ministries', labelBn: 'মন্ত্রণালয় ও অধিদপ্তর', shortBn: 'মন্ত্রণালয়', keywords: ['ministry', 'ministries', 'মন্ত্রণালয়', 'অধিদপ্তর', 'নন-ক্যাডার'] },
  { id: 'edu_officer', value: 'Edu Officer', labelBn: 'শিক্ষা অফিসার (ATEO)', shortBn: 'শিক্ষা অফিসার', keywords: ['edu', 'ateo', 'শিক্ষা অফিসার'] },
  { id: 'admission', value: 'Admission', labelBn: 'বিশ্ববিদ্যালয় ভর্তি (Admission)', shortBn: 'ভর্তি', keywords: ['admission', 'ভর্তি', 'ঢাবি', 'মেডিকেল', 'বুয়েট'] },
  { id: 'hsc', value: 'HSC', labelBn: 'এইচএসসি (HSC)', shortBn: 'HSC', keywords: ['hsc', 'এইচএসসি'] },
  { id: 'ssc', value: 'SSC', labelBn: 'এসএসসি (SSC)', shortBn: 'SSC', keywords: ['ssc', 'এসএসসি'] },
  { id: 'job', value: 'Govt Job', labelBn: 'অন্যান্য সরকারি চাকরি', shortBn: 'সরকারি চাকরি', keywords: ['job', 'চাকরি', 'psc', 'পিএসসি'] },
];

export const BCS_BATCH_PRESETS: string[] = [
  '৪৬তম BCS',
  '৪৫তম BCS',
  '৪৪তম BCS',
  '৪৩তম BCS',
  '৪১তম BCS',
  '৪০তম BCS',
  '৩৮তম BCS',
  '৩৭তম BCS',
  '৩৬তম BCS',
  '৩৫তম BCS',
  '১০ম-৩৪তম BCS',
];

export const EXAM_YEAR_PRESETS: string[] = [
  '২০২৬',
  '২০২৫',
  '২০২৪',
  '২০২৩',
  '২০২২',
  '২০২১',
  '২০২০',
  '২০১৯',
  '২০১৮',
  '২০১৫-২০১৭',
];

const SUBJECT_TO_FORMAT_TOKENS: Record<string, string[]> = {
  bangla: ['bangla', 'bn', 'বাংলা'],
  english: ['english', 'en', 'ইংরেজি'],
  math: ['math', 'mt', 'গণিত', 'গাণিতিক'],
  bd_affairs: ['bangladesh', 'bd', 'বাংলাদেশ'],
  intl_affairs: ['international', 'intl', 'in', 'আন্তর্জাতিক'],
  science: ['science', 'বিজ্ঞান'],
  ict: ['ict', 'কম্পিউটার', 'তথ্য'],
  ethics: ['ethics', 'নৈতিকতা'],
  geography: ['geography', 'geo', 'ভূগোল'],
  gk: ['gk', 'সাধারণ জ্ঞান'],
  mental_ability: ['mental', 'মানসিক'],
  law: ['law', 'judicial', 'আইন'],
  current_affairs: ['current', 'সাম্প্রতিক'],
  admission: ['admission', 'adm', 'ভর্তি'],
  job_prep: ['bcs', 'job'],
};

function toEnglishDigits(input: string): string {
  const map: Record<string, string> = {
    '০': '0',
    '১': '1',
    '২': '2',
    '৩': '3',
    '৪': '4',
    '৫': '5',
    '৬': '6',
    '৭': '7',
    '৮': '8',
    '৯': '9',
  };
  return String(input || '').replace(/[০-৯]/g, (d) => map[d] || d);
}

class QuestionRoutingService {
  /**
   * Returns all active Universal Formats grouped cleanly by app section
   * so admins/teachers can route a single question into multiple hubs at once.
   */
  public getGroupedFormatDestinations(): DestinationGroup[] {
    const all = universalFormatService.getAllFormats(true);

    const bcsFormats = all.filter(
      (f) => f.id.startsWith('bcs_prev_') || f.id.startsWith('bcs_custom_') || f.id.startsWith('bcs_subj_') || f.id === 'fmt_job_bcs_preli'
    );
    const subjectPrepFormats = all.filter(
      (f) => !bcsFormats.includes(f) && (f.categoryGroup === 'subject_prep' || f.id.startsWith('sp_') || f.id.startsWith('fmt_subj_prep_'))
    );
    const chapterPrepFormats = all.filter(
      (f) => !bcsFormats.includes(f) && (f.categoryGroup === 'chapter_prep' || f.id.startsWith('cp_') || f.id.startsWith('fmt_chap_prep_'))
    );
    const jobFormats = all.filter(
      (f) =>
        !bcsFormats.includes(f) &&
        !subjectPrepFormats.includes(f) &&
        !chapterPrepFormats.includes(f) &&
        (f.categoryGroup === 'job_solution' ||
          f.id.startsWith('tr_') ||
          f.id.startsWith('bank_') ||
          f.id.startsWith('min_') ||
          f.id.startsWith('edu_') ||
          f.id.startsWith('jud_') ||
          f.id.startsWith('adm_') ||
          f.id.startsWith('fmt_job_'))
    );
    const studyRoomFormats = all.filter(
      (f) =>
        !bcsFormats.includes(f) &&
        !subjectPrepFormats.includes(f) &&
        !chapterPrepFormats.includes(f) &&
        !jobFormats.includes(f) &&
        (f.categoryGroup === 'study_room' || f.id.startsWith('fmt_f6_'))
    );
    const recentFormats = all.filter(
      (f) =>
        !bcsFormats.includes(f) &&
        !subjectPrepFormats.includes(f) &&
        !chapterPrepFormats.includes(f) &&
        !jobFormats.includes(f) &&
        !studyRoomFormats.includes(f) &&
        (f.categoryGroup === 'recent_affairs' || f.id.startsWith('fmt_f5_'))
    );
    const assignedIds = new Set(
      [...bcsFormats, ...subjectPrepFormats, ...chapterPrepFormats, ...jobFormats, ...studyRoomFormats, ...recentFormats].map(
        (f) => f.id
      )
    );
    const boardBookFormats = all.filter(
      (f) =>
        !assignedIds.has(f.id) &&
        (f.categoryGroup === 'board_books' || f.id.startsWith('fmt_board_class_') || f.key.startsWith('board_'))
    );
    const assignedWithBoard = new Set([...assignedIds, ...boardBookFormats.map((f) => f.id)]);
    const academicFormats = all.filter((f) => !assignedWithBoard.has(f.id));

    const groups: DestinationGroup[] = [
      {
        id: 'study_room',
        titleBn: 'পরীক্ষার পোর্টাল ও স্টাডি রুম',
        subtitleBn: 'সম্মিলিত মডেল টেস্ট, কাস্টম টেস্ট, ফ্ল্যাশ কার্ড ও কনফিউশন প্রশ্নোত্তর',
        formats: studyRoomFormats,
      },
      {
        id: 'bcs',
        titleBn: 'বিসিএস প্রিলিমিনারি (সাল ও বিষয়)',
        subtitleBn: '১০ম-৫০তম বিসিএস ও বিসিএস বিষয়সমূহ',
        formats: bcsFormats,
      },
      {
        id: 'job_solution',
        titleBn: 'চাকরি ও ভর্তি পরীক্ষা হাব',
        subtitleBn: 'প্রাইমারি, শিক্ষক নিয়োগ, ব্যাংক, মন্ত্রণালয়, জুডিশিয়াল, ভর্তি',
        formats: jobFormats,
      },
      {
        id: 'subject_prep',
        titleBn: 'বিষয়ভিত্তিক প্রস্তুতি হাব',
        subtitleBn: 'গণিত, বাংলা, ইংরেজি, বিজ্ঞান ও অন্যান্য বিষয়ের কার্ড',
        formats: subjectPrepFormats,
      },
      {
        id: 'chapter_prep',
        titleBn: 'অধ্যায়ভিত্তিক প্রস্তুতি হাব',
        subtitleBn: 'অধ্যায় ও টপিকভিত্তিক প্রস্তুতি কার্ড',
        formats: chapterPrepFormats,
      },
      {
        id: 'board_books',
        titleBn: 'বোর্ড বই ও শ্রেণিভিত্তিক সেকশন',
        subtitleBn: '১ম থেকে দ্বাদশ শ্রেণির বোর্ড বইয়ের অধ্যায় ও প্রশ্নপত্র',
        formats: boardBookFormats,
      },
      {
        id: 'recent',
        titleBn: 'সাম্প্রতিক ও বিশেষ টপিক',
        subtitleBn: 'সাম্প্রতিক প্রশ্নব্যাংক ও সাধারণ জ্ঞান',
        formats: recentFormats,
      },
      {
        id: 'academic',
        titleBn: 'একাডেমিক ও অন্যান্য সেকশন',
        subtitleBn: 'SSC, HSC, সিলেবাস ও কাস্টম সেকশন',
        formats: academicFormats,
      },
    ];

    return groups.filter((g) => g.formats.length > 0);
  }

  /**
   * Automatically suggests matching Universal Format IDs based on selected subjects,
   * exam categories, BCS batches, and years.
   */
  public suggestFormatIds(params: {
    subjectIds: string[];
    examCategories: string[];
    bcsYears: string[];
    examYears: string[];
    includeExamPortal?: boolean;
  }): string[] {
    const all = universalFormatService.getAllFormats(true);
    const suggested = new Set<string>();

    const subjTokens = params.subjectIds.flatMap((sid) => {
      const subName = hierarchyService.getSubjectById(sid)?.nameBn || '';
      return [...(SUBJECT_TO_FORMAT_TOKENS[sid] || [sid]), subName].filter(Boolean);
    });

    const catKeywords = params.examCategories.flatMap((cat) => {
      const preset = EXAM_CATEGORY_PRESETS.find(
        (p) =>
          p.value.toLowerCase() === cat.toLowerCase() ||
          p.labelBn.toLowerCase() === cat.toLowerCase() ||
          p.keywords.some((kw) => cat.toLowerCase().includes(kw))
      );
      return preset ? preset.keywords : [cat.toLowerCase()];
    });

    const bcsNumbers = params.bcsYears
      .map((y) => toEnglishDigits(y).match(/\d{2}/)?.[0])
      .filter((n): n is string => Boolean(n));

    const yearsEn = params.examYears
      .map((y) => toEnglishDigits(y).match(/20\d{2}|19\d{2}/)?.[0])
      .filter((n): n is string => Boolean(n));

    const hasPrimary = params.examCategories.some((c) => /primary|প্রাথমিক|প্রাইমারি/i.test(c));
    const hasJudicial = params.examCategories.some((c) => /judicial|bjs|জুডিশি|জুডিসি/i.test(c));
    const hasBank = params.examCategories.some((c) => /bank|ব্যাংক/i.test(c));
    const hasBcs = params.examCategories.some((c) => /bcs|বিসিএস/i.test(c));

    all.forEach((fmt) => {
      const haystack = `${fmt.id} ${fmt.key} ${fmt.titleBn} ${fmt.titleEn || ''} ${fmt.subtitleBn || ''}`.toLowerCase();

      // 1. Direct subject prep / chapter prep / BCS subject formats
      if (
        (fmt.categoryGroup === 'subject_prep' ||
          fmt.categoryGroup === 'chapter_prep' ||
          fmt.id.startsWith('fmt_subj_prep_') ||
          fmt.id.startsWith('fmt_chap_prep_') ||
          fmt.id.startsWith('bcs_subj_')) &&
        subjTokens.some((tok) => haystack.includes(tok.toLowerCase()))
      ) {
        const isTopHub =
          fmt.id.startsWith('fmt_subj_prep_') ||
          fmt.id.startsWith('fmt_chap_prep_') ||
          fmt.id.startsWith('bcs_subj_');
        if (isTopHub) {
          suggested.add(fmt.id);
        } else if (catKeywords.some((kw) => haystack.includes(kw))) {
          suggested.add(fmt.id);
        }
      }

      // 2. BCS Preliminary rounds matching chosen BCS batches
      if ((fmt.id.startsWith('bcs_prev_') || fmt.id.startsWith('bcs_custom_')) && bcsNumbers.length > 0) {
        const fmtDigits = toEnglishDigits(fmt.id + ' ' + fmt.titleBn);
        if (bcsNumbers.some((num) => fmtDigits.includes(num))) {
          suggested.add(fmt.id);
        }
      }

      // 3. Job / Teacher / Primary / Bank / Ministry / Judicial / Admission hubs
      if (fmt.id.startsWith('fmt_job_') && catKeywords.some((kw) => haystack.includes(kw))) {
        suggested.add(fmt.id);
      }
      if (hasBcs && fmt.id === 'fmt_job_bcs_preli') suggested.add(fmt.id);
      if (hasPrimary && (fmt.id === 'fmt_job_teacher_recruit' || fmt.id.startsWith('tr_cat_primary'))) {
        suggested.add(fmt.id);
      }
      if (hasBank && (fmt.id === 'fmt_job_bank_jobs' || fmt.id.startsWith('bank_cat_'))) {
        suggested.add(fmt.id);
      }
      if (hasJudicial && (fmt.id === 'fmt_job_judicial' || fmt.id === 'fmt_subj_prep_law' || fmt.id.startsWith('jud_'))) {
        suggested.add(fmt.id);
      }

      if (
        yearsEn.length > 0 &&
        (fmt.categoryGroup === 'job_solution' || fmt.id.startsWith('tr_yr_') || fmt.id.startsWith('bank_')) &&
        yearsEn.some((yr) => toEnglishDigits(haystack).includes(yr)) &&
        catKeywords.some((kw) => haystack.includes(kw))
      ) {
        suggested.add(fmt.id);
      }
    });

    if (params.includeExamPortal) {
      EXAM_PORTAL_FORMAT_IDS.forEach((fid) => {
        if (all.some((f) => f.id === fid)) {
          suggested.add(fid);
        }
      });
    }

    return Array.from(suggested);
  }

  private toFormatQuestionItem(q: MCQQuestion, formatId: string): Omit<FormatQuestionItem, 'createdAt' | 'updatedAt'> & { id: string } {
    const diffMap: Record<string, 'easy' | 'medium' | 'hard'> = {
      'সহজ': 'easy',
      'মাঝারি': 'medium',
      'কঠিন': 'hard',
    };
    const rawOpts = (
      q.options && q.options.length > 0
        ? q.options
        : q.optionsBn && q.optionsBn.length > 0
        ? q.optionsBn
        : []
    ).map((o) => String(o ?? ''));
    const opts = rawOpts.length >= 2 ? rawOpts : ['', '', '', ''];
    const cIdx = Math.min(
      Math.max(0, q.correctAnswer ?? q.correctOptionIndex ?? 0),
      opts.length - 1
    );

    return {
      id: q.id,
      formatId,
      questionNumber: q.questionNumber,
      questionBn: q.questionText || q.questionBn || '',
      questionType: 'mcq',
      optionsBn: opts,
      correctAnswerBn: opts[cIdx] || opts[0] || '',
      correctIndex: cIdx,
      marks: 1,
      negativeMarks: 0.25,
      difficulty: diffMap[q.difficulty] || 'medium',
      tags: Array.from(
        new Set(
          [
            ...(q.tags || []),
            q.subjectNameBn,
            q.topicNameBn,
            ...(q.examCategories || []),
            ...(q.bcsYears || []),
            ...(q.examYears || []),
            ...((q.examAppearances || []).map((a) => `${a.examName} ${a.year}`.trim())),
          ].filter((v): v is string => Boolean(v && v.trim()))
        )
      ),
      explanationBn: q.explanation || q.explanationBn || '',
      imageUrl: q.questionImage || q.imageUrl || '',
      examAppearances: q.examAppearances,
      referenceBook: q.referenceBook || q.reference || '',
      examSourceBn: q.source || '',
      status: q.status === 'published' ? 'published' : 'draft',
      order: q.questionNumber || (universalFormatService.getFormatById(formatId)?.questions.length || 0) + 1,
    };
  }

  /**
   * Synchronizes a created/updated MCQQuestion across all selected Universal Formats
   * and selected Live/Model Exams, and cleans up removed destinations when editing.
   */
  public async syncQuestionToDestinations(
    question: MCQQuestion,
    previousFormatIds: string[] = [],
    previousExamIds: string[] = []
  ): Promise<{ syncedFormats: number; syncedExams: number }> {
    const nextFormats = Array.from(new Set(question.targetFormatIds || []));
    const nextExams = Array.from(new Set(question.targetExamIds || []));
    const isPublished = question.status === 'published';

    let syncedFormats = 0;
    let syncedExams = 0;

    // 1. Sync into selected Universal Format hubs
    for (const fmtId of nextFormats) {
      const fmt = universalFormatService.getFormatById(fmtId);
      if (!fmt) continue;

      const payload = this.toFormatQuestionItem(question, fmtId);
      const existing = fmt.questions.find((item) => item.id === question.id);

      try {
        if (existing) {
          await universalFormatService.updateQuestion(fmtId, question.id, {
            ...payload,
            isDeleted: false,
            status: isPublished ? 'published' : 'draft',
          });
        } else if (isPublished) {
          await universalFormatService.addQuestion(fmtId, payload);
        }
        syncedFormats++;
      } catch (err) {
        console.warn(`[QuestionRouting] Failed to sync into format ${fmtId}:`, err);
      }
    }

    // Remove from any formats unselected during edit
    for (const oldFmtId of previousFormatIds) {
      if (nextFormats.includes(oldFmtId)) continue;
      const fmt = universalFormatService.getFormatById(oldFmtId);
      if (fmt && fmt.questions.some((item) => item.id === question.id && !item.isDeleted)) {
        try {
          await universalFormatService.deleteQuestion(oldFmtId, question.id, true);
        } catch (err) {
          console.warn(`[QuestionRouting] Failed to remove from format ${oldFmtId}:`, err);
        }
      }
    }

    // 2. Sync into selected Published/Draft Exams
    const allExams = examService.getAllExams('admin');
    for (const exId of nextExams) {
      const ex = allExams.find((e) => e.id === exId);
      if (!ex) continue;

      const existingIds = Array.isArray(ex.questionIds) ? [...ex.questionIds] : [];
      const existingQuestions = Array.isArray(ex.questions) ? [...ex.questions] : [];

      const qIdx = existingQuestions.findIndex((item) => item.id === question.id);
      if (isPublished) {
        if (qIdx >= 0) {
          existingQuestions[qIdx] = question;
        } else {
          existingQuestions.push(question);
        }
        if (!existingIds.includes(question.id)) {
          existingIds.push(question.id);
        }
      }

      const totalQ = Math.max(existingQuestions.length, existingIds.length);
      const marksPerQ = ex.marksPerQuestion || 1;
      examService.updateExam(exId, {
        questionIds: existingIds,
        questions: existingQuestions,
        totalQuestions: totalQ,
        questionCount: totalQ,
        totalMarks: totalQ * marksPerQ,
      });
      syncedExams++;
    }

    // Remove from deselected exams during edit
    for (const oldExId of previousExamIds) {
      if (nextExams.includes(oldExId)) continue;
      const ex = allExams.find((e) => e.id === oldExId);
      if (!ex) continue;

      const nextIds = (ex.questionIds || []).filter((id) => id !== question.id);
      const nextQuestions = (ex.questions || []).filter((item) => item.id !== question.id);
      const totalQ = Math.max(nextQuestions.length, nextIds.length);
      const marksPerQ = ex.marksPerQuestion || 1;

      examService.updateExam(oldExId, {
        questionIds: nextIds,
        questions: nextQuestions,
        totalQuestions: totalQ,
        questionCount: totalQ,
        totalMarks: totalQ * marksPerQ,
      });
    }

    return { syncedFormats, syncedExams };
  }

  /**
   * Builds readable destination summary badge text (in Bengali numerals)
   */
  public summarizeDestinations(q: Partial<MCQQuestion>): string[] {
    const badges: string[] = [];
    const extraSubjects = (q.subjectIds || []).filter((id) => id && id !== q.subjectId);
    const extraCats = (q.examCategories || []).filter((c) => c && c !== q.examCategory);
    const extraYears = Array.from(new Set([...(q.bcsYears || []), ...(q.examYears || [])])).filter(Boolean);
    const formatsCount = (q.targetFormatIds || []).length;
    const examsCount = (q.targetExamIds || []).length;

    if (extraSubjects.length > 0) badges.push(`+${toBengaliDigits(extraSubjects.length)} অতিরিক্ত বিষয়`);
    if (extraCats.length > 0) badges.push(`+${toBengaliDigits(extraCats.length)} পরীক্ষা ক্যাটাগরি`);
    if (extraYears.length > 1) badges.push(`${toBengaliDigits(extraYears.length)}টি সাল/ব্যাচ`);
    if (formatsCount > 0) badges.push(`${toBengaliDigits(formatsCount)}টি অ্যাপ সেকশন`);
    if (examsCount > 0) badges.push(`${toBengaliDigits(examsCount)}টি মডেল টেস্ট`);

    return badges;
  }
}

export const questionRoutingService = new QuestionRoutingService();
