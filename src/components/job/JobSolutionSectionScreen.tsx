import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ChevronsRight,
  ClipboardCheck,
  BookOpen,
  Search,
  Plus,
  RotateCw,
  Check,
  GraduationCap,
  Landmark,
  FileText,
  Calendar,
  FolderOpen,
  Trash2,
  Building2,
  Scale,
  Save,
} from 'lucide-react';
import {
  parseExamSubtitleParts,
  buildExamSubtitleBn,
  PREMIER_INPUT_CLASS,
  PREMIER_LABEL_CLASS,
} from '../../utils/examMetaHelpers';
import { getQuestionDedupKey } from '../../utils/questionDedup';
import { Exam, ExamSubmission, ScreenType } from '../../types';
import {
  FormatQuestionItem,
  UniversalEditorTab,
  UniversalFormatRecord,
} from '../../types/universalFormat';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';
import { useAdminEdit } from '../../context/AdminEditContext';
import { universalFormatService } from '../../services/universalFormatService';
import { UniversalFormatEditorModal } from '../admin/universal/UniversalFormatEditorModal';
import {
  bcsPreliminaryService,
  convertFormatQuestionsToMcq,
  formatTodayDashDate,
  toBengaliDigits,
} from '../../services/bcsPreliminaryService';
import { BcsQuestionSetModal } from '../bcs/BcsQuestionSetModal';
import { PreExamInstructionsModal } from '../pages/PreExamInstructionsModal';
import { MCQExamScreen } from '../pages/MCQExamScreen';
import { QuizResultScreen } from '../pages/QuizResultScreen';
import { examService } from '../../services/examService';
import { navigationService } from '../../services/navigationService';
import { liveUpdateService } from '../../services/liveUpdateService';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { AutoPositionSelect } from '../common/AutoPositionSelect';
import { UniversalModal } from '../common/UniversalModal';
import { JobCategoryRowCard, JobExamProgressCard } from './JobSolutionCards';

export type JobSectionKey =
  | 'teacher_recruitment'
  | 'bank_jobs'
  | 'ministries'
  | 'edu_officer'
  | 'judicial'
  | 'admission';

export interface JobSolutionSectionScreenProps {
  section: JobSectionKey;
  sectionTitleBn: string;
  headerSubtitleBn: string;
  iconType: 'teacher' | 'bank' | 'ministries' | 'edu_officer' | 'judicial' | 'admission';
  pageKey: string;
  onNavigate: (screen: ScreenType) => void;
  onBack?: () => void;
}

const SECTION_META_CONFIG: Record<
  JobSectionKey,
  {
    prefix: string;
    catOrderBase: number;
    yrOrderBase: number;
    paperOrderBase: number;
    iconName: string;
    defaultYear: string;
  }
> = {
  teacher_recruitment: {
    prefix: 'tr_',
    catOrderBase: 301,
    yrOrderBase: 320,
    paperOrderBase: 341,
    iconName: 'GraduationCap',
    defaultYear: '2027',
  },
  bank_jobs: {
    prefix: 'bank_',
    catOrderBase: 401,
    yrOrderBase: 420,
    paperOrderBase: 441,
    iconName: 'Landmark',
    defaultYear: '2027',
  },
  ministries: {
    prefix: 'min_',
    catOrderBase: 501,
    yrOrderBase: 520,
    paperOrderBase: 547,
    iconName: 'Building2',
    defaultYear: '2027',
  },
  edu_officer: {
    prefix: 'edu_',
    catOrderBase: 601,
    yrOrderBase: 620,
    paperOrderBase: 641,
    iconName: 'GraduationCap',
    defaultYear: '2026',
  },
  judicial: {
    prefix: 'jud_',
    catOrderBase: 701,
    yrOrderBase: 720,
    paperOrderBase: 741,
    iconName: 'Scale',
    defaultYear: '2026',
  },
  admission: {
    prefix: 'adm_',
    catOrderBase: 801,
    yrOrderBase: 820,
    paperOrderBase: 847,
    iconName: 'BookOpen',
    defaultYear: '2027',
  },
};

type JobSectionTab = 'by_exam' | 'by_year';

type DrilldownState =
  | { type: 'category'; record: UniversalFormatRecord }
  | { type: 'year'; record: UniversalFormatRecord }
  | null;

export const JobSolutionSectionScreen: React.FC<JobSolutionSectionScreenProps> = ({
  section,
  sectionTitleBn,
  headerSubtitleBn,
  iconType,
  pageKey,
  onNavigate,
  onBack,
}) => {
  const { isEditModeActive } = useEditablePage(
    {
      pageKey,
      pageTitleBn: sectionTitleBn,
      pageType: pageKey,
    },
    {
      pageTitleBn: sectionTitleBn,
      pageType: pageKey,
    }
  );

  const { isAdmin } = useAdminEdit();
  const [, setServiceTick] = useState(0);

  // Tabs & Search
  const [activeTab, setActiveTab] = useState<JobSectionTab>('by_exam');
  const [searchQuery, setSearchQuery] = useState('');
  const [paperSearchQuery, setPaperSearchQuery] = useState('');

  // Drilldown (Category or Year -> Question Papers)
  const [selectedDrilldown, setSelectedDrilldown] = useState<DrilldownState>(null);

  // Question Paper Viewer Modal
  const [selectedQuestionSet, setSelectedQuestionSet] = useState<{
    formatId: string;
    serialBn: string;
  } | null>(null);

  // Advanced Universal Editor Modal
  const [editorModalFormatId, setEditorModalFormatId] = useState<string | null>(null);
  const [editorModalTab, setEditorModalTab] = useState<UniversalEditorTab>('questions');
  const [isEditorModalOpen, setIsEditorModalOpen] = useState(false);

  // Reading Progress & Refresh/Toast
  const [readProgressByFormat, setReadProgressByFormat] = useState<Record<string, string[]>>(() =>
    bcsPreliminaryService.getCachedReadingProgress()
  );
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Live Practice Exam Runner State
  const [pendingInstructionExam, setPendingInstructionExam] = useState<{
    testId: string;
    exam: Exam;
    examDate: string;
  } | null>(null);
  const [runningExamState, setRunningExamState] = useState<{
    attemptId: string;
    testId: string;
    exam: Exam;
    examDate: string;
  } | null>(null);
  const [completedResultState, setCompletedResultState] = useState<{
    testId: string;
    exam: Exam;
    examDate: string;
    submission: ExamSubmission;
  } | null>(null);

  // Admin Category Add/Edit Modal
  const [categoryModal, setCategoryModal] = useState<{
    open: boolean;
    editing: UniversalFormatRecord | null;
  }>({ open: false, editing: null });
  const [catTitleInput, setCatTitleInput] = useState('');
  const [catSubtitleInput, setCatSubtitleInput] = useState('');
  const [catLockedInput, setCatLockedInput] = useState(false);
  const [savingCategory, setSavingCategory] = useState(false);

  // Admin Year Add/Edit Modal
  const [yearModal, setYearModal] = useState<{
    open: boolean;
    editing: UniversalFormatRecord | null;
  }>({ open: false, editing: null });
  const [yearNumberInput, setYearNumberInput] = useState('2027');
  const [yearTitleInput, setYearTitleInput] = useState('');
  const [yearTitleEditedManually, setYearTitleEditedManually] = useState(false);
  const [yearLockedInput, setYearLockedInput] = useState(false);
  const [savingYear, setSavingYear] = useState(false);

  // Admin Question Paper Add/Edit Modal (Separated inputs)
  const [paperModal, setPaperModal] = useState<{
    open: boolean;
    editing: UniversalFormatRecord | null;
  }>({ open: false, editing: null });
  const [paperTitleInput, setPaperTitleInput] = useState('');
  const [paperDateInput, setPaperDateInput] = useState('');
  const [paperMarksInput, setPaperMarksInput] = useState('');
  const [paperDurationInput, setPaperDurationInput] = useState('');
  const [paperNoteInput, setPaperNoteInput] = useState('');
  const [paperCategoryIdInput, setPaperCategoryIdInput] = useState('');
  const [paperYearInput, setPaperYearInput] = useState<number>(2026);
  const [paperLockedInput, setPaperLockedInput] = useState(false);
  const [savingPaper, setSavingPaper] = useState(false);

  // Admin Delete Confirm Modal
  const [deleteTarget, setDeleteTarget] = useState<UniversalFormatRecord | null>(null);
  const [deletingRecord, setDeletingRecord] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const loadProgress = async () => {
    const progress = await bcsPreliminaryService.fetchReadingProgress();
    setReadProgressByFormat(progress);
  };

  useEffect(() => {
    universalFormatService.syncWithBackend();
    loadProgress();

    const unsubFormats = universalFormatService.subscribe(() => {
      setServiceTick((v) => v + 1);
    });
    const unsubLive = liveUpdateService.subscribeToContentUpdates(() => {
      universalFormatService.syncWithBackend();
    });

    return () => {
      unsubFormats();
      unsubLive();
    };
  }, []);

  // Register Android/hardware back handler
  useEffect(() => {
    if (!runningExamState && !completedResultState && !selectedQuestionSet && !selectedDrilldown) {
      return;
    }
    const unregister = navigationService.registerBackHandler(() => {
      if (completedResultState) {
        setCompletedResultState(null);
        return true;
      }
      if (runningExamState) {
        return false; // Let MCQExamScreen handle exit confirmation
      }
      if (selectedQuestionSet) {
        setSelectedQuestionSet(null);
        return true;
      }
      if (selectedDrilldown) {
        setSelectedDrilldown(null);
        setPaperSearchQuery('');
        return true;
      }
      return false;
    });
    return () => unregister();
  }, [runningExamState, completedResultState, selectedQuestionSet, selectedDrilldown]);

  const handleBack = () => {
    if (completedResultState) {
      setCompletedResultState(null);
      return;
    }
    if (selectedQuestionSet) {
      setSelectedQuestionSet(null);
      return;
    }
    if (selectedDrilldown) {
      setSelectedDrilldown(null);
      setPaperSearchQuery('');
      return;
    }
    if (onBack) {
      onBack();
    } else {
      onNavigate('home');
    }
  };

  const handleFloatingRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([universalFormatService.syncWithBackend(), loadProgress()]);
    setIsRefreshing(false);
    showToast('তথ্য সফলভাবে হালনাগাদ করা হয়েছে');
  };

  const includeDrafts = isAdmin || isEditModeActive;

  // Fetch all job_solution universal formats and partition for this section
  const allJobFormats = universalFormatService.getAllFormats(includeDrafts, 'job_solution');

  const sectionRecords = useMemo(() => {
    return allJobFormats.filter((f) => f.metadata?.section === section);
  }, [allJobFormats, section]);

  const categories = useMemo(() => {
    return sectionRecords
      .filter((f) => f.metadata?.subType === 'category')
      .sort((a, b) => (a.order || 999) - (b.order || 999));
  }, [sectionRecords]);

  const years = useMemo(() => {
    return sectionRecords
      .filter((f) => f.metadata?.subType === 'year')
      .sort((a, b) => (a.order || 999) - (b.order || 999));
  }, [sectionRecords]);

  const papers = useMemo(() => {
    return sectionRecords
      .filter((f) => f.metadata?.subType === 'paper')
      .sort((a, b) => (a.order || 999) - (b.order || 999));
  }, [sectionRecords]);

  const getActiveQuestions = (fmt: UniversalFormatRecord): FormatQuestionItem[] => {
    return (fmt.questions || []).filter(
      (q) => q && !q.isDeleted && (includeDrafts || (q.status || 'published') === 'published')
    );
  };

  const getPapersForCategory = (catId: string): UniversalFormatRecord[] => {
    return papers.filter(
      (p) =>
        p.metadata?.categoryId === catId ||
        (Array.isArray(p.metadata?.categoryIds) && p.metadata.categoryIds.includes(catId))
    );
  };

  const getPapersForYear = (yrRecord: UniversalFormatRecord): UniversalFormatRecord[] => {
    const targetYear = yrRecord.metadata?.year;
    return papers.filter((p) => p.metadata?.year === targetYear);
  };

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.titleBn.toLowerCase().includes(q) ||
        (c.titleEn || '').toLowerCase().includes(q) ||
        (c.subtitleBn || '').toLowerCase().includes(q)
    );
  }, [categories, searchQuery]);

  const filteredYears = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return years;
    return years.filter(
      (y) =>
        y.titleBn.toLowerCase().includes(q) ||
        String(y.metadata?.year ?? '').includes(q) ||
        toBengaliDigits(y.metadata?.year ?? '').includes(q)
    );
  }, [years, searchQuery]);

  // Active drilldown record refreshed from latest store so updates appear live
  const activeDrilldownRecord = useMemo(() => {
    if (!selectedDrilldown) return null;
    const latest = sectionRecords.find((r) => r.id === selectedDrilldown.record.id);
    return latest || selectedDrilldown.record;
  }, [selectedDrilldown, sectionRecords]);

  const drilldownPapers = useMemo(() => {
    if (!selectedDrilldown || !activeDrilldownRecord) return [];
    const base =
      selectedDrilldown.type === 'category'
        ? getPapersForCategory(activeDrilldownRecord.id)
        : getPapersForYear(activeDrilldownRecord);
    const q = paperSearchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (p) =>
        p.titleBn.toLowerCase().includes(q) ||
        (p.subtitleBn || '').toLowerCase().includes(q) ||
        String(p.metadata?.examDate || '').toLowerCase().includes(q)
    );
  }, [selectedDrilldown, activeDrilldownRecord, papers, paperSearchQuery]);

  // Progress toggle
  const handleToggleQuestionRead = async (
    formatId: string,
    questionId: string,
    nextRead: boolean
  ) => {
    const updated = await bcsPreliminaryService.toggleQuestionRead(formatId, questionId, nextRead);
    setReadProgressByFormat(updated);
  };

  // Practice Exam Launch from BcsQuestionSetModal
  const handlePrepareFormatPracticeExam = (
    fmt: UniversalFormatRecord,
    qs: FormatQuestionItem[]
  ) => {
    const mcqList = convertFormatQuestionsToMcq(qs, fmt.titleBn || sectionTitleBn);
    if (mcqList.length === 0) {
      showToast('এই সেটে কোনো প্রশ্ন পাওয়া যায়নি');
      return;
    }
    const examObj = bcsPreliminaryService.buildExamPayload({
      id: fmt.id,
      titleBn: fmt.titleBn,
      durationMinutes: Math.max(5, Math.round(mcqList.length * 1)),
      negativeMarking: 0.25,
      questions: mcqList,
      marksPerQuestion: 1,
    });
    setSelectedQuestionSet(null);
    setPendingInstructionExam({
      testId: fmt.id,
      exam: examObj,
      examDate: String(fmt.metadata?.examDate || formatTodayDashDate()),
    });
  };

  const handleConfirmStartExam = async () => {
    if (!pendingInstructionExam) return;
    const { testId, exam, examDate } = pendingInstructionExam;
    setPendingInstructionExam(null);

    examService.clearActiveSession(exam.id);
    const started = await bcsPreliminaryService.startModelTestAttempt({
      testId,
      titleBn: exam.titleBn,
      totalQuestions: exam.questions?.length || exam.totalQuestions,
      durationMinutes: exam.durationMinutes,
      negativeMarking: exam.negativeMarking ?? 0.25,
    });

    setRunningExamState({
      attemptId: started.attemptId,
      testId,
      exam,
      examDate,
    });
  };

  const handleSubmitExam = async (answers: Record<string, number>, timeSpentSeconds: number) => {
    if (!runningExamState) return;
    const { attemptId, testId, exam, examDate } = runningExamState;

    const attemptResult = await bcsPreliminaryService.submitModelTestAttempt({
      attemptId,
      testId,
      titleBn: exam.titleBn,
      examDate,
      answers,
      questions: exam.questions || [],
      negativeMarking: exam.negativeMarking ?? 0.25,
      marksPerQuestion: exam.marksPerQuestion || 1,
      durationMinutes: exam.durationMinutes,
      timeSpentSeconds,
    });

    setRunningExamState(null);
    setCompletedResultState({
      testId,
      exam,
      examDate,
      submission: attemptResult as unknown as ExamSubmission,
    });
  };

  // ============================================================================
  // ADMIN CRUD HANDLERS (STRICTLY PROTECTED BY isAdmin + SERVER requireAdmin)
  // ============================================================================
  const handleToggleLock = async (fmt: UniversalFormatRecord) => {
    if (!isAdmin) return;
    const nextAccess = fmt.accessLevel === 'locked' || fmt.accessLevel === 'premium' ? 'free' : 'premium';
    await universalFormatService.updateFormat(fmt.id, { accessLevel: nextAccess });
    showToast(nextAccess === 'premium' ? 'আইটেমটি প্রিমিয়াম করা হয়েছে' : 'আইটেমটি ফ্রি করা হয়েছে');
  };

  const handleMoveOrder = async (
    list: UniversalFormatRecord[],
    index: number,
    direction: -1 | 1
  ) => {
    if (!isAdmin) return;
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const nextList = [...list];
    const [moved] = nextList.splice(index, 1);
    nextList.splice(targetIdx, 0, moved);
    const ok = await universalFormatService.reorderFormats(nextList.map((f) => f.id));
    if (ok) {
      showToast('ক্রম হালনাগাদ ও সংরক্ষিত হয়েছে');
    } else {
      showToast('ক্রম সংরক্ষণ ব্যর্থ হয়েছে! আবার চেষ্টা করুন');
    }
  };

  const openCategoryModal = (editing: UniversalFormatRecord | null) => {
    if (!isAdmin) return;
    setCatTitleInput(editing?.titleBn || '');
    setCatSubtitleInput(editing?.subtitleBn || '');
    setCatLockedInput(
      editing ? editing.accessLevel === 'locked' || editing.accessLevel === 'premium' : false
    );
    setCategoryModal({ open: true, editing });
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !catTitleInput.trim()) return;
    setSavingCategory(true);
    try {
      if (categoryModal.editing) {
        await universalFormatService.updateFormat(categoryModal.editing.id, {
          titleBn: catTitleInput.trim(),
          titleEn: catTitleInput.trim(),
          subtitleBn: catSubtitleInput.trim(),
          subtitleEn: catSubtitleInput.trim(),
          accessLevel: catLockedInput ? 'locked' : 'free',
        });
        showToast('ক্যাটাগরি সফলভাবে আপডেট করা হয়েছে');
      } else {
        const cfg = SECTION_META_CONFIG[section];
        const newId = `${cfg.prefix}cat_${Date.now()}`;
        await universalFormatService.createFormat({
          id: newId,
          key: newId,
          categoryGroup: 'job_solution',
          titleBn: catTitleInput.trim(),
          titleEn: catTitleInput.trim(),
          subtitleBn: catSubtitleInput.trim() || sectionTitleBn,
          subtitleEn: catSubtitleInput.trim() || sectionTitleBn,
          iconName: cfg.iconName,
          themeColor: 'from-emerald-600 to-teal-700',
          order: cfg.catOrderBase + categories.length,
          accessLevel: catLockedInput ? 'locked' : 'free',
          status: 'published',
          metadata: { section, subType: 'category' },
        });
        showToast('নতুন ক্যাটাগরি সফলভাবে যোগ করা হয়েছে');
      }
      setCategoryModal({ open: false, editing: null });
    } catch (err: any) {
      showToast(err?.message || 'সংরক্ষণ ব্যর্থ হয়েছে');
    } finally {
      setSavingCategory(false);
    }
  };

  const openYearModal = (editing: UniversalFormatRecord | null) => {
    if (!isAdmin) return;
    const initialYear =
      editing && editing.metadata?.year !== undefined ? String(editing.metadata.year) : '2027';
    setYearNumberInput(initialYear);
    setYearTitleInput(
      editing?.titleBn || `${toBengaliDigits(initialYear)} সালের পরীক্ষার প্রশ্নপত্র`
    );
    setYearTitleEditedManually(Boolean(editing));
    setYearLockedInput(
      editing ? editing.accessLevel === 'locked' || editing.accessLevel === 'premium' : false
    );
    setYearModal({ open: true, editing });
  };

  const handleYearNumberChange = (val: string) => {
    setYearNumberInput(val);
    if (!yearTitleEditedManually) {
      const parsed = parseInt(val, 10);
      if (parsed === 0) {
        setYearTitleInput('অন্যান্য বছর');
      } else if (!Number.isNaN(parsed) && parsed > 0) {
        setYearTitleInput(`${toBengaliDigits(parsed)} সালের পরীক্ষার প্রশ্নপত্র`);
      }
    }
  };

  const handleSaveYear = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !yearTitleInput.trim()) return;
    const parsedYear = parseInt(yearNumberInput, 10);
    const numericYear = Number.isNaN(parsedYear) ? 0 : parsedYear;

    setSavingYear(true);
    try {
      if (yearModal.editing) {
        await universalFormatService.updateFormat(yearModal.editing.id, {
          titleBn: yearTitleInput.trim(),
          titleEn: yearTitleInput.trim(),
          subtitleBn: numericYear === 0 ? 'পূর্ববর্তী বছরসমূহ' : `${numericYear}`,
          accessLevel: yearLockedInput ? 'locked' : 'free',
          metadata: {
            ...(yearModal.editing.metadata || {}),
            section,
            subType: 'year',
            year: numericYear,
          },
        });
        showToast('সাল সফলভাবে আপডেট করা হয়েছে');
      } else {
        const cfg = SECTION_META_CONFIG[section];
        const newId = `${cfg.prefix}yr_${numericYear}_${Date.now()}`;
        await universalFormatService.createFormat({
          id: newId,
          key: newId,
          categoryGroup: 'job_solution',
          titleBn: yearTitleInput.trim(),
          titleEn: `${numericYear} Question Papers`,
          subtitleBn: numericYear === 0 ? 'পূর্ববর্তী বছরসমূহ' : `${numericYear}`,
          iconName: 'Calendar',
          themeColor: 'from-emerald-600 to-teal-700',
          order: cfg.yrOrderBase + years.length,
          accessLevel: yearLockedInput ? 'locked' : 'free',
          status: 'published',
          metadata: { section, subType: 'year', year: numericYear },
        });
        showToast('নতুন সাল সফলভাবে যোগ করা হয়েছে');
      }
      setYearModal({ open: false, editing: null });
    } catch (err: any) {
      showToast(err?.message || 'সংরক্ষণ ব্যর্থ হয়েছে');
    } finally {
      setSavingYear(false);
    }
  };

  const openPaperModal = (editing: UniversalFormatRecord | null) => {
    if (!isAdmin) return;
    const defaultCategoryId =
      editing?.metadata?.categoryId ||
      (selectedDrilldown?.type === 'category' ? selectedDrilldown.record.id : categories[0]?.id || '');
    const defaultYear =
      editing?.metadata?.year !== undefined
        ? Number(editing.metadata.year)
        : selectedDrilldown?.type === 'year'
        ? Number(selectedDrilldown.record.metadata?.year ?? 2026)
        : Number(years[0]?.metadata?.year ?? 2026);

    const parsed = parseExamSubtitleParts(editing?.subtitleBn, editing?.metadata);
    setPaperTitleInput(editing?.titleBn || '');
    setPaperDateInput(parsed.examDate);
    setPaperMarksInput(parsed.fullMarks);
    setPaperDurationInput(parsed.durationMinutes);
    setPaperNoteInput(parsed.noteBn);
    setPaperCategoryIdInput(defaultCategoryId);
    setPaperYearInput(defaultYear);
    setPaperLockedInput(
      editing ? editing.accessLevel === 'locked' || editing.accessLevel === 'premium' : false
    );
    setPaperModal({ open: true, editing });
  };

  const handleSavePaper = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !paperTitleInput.trim()) return;
    setSavingPaper(true);
    try {
      const yearLabel =
        paperYearInput === 0 ? 'অন্যান্য বছর' : `${toBengaliDigits(paperYearInput)} সাল`;
      const subtitleResolved =
        buildExamSubtitleBn({
          examDate: paperDateInput,
          year: paperYearInput > 0 ? String(paperYearInput) : '',
          fullMarks: paperMarksInput,
          durationMinutes: paperDurationInput,
          noteBn: paperNoteInput,
        }) || yearLabel;

      const nextMeta = {
        ...(paperModal.editing?.metadata || {}),
        section,
        subType: 'paper',
        categoryId: paperCategoryIdInput,
        year: paperYearInput,
        examDate: paperDateInput.trim() || yearLabel,
        fullMarks: paperMarksInput.trim(),
        durationMinutes: paperDurationInput.trim(),
        noteBn: paperNoteInput.trim(),
      };

      if (paperModal.editing) {
        await universalFormatService.updateFormat(paperModal.editing.id, {
          titleBn: paperTitleInput.trim(),
          titleEn: paperTitleInput.trim(),
          subtitleBn: subtitleResolved,
          subtitleEn: paperDateInput.trim() || subtitleResolved,
          accessLevel: paperLockedInput ? 'locked' : 'free',
          metadata: nextMeta,
        });
        showToast('প্রশ্নপত্র সফলভাবে আপডেট করা হয়েছে');
      } else {
        const cfg = SECTION_META_CONFIG[section];
        const newId = `${cfg.prefix}paper_${Date.now()}`;
        await universalFormatService.createFormat({
          id: newId,
          key: newId,
          categoryGroup: 'job_solution',
          titleBn: paperTitleInput.trim(),
          titleEn: paperTitleInput.trim(),
          subtitleBn: subtitleResolved,
          subtitleEn: paperDateInput.trim() || subtitleResolved,
          iconName: 'FileText',
          themeColor: 'from-emerald-600 to-teal-700',
          order: cfg.paperOrderBase + papers.length,
          accessLevel: paperLockedInput ? 'locked' : 'free',
          status: 'published',
          metadata: nextMeta,
        });
        showToast('নতুন প্রশ্নপত্র সফলভাবে যোগ করা হয়েছে');
      }
      setPaperModal({ open: false, editing: null });
    } catch (err: any) {
      showToast(err?.message || 'সংরক্ষণ ব্যর্থ হয়েছে');
    } finally {
      setSavingPaper(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!isAdmin || !deleteTarget) return;
    setDeletingRecord(true);
    try {
      const ok = await universalFormatService.deleteFormat(deleteTarget.id, true);
      if (ok) {
        if (selectedDrilldown?.record.id === deleteTarget.id) {
          setSelectedDrilldown(null);
        }
        showToast(`"${deleteTarget.titleBn}" মুছে ফেলা হয়েছে`);
        setServiceTick((v) => v + 1);
      } else {
        showToast('মুছে ফেলতে ব্যর্থ হয়েছে');
      }
    } finally {
      setDeletingRecord(false);
      setDeleteTarget(null);
    }
  };

  const activeModalFormat = selectedQuestionSet
    ? universalFormatService.getFormatById(selectedQuestionSet.formatId) || null
    : null;

  const categorySelectOptions = useMemo(
    () => categories.map((c) => ({ value: c.id, label: c.titleBn })),
    [categories]
  );

  const yearSelectOptions = useMemo(
    () =>
      years.map((y) => ({
        value: Number(y.metadata?.year ?? 0),
        label:
          Number(y.metadata?.year ?? 0) === 0
            ? 'অন্যান্য বছর'
            : `${toBengaliDigits(y.metadata?.year ?? 0)} সাল`,
      })),
    [years]
  );

  const HeaderIcon =
    iconType === 'teacher' || iconType === 'edu_officer'
      ? GraduationCap
      : iconType === 'ministries'
      ? Building2
      : iconType === 'judicial'
      ? Scale
      : iconType === 'admission'
      ? BookOpen
      : Landmark;

  return (
    <div className="flex-1 bg-[#F6FBF8] dark:bg-[#0B1120] min-h-screen pb-24 font-hind text-slate-800 dark:text-slate-100 transition-colors">
      {/* ========================================================
          CURVED SOFT-GREEN HASIBLEARN HEADER
         ======================================================== */}
      <EditableElement
        elementKey={`${pageKey}_header`}
        titleBn={`${sectionTitleBn} হেডার`}
        type="header"
        disableDirectClick
        initialData={{ titleBn: sectionTitleBn, subtitleBn: 'জব সমাধান' }}
      >
        <header className="bg-gradient-to-b from-[#D7F3DF] via-[#E6F8EC] to-[#F3FBF5] dark:from-[#0B1E15] dark:via-[#0E241A] dark:to-[#112B1F] border-b border-emerald-200/80 dark:border-emerald-800/60 sticky top-0 z-30 rounded-b-[26px] shadow-2xs">
          <div className="max-w-2xl mx-auto px-3.5 sm:px-4 pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+0.75rem)] pb-3 space-y-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleBack}
                className="w-9 h-9 rounded-xl bg-white/85 dark:bg-emerald-950/70 border border-emerald-200/80 dark:border-emerald-700/60 text-emerald-800 dark:text-emerald-200 hover:bg-white active:scale-95 flex items-center justify-center transition-all cursor-pointer shrink-0 shadow-2xs"
                aria-label="পিছনে যান"
              >
                <ArrowLeft className="w-4.5 h-4.5" />
              </button>

              <div className="flex-1 min-w-0 bg-[#CBEFD7]/90 dark:bg-emerald-950/80 border border-emerald-200/90 dark:border-emerald-800/80 rounded-xl px-3 py-1.5 flex items-center justify-between gap-2 shadow-2xs">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                    <HeaderIcon className="w-3.5 h-3.5" />
                  </div>
                  <h1 className="text-xs sm:text-sm font-black text-[#14452F] dark:text-emerald-50 truncate">
                    Hasib Learn • {sectionTitleBn}
                  </h1>
                </div>
                <span className="text-[10px] font-extrabold text-emerald-800 dark:text-emerald-300 bg-white/80 dark:bg-emerald-900/50 px-2 py-0.5 rounded-lg shrink-0 hidden xs:inline-block truncate max-w-[140px]">
                  {headerSubtitleBn}
                </span>
              </div>

              <FormatAdminManageButton
                formatKeyOrId={pageKey}
                formatTitle={sectionTitleBn}
                variant="icon"
              />
              <AdminQuickEditToggle tone="emerald" compact />
            </div>

            {/* Breadcrumb */}
            <div className="flex items-center gap-1 text-[11px] text-emerald-900/75 dark:text-emerald-300/80 font-medium px-1 flex-wrap">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="hover:text-emerald-950 dark:hover:text-white transition-colors cursor-pointer"
              >
                জব সমাধান
              </button>
              <ChevronsRight className="w-3 h-3 text-emerald-600/70 shrink-0" />
              <button
                type="button"
                onClick={() => {
                  setSelectedDrilldown(null);
                  setPaperSearchQuery('');
                }}
                className={`transition-colors cursor-pointer truncate ${
                  !selectedDrilldown
                    ? 'font-bold text-emerald-950 dark:text-emerald-100'
                    : 'hover:text-emerald-950 dark:hover:text-white'
                }`}
              >
                {sectionTitleBn}
              </button>
              {activeDrilldownRecord && (
                <>
                  <ChevronsRight className="w-3 h-3 text-emerald-600/70 shrink-0" />
                  <span className="font-bold text-emerald-950 dark:text-emerald-100 truncate max-w-[200px] sm:max-w-xs">
                    {activeDrilldownRecord.titleBn}
                  </span>
                </>
              )}
            </div>
          </div>
        </header>
      </EditableElement>

      {/* Main Content Container */}
      <div className="max-w-2xl mx-auto px-3 sm:px-4 py-3.5 space-y-3">
        {/* ========================================================
            SEGMENTED 2-TAB PILL BAR (পরীক্ষা ভিত্তিক | সাল ভিত্তিক)
           ======================================================== */}
        <EditableElement
          elementKey={`${pageKey}_tabs`}
          titleBn={`${sectionTitleBn} ট্যাব বার`}
          type="structure"
          disableDirectClick
        >
        <div className="bg-[#DDF5E4] dark:bg-[#131C31] p-1.5 rounded-2xl flex items-center gap-1.5 border border-emerald-200/80 dark:border-[#27354F] shadow-2xs">
          <button
            type="button"
            onClick={() => {
              setActiveTab('by_exam');
              setSelectedDrilldown(null);
              setSearchQuery('');
              setPaperSearchQuery('');
            }}
            className={`flex-1 py-2.5 px-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer truncate ${
              activeTab === 'by_exam'
                ? 'bg-gradient-to-r from-[#16A34A] to-[#059669] text-white shadow-sm'
                : 'text-[#14452F] dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800/60'
            }`}
          >
            <ClipboardCheck className="w-4 h-4 shrink-0" />
            <span className="truncate">পরীক্ষা ভিত্তিক</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('by_year');
              setSelectedDrilldown(null);
              setSearchQuery('');
              setPaperSearchQuery('');
            }}
            className={`flex-1 py-2.5 px-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer truncate tabular-nums ${
              activeTab === 'by_year'
                ? 'bg-gradient-to-r from-[#16A34A] to-[#059669] text-white shadow-sm'
                : 'text-[#14452F] dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800/60'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span className="truncate">সাল ভিত্তিক ({toBengaliDigits(years.length)})</span>
          </button>
        </div>
        </EditableElement>

        {/* ========================================================
            ROOT LISTS (WHEN NO CATEGORY/YEAR DRILLDOWN SELECTED)
           ======================================================== */}
        {!selectedDrilldown && (
          <EditableElement
            elementKey={`${pageKey}_main_list`}
            titleBn={`${sectionTitleBn} ক্যাটাগরি ও সাল তালিকা`}
            type="card"
            disableDirectClick
          >
          <div className="space-y-2.5 animate-in fade-in duration-150">
            {/* Search Bar + Admin Controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    activeTab === 'by_exam'
                      ? `${sectionTitleBn} পরীক্ষার ক্যাটাগরি খুঁজুন...`
                      : 'সাল খুঁজুন (যেমন: ২০২৬, 2025)...'
                  }
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-[#131C31] border border-emerald-100 dark:border-[#27354F] text-xs font-medium text-slate-800 dark:text-slate-100 outline-none focus:border-emerald-500 shadow-2xs"
                />
              </div>

              {isAdmin && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      activeTab === 'by_exam' ? openCategoryModal(null) : openYearModal(null)
                    }
                    className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all active:scale-95 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{activeTab === 'by_exam' ? 'নতুন ক্যাটাগরি' : 'নতুন সাল'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openPaperModal(null)}
                    className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-white dark:bg-[#131C31] border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 text-xs font-bold shadow-2xs transition-all active:scale-95 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>নতুন প্রশ্নপত্র</span>
                  </button>
                </div>
              )}
            </div>

            {/* TAB A: পরীক্ষা ভিত্তিক (Categories) */}
            {activeTab === 'by_exam' && (
              <div className="space-y-2.5">
                {filteredCategories.map((cat, idx) => {
                  const serialBn = toBengaliDigits(idx + 1);
                  const catPapers = getPapersForCategory(cat.id);
                  const uniqueKeys = new Set<string>();
                  catPapers.forEach((p) => {
                    getActiveQuestions(p).forEach((q) => uniqueKeys.add(getQuestionDedupKey(q)));
                  });
                  getActiveQuestions(cat).forEach((q) => uniqueKeys.add(getQuestionDedupKey(q)));
                  const totalQuestions = uniqueKeys.size;
                  const isLocked = cat.accessLevel === 'locked' || cat.accessLevel === 'premium';

                  return (
                    <JobCategoryRowCard
                      key={cat.id}
                      serialBn={serialBn}
                      title={cat.titleBn}
                      countLabel={`মোট প্রশ্ন ${toBengaliDigits(totalQuestions)} টি`}
                      isLocked={isLocked}
                      isDraft={cat.status === 'draft'}
                      isAdmin={isAdmin}
                      onClick={() => {
                        if (!isAdmin && isLocked) {
                          showToast('এটি প্রিমিয়াম বিভাগ — অ্যাক্সেস করতে প্রিমিয়াম প্ল্যান দেখুন।');
                          return;
                        }
                        setSelectedDrilldown({ type: 'category', record: cat });
                        setPaperSearchQuery('');
                      }}
                      onToggleLock={() => handleToggleLock(cat)}
                      onEdit={() => openCategoryModal(cat)}
                      onDelete={() => setDeleteTarget(cat)}
                      onMoveUp={
                        !searchQuery.trim()
                          ? () => handleMoveOrder(categories, idx, -1)
                          : undefined
                      }
                      onMoveDown={
                        !searchQuery.trim()
                          ? () => handleMoveOrder(categories, idx, 1)
                          : undefined
                      }
                      canMoveUp={idx > 0}
                      canMoveDown={idx < categories.length - 1}
                    />
                  );
                })}

                {filteredCategories.length === 0 && (
                  <div className="bg-white dark:bg-[#131C31] rounded-2xl p-6 border border-emerald-100 dark:border-[#27354F] text-center space-y-1.5">
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">শিগগিরই নতুন ক্যাটাগরি ও প্রশ্ন যুক্ত হচ্ছে!</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">হতাশ হবেন না, আমাদের একাডেমিক টিম দ্রুত প্রশ্নপত্র আপলোড করছেন।</p>
                  </div>
                )}
              </div>
            )}

            {/* TAB B: সাল ভিত্তিক (Years) */}
            {activeTab === 'by_year' && (
              <div className="space-y-2.5">
                {filteredYears.map((yr, idx) => {
                  const serialBn = toBengaliDigits(idx + 1);
                  const yrPapers = getPapersForYear(yr);
                  const isLocked = yr.accessLevel === 'locked' || yr.accessLevel === 'premium';

                  return (
                    <JobCategoryRowCard
                      key={yr.id}
                      serialBn={serialBn}
                      title={yr.titleBn}
                      countLabel={`মোট প্রশ্নপত্র ${toBengaliDigits(yrPapers.length)} টি`}
                      isLocked={isLocked}
                      isDraft={yr.status === 'draft'}
                      isAdmin={isAdmin}
                      onClick={() => {
                        if (!isAdmin && isLocked) {
                          showToast('এটি প্রিমিয়াম বিভাগ — অ্যাক্সেস করতে প্রিমিয়াম প্ল্যান দেখুন।');
                          return;
                        }
                        setSelectedDrilldown({ type: 'year', record: yr });
                        setPaperSearchQuery('');
                      }}
                      onToggleLock={() => handleToggleLock(yr)}
                      onEdit={() => openYearModal(yr)}
                      onDelete={() => setDeleteTarget(yr)}
                      onMoveUp={
                        !searchQuery.trim() ? () => handleMoveOrder(years, idx, -1) : undefined
                      }
                      onMoveDown={
                        !searchQuery.trim() ? () => handleMoveOrder(years, idx, 1) : undefined
                      }
                      canMoveUp={idx > 0}
                      canMoveDown={idx < years.length - 1}
                    />
                  );
                })}

                {filteredYears.length === 0 && (
                  <div className="bg-white dark:bg-[#131C31] rounded-2xl p-6 border border-emerald-100 dark:border-[#27354F] text-center space-y-1.5">
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">শিগগিরই সাল ভিত্তিক প্রশ্নপত্র যুক্ত হচ্ছে!</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">অভিজ্ঞ শিক্ষকমণ্ডলী বিগত সালের প্রশ্ন ও সমাধান প্রস্তুত করছেন।</p>
                  </div>
                )}
              </div>
            )}
          </div>
          </EditableElement>
        )}

        {/* ========================================================
            DRILLDOWN VIEW (QUESTION PAPERS INSIDE CATEGORY OR YEAR)
           ======================================================== */}
        {selectedDrilldown && activeDrilldownRecord && (
          <EditableElement
            elementKey={`${pageKey}_papers_list`}
            titleBn={`${activeDrilldownRecord.titleBn} প্রশ্নপত্র তালিকা`}
            type="card"
            disableDirectClick
          >
          <div className="space-y-2.5 animate-in fade-in duration-150">
            {/* Drilldown Summary Banner */}
            <div className="bg-white dark:bg-[#131C31] rounded-2xl p-3.5 border border-emerald-200/90 dark:border-emerald-800/60 shadow-2xs flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  {selectedDrilldown.type === 'year' ? (
                    <Calendar className="w-5 h-5" />
                  ) : (
                    <FolderOpen className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-black text-[#14452F] dark:text-emerald-100 leading-snug break-words">
                    {activeDrilldownRecord.titleBn}
                  </h2>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    মোট প্রশ্নপত্র {toBengaliDigits(drilldownPapers.length)} টি • মোট প্রশ্ন{' '}
                    {toBengaliDigits(
                      (() => {
                        const uniq = new Set<string>();
                        drilldownPapers.forEach((p) => {
                          getActiveQuestions(p).forEach((q) => uniq.add(getQuestionDedupKey(q)));
                        });
                        return uniq.size;
                      })()
                    )}{' '}
                    টি
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <FormatAdminManageButton
                  formatKeyOrId={activeDrilldownRecord.id}
                  formatTitle={activeDrilldownRecord.titleBn}
                  variant="inline"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDrilldown(null);
                    setPaperSearchQuery('');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-200 text-xs font-bold border border-emerald-200 dark:border-emerald-800 transition-colors cursor-pointer shrink-0"
                >
                  ফিরে যান
                </button>
              </div>
            </div>

            {/* Search Papers + Admin Add Paper */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={paperSearchQuery}
                  onChange={(e) => setPaperSearchQuery(e.target.value)}
                  placeholder="প্রশ্নপত্র খুঁজুন..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-[#131C31] border border-emerald-100 dark:border-[#27354F] text-xs font-medium text-slate-800 dark:text-slate-100 outline-none focus:border-emerald-500 shadow-2xs"
                />
              </div>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => openPaperModal(null)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all active:scale-95 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>নতুন প্রশ্নপত্র</span>
                </button>
              )}
            </div>

            {/* Question Paper Cards (with Reading Progress Ring) */}
            {drilldownPapers.map((paper, idx) => {
              const serialBn = toBengaliDigits(idx + 1);
              const activeQs = getActiveQuestions(paper);
              const totalQ = activeQs.length;
              const readIds = readProgressByFormat[paper.id] || [];
              const readCount = activeQs.filter((q) => readIds.includes(q.id)).length;
              const isLocked = paper.accessLevel === 'locked' || paper.accessLevel === 'premium';
              const dateLabel =
                paper.metadata?.examDate || paper.subtitleBn || `${sectionTitleBn}`;

              return (
                <JobExamProgressCard
                  key={paper.id}
                  serialBn={serialBn}
                  title={paper.titleBn}
                  dateSubtitle={dateLabel}
                  totalQuestions={totalQ}
                  readCount={readCount}
                  isLocked={isLocked}
                  isDraft={paper.status === 'draft'}
                  isAdmin={isAdmin}
                  onClick={() => {
                    if (!isAdmin && isLocked) {
                      showToast('এটি প্রিমিয়াম প্রশ্নপত্র — অ্যাক্সেস করতে প্রিমিয়াম প্ল্যান দেখুন।');
                      return;
                    }
                    setSelectedQuestionSet({
                      formatId: paper.id,
                      serialBn,
                    });
                  }}
                  onToggleLock={() => handleToggleLock(paper)}
                  onEdit={() => openPaperModal(paper)}
                  onDelete={() => setDeleteTarget(paper)}
                  onMoveUp={
                    !paperSearchQuery.trim()
                      ? () => handleMoveOrder(drilldownPapers, idx, -1)
                      : undefined
                  }
                  onMoveDown={
                    !paperSearchQuery.trim()
                      ? () => handleMoveOrder(drilldownPapers, idx, 1)
                      : undefined
                  }
                  canMoveUp={idx > 0}
                  canMoveDown={idx < drilldownPapers.length - 1}
                />
              );
            })}

            {drilldownPapers.length === 0 && (
              <div className="bg-white dark:bg-[#131C31] rounded-2xl p-6 border border-emerald-100 dark:border-[#27354F] text-center space-y-2.5">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  শিগগিরই এই বিভাগে নতুন প্রশ্নপত্র যুক্ত হচ্ছে!
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                  আমাদের অভিজ্ঞ শিক্ষকমণ্ডলী ও একাডেমিক টিম এই অংশের জন্য মানসম্মত প্রশ্নপত্র ও সমাধান প্রস্তুত করছেন। হতাশ হবেন না, খুব শিগগিরই এখানে প্রশ্ন পেয়ে যাবেন!
                </p>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => openPaperModal(null)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>প্রথম প্রশ্নপত্র যোগ করুন</span>
                  </button>
                )}
              </div>
            )}
          </div>
          </EditableElement>
        )}
      </div>

      {/* FLOATING REFRESH BUTTON */}
      <button
        type="button"
        onClick={handleFloatingRefresh}
        disabled={isRefreshing}
        className={`fixed ${
          isAdmin ? 'bottom-36 sm:bottom-20' : 'bottom-20'
        } right-4 z-30 w-11 h-11 rounded-full bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white shadow-lg shadow-emerald-600/30 flex items-center justify-center transition-all cursor-pointer border-2 border-white dark:border-emerald-950`}
        aria-label="হালনাগাদ করুন"
        title="হালনাগাদ করুন"
      >
        <RotateCw className={`w-4.5 h-4.5 ${isRefreshing ? 'animate-spin' : ''}`} />
      </button>

      {/* TOAST BANNER */}
      {toastMessage && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[90] bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2 border border-slate-700 animate-in fade-in">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* QUESTION SET VIEWER / PRACTICE / ADMIN CRUD MODAL */}
      <BcsQuestionSetModal
        isOpen={Boolean(selectedQuestionSet && activeModalFormat)}
        onClose={() => setSelectedQuestionSet(null)}
        format={activeModalFormat}
        serialBn={selectedQuestionSet?.serialBn || '১'}
        mode="previous_exam"
        contextLabel={sectionTitleBn}
        isAdmin={isAdmin}
        readQuestionIds={
          selectedQuestionSet ? readProgressByFormat[selectedQuestionSet.formatId] || [] : []
        }
        onToggleQuestionRead={handleToggleQuestionRead}
        onStartPracticeExam={handlePrepareFormatPracticeExam}
        onOpenAdvancedEditor={(fmtId) => {
          setSelectedQuestionSet(null);
          setEditorModalFormatId(fmtId);
          setEditorModalTab('questions');
          setIsEditorModalOpen(true);
        }}
        onFormatDeleted={() => setServiceTick((v) => v + 1)}
        onShowToast={showToast}
      />

      {/* ADMIN ADD/EDIT CATEGORY MODAL */}
      {isAdmin && (
        <AdaptiveModalPortal
          isOpen={categoryModal.open}
          onClose={() => setCategoryModal({ open: false, editing: null })}
          baseZIndex={85}
          bottomSheetOnMobile
        >
          <div className="bg-white dark:bg-[#131C31] w-full max-w-md max-h-full rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-[#27354F] shadow-2xl flex flex-col min-h-0 overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100 dark:border-[#212D46] bg-gradient-to-r from-emerald-50/90 to-white dark:from-[#0E241C] dark:to-[#131C31] shrink-0">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <HeaderIcon className="w-4 h-4 text-emerald-600" />
                <span>
                  {categoryModal.editing
                    ? 'ক্যাটাগরি সম্পাদনা করুন'
                    : `নতুন ${sectionTitleBn} ক্যাটাগরি যোগ করুন`}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setCategoryModal({ open: false, editing: null })}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1E2B45] text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                বাতিল
              </button>
            </div>

            <form
              onSubmit={handleSaveCategory}
              className="p-4 sm:p-5 space-y-3.5 overflow-y-auto overscroll-contain touch-pan-y flex-1 min-h-0"
            >
              <div>
                <label className={PREMIER_LABEL_CLASS}>ক্যাটাগরির নাম *</label>
                <input
                  type="text"
                  value={catTitleInput}
                  onChange={(e) => setCatTitleInput(e.target.value)}
                  placeholder="যেমন: সরকারি মাধ্যমিক সহকারী শিক্ষক"
                  className={PREMIER_INPUT_CLASS}
                  required
                />
              </div>
              <div>
                <label className={PREMIER_LABEL_CLASS}>সংক্ষিপ্ত বিবরণ</label>
                <input
                  type="text"
                  value={catSubtitleInput}
                  onChange={(e) => setCatSubtitleInput(e.target.value)}
                  placeholder="পরীক্ষা বা পদের বিবরণ..."
                  className={PREMIER_INPUT_CLASS}
                />
              </div>
              <label className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50/70 dark:bg-[#0E1629] border border-slate-200/70 dark:border-[#212D46] text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
                <span>শুরুতে লক হিসেবে রাখুন</span>
                <input
                  type="checkbox"
                  checked={catLockedInput}
                  onChange={(e) => setCatLockedInput(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 accent-emerald-600"
                />
              </label>
              <button
                type="submit"
                disabled={savingCategory}
                className="w-full min-h-[42px] py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {savingCategory ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
              </button>
            </form>
          </div>
        </AdaptiveModalPortal>
      )}

      {/* ADMIN ADD/EDIT YEAR MODAL */}
      {isAdmin && (
        <AdaptiveModalPortal
          isOpen={yearModal.open}
          onClose={() => setYearModal({ open: false, editing: null })}
          baseZIndex={85}
          bottomSheetOnMobile
        >
          <div className="bg-white dark:bg-[#131C31] w-full max-w-md max-h-full rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-[#27354F] shadow-2xl flex flex-col min-h-0 overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100 dark:border-[#212D46] bg-gradient-to-r from-emerald-50/90 to-white dark:from-[#0E241C] dark:to-[#131C31] shrink-0">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-600" />
                <span>{yearModal.editing ? 'সাল সম্পাদনা করুন' : 'নতুন সাল যোগ করুন'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setYearModal({ open: false, editing: null })}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1E2B45] text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                বাতিল
              </button>
            </div>

            <form
              onSubmit={handleSaveYear}
              className="p-4 sm:p-5 space-y-3.5 overflow-y-auto overscroll-contain touch-pan-y flex-1 min-h-0"
            >
              <div>
                <label className={PREMIER_LABEL_CLASS}>
                  সাল (ইংরেজি সংখ্যা, ‘অন্যান্য বছর’-এর জন্য 0 লিখুন) *
                </label>
                <input
                  type="number"
                  min={0}
                  max={2100}
                  value={yearNumberInput}
                  onChange={(e) => handleYearNumberChange(e.target.value)}
                  placeholder="2027"
                  className={`${PREMIER_INPUT_CLASS} tabular-nums`}
                  required
                />
              </div>
              <div>
                <label className={PREMIER_LABEL_CLASS}>প্রদর্শিত শিরোনাম *</label>
                <input
                  type="text"
                  value={yearTitleInput}
                  onChange={(e) => {
                    setYearTitleEditedManually(true);
                    setYearTitleInput(e.target.value);
                  }}
                  placeholder="যেমন: ২০২৭ সালের পরীক্ষার প্রশ্নপত্র"
                  className={PREMIER_INPUT_CLASS}
                  required
                />
              </div>
              <label className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50/70 dark:bg-[#0E1629] border border-slate-200/70 dark:border-[#212D46] text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
                <span>শুরুতে লক হিসেবে রাখুন</span>
                <input
                  type="checkbox"
                  checked={yearLockedInput}
                  onChange={(e) => setYearLockedInput(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 accent-emerald-600"
                />
              </label>
              <button
                type="submit"
                disabled={savingYear}
                className="w-full min-h-[42px] py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {savingYear ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
              </button>
            </form>
          </div>
        </AdaptiveModalPortal>
      )}

      {/* ADMIN ADD/EDIT QUESTION PAPER MODAL (Separated Premier Inputs) */}
      {isAdmin && (
        <AdaptiveModalPortal
          isOpen={paperModal.open}
          onClose={() => setPaperModal({ open: false, editing: null })}
          baseZIndex={85}
          bottomSheetOnMobile
        >
          <div className="bg-white dark:bg-[#131C31] w-full max-w-lg max-h-full rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-[#27354F] shadow-2xl flex flex-col min-h-0 overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100 dark:border-[#212D46] bg-gradient-to-r from-emerald-50/90 via-teal-50/50 to-white dark:from-[#0E241C] dark:via-[#112136] dark:to-[#131C31] shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs shrink-0">
                  <FileText className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    {paperModal.editing ? 'প্রশ্নপত্র সম্পাদনা করুন' : 'নতুন প্রশ্নপত্র যোগ করুন'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    শিরোনাম, তারিখ, পূর্ণমান, সময় ও সাল আলাদাভাবে দিন
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPaperModal({ open: false, editing: null })}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1E2B45] text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                বাতিল
              </button>
            </div>

            <form
              onSubmit={handleSavePaper}
              className="p-4 sm:p-5 space-y-4 overflow-y-auto overscroll-contain touch-pan-y flex-1 min-h-0"
            >
              <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-[#0E1629] border border-slate-200/70 dark:border-[#212D46] space-y-3">
                <div>
                  <label className={PREMIER_LABEL_CLASS}>প্রশ্নপত্র / পরীক্ষার নাম *</label>
                  <input
                    type="text"
                    value={paperTitleInput}
                    onChange={(e) => setPaperTitleInput(e.target.value)}
                    placeholder="যেমন: প্রাথমিক সহকারী শিক্ষক নিয়োগ - ২০২৬"
                    className={PREMIER_INPUT_CLASS}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={PREMIER_LABEL_CLASS}>পরীক্ষার তারিখ</label>
                    <input
                      type="text"
                      value={paperDateInput}
                      onChange={(e) => setPaperDateInput(e.target.value)}
                      placeholder="যেমন: ১২ মে, ২০২৬"
                      className={PREMIER_INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={PREMIER_LABEL_CLASS}>পূর্ণমান (নম্বর)</label>
                    <input
                      type="text"
                      value={paperMarksInput}
                      onChange={(e) => setPaperMarksInput(e.target.value)}
                      placeholder="যেমন: ১০০"
                      className={`${PREMIER_INPUT_CLASS} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className={PREMIER_LABEL_CLASS}>সময় (মিনিট)</label>
                    <input
                      type="text"
                      value={paperDurationInput}
                      onChange={(e) => setPaperDurationInput(e.target.value)}
                      placeholder="যেমন: ৬০"
                      className={`${PREMIER_INPUT_CLASS} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className={PREMIER_LABEL_CLASS}>সেট / অতিরিক্ত নোট (ঐচ্ছিক)</label>
                    <input
                      type="text"
                      value={paperNoteInput}
                      onChange={(e) => setPaperNoteInput(e.target.value)}
                      placeholder="যেমন: সেট-ক / প্রথম ধাপ"
                      className={PREMIER_INPUT_CLASS}
                    />
                  </div>
                </div>
              </div>

              {(categorySelectOptions.length > 0 || yearSelectOptions.length > 0) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {categorySelectOptions.length > 0 && (
                    <div>
                      <label className={PREMIER_LABEL_CLASS}>ক্যাটাগরি নির্বাচন করুন</label>
                      <AutoPositionSelect
                        value={paperCategoryIdInput}
                        onChange={(val) => setPaperCategoryIdInput(String(val))}
                        options={categorySelectOptions}
                        className={PREMIER_INPUT_CLASS}
                        ariaLabel="ক্যাটাগরি নির্বাচন করুন"
                      />
                    </div>
                  )}

                  {yearSelectOptions.length > 0 && (
                    <div>
                      <label className={PREMIER_LABEL_CLASS}>সাল নির্বাচন করুন</label>
                      <AutoPositionSelect
                        value={paperYearInput}
                        onChange={(val) => setPaperYearInput(Number(val))}
                        options={yearSelectOptions}
                        className={PREMIER_INPUT_CLASS}
                        ariaLabel="সাল নির্বাচন করুন"
                      />
                    </div>
                  )}
                </div>
              )}

              <label className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50/70 dark:bg-[#0E1629] border border-slate-200/70 dark:border-[#212D46] text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
                <span>শুরুতে লক হিসেবে রাখুন</span>
                <input
                  type="checkbox"
                  checked={paperLockedInput}
                  onChange={(e) => setPaperLockedInput(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 accent-emerald-600"
                />
              </label>

              <button
                type="submit"
                disabled={savingPaper}
                className="w-full min-h-[44px] py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-extrabold shadow-md shadow-emerald-600/20 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{savingPaper ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}</span>
              </button>
            </form>
          </div>
        </AdaptiveModalPortal>
      )}

      {/* ADMIN DELETE CONFIRMATION MODAL */}
      {isAdmin && (
        <UniversalModal
          isOpen={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          title="নিশ্চিত করুন"
          icon={<Trash2 className="w-5 h-5" />}
          themeColor="rose"
          maxWidth="sm"
          footer={
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={deletingRecord}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {deletingRecord ? 'মুছছে...' : 'মুছে ফেলুন'}
              </button>
            </div>
          }
        >
          <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
            আপনি কি নিশ্চিতভাবে{' '}
            <strong className="text-slate-900 dark:text-white">
              “{deleteTarget?.titleBn}”
            </strong>{' '}
            মুছে ফেলতে চান?
          </p>
        </UniversalModal>
      )}

      {/* PRE-EXAM INSTRUCTIONS MODAL */}
      {pendingInstructionExam && (
        <PreExamInstructionsModal
          exam={pendingInstructionExam.exam}
          isOpen={Boolean(pendingInstructionExam)}
          onClose={() => setPendingInstructionExam(null)}
          onStartExam={handleConfirmStartExam}
        />
      )}

      {/* FULLSCREEN LIVE PRACTICE EXAM RUNNER — Portaled above BottomNav */}
      {runningExamState &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[80] bg-slate-100 dark:bg-[#0B1220] overflow-y-auto flex flex-col hl-page-enter pt-[var(--hl-safe-top,env(safe-area-inset-top,0px))] pb-[var(--hl-safe-bottom,env(safe-area-inset-bottom,0px))]">
            <MCQExamScreen
              exam={runningExamState.exam}
              onSubmitExam={handleSubmitExam}
              onCancelExam={() => {
                examService.clearActiveSession(runningExamState.exam.id);
                setRunningExamState(null);
              }}
            />
          </div>,
          document.body
        )}

      {/* FULLSCREEN EXAM RESULT SCREEN — Portaled above BottomNav */}
      {completedResultState &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[80] bg-slate-50 dark:bg-[#0B1220] overflow-y-auto flex flex-col hl-page-enter pt-[var(--hl-safe-top,env(safe-area-inset-top,0px))] pb-[var(--hl-safe-bottom,env(safe-area-inset-bottom,0px))]">
            <QuizResultScreen
              result={completedResultState.submission}
              onRetakeExam={() => {
                const { testId, exam, examDate } = completedResultState;
                setCompletedResultState(null);
                setPendingInstructionExam({ testId, exam, examDate });
              }}
              onStartWrongPractice={(wrongExam) => {
                const { testId, examDate } = completedResultState;
                setCompletedResultState(null);
                setPendingInstructionExam({ testId, exam: wrongExam, examDate });
              }}
              onNavigate={(screen) => {
                setCompletedResultState(null);
                onNavigate(screen);
              }}
              onBack={() => setCompletedResultState(null)}
            />
          </div>,
          document.body
        )}

      {/* UNIVERSAL FORMAT EDITOR MODAL (ADVANCED ADMIN) */}
      <UniversalFormatEditorModal
        isOpen={isEditorModalOpen}
        onClose={() => setIsEditorModalOpen(false)}
        formatId={editorModalFormatId}
        initialTab={editorModalTab}
        onSaved={() => {
          setServiceTick((v) => v + 1);
          showToast('ফরম্যাট সফলভাবে সংরক্ষিত হয়েছে!');
        }}
      />
    </div>
  );
};
