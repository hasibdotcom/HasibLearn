import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  ChevronsRight,
  RotateCw,
  CheckSquare,
  Award,
  Plus,
  Sparkles,
  Search,
  Check,
  BookOpen,
  SlidersHorizontal,
  Lock,
  Save,
  Trash2,
  Edit3,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import {
  parseExamSubtitleParts,
  buildExamSubtitleBn,
  PREMIER_INPUT_CLASS,
  PREMIER_LABEL_CLASS,
} from '../../utils/examMetaHelpers';
import { getQuestionDedupKey } from '../../utils/questionDedup';
import { formatToDDMMYYYY } from '../../utils/dateFormat';
import { Exam, ExamSubmission, ScreenType } from '../../types';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';
import { useAdminEdit } from '../../context/AdminEditContext';
import { universalFormatService } from '../../services/universalFormatService';
import { UniversalFormatEditorModal } from '../admin/universal/UniversalFormatEditorModal';
import {
  FormatQuestionItem,
  UniversalEditorTab,
  UniversalFormatRecord,
} from '../../types/universalFormat';
import {
  bcsPreliminaryService,
  BcsModelTestAttempt,
  convertFormatQuestionsToMcq,
  formatTodayDashDate,
  toBengaliDigits,
} from '../../services/bcsPreliminaryService';
import { BcsQuestionSetModal } from '../bcs/BcsQuestionSetModal';
import {
  BcsAnswerSheetModal,
  BcsResultModal,
  BcsAdminModelTestModal,
} from '../bcs/BcsModelTestModals';
import { PreExamInstructionsModal } from './PreExamInstructionsModal';
import { MCQExamScreen } from './MCQExamScreen';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { CalendarDatePicker } from '../common/CalendarDatePicker';
import { QuizResultScreen } from './QuizResultScreen';
import { examService } from '../../services/examService';
import { navigationService } from '../../services/navigationService';
import { liveUpdateService } from '../../services/liveUpdateService';
import {
  GlobalExamCard,
  computeExamAttemptSummary,
} from '../common/GlobalExamCard';
import {
  JobExamProgressCard,
  JobCategoryRowCard,
} from '../job/JobSolutionCards';

interface BcsPreliminaryCategoryScreenProps {
  onNavigate: (screen: ScreenType) => void;
  onBack?: () => void;
}

type TabType = 'previous_exams' | 'subjects' | 'model_test';

interface ModelTestCardConfig {
  id: string;
  serialBn: string;
  titleBn: string;
  dateStr: string;
  totalQuestions: number;
  fullMarks: number;
  durationMinutes: number;
  negativeMarking: number;
  isCustom: boolean;
  status: 'published' | 'draft' | 'hidden' | 'archived';
  accessLevel: 'free' | 'premium' | 'locked';
  questions: FormatQuestionItem[];
  formatRecord?: UniversalFormatRecord;
}

export const BcsPreliminaryCategoryScreen: React.FC<BcsPreliminaryCategoryScreenProps> = ({
  onNavigate,
  onBack,
}) => {
  const { isEditModeActive } = useEditablePage(
    {
      pageKey: 'bcs_preli',
      pageTitleBn: 'বিসিএস প্রিলিমিনারি',
      pageType: 'bcs_preli',
    },
    {
      pageTitleBn: 'বিসিএস প্রিলিমিনারি',
      pageType: 'bcs_preli',
    }
  );

  const { isAdmin } = useAdminEdit();
  const [, setServiceTick] = useState(0);

  // Universal format editor modal state
  const [editorModalFormatId, setEditorModalFormatId] = useState<string | null>(null);
  const [editorModalTab, setEditorModalTab] = useState<UniversalEditorTab>('overview');
  const [isEditorModalOpen, setIsEditorModalOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<TabType>('previous_exams');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Filters / search
  const [examSearch, setExamSearch] = useState('');
  const [subjectSearch, setSubjectSearch] = useState('');

  // Persisted Student Progress & Multi-Attempt History
  const [readProgressByFormat, setReadProgressByFormat] = useState<Record<string, string[]>>(() =>
    bcsPreliminaryService.getCachedReadingProgress()
  );
  const [modelTestAttempts, setModelTestAttempts] = useState<BcsModelTestAttempt[]>(() =>
    bcsPreliminaryService.getCachedAttempts()
  );

  // Configuration fields for Custom Special Model Test (persisted cleanly)
  const [noOfQuestion, setNoOfQuestion] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('hl_bcs_custom_mt_cfg_v1');
      if (saved) return JSON.parse(saved).noOfQuestion || '100';
    } catch {}
    return '100';
  });
  const [negMarking, setNegMarking] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('hl_bcs_custom_mt_cfg_v1');
      if (saved) return JSON.parse(saved).negMarking || '0.25';
    } catch {}
    return '0.25';
  });
  const [customTitleBn, setCustomTitleBn] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('hl_bcs_custom_mt_cfg_v1');
      if (saved) return JSON.parse(saved).titleBn || 'কাস্টম মডেল টেস্ট';
    } catch {}
    return 'কাস্টম মডেল টেস্ট';
  });
  const [customDateOverride, setCustomDateOverride] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('hl_bcs_custom_mt_cfg_v1');
      if (saved) return JSON.parse(saved).dateStr || '';
    } catch {}
    return '';
  });
  const [customDurationOverride, setCustomDurationOverride] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('hl_bcs_custom_mt_cfg_v1');
      if (saved) return JSON.parse(saved).durationMinutes || '';
    } catch {}
    return '';
  });
  const [customCardHidden, setCustomCardHidden] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('hl_bcs_custom_mt_cfg_v1');
      if (saved) return Boolean(JSON.parse(saved).isHidden);
    } catch {}
    return false;
  });
  const [confirmDeleteModelTestId, setConfirmDeleteModelTestId] = useState<string | null>(null);
  const [customIsLocked, setCustomIsLocked] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('hl_bcs_custom_mt_cfg_v1');
      if (saved) return Boolean(JSON.parse(saved).isLocked);
    } catch {}
    return false;
  });
  const [customConfigModalOpen, setCustomConfigModalOpen] = useState(false);

  // Detail modal states
  const [selectedQuestionSet, setSelectedQuestionSet] = useState<{
    formatId: string;
    serialBn: string;
    mode: 'previous_exam' | 'subject';
  } | null>(null);

  // Tab 1 Admin Add/Edit Exam modal (separated structured fields)
  const [examFormModal, setExamFormModal] = useState<{
    open: boolean;
    editing: UniversalFormatRecord | null;
    mode: 'previous_exam' | 'subject';
  }>({ open: false, editing: null, mode: 'previous_exam' });
  const [examFormTitle, setExamFormTitle] = useState('');
  const [examFormDate, setExamFormDate] = useState('');
  const [examFormYear, setExamFormYear] = useState('');
  const [examFormFullMarks, setExamFormFullMarks] = useState('');
  const [examFormDuration, setExamFormDuration] = useState('');
  const [examFormNote, setExamFormNote] = useState('');
  const [examFormLocked, setExamFormLocked] = useState(false);
  const [examFormPublished, setExamFormPublished] = useState(true);
  const [savingExamForm, setSavingExamForm] = useState(false);

  // Tab 2 Admin Add Subject modal
  const [showAddSubjectModal, setShowAddSubjectModal] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectSub, setNewSubjectSub] = useState('');
  const [newSubjectLocked, setNewSubjectLocked] = useState(false);
  const [savingSubject, setSavingSubject] = useState(false);

  // Tab 3 Modals (Answer Sheet, Result, Admin Model Test CRUD)
  const [answerSheetTest, setAnswerSheetTest] = useState<{ id: string; titleBn: string } | null>(null);
  const [resultModalTest, setResultModalTest] = useState<{
    id: string;
    titleBn: string;
    totalQuestions: number;
  } | null>(null);
  const [adminModelTestModal, setAdminModelTestModal] = useState<{
    open: boolean;
    editing: UniversalFormatRecord | null;
  }>({ open: false, editing: null });

  // Live "পরীক্ষা দিন" Exam Runner State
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

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Load initial progress, attempts & subscribe to live updates
  const loadBcsDynamicState = async () => {
    const [progress, attempts] = await Promise.all([
      bcsPreliminaryService.fetchReadingProgress(),
      bcsPreliminaryService.fetchModelTestAttempts(),
    ]);
    setReadProgressByFormat(progress);
    setModelTestAttempts(attempts);
  };

  useEffect(() => {
    universalFormatService.syncWithBackend();
    loadBcsDynamicState();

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

  // Register Android/hardware back handler when inside exam/result/modal
  useEffect(() => {
    if (!runningExamState && !completedResultState && !selectedQuestionSet && !answerSheetTest && !resultModalTest) {
      return;
    }
    const unregister = navigationService.registerBackHandler(() => {
      if (completedResultState) {
        setCompletedResultState(null);
        return true;
      }
      if (runningExamState) {
        return false; // let MCQExamScreen handle exit confirmation cleanly
      }
      if (selectedQuestionSet) {
        setSelectedQuestionSet(null);
        return true;
      }
      if (answerSheetTest) {
        setAnswerSheetTest(null);
        return true;
      }
      if (resultModalTest) {
        setResultModalTest(null);
        return true;
      }
      return false;
    });
    return () => unregister();
  }, [runningExamState, completedResultState, selectedQuestionSet, answerSheetTest, resultModalTest]);

  const handleBack = () => {
    if (completedResultState) {
      setCompletedResultState(null);
      return;
    }
    if (selectedQuestionSet) {
      setSelectedQuestionSet(null);
      return;
    }
    if (answerSheetTest) {
      setAnswerSheetTest(null);
      return;
    }
    if (resultModalTest) {
      setResultModalTest(null);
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
    await Promise.all([universalFormatService.syncWithBackend(), loadBcsDynamicState()]);
    setIsRefreshing(false);
    showToast('তথ্য সফলভাবে হালনাগাদ করা হয়েছে');
  };

  const includeDrafts = isAdmin || isEditModeActive;

  // All job_solution universal formats loaded cleanly
  const allJobFormats = universalFormatService.getAllFormats(includeDrafts, 'job_solution');

  // 1. PREVIOUS EXAMS (50th down to 10th BCS + Admin custom BCS exams)
  const previousExamFormats = useMemo(() => {
    return allJobFormats
      .filter((f) => f.id.startsWith('bcs_prev_') || f.id.startsWith('bcs_custom_'))
      .sort((a, b) => (a.order || 999) - (b.order || 999));
  }, [allJobFormats]);

  const filteredPreviousExams = useMemo(() => {
    const q = examSearch.trim().toLowerCase();
    if (!q) return previousExamFormats;
    return previousExamFormats.filter(
      (f) =>
        f.titleBn.toLowerCase().includes(q) ||
        (f.subtitleBn || '').toLowerCase().includes(q)
    );
  }, [previousExamFormats, examSearch]);

  // 2. BCS SUBJECTS (11 default subjects + Admin custom BCS subjects)
  const subjectFormats = useMemo(() => {
    return allJobFormats
      .filter((f) => f.id.startsWith('bcs_subj_'))
      .sort((a, b) => (a.order || 999) - (b.order || 999));
  }, [allJobFormats]);

  const filteredSubjects = useMemo(() => {
    const q = subjectSearch.trim().toLowerCase();
    if (!q) return subjectFormats;
    return subjectFormats.filter(
      (f) =>
        f.titleBn.toLowerCase().includes(q) ||
        (f.subtitleBn || '').toLowerCase().includes(q)
    );
  }, [subjectFormats, subjectSearch]);

  // 3. REAL QUESTION POOL FOR SPECIAL MODEL TESTS
  const bcsQuestionPool = useMemo(() => {
    const seenKeys = new Set<string>();
    const pool: FormatQuestionItem[] = [];
    const poolSources = [...previousExamFormats, ...subjectFormats];
    poolSources.forEach((fmt) => {
      if (!fmt.questions) return;
      fmt.questions.forEach((q) => {
        if (q && !q.isDeleted && (includeDrafts || (q.status || 'published') === 'published')) {
          const key = getQuestionDedupKey(q);
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            pool.push(q);
          }
        }
      });
    });
    return pool;
  }, [previousExamFormats, subjectFormats, includeDrafts]);

  // Special Model Tests created/managed in universal_formats (bcs_model_*)
  const adminModelTestFormats = useMemo(() => {
    return allJobFormats
      .filter((f) => f.id.startsWith('bcs_model_'))
      .sort((a, b) => (a.order || 999) - (b.order || 999));
  }, [allJobFormats]);

  // Parse custom config inputs safely
  const parsedNoOfQ = Math.max(1, parseInt(noOfQuestion, 10) || 100);
  const parsedNegMark = Math.max(0, parseFloat(negMarking) || 0);
  const todayDateStr = formatToDDMMYYYY(customDateOverride.trim()) || formatTodayDashDate();
  const totalPoolCount = bcsQuestionPool.length;
  const possibleTestsCount = totalPoolCount > 0 ? Math.max(1, Math.floor(totalPoolCount / Math.min(parsedNoOfQ, totalPoolCount))) : 0;
  const effectiveCustomCount = totalPoolCount > 0 ? Math.min(parsedNoOfQ, totalPoolCount) : parsedNoOfQ;
  const customDurationMinutes = Math.max(
    5,
    parseInt(customDurationOverride, 10) || Math.round(parsedNoOfQ * 0.6)
  );

  // Build ordered Model Test cards list: Card 1 = Custom Model Test + Cards 2..N = Admin Special Model Tests
  const modelTestCards: ModelTestCardConfig[] = useMemo(() => {
    const customCard: ModelTestCardConfig = {
      id: 'bcs_model_custom',
      serialBn: toBengaliDigits(1),
      titleBn: customTitleBn.trim() || 'কাস্টম মডেল টেস্ট',
      dateStr: todayDateStr,
      totalQuestions: parsedNoOfQ,
      fullMarks: parsedNoOfQ,
      durationMinutes: customDurationMinutes,
      negativeMarking: parsedNegMark,
      isCustom: true,
      status: 'published',
      accessLevel: customIsLocked ? 'locked' : 'free',
      questions: bcsQuestionPool.slice(0, effectiveCustomCount),
    };

    const dynamicCards: ModelTestCardConfig[] = adminModelTestFormats.map((fmt, idx) => {
      const activeQs = (fmt.questions || []).filter(
        (q) => q && !q.isDeleted && (includeDrafts || (q.status || 'published') === 'published')
      );
      const examCfg = fmt.exams?.[0];
      const qCount = activeQs.length > 0 ? activeQs.length : examCfg?.totalMarks || 0;
      const dur = examCfg?.durationMinutes || Math.max(5, Math.round((qCount || 20) * 0.8));
      const neg = examCfg?.negativeMarkRatio ?? 0.25;
      const dateStr = formatToDDMMYYYY(
        (typeof fmt.metadata?.examDate === 'string' && fmt.metadata.examDate) ||
          fmt.subtitleEn ||
          examCfg?.titleEn ||
          todayDateStr
      );

      return {
        id: fmt.id,
        serialBn: toBengaliDigits(idx + 1),
        titleBn: fmt.titleBn,
        dateStr,
        totalQuestions: qCount,
        fullMarks: examCfg?.totalMarks || qCount,
        durationMinutes: dur,
        negativeMarking: neg,
        isCustom: false,
        status: fmt.status,
        accessLevel: fmt.accessLevel,
        questions: activeQs,
        formatRecord: fmt,
      };
    });

    const visibleList = customCardHidden ? dynamicCards : [customCard, ...dynamicCards];
    return visibleList.map((card, idx) => ({
      ...card,
      serialBn: toBengaliDigits(idx + 1),
    }));
  }, [
    customCardHidden,
    customTitleBn,
    customIsLocked,
    parsedNoOfQ,
    parsedNegMark,
    todayDateStr,
    customDurationMinutes,
    bcsQuestionPool,
    effectiveCustomCount,
    adminModelTestFormats,
    includeDrafts,
  ]);

  // Handlers
  const handleToggleQuestionRead = async (formatId: string, questionId: string, nextRead: boolean) => {
    const updated = await bcsPreliminaryService.toggleQuestionRead(formatId, questionId, nextRead);
    setReadProgressByFormat(updated);
  };

  const handlePrepareModelTestExam = (card: ModelTestCardConfig) => {
    if (!isAdmin && (card.accessLevel === 'locked' || card.accessLevel === 'premium')) {
      showToast('এই মডেল টেস্টটি বর্তমানে লক করা রয়েছে');
      return;
    }

    const usableQuestions = card.questions.length > 0 ? card.questions : bcsQuestionPool;
    if (usableQuestions.length === 0) {
      showToast('পরীক্ষা নেওয়ার জন্য এখনো পর্যাপ্ত প্রশ্ন যুক্ত করা হয়নি');
      return;
    }

    const mcqList = convertFormatQuestionsToMcq(usableQuestions, 'বিসিএস প্রিলিমিনারি');
    const finalDuration = card.isCustom
      ? Math.max(5, Math.round(mcqList.length * 0.8))
      : card.durationMinutes;

    const examObj = bcsPreliminaryService.buildExamPayload({
      id: card.id,
      titleBn: card.isCustom ? `বিসিএস কাস্টম মডেল টেস্ট (${toBengaliDigits(mcqList.length)} প্রশ্ন)` : card.titleBn,
      durationMinutes: finalDuration,
      negativeMarking: card.negativeMarking,
      questions: mcqList,
      marksPerQuestion: 1,
      subjectNameBn: 'বিসিএস প্রিলিমিনারি',
      descriptionBn: card.isCustom
        ? 'কাস্টম স্পেশাল মডেল টেস্ট'
        : card.formatRecord?.descriptionBn || 'বিসিএস প্রিলিমিনারি স্পেশাল মডেল টেস্ট',
      examDate: card.dateStr,
      setNameBn: `সেট ${card.serialBn}`,
    });

    setPendingInstructionExam({
      testId: card.id,
      exam: examObj,
      examDate: card.dateStr,
    });
  };

  const handlePrepareFormatPracticeExam = (fmt: UniversalFormatRecord, qs: FormatQuestionItem[]) => {
    const mcqList = convertFormatQuestionsToMcq(qs, fmt.titleBn);
    if (mcqList.length === 0) {
      showToast('এই সেটে কোনো প্রশ্ন পাওয়া যায়নি');
      return;
    }
    const existingCfg = fmt.exams?.[0];
    const parsedMeta = parseExamSubtitleParts(fmt.subtitleBn);
    const examDateValue = parsedMeta.examDate || fmt.subtitleEn || fmt.subtitleBn || todayDateStr;
    const examDuration = existingCfg?.durationMinutes || (parsedMeta.durationMinutes ? Number(parsedMeta.durationMinutes) : 0) || Math.max(5, Math.round(mcqList.length * 1));
    const examNeg = existingCfg?.negativeMarkRatio ?? 0.25;
    const examObj = bcsPreliminaryService.buildExamPayload({
      id: fmt.id,
      titleBn: fmt.titleBn,
      durationMinutes: examDuration,
      negativeMarking: examNeg,
      questions: mcqList,
      marksPerQuestion: 1,
      subjectNameBn: 'বিসিএস প্রিলিমিনারি',
      descriptionBn: fmt.descriptionBn || `${fmt.titleBn} — প্রিলিমিনারি পরীক্ষা`,
      examDate: examDateValue,
      passMarks: existingCfg?.passMarks,
    });
    setSelectedQuestionSet(null);
    setPendingInstructionExam({
      testId: fmt.id,
      exam: examObj,
      examDate: examDateValue,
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

  const handleSubmitBcsExam = async (answers: Record<string, number>, timeSpentSeconds: number) => {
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

    setModelTestAttempts((prev) => [
      attemptResult,
      ...prev.filter((a) => a.attemptId !== attemptResult.attemptId),
    ]);

    setRunningExamState(null);
    setCompletedResultState({
      testId,
      exam,
      examDate,
      submission: attemptResult as unknown as ExamSubmission,
    });
  };

  const handleAdminPublishCard = async (card: ModelTestCardConfig) => {
    if (!isAdmin) return;
    if (card.isCustom) {
      if (card.questions.length === 0) {
        showToast('পাবলিশ করার আগে প্রশ্নব্যাংকে প্রশ্ন যুক্ত করুন');
        return;
      }
      const newId = `bcs_model_${Date.now()}`;
      const newTitle = `স্পেশাল মডেল টেস্ট - ${toBengaliDigits(adminModelTestFormats.length + 1)}`;
      const clonedQs = card.questions.map((q, idx) => ({
        ...q,
        id: `${q.id}_pub_${Date.now()}_${idx}`,
        formatId: newId,
        order: idx + 1,
      }));
      const created = await universalFormatService.createFormat({
        id: newId,
        key: newId,
        categoryGroup: 'job_solution',
        titleBn: newTitle,
        titleEn: newTitle,
        subtitleBn: `তারিখ: ${card.dateStr} • সময়: ${card.durationMinutes} মিনিট • পূর্ণমান: ${clonedQs.length}`,
        subtitleEn: card.dateStr,
        descriptionBn: 'কাস্টম কনফিগারেশন থেকে প্রকাশিত বিসিএস স্পেশাল মডেল টেস্ট',
        iconName: 'Award',
        themeColor: 'from-blue-600 to-indigo-700',
        order: 205 + adminModelTestFormats.length,
        accessLevel: 'free',
        status: 'published',
      });
      await universalFormatService.updateFormat(created.id, {
        questions: clonedQs,
        exams: [
          {
            id: `exam_${created.id}`,
            formatId: created.id,
            titleBn: newTitle,
            titleEn: card.dateStr,
            examType: 'model_test',
            durationMinutes: card.durationMinutes,
            totalMarks: clonedQs.length,
            passMarks: Math.ceil(clonedQs.length * 0.5),
            negativeMarkRatio: card.negativeMarking,
            questionIds: clonedQs.map((q) => q.id),
            accessLevel: 'free',
            status: 'published',
            order: 1,
            isDeleted: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
      });
      showToast(`"${newTitle}" সবার জন্য পাবলিশ করা হয়েছে!`);
      return;
    }

    if (card.formatRecord) {
      const nextStatus = card.status === 'published' ? 'draft' : 'published';
      await universalFormatService.updateFormat(card.formatRecord.id, { status: nextStatus });
      showToast(nextStatus === 'published' ? 'মডেল টেস্টটি পাবলিশ করা হয়েছে' : 'মডেল টেস্টটি আনপাবলিশ (ড্রাফট) করা হয়েছে');
    }
  };

  const handleToggleFormatLock = async (fmt: UniversalFormatRecord) => {
    if (!isAdmin) return;
    const nextAccess = fmt.accessLevel === 'locked' ? 'free' : 'locked';
    await universalFormatService.updateFormat(fmt.id, { accessLevel: nextAccess });
    showToast(nextAccess === 'locked' ? 'লক করা হয়েছে' : 'আনলক করা হয়েছে');
  };

  const handleMoveFormatOrder = async (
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
    setServiceTick((v) => v + 1);
    if (ok) {
      showToast('ক্রম হালনাগাদ ও সংরক্ষিত হয়েছে');
    } else {
      showToast('ক্রম সংরক্ষণ ব্যর্থ হয়েছে! আবার চেষ্টা করুন');
    }
  };

  const handleDeleteFormatItem = async (fmt: UniversalFormatRecord) => {
    if (!isAdmin) return;
    const ok = await universalFormatService.deleteFormat(fmt.id, true);
    if (ok) {
      showToast(`"${fmt.titleBn}" মুছে ফেলা হয়েছে`);
      setServiceTick((v) => v + 1);
    } else {
      showToast('মুছে ফেলতে ব্যর্থ হয়েছে');
    }
  };

  const openExamForm = (mode: 'previous_exam' | 'subject', editing: UniversalFormatRecord | null) => {
    if (!isAdmin) return;
    const parts = parseExamSubtitleParts(editing?.subtitleBn, editing?.metadata);
    setExamFormTitle(editing?.titleBn || '');
    setExamFormDate(parts.examDate);
    setExamFormYear(parts.year);
    setExamFormFullMarks(parts.fullMarks);
    setExamFormDuration(parts.durationMinutes);
    setExamFormNote(parts.noteBn);
    setExamFormLocked(editing ? editing.accessLevel === 'locked' || editing.accessLevel === 'premium' : false);
    setExamFormPublished(editing ? editing.status === 'published' : true);
    setExamFormModal({ open: true, editing, mode });
  };

  const handleSaveExamForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !examFormTitle.trim()) return;
    setSavingExamForm(true);
    try {
      const builtSubtitle =
        examFormModal.mode === 'subject'
          ? examFormNote.trim() || buildExamSubtitleBn({ fullMarks: examFormFullMarks, durationMinutes: examFormDuration })
          : buildExamSubtitleBn({
              examDate: examFormDate,
              year: examFormYear,
              fullMarks: examFormFullMarks,
              durationMinutes: examFormDuration,
              noteBn: examFormNote,
            });
      const nextMeta = {
        ...(examFormModal.editing?.metadata || {}),
        examDate: examFormDate.trim(),
        examYear: examFormYear.trim(),
        fullMarks: examFormFullMarks.trim(),
        durationMinutes: examFormDuration.trim(),
        noteBn: examFormNote.trim(),
      };
      if (examFormModal.editing) {
        await universalFormatService.updateFormat(examFormModal.editing.id, {
          titleBn: examFormTitle.trim(),
          titleEn: examFormTitle.trim(),
          subtitleBn: builtSubtitle,
          subtitleEn: examFormDate.trim() || builtSubtitle,
          accessLevel: examFormLocked ? 'locked' : 'free',
          status: examFormPublished ? 'published' : 'draft',
          metadata: nextMeta,
        });
        showToast('সফলভাবে আপডেট করা হয়েছে');
      } else {
        const prefix = examFormModal.mode === 'subject' ? 'bcs_subj_' : 'bcs_custom_';
        const newId = `${prefix}${Date.now()}`;
        const orderBase =
          examFormModal.mode === 'subject'
            ? 101 + subjectFormats.length
            : 11 + previousExamFormats.length;
        await universalFormatService.createFormat({
          id: newId,
          key: newId,
          categoryGroup: 'job_solution',
          titleBn: examFormTitle.trim(),
          titleEn: examFormTitle.trim(),
          subtitleBn: builtSubtitle,
          subtitleEn: examFormDate.trim() || builtSubtitle,
          iconName: examFormModal.mode === 'subject' ? 'BookOpen' : 'Award',
          themeColor: 'from-emerald-600 to-teal-700',
          order: orderBase,
          accessLevel: examFormLocked ? 'locked' : 'free',
          status: examFormPublished ? 'published' : 'draft',
          metadata: nextMeta,
        });
        showToast('নতুন আইটেম সফলভাবে যোগ করা হয়েছে');
      }
      setExamFormModal({ open: false, editing: null, mode: 'previous_exam' });
    } catch (err: any) {
      showToast(err?.message || 'সংরক্ষণ ব্যর্থ হয়েছে');
    } finally {
      setSavingExamForm(false);
    }
  };

  const handleSaveCustomModelTestConfig = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem(
        'hl_bcs_custom_mt_cfg_v1',
        JSON.stringify({
          titleBn: customTitleBn.trim() || 'কাস্টম মডেল টেস্ট',
          dateStr: customDateOverride.trim(),
          durationMinutes: customDurationOverride.trim(),
          noOfQuestion,
          negMarking,
          isLocked: customIsLocked,
          isHidden: customCardHidden,
        })
      );
    } catch {}
    setCustomConfigModalOpen(false);
    showToast('কাস্টম মডেল টেস্ট কনফিগারেশন সংরক্ষিত হয়েছে');
  };

  const handleToggleCustomCardHidden = (hidden: boolean) => {
    setCustomCardHidden(hidden);
    setConfirmDeleteModelTestId(null);
    try {
      const raw = localStorage.getItem('hl_bcs_custom_mt_cfg_v1');
      const existing = raw ? JSON.parse(raw) : {};
      localStorage.setItem(
        'hl_bcs_custom_mt_cfg_v1',
        JSON.stringify({ ...existing, isHidden: hidden })
      );
    } catch {}
    showToast(hidden ? 'কাস্টম মডেল টেস্টটি সরানো হয়েছে' : 'কাস্টম মডেল টেস্ট পুনরায় যুক্ত করা হয়েছে');
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;
    setSavingSubject(true);
    try {
      const subId = `bcs_subj_${Date.now()}`;
      await universalFormatService.createFormat({
        id: subId,
        key: subId,
        categoryGroup: 'job_solution',
        titleBn: newSubjectName.trim(),
        titleEn: newSubjectName.trim(),
        subtitleBn: newSubjectSub.trim() || 'বিসিএস প্রিলিমিনারি বিষয়ভিত্তিক প্রস্তুতি',
        iconName: 'BookOpen',
        themeColor: 'from-emerald-600 to-teal-700',
        order: 101 + subjectFormats.length,
        accessLevel: newSubjectLocked ? 'locked' : 'free',
        status: 'published',
      });
      setNewSubjectName('');
      setNewSubjectSub('');
      setNewSubjectLocked(false);
      setShowAddSubjectModal(false);
      showToast('নতুন বিষয় সফলভাবে যুক্ত হয়েছে');
    } catch (err: any) {
      showToast(err?.message || 'বিষয় যোগ করতে ব্যর্থ');
    } finally {
      setSavingSubject(false);
    }
  };

  const activeModalFormat = selectedQuestionSet
    ? universalFormatService.getFormatById(selectedQuestionSet.formatId) || null
    : null;

  return (
    <div className="flex-1 bg-[#F6FBF8] dark:bg-[#0B1120] min-h-screen pb-24 font-hind text-slate-800 dark:text-slate-100 transition-colors">
      {/* ========================================================
          PAGE HEADER (Curved Soft-Green HasibLearn Header)
         ======================================================== */}
      <EditableElement
        elementKey="bcs_preli_header"
        titleBn="বিসিএস প্রিলিমিনারি হেডার ও টাইটেল"
        type="header"
        disableDirectClick
        initialData={{ titleBn: 'বিসিএস প্রিলিমিনারি', subtitleBn: 'জব সমাধান' }}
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
                    <Award className="w-3.5 h-3.5" />
                  </div>
                  <h1 className="text-xs sm:text-sm font-black text-[#14452F] dark:text-emerald-50 truncate">
                    Hasib Learn • বিসিএস প্রিলিমিনারি
                  </h1>
                </div>
                <span className="text-[10px] font-extrabold text-emerald-800 dark:text-emerald-300 bg-white/80 dark:bg-emerald-900/50 px-2 py-0.5 rounded-lg shrink-0 tabular-nums">
                  ৫০তম – ১০ম
                </span>
              </div>

              <FormatAdminManageButton
                formatKeyOrId="bcs_preli"
                formatTitle="বিসিএস প্রিলিমিনারি"
                variant="icon"
              />
              <AdminQuickEditToggle tone="emerald" compact />
            </div>

            <div className="flex items-center gap-1 text-[11px] text-emerald-900/75 dark:text-emerald-300/80 font-medium px-1">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="hover:text-emerald-950 dark:hover:text-white transition-colors cursor-pointer"
              >
                জব সমাধান
              </button>
              <ChevronsRight className="w-3 h-3 text-emerald-600/70" />
              <span className="font-bold text-emerald-950 dark:text-emerald-100 truncate">
                বিসিএস প্রিলিমিনারি
              </span>
            </div>
          </div>
        </header>
      </EditableElement>

      {/* Main Content Container */}
      <div className="max-w-2xl mx-auto px-2.5 sm:px-4 py-2.5 space-y-2.5">
        {/* ========================================================
            3-TAB BAR (বিগত পরীক্ষা | বিষয়গুলো | স্পেশাল মডেল টেস্ট)
           ======================================================== */}
        <EditableElement
          elementKey="bcs_preli_tabs"
          titleBn="বিসিএস প্রিলিমিনারি ট্যাব বার"
          type="structure"
          disableDirectClick
        >
          <div className="bg-white dark:bg-[#131C31] p-1 rounded-xl flex items-center gap-1 border border-emerald-100 dark:border-[#27354F] shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveTab('previous_exams')}
              className={`flex-1 py-2 px-1.5 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-bold text-center transition-all cursor-pointer truncate ${
                activeTab === 'previous_exams'
                  ? 'bg-gradient-to-r from-[#16A34A] to-[#059669] text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-emerald-50/60 dark:hover:bg-slate-800/60'
              }`}
            >
              বিগত পরীক্ষা
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('subjects')}
              className={`flex-1 py-2 px-1.5 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-bold text-center transition-all cursor-pointer truncate ${
                activeTab === 'subjects'
                  ? 'bg-gradient-to-r from-[#16A34A] to-[#059669] text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-emerald-50/60 dark:hover:bg-slate-800/60'
              }`}
            >
              বিষয়গুলো
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('model_test')}
              className={`flex-1 py-2 px-1 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-bold text-center transition-all cursor-pointer truncate ${
                activeTab === 'model_test'
                  ? 'bg-gradient-to-r from-[#16A34A] to-[#059669] text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-emerald-50/60 dark:hover:bg-slate-800/60'
              }`}
            >
              স্পেশাল মডেল টেস্ট
            </button>
          </div>
        </EditableElement>

        {/* ========================================================================= */}
        {/* TAB 1: বিগত পরীক্ষা (50th to 10th BCS — SCREENSHOT 1 COMPACT CARD LAYOUT) */}
        {/* ========================================================================= */}
        {activeTab === 'previous_exams' && (
          <EditableElement
            elementKey="bcs_preli_exams_list"
            titleBn="বিসিএস বিগত পরীক্ষা তালিকা"
            type="card"
            disableDirectClick
          >
            <div className="space-y-2.5 animate-in fade-in duration-150">
              {/* Search + Admin Action */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={examSearch}
                    onChange={(e) => setExamSearch(e.target.value)}
                    placeholder="বিসিএস পরীক্ষা খুঁজুন (যেমন: 50th, 46th, 10th, Special)..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-[#131C31] border border-emerald-100 dark:border-[#27354F] text-xs font-medium text-slate-800 dark:text-slate-100 outline-none focus:border-emerald-500 shadow-2xs"
                  />
                </div>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => openExamForm('previous_exam', null)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all active:scale-95 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>নতুন পরীক্ষা</span>
                  </button>
                )}
              </div>

              {filteredPreviousExams.map((fmt, index) => {
                const serialBn = toBengaliDigits(index + 1);
                const activeQs = (fmt.questions || []).filter(
                  (q) => q && !q.isDeleted && (includeDrafts || (q.status || 'published') === 'published')
                );
                const totalQ = activeQs.length;
                const readIds = readProgressByFormat[fmt.id] || [];
                const readCount = activeQs.filter((q) => readIds.includes(q.id)).length;
                const isLocked = fmt.accessLevel === 'locked' || fmt.accessLevel === 'premium';

                return (
                  <JobExamProgressCard
                    key={fmt.id}
                    serialBn={serialBn}
                    title={fmt.titleBn}
                    dateSubtitle={fmt.subtitleBn}
                    totalQuestions={totalQ}
                    readCount={readCount}
                    isLocked={isLocked}
                    isDraft={fmt.status === 'draft'}
                    isAdmin={isAdmin}
                    onClick={() => {
                      if (!isAdmin && isLocked) {
                        showToast('এই পরীক্ষাটি বর্তমানে লক করা রয়েছে।');
                        return;
                      }
                      setSelectedQuestionSet({
                        formatId: fmt.id,
                        serialBn,
                        mode: 'previous_exam',
                      });
                    }}
                    onToggleLock={() => handleToggleFormatLock(fmt)}
                    onEdit={() => openExamForm('previous_exam', fmt)}
                    onDelete={() => handleDeleteFormatItem(fmt)}
                    onMoveUp={
                      !examSearch.trim()
                        ? () => handleMoveFormatOrder(previousExamFormats, index, -1)
                        : undefined
                    }
                    onMoveDown={
                      !examSearch.trim()
                        ? () => handleMoveFormatOrder(previousExamFormats, index, 1)
                        : undefined
                    }
                    canMoveUp={index > 0}
                    canMoveDown={index < previousExamFormats.length - 1}
                  />
                );
              })}

              {filteredPreviousExams.length === 0 && (
                <div className="bg-white dark:bg-[#131C31] rounded-2xl p-6 border border-emerald-100 dark:border-[#27354F] text-center space-y-1.5">
                  <Sparkles className="w-7 h-7 text-emerald-500 mx-auto" />
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">শিগগিরই বিসিএস প্রশ্নপত্র যুক্ত হচ্ছে!</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">আমাদের একাডেমিক টিম বিগত বিসিএস পরীক্ষার প্রশ্নপত্র প্রস্তুত করছেন। হতাশ হবেন না, খুব শিগগিরই এখানে পেয়ে যাবেন!</p>
                </div>
              )}
            </div>
          </EditableElement>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: বিষয়গুলো (SUBJECTS — SCREENSHOT 2 COMPACT ROW LAYOUT)              */}
        {/* ========================================================================= */}
        {activeTab === 'subjects' && (
          <EditableElement
            elementKey="bcs_preli_subjects_list"
            titleBn="বিসিএস বিষয়ভিত্তিক তালিকা"
            type="card"
            disableDirectClick
          >
            <div className="space-y-2.5 animate-in fade-in duration-150">
              {/* Search + Admin Add Subject */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={subjectSearch}
                    onChange={(e) => setSubjectSearch(e.target.value)}
                    placeholder="বিষয় খুঁজুন (যেমন: English, বাংলা, গণিত)..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-[#131C31] border border-emerald-100 dark:border-[#27354F] text-xs font-medium text-slate-800 dark:text-slate-100 outline-none focus:border-emerald-500 shadow-2xs"
                  />
                </div>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setShowAddSubjectModal(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all active:scale-95 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>নতুন বিষয়</span>
                  </button>
                )}
              </div>

              {filteredSubjects.map((subject, idx) => {
                const serialBn = toBengaliDigits(idx + 1);
                const activeQs = (subject.questions || []).filter(
                  (q) => q && !q.isDeleted && (includeDrafts || (q.status || 'published') === 'published')
                );
                const totalQ = activeQs.length;
                const isLocked = subject.accessLevel === 'locked' || subject.accessLevel === 'premium';

                return (
                  <JobCategoryRowCard
                    key={subject.id}
                    serialBn={serialBn}
                    title={subject.titleBn}
                    countLabel={`মোট প্রশ্ন ${toBengaliDigits(totalQ)} টি`}
                    isLocked={isLocked}
                    isDraft={subject.status === 'draft'}
                    isAdmin={isAdmin}
                    onClick={() => {
                      if (!isAdmin && isLocked) {
                        showToast('এই বিষয়টি বর্তমানে লক করা রয়েছে।');
                        return;
                      }
                      setSelectedQuestionSet({
                        formatId: subject.id,
                        serialBn,
                        mode: 'subject',
                      });
                    }}
                    onToggleLock={() => handleToggleFormatLock(subject)}
                    onEdit={() => openExamForm('subject', subject)}
                    onDelete={() => handleDeleteFormatItem(subject)}
                    onMoveUp={
                      !subjectSearch.trim()
                        ? () => handleMoveFormatOrder(subjectFormats, idx, -1)
                        : undefined
                    }
                    onMoveDown={
                      !subjectSearch.trim()
                        ? () => handleMoveFormatOrder(subjectFormats, idx, 1)
                        : undefined
                    }
                    canMoveUp={idx > 0}
                    canMoveDown={idx < subjectFormats.length - 1}
                  />
                );
              })}

              {filteredSubjects.length === 0 && (
                <div className="bg-white dark:bg-[#131C31] rounded-2xl p-6 border border-emerald-100 dark:border-[#27354F] text-center space-y-1.5">
                  <Sparkles className="w-7 h-7 text-emerald-500 mx-auto" />
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">শিগগিরই বিষয়ভিত্তিক প্রশ্ন যুক্ত হচ্ছে!</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">অভিজ্ঞ শিক্ষকমণ্ডলী নিয়মিত বিষয়ভিত্তিক প্রশ্ন প্রস্তুত করছেন। খুব শিগগিরই এখানে যুক্ত করা হবে!</p>
                </div>
              )}
            </div>
          </EditableElement>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: স্পেশাল মডেল টেস্ট (SCREENSHOT 3 LAYOUT + পরীক্ষা দিন CTA)        */}
        {/* ========================================================================= */}
        {activeTab === 'model_test' && (
          <EditableElement
            elementKey="bcs_preli_model_test_card"
            titleBn="স্পেশাল মডেল টেস্ট কন্ট্রোল ও ফলাফল কার্ড"
            type="card"
            disableDirectClick
          >
            <div className="space-y-3 animate-in fade-in duration-150">
              {/* 1. TOP SUMMARY STRIP: মোট প্রশ্ন | সম্ভাব্য টেস্ট */}
              <div className="bg-white dark:bg-[#131C31] rounded-xl p-2.5 px-3 border border-[#E1E7EE] dark:border-[#27354F] shadow-2xs flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <div className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200 tabular-nums">
                  <CheckSquare className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span>
                    মোট প্রশ্ন: <strong className="text-blue-600 dark:text-blue-400">{toBengaliDigits(totalPoolCount)}</strong>
                  </span>
                </div>

                <span className="hidden sm:inline text-slate-300 dark:text-slate-600">|</span>

                <div className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200 tabular-nums">
                  <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span>
                    সম্ভাব্য টেস্ট: <strong className="text-indigo-600 dark:text-indigo-400">{toBengaliDigits(possibleTestsCount)}</strong>
                  </span>
                </div>
              </div>

              {/* 2. INFORMATION STRIP: পূর্ণমান | সময় (min) | তারিখ */}
              <div className="bg-white dark:bg-[#131C31] rounded-xl p-2.5 px-3 border border-[#E1E7EE] dark:border-[#27354F] shadow-2xs flex flex-wrap items-center justify-center sm:justify-between gap-x-2.5 gap-y-1.5 text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                <div className="flex items-center gap-1 whitespace-nowrap">
                  <Award className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span>
                    পূর্ণমান: <strong className="text-blue-700 dark:text-blue-300">{toBengaliDigits(parsedNoOfQ)}</strong>
                  </span>
                </div>

                <span className="hidden sm:inline text-slate-300 dark:text-slate-600">|</span>

                <div className="flex items-center gap-1 whitespace-nowrap">
                  <Clock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span>
                    সময় <strong className="text-blue-700 dark:text-blue-300">{toBengaliDigits(customDurationMinutes)}</strong> min
                  </span>
                </div>

                <span className="hidden sm:inline text-slate-300 dark:text-slate-600">|</span>

                <div className="flex items-center gap-1 whitespace-nowrap">
                  <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="font-english font-bold">{todayDateStr}</span>
                </div>
              </div>

              {/* 3. CONFIGURATION INPUTS: No of Question | Neg. Marking */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-white dark:bg-[#131C31] border border-[#E1E7EE] dark:border-[#27354F] focus-within:border-blue-500 rounded-xl px-3 py-2 shadow-2xs transition-colors">
                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block leading-tight">
                    No of Question
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={noOfQuestion}
                    onChange={(e) => setNoOfQuestion(e.target.value)}
                    className="w-full font-english font-bold text-sm text-slate-900 dark:text-white bg-transparent border-none outline-none p-0 mt-0.5 tabular-nums"
                  />
                </div>

                <div className="bg-white dark:bg-[#131C31] border border-[#E1E7EE] dark:border-[#27354F] focus-within:border-blue-500 rounded-xl px-3 py-2 shadow-2xs transition-colors">
                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block leading-tight">
                    Neg. Marking
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min={0}
                    max={2}
                    value={negMarking}
                    onChange={(e) => setNegMarking(e.target.value)}
                    className="w-full font-english font-bold text-sm text-slate-900 dark:text-white bg-transparent border-none outline-none p-0 mt-0.5 tabular-nums"
                  />
                </div>
              </div>

              {/* Admin Create New Special Model Test Bar */}
              {isAdmin && (
                <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-slate-900 dark:bg-[#0D1E22] rounded-xl border border-teal-700/30 shadow-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <Sparkles className="w-4 h-4 text-teal-400 shrink-0" />
                    <span className="text-xs font-bold text-white truncate">
                      স্পেশাল মডেল টেস্ট ম্যানেজমেন্ট
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {customCardHidden && (
                      <button
                        type="button"
                        onClick={() => handleToggleCustomCardHidden(false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-teal-300 border border-teal-500/30 text-[11px] font-bold cursor-pointer"
                      >
                        <RotateCw className="w-3 h-3" />
                        <span>কাস্টম ফেরান</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setAdminModelTestModal({ open: true, editing: null })}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-[11px] font-bold cursor-pointer shrink-0 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>নতুন মডেল টেস্ট</span>
                    </button>
                  </div>
                </div>
              )}

              {/* 4. MODEL TEST CARDS (GlobalExamCard Standard) */}
              {modelTestCards.map((card) => {
                const testAttempts = modelTestAttempts.filter((a) => a.testId === card.id);
                const latestAttempt = testAttempts[0] || null;
                const summary = computeExamAttemptSummary({
                  totalQuestions: latestAttempt ? latestAttempt.totalQuestions : card.totalQuestions,
                  answeredCount: latestAttempt ? latestAttempt.answeredCount : 0,
                  skippedCount: latestAttempt
                    ? latestAttempt.skippedCount
                    : card.totalQuestions,
                  correctAnswersCount: latestAttempt ? latestAttempt.correctAnswersCount : 0,
                  incorrectAnswersCount: latestAttempt ? latestAttempt.incorrectAnswersCount : 0,
                  scorePercentage: latestAttempt ? latestAttempt.scorePercentage : 0,
                  wrongPercentage: latestAttempt ? latestAttempt.wrongPercentage : 0,
                });
                const isLocked = card.accessLevel === 'locked' || card.accessLevel === 'premium';

                return (
                  <GlobalExamCard
                    key={card.id}
                    serial={card.serialBn}
                    categorySubtitle="বিসিএস প্রিলিমিনারি"
                    title={card.titleBn}
                    badges={
                      card.status === 'draft'
                        ? [{ label: 'ড্রাফট', tone: 'amber' }]
                        : undefined
                    }
                    isLocked={isLocked}
                    canEdit={isAdmin}
                    editTitle={card.isCustom ? 'কাস্টম মডেল টেস্ট কনফিগারেশন এডিট' : 'মডেল টেস্ট এডিট'}
                    onEdit={() => {
                      if (card.isCustom) {
                        setCustomConfigModalOpen(true);
                      } else {
                        setAdminModelTestModal({
                          open: true,
                          editing: card.formatRecord || null,
                        });
                      }
                    }}
                    fullMarks={card.fullMarks}
                    durationMinutes={card.durationMinutes}
                    dateLabel={card.dateStr}
                    statsMode="exam"
                    totalQuestions={summary.totalQuestions}
                    answeredCount={summary.answeredCount}
                    unansweredCount={summary.unansweredCount}
                    correctCount={summary.correctCount}
                    wrongCount={summary.wrongCount}
                    scorePercent={summary.scorePercent}
                    wrongPercent={summary.wrongPercent}
                    attemptsCount={testAttempts.length > 0 ? testAttempts.length : undefined}
                    onAnswerSheet={() =>
                      setAnswerSheetTest({ id: card.id, titleBn: card.titleBn })
                    }
                    onStartExam={() => handlePrepareModelTestExam(card)}
                    primaryActionLabel="পরীক্ষা দিন"
                    onResult={() =>
                      setResultModalTest({
                        id: card.id,
                        titleBn: card.titleBn,
                        totalQuestions: summary.totalQuestions,
                      })
                    }
                    footerNote={
                      !isAdmin
                        ? `নেগেটিভ মার্ক: -${toBengaliDigits(card.negativeMarking)}`
                        : undefined
                    }
                    publishStatus={!card.isCustom ? card.status : 'draft'}
                    canTogglePublish={isAdmin}
                    onTogglePublish={() => handleAdminPublishCard(card)}
                    adminActionsSlot={
                      isAdmin ? (
                        <div className="flex items-center justify-between gap-1.5 flex-wrap w-full">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {!card.isCustom && card.formatRecord && (() => {
                              const mtIdx = adminModelTestFormats.findIndex((f) => f.id === card.formatRecord!.id);
                              if (mtIdx === -1) return null;
                              return (
                                <div className="inline-flex items-center gap-1 mr-0.5">
                                  <button
                                    type="button"
                                    disabled={mtIdx <= 0}
                                    onClick={() => handleMoveFormatOrder(adminModelTestFormats, mtIdx, -1)}
                                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-35 cursor-pointer transition-colors"
                                    title="উপরে নিন"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={mtIdx >= adminModelTestFormats.length - 1}
                                    onClick={() => handleMoveFormatOrder(adminModelTestFormats, mtIdx, 1)}
                                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-35 cursor-pointer transition-colors"
                                    title="নিচে নিন"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              );
                            })()}
                            <button
                              type="button"
                              onClick={() => {
                                if (!card.isCustom && card.formatRecord) {
                                  setEditorModalFormatId(card.formatRecord.id);
                                  setEditorModalTab('questions');
                                  setIsEditorModalOpen(true);
                                } else {
                                  setCustomConfigModalOpen(true);
                                }
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer transition-colors"
                              title={card.isCustom ? 'কাস্টম মডেল টেস্ট কনফিগারেশন এডিট করুন' : 'মডেল টেস্টের প্রশ্নগুলো এডিট করুন'}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>প্রশ্ন এডিট</span>
                            </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (!card.isCustom && card.formatRecord) {
                                setSelectedQuestionSet({
                                  formatId: card.formatRecord.id,
                                  serialBn: card.serialBn,
                                  mode: 'previous_exam',
                                });
                              } else {
                                setAdminModelTestModal({ open: true, editing: null });
                              }
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 border border-emerald-200/90 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold cursor-pointer transition-colors"
                            title={card.isCustom ? 'প্রশ্নসহ নতুন মডেল টেস্ট তৈরি করুন' : 'প্রশ্ন যোগ বা পরিচালনা করুন'}
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>প্রশ্ন যোগ</span>
                          </button>

                          {confirmDeleteModelTestId === card.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={async () => {
                                  if (card.isCustom) {
                                    handleToggleCustomCardHidden(true);
                                  } else if (card.formatRecord) {
                                    setConfirmDeleteModelTestId(null);
                                    await handleDeleteFormatItem(card.formatRecord);
                                  }
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer transition-colors"
                              >
                                <Check className="w-3 h-3" />
                                <span>নিশ্চিত মুছুন</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteModelTestId(null)}
                                className="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-bold cursor-pointer"
                              >
                                বাতিল
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteModelTestId(card.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 border border-rose-200/90 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-[11px] font-bold cursor-pointer transition-colors"
                              title="ডিলিট করুন"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>ডিলিট</span>
                            </button>
                          )}
                          </div>
                        </div>
                      ) : undefined
                    }
                  />
                );
              })}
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

      {/* QUESTION SET MODAL (FOR BOTH বিগত পরীক্ষা & বিষয়গুলো) */}
      <BcsQuestionSetModal
        isOpen={Boolean(selectedQuestionSet && activeModalFormat)}
        onClose={() => setSelectedQuestionSet(null)}
        format={activeModalFormat}
        serialBn={selectedQuestionSet?.serialBn || '১'}
        mode={selectedQuestionSet?.mode || 'previous_exam'}
        contextLabel="বিসিএস প্রিলিমিনারি"
        isAdmin={isAdmin}
        readQuestionIds={selectedQuestionSet ? readProgressByFormat[selectedQuestionSet.formatId] || [] : []}
        onToggleQuestionRead={handleToggleQuestionRead}
        onStartPracticeExam={handlePrepareFormatPracticeExam}
        onOpenAdvancedEditor={(fmtId) => {
          setSelectedQuestionSet(null);
          setEditorModalFormatId(fmtId);
          setEditorModalTab('pdfs');
          setIsEditorModalOpen(true);
        }}
        onFormatDeleted={() => setServiceTick((v) => v + 1)}
        onShowToast={showToast}
      />

      {/* ADMIN ADD/EDIT PREVIOUS EXAM OR SUBJECT MODAL (Separated Premier Fields) */}
      {isAdmin && (
        <AdaptiveModalPortal
          isOpen={examFormModal.open}
          onClose={() => setExamFormModal({ open: false, editing: null, mode: 'previous_exam' })}
          baseZIndex={85}
          bottomSheetOnMobile
        >
          <div className="bg-white dark:bg-[#131C31] w-full max-w-lg max-h-full rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-[#27354F] shadow-2xl flex flex-col min-h-0 overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100 dark:border-[#212D46] bg-gradient-to-r from-emerald-50/90 via-teal-50/50 to-white dark:from-[#0E241C] dark:via-[#112136] dark:to-[#131C31] shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs shrink-0">
                  <Award className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    {examFormModal.editing
                      ? examFormModal.mode === 'subject'
                        ? 'বিষয় সম্পাদনা করুন'
                        : 'বিসিএস পরীক্ষা সম্পাদনা করুন'
                      : examFormModal.mode === 'subject'
                      ? 'নতুন বিসিএস বিষয় যোগ করুন'
                      : 'নতুন বিসিএস পরীক্ষা যোগ করুন'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    প্রতিটি তথ্য আলাদা ঘরে নির্ভুলভাবে লিখুন
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setExamFormModal({ open: false, editing: null, mode: 'previous_exam' })}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1E2B45] text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#273859] cursor-pointer"
              >
                বাতিল
              </button>
            </div>

            <form onSubmit={handleSaveExamForm} className="p-4 sm:p-5 space-y-4 overflow-y-auto overscroll-contain touch-pan-y flex-1 min-h-0">
              <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-[#0E1629] border border-slate-200/70 dark:border-[#212D46] space-y-3">
                <div>
                  <label className={PREMIER_LABEL_CLASS}>
                    {examFormModal.mode === 'subject' ? 'বিষয়ের নাম *' : 'পরীক্ষার নাম *'}
                  </label>
                  <input
                    type="text"
                    value={examFormTitle}
                    onChange={(e) => setExamFormTitle(e.target.value)}
                    placeholder={examFormModal.mode === 'subject' ? 'যেমন: বাংলা ব্যাকরণ' : 'যেমন: 50th BCS Preliminary'}
                    className={PREMIER_INPUT_CLASS}
                    required
                  />
                </div>

                {examFormModal.mode === 'previous_exam' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={PREMIER_LABEL_CLASS}>পরীক্ষার তারিখ</label>
                      <CalendarDatePicker
                        value={examFormDate}
                        onChange={setExamFormDate}
                        onYearChange={setExamFormYear}
                        outputFormat="DD/MM/YYYY"
                        placeholder="ক্যালেন্ডার থেকে তারিখ দিন"
                        className={PREMIER_INPUT_CLASS}
                        ariaLabel="পরীক্ষার তারিখ"
                      />
                    </div>
                    <div>
                      <label className={PREMIER_LABEL_CLASS}>সাল</label>
                      <input
                        type="text"
                        value={examFormYear}
                        onChange={(e) => setExamFormYear(e.target.value)}
                        placeholder="যেমন: 2026"
                        className={`${PREMIER_INPUT_CLASS} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className={PREMIER_LABEL_CLASS}>পূর্ণমান (নম্বর)</label>
                      <input
                        type="text"
                        value={examFormFullMarks}
                        onChange={(e) => setExamFormFullMarks(e.target.value)}
                        placeholder="যেমন: ২০০"
                        className={`${PREMIER_INPUT_CLASS} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className={PREMIER_LABEL_CLASS}>সময় (মিনিট)</label>
                      <input
                        type="text"
                        value={examFormDuration}
                        onChange={(e) => setExamFormDuration(e.target.value)}
                        placeholder="যেমন: ১২০"
                        className={`${PREMIER_INPUT_CLASS} tabular-nums`}
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className={PREMIER_LABEL_CLASS}>
                    {examFormModal.mode === 'subject' ? 'সংক্ষিপ্ত বিবরণ / টপিক নোট' : 'অতিরিক্ত নোট / বিবরণ (ঐচ্ছিক)'}
                  </label>
                  <input
                    type="text"
                    value={examFormNote}
                    onChange={(e) => setExamFormNote(e.target.value)}
                    placeholder={examFormModal.mode === 'subject' ? 'টপিক বা সিলেবাস পরিচিতি...' : 'যেমন: পূর্ণাঙ্গ বিসিএস প্রিলি সমাধান'}
                    className={PREMIER_INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-[#0E1629] border border-slate-200/70 dark:border-[#212D46] space-y-2.5">
                <label className="flex items-center justify-between gap-3 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
                  <span className="flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-amber-500" />
                    <span>শুরুতে লক হিসেবে রাখুন</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={examFormLocked}
                    onChange={(e) => setExamFormLocked(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 accent-emerald-600"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
                  <span>পাবলিশড রাখুন (সবার জন্য দৃশ্যমান)</span>
                  <input
                    type="checkbox"
                    checked={examFormPublished}
                    onChange={(e) => setExamFormPublished(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 accent-emerald-600"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={savingExamForm}
                className="w-full min-h-[44px] py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-extrabold shadow-md shadow-emerald-600/20 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{savingExamForm ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}</span>
              </button>
            </form>
          </div>
        </AdaptiveModalPortal>
      )}

      {/* ADMIN CUSTOM MODEL TEST CARD #1 CONFIGURATION MODAL */}
      {isAdmin && (
        <AdaptiveModalPortal
          isOpen={customConfigModalOpen}
          onClose={() => setCustomConfigModalOpen(false)}
          baseZIndex={85}
          bottomSheetOnMobile
        >
          <div className="bg-white dark:bg-[#131C31] w-full max-w-md max-h-full rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-[#27354F] shadow-2xl flex flex-col min-h-0 overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100 dark:border-[#212D46] bg-gradient-to-r from-blue-50/90 via-indigo-50/50 to-white dark:from-[#0F1E3A] dark:via-[#121D36] dark:to-[#131C31] shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs shrink-0">
                  <SlidersHorizontal className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    কাস্টম মডেল টেস্ট এডিট
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    ১ম কার্ডের শিরোনাম, প্রশ্ন সংখ্যা, সময় ও তারিখ নির্ধারণ করুন
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCustomConfigModalOpen(false)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1E2B45] text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                বাতিল
              </button>
            </div>

            <form onSubmit={handleSaveCustomModelTestConfig} className="p-4 sm:p-5 space-y-3.5 overflow-y-auto overscroll-contain touch-pan-y flex-1 min-h-0">
              <div>
                <label className={PREMIER_LABEL_CLASS}>কার্ডের শিরোনাম *</label>
                <input
                  type="text"
                  required
                  value={customTitleBn}
                  onChange={(e) => setCustomTitleBn(e.target.value)}
                  placeholder="যেমন: কাস্টম মডেল টেস্ট"
                  className={PREMIER_INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={PREMIER_LABEL_CLASS}>প্রশ্ন সংখ্যা / পূর্ণমান</label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={noOfQuestion}
                    onChange={(e) => setNoOfQuestion(e.target.value)}
                    className={`${PREMIER_INPUT_CLASS} tabular-nums`}
                  />
                </div>
                <div>
                  <label className={PREMIER_LABEL_CLASS}>সময় (মিনিট)</label>
                  <input
                    type="number"
                    min={5}
                    placeholder={String(Math.round(parsedNoOfQ * 0.6))}
                    value={customDurationOverride}
                    onChange={(e) => setCustomDurationOverride(e.target.value)}
                    className={`${PREMIER_INPUT_CLASS} tabular-nums`}
                  />
                </div>
                <div>
                  <label className={PREMIER_LABEL_CLASS}>নেগেটিভ মার্কিং</label>
                  <input
                    type="number"
                    step="0.05"
                    min={0}
                    max={2}
                    value={negMarking}
                    onChange={(e) => setNegMarking(e.target.value)}
                    className={`${PREMIER_INPUT_CLASS} tabular-nums`}
                  />
                </div>
                <div>
                  <label className={PREMIER_LABEL_CLASS}>তারিখ (ঐচ্ছিক)</label>
                  <CalendarDatePicker
                    value={customDateOverride}
                    onChange={setCustomDateOverride}
                    outputFormat="DD/MM/YYYY"
                    placeholder={formatTodayDashDate()}
                    className={PREMIER_INPUT_CLASS}
                    ariaLabel="কাস্টম মডেল টেস্ট তারিখ"
                  />
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50/70 dark:bg-[#0E1629] border border-slate-200/70 dark:border-[#212D46] text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
                <span>শিক্ষার্থীদের জন্য লক হিসেবে রাখুন</span>
                <input
                  type="checkbox"
                  checked={customIsLocked}
                  onChange={(e) => setCustomIsLocked(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 accent-blue-600"
                />
              </label>

              <button
                type="submit"
                className="w-full min-h-[44px] py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-extrabold shadow-md shadow-blue-600/20 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>সংরক্ষণ করুন</span>
              </button>
            </form>
          </div>
        </AdaptiveModalPortal>
      )}

      {/* ADMIN ADD NEW SUBJECT MODAL */}
      {isAdmin && (
        <AdaptiveModalPortal
          isOpen={showAddSubjectModal}
          onClose={() => setShowAddSubjectModal(false)}
          baseZIndex={80}
          bottomSheetOnMobile
        >
          <div className="bg-white dark:bg-[#131C31] w-full max-w-md max-h-full rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-[#27354F] shadow-2xl flex flex-col min-h-0 overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100 dark:border-[#212D46] bg-gradient-to-r from-blue-50/80 to-white dark:from-[#0F1E3A] dark:to-[#131C31] shrink-0">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-blue-600" />
                <span>নতুন বিসিএস বিষয় যোগ করুন</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowAddSubjectModal(false)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1E2B45] text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                বাতিল
              </button>
            </div>

            <form onSubmit={handleCreateSubject} className="p-4 sm:p-5 space-y-3.5 overflow-y-auto overscroll-contain touch-pan-y flex-1 min-h-0">
              <div>
                <label className={PREMIER_LABEL_CLASS}>বিষয়ের নাম *</label>
                <input
                  type="text"
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  placeholder="যেমন: ইংরেজি গ্রামার স্পেশাল"
                  className={PREMIER_INPUT_CLASS}
                  required
                />
              </div>
              <div>
                <label className={PREMIER_LABEL_CLASS}>সংক্ষিপ্ত বিবরণ</label>
                <input
                  type="text"
                  value={newSubjectSub}
                  onChange={(e) => setNewSubjectSub(e.target.value)}
                  placeholder="টপিক বা সিলেবাস পরিচিতি..."
                  className={PREMIER_INPUT_CLASS}
                />
              </div>
              <label className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50/70 dark:bg-[#0E1629] border border-slate-200/70 dark:border-[#212D46] text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
                <span>শুরুতে লক হিসেবে রাখুন</span>
                <input
                  type="checkbox"
                  checked={newSubjectLocked}
                  onChange={(e) => setNewSubjectLocked(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 accent-blue-600"
                />
              </label>
              <button
                type="submit"
                disabled={savingSubject}
                className="w-full min-h-[42px] py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {savingSubject ? 'যোগ হচ্ছে...' : 'বিষয় সংরক্ষণ করুন'}
              </button>
            </form>
          </div>
        </AdaptiveModalPortal>
      )}

      {/* TAB 1/2/3 MODALS: ANSWER SHEET, RESULT + HISTORY, ADMIN MODEL TEST CRUD */}
      <BcsAnswerSheetModal
        isOpen={Boolean(answerSheetTest)}
        onClose={() => setAnswerSheetTest(null)}
        testTitle={answerSheetTest?.titleBn || ''}
        attempts={answerSheetTest ? modelTestAttempts.filter((a) => a.testId === answerSheetTest.id) : []}
        onStartExam={() => {
          const targetId = answerSheetTest?.id;
          if (!targetId) return;
          const card = modelTestCards.find((c) => c.id === targetId);
          if (card) {
            handlePrepareModelTestExam(card);
            return;
          }
          const fmt = universalFormatService.getFormatById(targetId);
          if (fmt) {
            const activeQs = (fmt.questions || []).filter(
              (q) => q && !q.isDeleted && (includeDrafts || (q.status || 'published') === 'published')
            );
            handlePrepareFormatPracticeExam(fmt, activeQs);
          }
        }}
      />

      <BcsResultModal
        isOpen={Boolean(resultModalTest)}
        onClose={() => setResultModalTest(null)}
        testTitle={resultModalTest?.titleBn || ''}
        totalConfiguredQuestions={resultModalTest?.totalQuestions || 0}
        attempts={resultModalTest ? modelTestAttempts.filter((a) => a.testId === resultModalTest.id) : []}
        onOpenAnswerSheet={() => {
          if (resultModalTest) {
            setAnswerSheetTest({ id: resultModalTest.id, titleBn: resultModalTest.titleBn });
          }
        }}
        onRetakeExam={() => {
          const targetId = resultModalTest?.id;
          if (!targetId) return;
          const card = modelTestCards.find((c) => c.id === targetId);
          if (card) {
            handlePrepareModelTestExam(card);
            return;
          }
          const fmt = universalFormatService.getFormatById(targetId);
          if (fmt) {
            const activeQs = (fmt.questions || []).filter(
              (q) => q && !q.isDeleted && (includeDrafts || (q.status || 'published') === 'published')
            );
            handlePrepareFormatPracticeExam(fmt, activeQs);
          }
        }}
      />

      {isAdmin && (
        <BcsAdminModelTestModal
          isOpen={adminModelTestModal.open}
          onClose={() => setAdminModelTestModal({ open: false, editing: null })}
          editingFormat={adminModelTestModal.editing}
          availablePoolQuestions={bcsQuestionPool}
          sourceExamFormats={[...previousExamFormats, ...subjectFormats]}
          onSaved={() => setServiceTick((v) => v + 1)}
          onOpenQuestionEditor={(fmtId) => {
            setSelectedQuestionSet({
              formatId: fmtId,
              serialBn: '•',
              mode: 'previous_exam',
            });
          }}
          onShowToast={showToast}
        />
      )}

      {/* PRE-EXAM INSTRUCTIONS MODAL (Opening & closing does NOT count participation) */}
      {pendingInstructionExam && (
        <PreExamInstructionsModal
          exam={pendingInstructionExam.exam}
          isOpen={Boolean(pendingInstructionExam)}
          onClose={() => setPendingInstructionExam(null)}
          onStartExam={handleConfirmStartExam}
        />
      )}

      {/* FULLSCREEN LIVE EXAM RUNNER ("পরীক্ষা দিন") */}
      {runningExamState && (
        <div className="fixed inset-0 z-[55] bg-slate-100 dark:bg-[#0B1220] overflow-y-auto flex flex-col pt-[var(--hl-safe-top,env(safe-area-inset-top,0px))] pb-[var(--hl-safe-bottom,env(safe-area-inset-bottom,0px))]">
          <MCQExamScreen
            exam={runningExamState.exam}
            onSubmitExam={handleSubmitBcsExam}
            onCancelExam={() => {
              examService.clearActiveSession(runningExamState.exam.id);
              setRunningExamState(null);
            }}
          />
        </div>
      )}

      {/* FULLSCREEN EXAM RESULT SCREEN */}
      {completedResultState && (
        <div className="fixed inset-0 z-[55] bg-slate-50 dark:bg-[#0B1220] overflow-y-auto flex flex-col pt-[var(--hl-safe-top,env(safe-area-inset-top,0px))] pb-[var(--hl-safe-bottom,env(safe-area-inset-bottom,0px))]">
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
        </div>
      )}

      {/* Global Universal Format Editor Modal */}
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
