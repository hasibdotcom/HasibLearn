import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  BookOpen,
  ClipboardList,
  ChevronsRight,
  RotateCw,
  Plus,
  Search,
  Check,
  Crown,
  CheckCircle2,
  Trash2,
  X,
  Save,
  Sparkles,
} from 'lucide-react';
import {
  parseExamSubtitleParts,
  buildExamSubtitleBn,
  PREMIER_INPUT_CLASS,
  PREMIER_LABEL_CLASS,
} from '../../utils/examMetaHelpers';
import { Exam, ExamSubmission, ScreenType } from '../../types';
import {
  TargetSubjectPrepKey,
  SubjectPrepIconKey,
  PrepHubConfig,
  SUBJECT_PREP_HUB_CONFIGS,
  resolvePrepHubConfig,
} from '../../data/subjectPrepSeed';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';
import { useAdminEdit } from '../../context/AdminEditContext';
import { universalFormatService } from '../../services/universalFormatService';
import {
  FormatQuestionItem,
  UniversalEditorTab,
  UniversalFormatRecord,
} from '../../types/universalFormat';
import {
  bcsPreliminaryService,
  convertFormatQuestionsToMcq,
  formatTodayDashDate,
  toBengaliDigits,
} from '../../services/bcsPreliminaryService';
import { BcsQuestionSetModal } from '../bcs/BcsQuestionSetModal';
import { UniversalFormatEditorModal } from '../admin/universal/UniversalFormatEditorModal';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { AutoPositionSelect } from '../common/AutoPositionSelect';
import { UniversalModal } from '../common/UniversalModal';
import { PreExamInstructionsModal } from './PreExamInstructionsModal';
import { MCQExamScreen } from './MCQExamScreen';
import { QuizResultScreen } from './QuizResultScreen';
import { examService } from '../../services/examService';
import { navigationService } from '../../services/navigationService';
import { liveUpdateService } from '../../services/liveUpdateService';
import {
  SubjectExamProgressCard,
  SubjectYearChapterRowCard,
} from '../subject/SubjectPrepCards';

interface SubjectPreparationScreenProps {
  hubConfig?: PrepHubConfig;
  subjectKey?: TargetSubjectPrepKey;
  onNavigate: (screen: ScreenType) => void;
  onBack?: () => void;
}

type SubjectTab = 'exam' | 'year';

const ICON_OPTIONS: { value: SubjectPrepIconKey; label: string }[] = [
  { value: 'bcs', label: 'বিসিএস প্রিলিমিনারি আইকন' },
  { value: 'teacher', label: 'শিক্ষক নিয়োগ আইকন' },
  { value: 'bank', label: 'ব্যাংক জবস আইকন' },
  { value: 'ministry', label: 'মন্ত্রণালয় আইকন' },
  { value: 'edu_officer', label: 'শিক্ষা অফিসার আইকন' },
  { value: 'judicial', label: 'জুডিসিয়াল সার্ভিস আইকন' },
  { value: 'admission', label: 'ভর্তি পরীক্ষা আইকন' },
  { value: 'books', label: 'অধ্যায় / টপিক আইকন' },
];

export const SubjectPreparationScreen: React.FC<SubjectPreparationScreenProps> = ({
  hubConfig,
  subjectKey,
  onNavigate,
  onBack,
}) => {
  const effectiveConfig = useMemo<PrepHubConfig>(() => {
    if (hubConfig) return hubConfig;
    if (subjectKey) {
      return (
        resolvePrepHubConfig('subject_prep', subjectKey) || SUBJECT_PREP_HUB_CONFIGS[0]
      );
    }
    return SUBJECT_PREP_HUB_CONFIGS[0];
  }, [hubConfig, subjectKey]);

  const { isEditModeActive } = useEditablePage(
    {
      pageKey: `prep_hub_${effectiveConfig.key}`,
      pageTitleBn: effectiveConfig.titleBn,
      pageType: 'category_hub',
      categoryId: effectiveConfig.key,
    },
    {
      pageTitleBn: effectiveConfig.titleBn,
      pageType: 'category_hub',
    }
  );

  const { isAdmin } = useAdminEdit();
  const [, setServiceTick] = useState(0);

  const [activeTab, setActiveTab] = useState<SubjectTab>('exam');
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Per-student reading progress synced with backend + localStorage
  const [readProgressByFormat, setReadProgressByFormat] = useState<Record<string, string[]>>(() =>
    bcsPreliminaryService.getCachedReadingProgress()
  );

  // Selected card -> opens continuous vertical Question Viewer / Practice Modal
  const [selectedQuestionSet, setSelectedQuestionSet] = useState<{
    formatId: string;
    serialBn: string;
  } | null>(null);

  // Locked notice modal for students
  const [lockedNoticeItem, setLockedNoticeItem] = useState<UniversalFormatRecord | null>(null);

  // Admin Universal Format Editor Modal (for bulk editing/questions)
  const [editorModalFormatId, setEditorModalFormatId] = useState<string | null>(null);
  const [editorModalTab, setEditorModalTab] = useState<UniversalEditorTab>('questions');
  const [isEditorModalOpen, setIsEditorModalOpen] = useState(false);

  // Admin Add/Edit Card Modal (for Exam or Year/Chapter item — separated structured inputs)
  const [itemModal, setItemModal] = useState<{
    open: boolean;
    subType: SubjectTab;
    editing: UniversalFormatRecord | null;
  }>({ open: false, subType: 'exam', editing: null });
  const [itemTitleInput, setItemTitleInput] = useState('');
  const [itemDateInput, setItemDateInput] = useState('');
  const [itemYearInput, setItemYearInput] = useState('');
  const [itemMarksInput, setItemMarksInput] = useState('');
  const [itemDurationInput, setItemDurationInput] = useState('');
  const [itemNoteInput, setItemNoteInput] = useState('');
  const [itemIconInput, setItemIconInput] = useState<SubjectPrepIconKey>('bcs');
  const [itemLockedInput, setItemLockedInput] = useState(false);
  const [itemPublishedInput, setItemPublishedInput] = useState(true);
  const [savingItem, setSavingItem] = useState(false);

  // Admin Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState<UniversalFormatRecord | null>(null);
  const [deletingRecord, setDeletingRecord] = useState(false);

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

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadProgress = async () => {
    const progress = await bcsPreliminaryService.fetchReadingProgress();
    setReadProgressByFormat(progress);
  };

  useEffect(() => {
    const uiKey = `subject_prep:${effectiveConfig.key}`;
    if (navigationService.isRestoringBack()) {
      const saved = navigationService.getScreenUiState<{ activeTab?: SubjectTab; searchQuery?: string }>(uiKey);
      if (saved) {
        if (saved.activeTab) setActiveTab(saved.activeTab);
        if (typeof saved.searchQuery === 'string') setSearchQuery(saved.searchQuery);
      }
    } else {
      setActiveTab('exam');
      setSearchQuery('');
      navigationService.clearScreenUiState(uiKey);
    }
    setSelectedQuestionSet(null);
    setLockedNoticeItem(null);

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
  }, [effectiveConfig.key]);

  useEffect(() => {
    navigationService.setScreenUiState(`subject_prep:${effectiveConfig.key}`, {
      activeTab,
      searchQuery,
    });
  }, [effectiveConfig.key, activeTab, searchQuery]);

  // Hardware/Android Back button support inside modals & quiz runner
  useEffect(() => {
    if (!runningExamState && !completedResultState && !selectedQuestionSet && !lockedNoticeItem) {
      return;
    }
    const unregister = navigationService.registerBackHandler(() => {
      if (completedResultState) {
        setCompletedResultState(null);
        return true;
      }
      if (runningExamState) {
        return false;
      }
      if (selectedQuestionSet) {
        setSelectedQuestionSet(null);
        return true;
      }
      if (lockedNoticeItem) {
        setLockedNoticeItem(null);
        return true;
      }
      return false;
    });
    return () => unregister();
  }, [runningExamState, completedResultState, selectedQuestionSet, lockedNoticeItem]);

  const handleBack = () => {
    if (completedResultState) {
      setCompletedResultState(null);
      return;
    }
    if (selectedQuestionSet) {
      setSelectedQuestionSet(null);
      return;
    }
    if (lockedNoticeItem) {
      setLockedNoticeItem(null);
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
  const allCategoryFormats = universalFormatService.getAllFormats(
    includeDrafts,
    effectiveConfig.categoryGroup
  );

  const belongsToHub = (fmt: UniversalFormatRecord, subType: SubjectTab): boolean => {
    if (!fmt || !fmt.id.startsWith(effectiveConfig.prefix)) return false;
    if (!effectiveConfig.hasTabs) {
      return subType === 'exam';
    }
    const metaSub = fmt.metadata?.subType;
    if (metaSub === 'exam' || metaSub === 'year') {
      return metaSub === subType;
    }
    return subType === 'exam' ? fmt.id.includes('_exam_') : fmt.id.includes('_year_');
  };

  const examFormats = useMemo(() => {
    return allCategoryFormats
      .filter((f) => belongsToHub(f, 'exam'))
      .sort((a, b) => (a.order || 999) - (b.order || 999));
  }, [allCategoryFormats, effectiveConfig.prefix, effectiveConfig.hasTabs]);

  const yearFormats = useMemo(() => {
    const extractLatestNumber = (text: string): number => {
      const ascii = String(text || '').replace(/[০-৯]/g, (d) =>
        String('০১২৩৪৫৬৭৮৯'.indexOf(d))
      );
      const matches = ascii.match(/\d{2,4}/g);
      if (!matches || matches.length === 0) return 0;
      return Math.max(...matches.map((n) => parseInt(n, 10) || 0));
    };

    return allCategoryFormats
      .filter((f) => belongsToHub(f, 'year'))
      .sort((a, b) => {
        if (effectiveConfig.mode === 'chapter_prep') {
          const numA = extractLatestNumber(`${a.titleBn} ${a.subtitleBn || ''}`);
          const numB = extractLatestNumber(`${b.titleBn} ${b.subtitleBn || ''}`);
          const timeA = Date.parse(a.updatedAt || a.createdAt || '') || 0;
          const timeB = Date.parse(b.updatedAt || b.createdAt || '') || 0;
          if (numB !== numA) return numB - numA;
          if (timeB !== timeA) return timeB - timeA;
        }
        return (a.order || 999) - (b.order || 999);
      });
  }, [allCategoryFormats, effectiveConfig.prefix, effectiveConfig.hasTabs, effectiveConfig.mode]);

  const filteredExams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return examFormats;
    return examFormats.filter(
      (f) => f.titleBn.toLowerCase().includes(q) || (f.subtitleBn || '').toLowerCase().includes(q)
    );
  }, [examFormats, searchQuery]);

  const filteredYears = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return yearFormats;
    return yearFormats.filter(
      (f) => f.titleBn.toLowerCase().includes(q) || (f.subtitleBn || '').toLowerCase().includes(q)
    );
  }, [yearFormats, searchQuery]);

  const getEffectiveQuestionCount = (fmt: UniversalFormatRecord): { activeQs: FormatQuestionItem[]; totalQ: number } => {
    const activeQs = (fmt.questions || []).filter(
      (q) => q && !q.isDeleted && (includeDrafts || (q.status || 'published') === 'published')
    );
    const lockedCountMeta = Number(fmt.metadata?.lockedQuestionCount);
    const totalQ =
      activeQs.length > 0
        ? activeQs.length
        : !isAdmin && (fmt.accessLevel === 'locked' || fmt.accessLevel === 'premium') && Number.isFinite(lockedCountMeta)
          ? lockedCountMeta
          : 0;
    return { activeQs, totalQ };
  };

  // Reading progress toggle
  const handleToggleQuestionRead = async (formatId: string, questionId: string, nextRead: boolean) => {
    const updated = await bcsPreliminaryService.toggleQuestionRead(formatId, questionId, nextRead);
    setReadProgressByFormat(updated);
  };

  // Start practice exam from inside BcsQuestionSetModal
  const handlePrepareFormatPracticeExam = (fmt: UniversalFormatRecord, qs: FormatQuestionItem[]) => {
    const mcqList = convertFormatQuestionsToMcq(qs, fmt.titleBn);
    if (mcqList.length === 0) {
      showToast('এই সেটে কোনো প্রশ্ন পাওয়া যায়নি');
      return;
    }
    const examObj = bcsPreliminaryService.buildExamPayload({
      id: fmt.id,
      titleBn: `${effectiveConfig.titleBn} • ${fmt.titleBn}`,
      durationMinutes: Math.max(5, Math.round(mcqList.length * 1)),
      negativeMarking: 0.25,
      questions: mcqList,
      marksPerQuestion: 1,
      subjectNameBn: effectiveConfig.titleBn,
      descriptionBn: fmt.descriptionBn || `${fmt.titleBn} — বিষয়ভিত্তিক অনুশীলন পরীক্ষা`,
      examDate: formatTodayDashDate(),
    });
    setSelectedQuestionSet(null);
    setPendingInstructionExam({
      testId: fmt.id,
      exam: examObj,
      examDate: formatTodayDashDate(),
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

  // Admin CRUD handlers
  const handleToggleLock = async (fmt: UniversalFormatRecord) => {
    if (!isAdmin) return;
    const nextAccess = fmt.accessLevel === 'locked' || fmt.accessLevel === 'premium' ? 'free' : 'premium';
    await universalFormatService.updateFormat(fmt.id, { accessLevel: nextAccess });
    showToast(nextAccess === 'premium' ? 'আইটেমটি প্রিমিয়াম করা হয়েছে' : 'আইটেমটি ফ্রি করা হয়েছে');
  };

  const handleTogglePublish = async (fmt: UniversalFormatRecord) => {
    if (!isAdmin) return;
    const nextStatus = fmt.status === 'published' ? 'draft' : 'published';
    await universalFormatService.updateFormat(fmt.id, { status: nextStatus });
    showToast(nextStatus === 'published' ? 'সবার জন্য পাবলিশ করা হয়েছে' : 'ড্রাফট হিসেবে রাখা হয়েছে');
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

  const useExamCardUI = effectiveConfig.mode === 'subject_prep';

  const openItemModal = (subType: SubjectTab, editing: UniversalFormatRecord | null) => {
    if (!isAdmin) return;
    const parts = parseExamSubtitleParts(editing?.subtitleBn, editing?.metadata);
    setItemTitleInput(editing?.titleBn || '');
    setItemDateInput(parts.examDate);
    setItemYearInput(parts.year);
    setItemMarksInput(parts.fullMarks);
    setItemDurationInput(parts.durationMinutes);
    setItemNoteInput(parts.noteBn || (editing ? '' : effectiveConfig.titleBn));
    const defaultIcon: SubjectPrepIconKey =
      useExamCardUI && subType === 'exam' ? 'bcs' : 'books';
    setItemIconInput((editing?.metadata?.iconKey as SubjectPrepIconKey) || defaultIcon);
    setItemLockedInput(
      editing ? editing.accessLevel === 'locked' || editing.accessLevel === 'premium' : false
    );
    setItemPublishedInput(editing ? editing.status === 'published' : true);
    setItemModal({ open: true, subType, editing });
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !itemTitleInput.trim()) return;
    setSavingItem(true);
    try {
      const subType = effectiveConfig.hasTabs ? itemModal.subType : 'exam';
      const isExamCard = useExamCardUI && subType === 'exam';
      const builtSubtitle =
        buildExamSubtitleBn({
          examDate: itemDateInput,
          year: itemYearInput,
          fullMarks: itemMarksInput,
          durationMinutes: itemDurationInput,
          noteBn: itemNoteInput,
        }) || effectiveConfig.titleBn;

      const metaPatch = {
        subjectKey: effectiveConfig.key,
        subjectTitleBn: effectiveConfig.titleBn,
        subType,
        tabType: subType === 'exam' ? 'left' : 'right',
        iconKey: isExamCard ? itemIconInput : (itemModal.editing?.metadata?.iconKey || 'books'),
        examDate: itemDateInput.trim(),
        examYear: itemYearInput.trim(),
        fullMarks: itemMarksInput.trim(),
        durationMinutes: itemDurationInput.trim(),
        noteBn: itemNoteInput.trim(),
      };

      if (itemModal.editing) {
        await universalFormatService.updateFormat(itemModal.editing.id, {
          titleBn: itemTitleInput.trim(),
          titleEn: itemTitleInput.trim(),
          subtitleBn: builtSubtitle,
          subtitleEn: itemDateInput.trim() || builtSubtitle,
          accessLevel: itemLockedInput ? 'premium' : 'free',
          status: itemPublishedInput ? 'published' : 'draft',
          metadata: {
            ...(itemModal.editing.metadata || {}),
            ...metaPatch,
          },
        });
        showToast('সফলভাবে আপডেট করা হয়েছে');
      } else {
        const list = subType === 'exam' ? examFormats : yearFormats;
        const maxOrder = list.reduce(
          (m, item) => Math.max(m, item.order || 0),
          subType === 'exam' ? 1000 : 1500
        );
        const newId = `${effectiveConfig.prefix}${subType}_${Date.now()}`;
        await universalFormatService.createFormat({
          id: newId,
          key: newId,
          categoryGroup: effectiveConfig.categoryGroup,
          titleBn: itemTitleInput.trim(),
          titleEn: itemTitleInput.trim(),
          subtitleBn: builtSubtitle,
          subtitleEn: itemDateInput.trim() || builtSubtitle,
          iconName: isExamCard ? 'Award' : 'BookOpen',
          themeColor:
            effectiveConfig.mode === 'recent_affairs'
              ? 'from-amber-500 to-orange-600'
              : 'from-emerald-600 to-teal-700',
          order: maxOrder + 1,
          accessLevel: itemLockedInput ? 'premium' : 'free',
          status: itemPublishedInput ? 'published' : 'draft',
          leftTabTitleBn: effectiveConfig.leftTabTitleBn,
          rightTabTitleBn: effectiveConfig.rightTabTitleBn,
          metadata: {
            ...metaPatch,
            entryKind: !effectiveConfig.hasTabs
              ? 'topic'
              : isExamCard
                ? 'exam'
                : 'chapter',
          },
        });
        showToast(
          !effectiveConfig.hasTabs
            ? 'নতুন টপিক সফলভাবে যোগ করা হয়েছে'
            : isExamCard
              ? 'নতুন পরীক্ষা সফলভাবে যোগ করা হয়েছে'
              : subType === 'exam'
                ? 'নতুন অধ্যায় সফলভাবে যোগ করা হয়েছে'
                : 'নতুন আপডেট প্রশ্ন সেট যোগ করা হয়েছে'
        );
      }
      setItemModal({ open: false, subType: 'exam', editing: null });
    } catch (err: any) {
      showToast(err?.message || 'সংরক্ষণ ব্যর্থ হয়েছে');
    } finally {
      setSavingItem(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!isAdmin || !deleteTarget) return;
    setDeletingRecord(true);
    try {
      const ok = await universalFormatService.deleteFormat(deleteTarget.id, true);
      if (ok) {
        showToast(`“${deleteTarget.titleBn}” মুছে ফেলা হয়েছে`);
        setServiceTick((v) => v + 1);
      } else {
        showToast('মুছে ফেলতে ব্যর্থ হয়েছে');
      }
      setDeleteTarget(null);
    } finally {
      setDeletingRecord(false);
    }
  };

  const activeModalFormat = selectedQuestionSet
    ? universalFormatService.getFormatById(selectedQuestionSet.formatId) || null
    : null;

  const availableMoveTargets = useMemo(() => {
    if (!activeModalFormat) return [];
    const subType: SubjectTab = belongsToHub(activeModalFormat, 'year') ? 'year' : 'exam';
    const siblings = subType === 'exam' ? examFormats : yearFormats;
    return siblings
      .filter((s) => s.id !== activeModalFormat.id)
      .map((s) => ({ id: s.id, titleBn: s.titleBn }));
  }, [activeModalFormat, examFormats, yearFormats]);

  return (
    <div className="flex-1 bg-[#F6FBF8] dark:bg-[#0B1120] min-h-screen pb-24 font-hind text-slate-800 dark:text-slate-100 transition-colors">
      {/* ========================================================
          PAGE HEADER (Curved Soft-Green HasibLearn Header)
         ======================================================== */}
      <EditableElement
        elementKey={`prep_hub_${effectiveConfig.key}_header`}
        titleBn={`${effectiveConfig.titleBn} হেডার`}
        type="header"
        disableDirectClick
        initialData={{
          titleBn: effectiveConfig.titleBn,
          subtitleBn: effectiveConfig.breadcrumbParentBn,
        }}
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
                  <BookOpen className="w-3.5 h-3.5" />
                </div>
                <h1 className="text-xs sm:text-sm font-black text-[#14452F] dark:text-emerald-50 truncate">
                  Hasib Learn • {effectiveConfig.titleBn}
                </h1>
              </div>
              <span className="text-[10px] font-extrabold text-emerald-800 dark:text-emerald-300 bg-white/80 dark:bg-emerald-900/50 px-2 py-0.5 rounded-lg shrink-0 tabular-nums">
                {!effectiveConfig.hasTabs
                  ? `${toBengaliDigits(examFormats.length)} টপিক`
                  : activeTab === 'exam'
                    ? effectiveConfig.mode === 'subject_prep'
                      ? `${toBengaliDigits(examFormats.length)} পরীক্ষা`
                      : `${toBengaliDigits(examFormats.length)} অধ্যায়`
                    : effectiveConfig.mode === 'subject_prep'
                      ? `${toBengaliDigits(yearFormats.length)} অধ্যায়`
                      : `${toBengaliDigits(yearFormats.length)} আপডেট`}
              </span>
            </div>

            <FormatAdminManageButton
              formatKeyOrId={effectiveConfig.key}
              formatTitle={effectiveConfig.titleBn}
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
              হোম
            </button>
            <ChevronsRight className="w-3 h-3 text-emerald-600/70" />
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="hover:text-emerald-950 dark:hover:text-white transition-colors cursor-pointer"
            >
              {effectiveConfig.breadcrumbParentBn}
            </button>
            <ChevronsRight className="w-3 h-3 text-emerald-600/70" />
            <span className="font-bold text-emerald-950 dark:text-emerald-100 truncate">
              {effectiveConfig.titleBn}
            </span>
          </div>
        </div>
      </header>
      </EditableElement>

      {/* Main Content Container */}
      <div className="max-w-2xl mx-auto px-3 sm:px-4 py-3.5 space-y-3">
        {/* ========================================================
            2-TAB BAR (Subject Prep: পরীক্ষা ভিত্তিক | অধ্যায় ভিত্তিক
                       Chapter Prep: অধ্যায় ভিত্তিক | আপডেট প্রশ্ন)
           ======================================================== */}
        {effectiveConfig.hasTabs && (
          <EditableElement
            elementKey={`prep_hub_${effectiveConfig.key}_tabs`}
            titleBn={`${effectiveConfig.titleBn} ট্যাব বার`}
            type="structure"
            disableDirectClick
          >
          <div className="bg-white dark:bg-[#131C31] p-1 rounded-2xl grid grid-cols-2 gap-1.5 border border-emerald-100 dark:border-[#27354F] shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveTab('exam')}
              className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-bold text-center flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap truncate ${
                activeTab === 'exam'
                  ? 'bg-gradient-to-r from-[#16A34A] to-[#059669] text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-emerald-50/70 dark:hover:bg-slate-800/60'
              }`}
            >
              {effectiveConfig.mode === 'subject_prep' ? (
                <ClipboardList className="w-4 h-4 shrink-0" />
              ) : (
                <BookOpen className="w-4 h-4 shrink-0" />
              )}
              <span className="truncate">{effectiveConfig.leftTabTitleBn}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('year')}
              className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-bold text-center flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap truncate ${
                activeTab === 'year'
                  ? 'bg-gradient-to-r from-[#16A34A] to-[#059669] text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-emerald-50/70 dark:hover:bg-slate-800/60'
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span className="truncate">{effectiveConfig.rightTabTitleBn}</span>
            </button>
          </div>
          </EditableElement>
        )}

        {/* Search + Admin Create Action */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                !effectiveConfig.hasTabs
                  ? 'টপিকের নাম খুঁজুন...'
                  : activeTab === 'exam' && effectiveConfig.mode === 'subject_prep'
                    ? 'পরীক্ষার নাম খুঁজুন (যেমন: বিসিএস, ব্যাংক)...'
                    : activeTab === 'year' && effectiveConfig.mode === 'chapter_prep'
                      ? 'আপডেট প্রশ্নের নাম খুঁজুন...'
                      : 'অধ্যায়ের নাম খুঁজুন...'
              }
              className="w-full pl-9 pr-8 py-2.5 rounded-xl bg-white dark:bg-[#131C31] border border-emerald-100 dark:border-[#27354F] text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 outline-none focus:border-emerald-500 shadow-2xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="খোঁজা মুছুন"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => openItemModal(effectiveConfig.hasTabs ? activeTab : 'exam', null)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all active:scale-95 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>
                {!effectiveConfig.hasTabs
                  ? 'নতুন টপিক যোগ'
                  : activeTab === 'exam' && effectiveConfig.mode === 'subject_prep'
                    ? 'নতুন পরীক্ষা যোগ'
                    : activeTab === 'year' && effectiveConfig.mode === 'chapter_prep'
                      ? 'নতুন আপডেট প্রশ্ন যোগ'
                      : 'নতুন অধ্যায় যোগ'}
              </span>
            </button>
          )}
        </div>

        {/* ========================================================
            TAB 1 (Left Tab OR Single List for স্পেশাল ফিচার)
           ======================================================== */}
        {(!effectiveConfig.hasTabs || activeTab === 'exam') && (
          <EditableElement
            elementKey={`prep_hub_${effectiveConfig.key}_tab1_list`}
            titleBn={`${effectiveConfig.leftTabTitleBn || effectiveConfig.titleBn} তালিকা`}
            type="card"
            disableDirectClick
          >
          <div className="space-y-2.5 animate-in fade-in duration-150">
            {filteredExams.map((fmt, index) => {
              const serialBn = toBengaliDigits(index + 1);
              const { activeQs, totalQ } = getEffectiveQuestionCount(fmt);
              const readIds = readProgressByFormat[fmt.id] || [];
              const readCount = activeQs.filter((q) => readIds.includes(q.id)).length;
              const isLocked = fmt.accessLevel === 'locked' || fmt.accessLevel === 'premium';

              if (useExamCardUI) {
                return (
                  <SubjectExamProgressCard
                    key={fmt.id}
                    title={fmt.titleBn}
                    iconKey={fmt.metadata?.iconKey || 'bcs'}
                    totalQuestions={totalQ}
                    readCount={readCount}
                    isLocked={isLocked}
                    isDraft={fmt.status === 'draft'}
                    isAdmin={isAdmin}
                    onClick={() => {
                      if (!isAdmin && isLocked) {
                        setLockedNoticeItem(fmt);
                        return;
                      }
                      setSelectedQuestionSet({ formatId: fmt.id, serialBn });
                    }}
                    onToggleLock={() => handleToggleLock(fmt)}
                    onTogglePublish={() => handleTogglePublish(fmt)}
                    onEdit={() => openItemModal('exam', fmt)}
                    onDelete={() => setDeleteTarget(fmt)}
                    onMoveUp={
                      !searchQuery.trim()
                        ? () => handleMoveOrder(examFormats, index, -1)
                        : undefined
                    }
                    onMoveDown={
                      !searchQuery.trim()
                        ? () => handleMoveOrder(examFormats, index, 1)
                        : undefined
                    }
                    canMoveUp={index > 0}
                    canMoveDown={index < examFormats.length - 1}
                  />
                );
              }

              return (
                <SubjectYearChapterRowCard
                  key={fmt.id}
                  title={fmt.titleBn}
                  iconKey={fmt.metadata?.iconKey}
                  subtitleBn={effectiveConfig.mode === 'recent_affairs' ? fmt.subtitleBn : undefined}
                  hasStudyNotes={
                    Array.isArray(fmt.metadata?.studyNotesBn) && fmt.metadata.studyNotesBn.length > 0
                  }
                  totalQuestions={totalQ}
                  readCount={readCount}
                  isLocked={isLocked}
                  isDraft={fmt.status === 'draft'}
                  isAdmin={isAdmin}
                  onClick={() => {
                    if (!isAdmin && isLocked) {
                      setLockedNoticeItem(fmt);
                      return;
                    }
                    setSelectedQuestionSet({ formatId: fmt.id, serialBn });
                  }}
                  onToggleLock={() => handleToggleLock(fmt)}
                  onTogglePublish={() => handleTogglePublish(fmt)}
                  onEdit={() => openItemModal('exam', fmt)}
                  onDelete={() => setDeleteTarget(fmt)}
                  onMoveUp={
                    !searchQuery.trim()
                      ? () => handleMoveOrder(examFormats, index, -1)
                      : undefined
                  }
                  onMoveDown={
                    !searchQuery.trim()
                      ? () => handleMoveOrder(examFormats, index, 1)
                      : undefined
                  }
                  canMoveUp={index > 0}
                  canMoveDown={index < examFormats.length - 1}
                />
              );
            })}

            {filteredExams.length === 0 && (
              <div className="bg-white dark:bg-[#131C31] rounded-2xl p-6 border border-emerald-100 dark:border-[#27354F] text-center space-y-2">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {!effectiveConfig.hasTabs
                    ? 'শিগগিরই এই বিভাগে নতুন টপিক ও প্রশ্ন যুক্ত হচ্ছে!'
                    : effectiveConfig.mode === 'subject_prep'
                      ? 'শিগগিরই এই বিষয়ে নতুন পরীক্ষা ও প্রশ্ন যুক্ত হচ্ছে!'
                      : 'শিগগিরই এই বিষয়ে নতুন অধ্যায় ও প্রশ্ন যুক্ত হচ্ছে!'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                  আমাদের অভিজ্ঞ শিক্ষকমণ্ডলী নিয়মিত নতুন ও আপডেটেড প্রশ্ন প্রস্তুত করছেন। হতাশ হবেন না, খুব শিগগিরই এখানে প্রশ্ন ও অনুশীলন সেট পেয়ে যাবেন!
                </p>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => openItemModal('exam', null)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer mt-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>
                      {!effectiveConfig.hasTabs
                        ? 'নতুন টপিক যোগ করুন'
                        : effectiveConfig.mode === 'subject_prep'
                          ? 'নতুন পরীক্ষা যোগ করুন'
                          : 'নতুন অধ্যায় যোগ করুন'}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
          </EditableElement>
        )}

        {/* ========================================================
            TAB 2 (Right Tab: অধ্যায় ভিত্তিক / আপডেট প্রশ্ন)
           ======================================================== */}
        {effectiveConfig.hasTabs && activeTab === 'year' && (
          <EditableElement
            elementKey={`prep_hub_${effectiveConfig.key}_tab2_list`}
            titleBn={`${effectiveConfig.rightTabTitleBn} তালিকা`}
            type="card"
            disableDirectClick
          >
          <div className="space-y-2.5 animate-in fade-in duration-150">
            {filteredYears.map((fmt, index) => {
              const serialBn = toBengaliDigits(index + 1);
              const { activeQs, totalQ } = getEffectiveQuestionCount(fmt);
              const readIds = readProgressByFormat[fmt.id] || [];
              const readCount = activeQs.filter((q) => readIds.includes(q.id)).length;
              const isLocked = fmt.accessLevel === 'locked' || fmt.accessLevel === 'premium';

              return (
                <SubjectYearChapterRowCard
                  key={fmt.id}
                  title={fmt.titleBn}
                  iconKey={fmt.metadata?.iconKey}
                  totalQuestions={totalQ}
                  readCount={readCount}
                  isLocked={isLocked}
                  isDraft={fmt.status === 'draft'}
                  isAdmin={isAdmin}
                  onClick={() => {
                    if (!isAdmin && isLocked) {
                      setLockedNoticeItem(fmt);
                      return;
                    }
                    setSelectedQuestionSet({ formatId: fmt.id, serialBn });
                  }}
                  onToggleLock={() => handleToggleLock(fmt)}
                  onTogglePublish={() => handleTogglePublish(fmt)}
                  onEdit={() => openItemModal('year', fmt)}
                  onDelete={() => setDeleteTarget(fmt)}
                  onMoveUp={
                    !searchQuery.trim()
                      ? () => handleMoveOrder(yearFormats, index, -1)
                      : undefined
                  }
                  onMoveDown={
                    !searchQuery.trim()
                      ? () => handleMoveOrder(yearFormats, index, 1)
                      : undefined
                  }
                  canMoveUp={index > 0}
                  canMoveDown={index < yearFormats.length - 1}
                />
              );
            })}

            {filteredYears.length === 0 && (
              <div className="bg-white dark:bg-[#131C31] rounded-2xl p-6 border border-emerald-100 dark:border-[#27354F] text-center space-y-2">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {effectiveConfig.mode === 'chapter_prep'
                    ? 'শিগগিরই আপডেট প্রশ্ন সেট যুক্ত হচ্ছে!'
                    : 'শিগগিরই নতুন অধ্যায়ভিত্তিক প্রশ্ন যুক্ত হচ্ছে!'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                  আমাদের একাডেমিক টিম মানসম্মত প্রশ্ন ও সমাধান প্রস্তুত করছেন। হতাশ হবেন না, খুব শিগগিরই এখানে প্রশ্ন যুক্ত করা হবে!
                </p>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => openItemModal('year', null)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer mt-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>
                      {effectiveConfig.mode === 'chapter_prep'
                        ? 'নতুন আপডেট প্রশ্ন যোগ করুন'
                        : 'নতুন অধ্যায় যোগ করুন'}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
          </EditableElement>
        )}
      </div>

      {/* FLOATING REFRESH BUTTON (Bottom-Right) */}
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

      {/* PREMIUM ACCESS NOTICE MODAL (Students) */}
      <UniversalModal
        isOpen={Boolean(lockedNoticeItem)}
        onClose={() => setLockedNoticeItem(null)}
        title={lockedNoticeItem?.titleBn || 'প্রিমিয়াম কনটেন্ট'}
        subtitle={effectiveConfig.titleBn}
        icon={<Crown className="w-4 h-4" />}
        themeColor="amber"
        maxWidth="sm"
        footer={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLockedNoticeItem(null)}
              className="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer"
            >
              বুঝেছি
            </button>
            <button
              type="button"
              onClick={() => {
                setLockedNoticeItem(null);
                onNavigate('premium');
              }}
              className="flex-[1.5] py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 active:scale-[0.98] transition-all text-white text-xs font-black cursor-pointer shadow-sm shadow-amber-500/25 inline-flex items-center justify-center gap-1.5"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>প্রিমিয়াম প্ল্যান দেখুন</span>
            </button>
          </div>
        }
      >
        <div className="p-3 rounded-xl bg-gradient-to-br from-amber-50/90 via-orange-50/50 to-white dark:from-amber-950/35 dark:via-orange-950/20 dark:to-[#131C31] border border-amber-200/80 dark:border-amber-800/60 space-y-2 text-center hl-result-rise">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white mx-auto flex items-center justify-center shadow-md shadow-amber-500/25 hl-crown-float">
            <Crown className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-black text-amber-900 dark:text-amber-200">
              “{lockedNoticeItem?.titleBn}” একটি প্রিমিয়াম অংশ
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
              এই অংশের সকল প্রশ্ন ও অনুশীলন পরীক্ষা আনলক করতে প্রিমিয়াম প্ল্যান অ্যাক্টিভ করুন।
            </p>
          </div>
          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100/80 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
            <Sparkles className="w-3 h-3" />
            <span>সকল প্রিমিয়াম প্রশ্ন, নোট ও মডেল টেস্ট</span>
          </div>
        </div>
      </UniversalModal>

      {/* QUESTION SET VIEWER / PRACTICE / ADMIN CRUD MODAL (Vertical Continuous Layout) */}
      <BcsQuestionSetModal
        isOpen={Boolean(selectedQuestionSet && activeModalFormat)}
        onClose={() => setSelectedQuestionSet(null)}
        format={activeModalFormat}
        serialBn={selectedQuestionSet?.serialBn || '১'}
        mode={useExamCardUI && activeTab === 'exam' ? 'previous_exam' : 'subject'}
        contextLabel={effectiveConfig.titleBn}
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
        availableMoveTargets={availableMoveTargets}
        onFormatDeleted={() => setServiceTick((v) => v + 1)}
        onShowToast={showToast}
      />

      {/* ADMIN ADD/EDIT MODAL (Separated Premier Inputs) */}
      {isAdmin && (
        <AdaptiveModalPortal
          isOpen={itemModal.open}
          onClose={() => setItemModal({ open: false, subType: 'exam', editing: null })}
          baseZIndex={85}
          bottomSheetOnMobile
        >
          <div className="bg-white dark:bg-[#131C31] w-full max-w-lg max-h-full rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-[#27354F] shadow-2xl flex flex-col min-h-0 overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100 dark:border-[#212D46] bg-gradient-to-r from-emerald-50/90 via-teal-50/50 to-white dark:from-[#0E241C] dark:via-[#112136] dark:to-[#131C31] shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs shrink-0">
                  <BookOpen className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    {itemModal.editing
                      ? 'আইটেম সম্পাদনা করুন'
                      : !effectiveConfig.hasTabs
                        ? 'নতুন টপিক যোগ করুন'
                        : useExamCardUI && itemModal.subType === 'exam'
                          ? 'নতুন পরীক্ষা যোগ করুন'
                          : itemModal.subType === 'year' && effectiveConfig.mode === 'chapter_prep'
                            ? 'নতুন আপডেট প্রশ্ন সেট যোগ করুন'
                            : 'নতুন অধ্যায় যোগ করুন'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    শিরোনাম, তারিখ, সাল, পূর্ণমান ও সময় আলাদাভাবে দিন
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setItemModal({ open: false, subType: 'exam', editing: null })}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1E2B45] text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                বাতিল
              </button>
            </div>

            <form
              onSubmit={handleSaveItem}
              className="p-4 sm:p-5 space-y-4 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y"
            >
              <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-[#0E1629] border border-slate-200/70 dark:border-[#212D46] space-y-3">
                <div>
                  <label className={PREMIER_LABEL_CLASS}>
                    {!effectiveConfig.hasTabs
                      ? 'টপিকের নাম *'
                      : useExamCardUI && itemModal.subType === 'exam'
                        ? 'পরীক্ষার নাম *'
                        : itemModal.subType === 'year' && effectiveConfig.mode === 'chapter_prep'
                          ? 'আপডেট প্রশ্ন সেটের নাম *'
                          : 'অধ্যায়ের নাম *'}
                  </label>
                  <input
                    type="text"
                    value={itemTitleInput}
                    onChange={(e) => setItemTitleInput(e.target.value)}
                    placeholder={
                      !effectiveConfig.hasTabs
                        ? 'যেমন: দৈনিক সাম্প্রতিক বিষয়াবলী'
                        : useExamCardUI && itemModal.subType === 'exam'
                          ? 'যেমন: বিসিএস প্রিলিমিনারি'
                          : 'যেমন: অধ্যায় ০১ - মৌলিক ধারণা'
                    }
                    className={PREMIER_INPUT_CLASS}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={PREMIER_LABEL_CLASS}>তারিখ (ঐচ্ছিক)</label>
                    <input
                      type="text"
                      value={itemDateInput}
                      onChange={(e) => setItemDateInput(e.target.value)}
                      placeholder="যেমন: 15-05-2026"
                      className={PREMIER_INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={PREMIER_LABEL_CLASS}>সাল (ঐচ্ছিক)</label>
                    <input
                      type="text"
                      value={itemYearInput}
                      onChange={(e) => setItemYearInput(e.target.value)}
                      placeholder="যেমন: 2026"
                      className={`${PREMIER_INPUT_CLASS} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className={PREMIER_LABEL_CLASS}>পূর্ণমান (ঐচ্ছিক)</label>
                    <input
                      type="text"
                      value={itemMarksInput}
                      onChange={(e) => setItemMarksInput(e.target.value)}
                      placeholder="যেমন: ১০০"
                      className={`${PREMIER_INPUT_CLASS} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className={PREMIER_LABEL_CLASS}>সময় - মিনিট (ঐচ্ছিক)</label>
                    <input
                      type="text"
                      value={itemDurationInput}
                      onChange={(e) => setItemDurationInput(e.target.value)}
                      placeholder="যেমন: ৬০"
                      className={`${PREMIER_INPUT_CLASS} tabular-nums`}
                    />
                  </div>
                </div>

                <div>
                  <label className={PREMIER_LABEL_CLASS}>সংক্ষিপ্ত নোট / বিবরণ (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    value={itemNoteInput}
                    onChange={(e) => setItemNoteInput(e.target.value)}
                    placeholder={effectiveConfig.titleBn}
                    className={PREMIER_INPUT_CLASS}
                  />
                </div>
              </div>

              {useExamCardUI && itemModal.subType === 'exam' && (
                <div>
                  <label className={PREMIER_LABEL_CLASS}>কার্ড আইকন নির্বাচন করুন</label>
                  <AutoPositionSelect
                    value={itemIconInput}
                    onChange={(val) => setItemIconInput(String(val) as SubjectPrepIconKey)}
                    options={ICON_OPTIONS.filter((o) => o.value !== 'books')}
                    className={PREMIER_INPUT_CLASS}
                    ariaLabel="কার্ড আইকন"
                  />
                </div>
              )}

              <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-[#0E1629] border border-slate-200/70 dark:border-[#212D46] space-y-3">
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    অ্যাক্সেস টাইপ (ফ্রি / প্রিমিয়াম)
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setItemLockedInput(false)}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        !itemLockedInput
                          ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                          : 'bg-white dark:bg-[#131C31] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-400'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>ফ্রি (সবার জন্য)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setItemLockedInput(true)}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        itemLockedInput
                          ? 'bg-gradient-to-r from-amber-500 to-orange-500 border-amber-500 text-white shadow-sm shadow-amber-500/20'
                          : 'bg-white dark:bg-[#131C31] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-400'
                      }`}
                    >
                      <Crown className="w-3.5 h-3.5" />
                      <span>প্রিমিয়াম</span>
                    </button>
                  </div>
                </div>

                <label className="flex items-center justify-between gap-3 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer pt-1 border-t border-slate-200/60 dark:border-slate-800">
                  <span>পাবলিশড রাখুন (সবার জন্য দৃশ্যমান)</span>
                  <input
                    type="checkbox"
                    checked={itemPublishedInput}
                    onChange={(e) => setItemPublishedInput(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 accent-emerald-600"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={savingItem}
                className="w-full min-h-[44px] py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-extrabold shadow-md shadow-emerald-600/20 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{savingItem ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}</span>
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
            <strong className="text-slate-900 dark:text-white">“{deleteTarget?.titleBn}”</strong>{' '}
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

      {/* UNIVERSAL FORMAT EDITOR MODAL (ADVANCED ADMIN QUESTION & CONFIG EDITOR) */}
      <UniversalFormatEditorModal
        isOpen={isEditorModalOpen}
        onClose={() => setIsEditorModalOpen(false)}
        formatId={editorModalFormatId}
        initialTab={editorModalTab}
        onSaved={() => {
          setServiceTick((v) => v + 1);
          showToast('সফলভাবে সংরক্ষিত হয়েছে!');
        }}
      />
    </div>
  );
};
