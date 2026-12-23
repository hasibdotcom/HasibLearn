import React, { useState, useMemo, useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  Bookmark,
  Calendar,
  Award,
  Clock,
  Check,
  CheckCircle2,
  Copy,
  Edit2,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Flag,
  Heart,
  Crown,
  Lock,
  LockOpen,
  Play,
  Plus,
  Save,
  Search,
  Settings,
  Share2,
  Sparkles,
  Trash2,
  ArrowUp,
  ArrowDown,
  ArrowRightLeft,
  X,
  XCircle,
} from 'lucide-react';
import {
  FormatQuestionItem,
  UniversalAccessLevel,
  UniversalContentStatus,
  UniversalFormatRecord,
} from '../../types/universalFormat';
import { QuestionExamAppearance, UnifiedQuestionRecord } from '../../types';
import { universalFormatService } from '../../services/universalFormatService';
import { questionBankSearchService } from '../../services/questionBankSearchService';
import { questionBankService } from '../../services/questionBankService';
import { authService } from '../../services/authService';
import { toBengaliDigits } from '../../services/bcsPreliminaryService';
import { modalService, useModalRegistration } from '../../services/modalService';
import { useVisualViewport } from '../../hooks/useVisualViewport';
import { extractExamReferenceNames } from '../../utils/questionDedup';
import { formatSubtitleDatesToDDMMYYYY, formatToDDMMYYYY } from '../../utils/dateFormat';
import { AutoPositionSelect } from '../common/AutoPositionSelect';
import { CalendarDatePicker } from '../common/CalendarDatePicker';
import { MathMarkdownRenderer } from '../common/MathMarkdownRenderer';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { AdminBulkImportModal } from '../admin/AdminBulkImportModal';
import { CleanQuestionModal } from '../question/CleanQuestionModal';
import { QuestionDetailModal } from '../qbank/QuestionDetailModal';
import { AdminCopyLocationButton, useRegisterModalLocation } from '../cms/AdminCopyLocationButton';

interface BcsQuestionSetModalProps {
  isOpen: boolean;
  onClose: () => void;
  format: UniversalFormatRecord | null;
  serialBn: string;
  mode: 'previous_exam' | 'subject';
  contextLabel?: string;
  isAdmin: boolean;
  readQuestionIds: string[];
  onToggleQuestionRead: (formatId: string, questionId: string, nextRead: boolean) => void;
  onStartPracticeExam: (format: UniversalFormatRecord, questions: FormatQuestionItem[]) => void;
  onOpenAdvancedEditor: (formatId: string) => void;
  onFormatDeleted?: () => void;
  onShowToast: (msg: string) => void;
  availableMoveTargets?: { id: string; titleBn: string }[];
}

const OPTION_LABELS_BN = ['ক', 'খ', 'গ', 'ঘ'];

function buildUnifiedRecord(
  q: FormatQuestionItem,
  format: UniversalFormatRecord,
  idx: number,
  examRefNames: string[]
): UnifiedQuestionRecord {
  const opts = Array.isArray(q.optionsBn) ? q.optionsBn : [];
  const correctIdx =
    typeof q.correctIndex === 'number'
      ? q.correctIndex
      : Math.max(0, opts.findIndex((o) => o === q.correctAnswerBn));
  const examLabel = examRefNames[0] || '';
  return {
    id: `fmtq:${format.id}:${q.id}`,
    sourceKind: 'universal_format',
    sourceId: q.id,
    formatId: format.id,
    formatTitleBn: format.titleBn,
    questionNumber: q.questionNumber || idx + 1,
    questionBn: q.questionBn,
    questionEn: q.questionEn,
    optionsBn: opts,
    correctIndex: correctIdx,
    correctAnswerTextBn: q.correctAnswerBn || opts[correctIdx] || '',
    explanationBn: q.explanationBn,
    shortcutFormulaBn: q.shortcutFormulaBn,
    stepByStepSolutionBn: q.stepByStepSolutionBn,
    imageUrl: q.imageUrl,
    examNameBn: examLabel || undefined,
    examNamesBn: examRefNames.length > 0 ? examRefNames : undefined,
    referenceBn: examLabel || undefined,
    subjectNameBn: (Array.isArray(q.tags) && q.tags[0]) || format.titleBn,
    questionTypeLabel: q.questionType === 'written' ? 'Written' : 'MCQ',
    difficultyLabel: 'Medium',
    difficultyBn: 'মাঝারি',
    tags: q.tags || [],
    accessLevel: format.accessLevel,
    searchBlob: '',
  };
}

export const BcsQuestionSetModal: React.FC<BcsQuestionSetModalProps> = ({
  isOpen,
  onClose,
  format,
  serialBn,
  mode,
  contextLabel,
  isAdmin,
  readQuestionIds,
  onToggleQuestionRead,
  onStartPracticeExam,
  onOpenAdvancedEditor,
  onFormatDeleted,
  onShowToast,
  availableMoveTargets,
}) => {
  const portalId = useId();
  useModalRegistration(isOpen && Boolean(format), onClose, 80);
  const vp = useVisualViewport(isOpen && Boolean(format));

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [showAllAnswers, setShowAllAnswers] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [openRefIds, setOpenRefIds] = useState<Record<string, boolean>>({});
  const [selectedChoices, setSelectedChoices] = useState<Record<string, number>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [visibleCount, setVisibleCount] = useState(40);
  const [userState, setUserState] = useState(() => questionBankSearchService.getUserStateSync());

  // Detail & Correction modals
  const [detailRecord, setDetailRecord] = useState<UnifiedQuestionRecord | null>(null);
  const [correctionTarget, setCorrectionTarget] = useState<FormatQuestionItem | null>(null);
  const [correctionNote, setCorrectionNote] = useState('');
  const [submittingCorrection, setSubmittingCorrection] = useState(false);

  // Admin inline metadata editor
  const [showMetaEdit, setShowMetaEdit] = useState(false);
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDate, setMetaDate] = useState('');
  const [metaStatus, setMetaStatus] = useState<UniversalContentStatus>('published');
  const [metaAccess, setMetaAccess] = useState<UniversalAccessLevel>('free');
  const [savingMeta, setSavingMeta] = useState(false);

  // Admin question editor
  const [editingQuestion, setEditingQuestion] = useState<{
    id?: string;
    questionBn: string;
    optionsBn: [string, string, string, string];
    correctIndex: number;
    explanationBn: string;
    shortcutFormulaBn: string;
    subjectTag: string;
    marks: number;
    negativeMarks: number;
    imageUrl: string;
    examAppearances: QuestionExamAppearance[];
    referenceBook: string;
  } | null>(null);
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [movingQuestionId, setMovingQuestionId] = useState<string | null>(null);
  const [moveTargetId, setMoveTargetId] = useState<string>('');

  useEffect(() => {
    const unsub = questionBankSearchService.subscribe(() => {
      setUserState(questionBankSearchService.getUserStateSync());
    });
    return () => {
      unsub();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setSearchQuery('');
    setSelectedTag('all');
    setShowAllAnswers(false);
    setRevealedIds({});
    setOpenRefIds({});
    setSelectedChoices({});
    setVisibleCount(40);
    setDetailRecord(null);
    setCorrectionTarget(null);
    setShowMetaEdit(false);
    setMovingQuestionId(null);
  }, [isOpen, format?.id]);

  const activeQuestions = useMemo(() => {
    if (!format) return [];
    return (format.questions || []).filter(
      (q) => q && !q.isDeleted && (isAdmin || (q.status || 'published') === 'published')
    );
  }, [format, isAdmin]);

  const availableTags = useMemo(() => {
    const tagSet = new Set<string>();
    activeQuestions.forEach((q) => {
      if (Array.isArray(q.tags) && q.tags[0]) tagSet.add(q.tags[0]);
    });
    return Array.from(tagSet);
  }, [activeQuestions]);

  const filteredQuestions = useMemo(() => {
    return activeQuestions.filter((q) => {
      if (selectedTag !== 'all') {
        const qTags = Array.isArray(q.tags) ? q.tags : [];
        if (!qTags.includes(selectedTag)) return false;
      }
      if (searchQuery.trim()) {
        const s = searchQuery.toLowerCase().trim();
        const matchText =
          q.questionBn.toLowerCase().includes(s) ||
          (q.explanationBn || '').toLowerCase().includes(s) ||
          q.optionsBn.some((o) => o.toLowerCase().includes(s));
        if (!matchText) return false;
      }
      return true;
    });
  }, [activeQuestions, selectedTag, searchQuery]);

  const allUnifiedRecords = useMemo(() => {
    if (!format) return [];
    return activeQuestions.map((q, idx) => {
      const refs = extractExamReferenceNames({
        examAppearances: q.examAppearances,
        examSourceBn: q.examSourceBn,
        formatId: format.id,
        formatTitleBn: format.titleBn,
        tags: q.tags,
        subjectNameBn: mode === 'subject' ? format.titleBn : undefined,
      });
      return buildUnifiedRecord(q, format, idx, refs);
    });
  }, [activeQuestions, format, mode]);

  const resolvedMoveTargets = useMemo(() => {
    if (!format) return [];
    if (availableMoveTargets && availableMoveTargets.length > 0) {
      return availableMoveTargets.filter((t) => t.id !== format.id);
    }
    const section = format.metadata?.section;
    const all = universalFormatService.getAllFormats(true, format.categoryGroup);
    return all
      .filter((f) => f.id !== format.id && (!section || f.metadata?.section === section))
      .map((f) => ({ id: f.id, titleBn: f.titleBn }));
  }, [format, availableMoveTargets]);

  const modalLocationMeta = useMemo(
    () =>
      format
        ? {
            modalKey: 'bcs_question_set',
            modalTitleBn: format.titleBn,
            formatId: format.id,
            componentPath: 'src/components/bcs/BcsQuestionSetModal.tsx',
          }
        : undefined,
    [format?.id, format?.titleBn]
  );

  useRegisterModalLocation(isOpen && Boolean(format), modalLocationMeta);

  if (!isOpen || !format || typeof document === 'undefined') return null;

  const resolvedZIndex = modalService.getDynamicZIndex(portalId, 80);
  const isLockedForStudent = !isAdmin && (format.accessLevel === 'locked' || format.accessLevel === 'premium');
  const readCount = activeQuestions.filter((q) => readQuestionIds.includes(q.id)).length;
  const readPercent = activeQuestions.length > 0 ? Math.round((readCount / activeQuestions.length) * 100) : 0;
  const bmSet = new Set(userState.bookmarks);
  const favSet = new Set(userState.favorites);
  const activeUser = authService.getCurrentUserSync();

  const openMetaEditor = () => {
    setMetaTitle(format.titleBn);
    setMetaDate(formatSubtitleDatesToDDMMYYYY(format.subtitleBn || ''));
    setMetaStatus(format.status);
    setMetaAccess(format.accessLevel);
    setShowMetaEdit(true);
  };

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!metaTitle.trim()) return;
    setSavingMeta(true);
    try {
      const normalizedDate = formatToDDMMYYYY(metaDate.trim()) || metaDate.trim();
      await universalFormatService.updateFormat(format.id, {
        titleBn: metaTitle.trim(),
        titleEn: metaTitle.trim(),
        subtitleBn: normalizedDate,
        subtitleEn: normalizedDate,
        status: metaStatus,
        accessLevel: metaAccess,
      });
      setShowMetaEdit(false);
      onShowToast('তথ্য সফলভাবে আপডেট করা হয়েছে');
    } catch (err: any) {
      onShowToast(err?.message || 'সংরক্ষণ ব্যর্থ হয়েছে');
    } finally {
      setSavingMeta(false);
    }
  };

  const openAddQuestion = () => {
    setEditingQuestion({
      questionBn: '',
      optionsBn: ['', '', '', ''],
      correctIndex: 0,
      explanationBn: '',
      shortcutFormulaBn: '',
      subjectTag: mode === 'subject' ? format.titleBn : availableTags[0] || 'সাধারণ জ্ঞান',
      marks: 1,
      negativeMarks: 0.25,
      imageUrl: '',
      examAppearances: [],
      referenceBook: '',
    });
  };

  const openEditQuestion = (q: FormatQuestionItem) => {
    const opts = [...(q.optionsBn || ['', '', '', ''])];
    while (opts.length < 4) opts.push('');
    const cIdx =
      typeof q.correctIndex === 'number'
        ? q.correctIndex
        : Math.max(0, opts.findIndex((o) => o === q.correctAnswerBn));
    setEditingQuestion({
      id: q.id,
      questionBn: q.questionBn,
      optionsBn: [opts[0], opts[1], opts[2], opts[3]],
      correctIndex: cIdx,
      explanationBn: q.explanationBn || '',
      shortcutFormulaBn: q.shortcutFormulaBn || '',
      subjectTag: (Array.isArray(q.tags) && q.tags[0]) || format.titleBn,
      marks: q.marks || 1,
      negativeMarks: q.negativeMarks ?? 0.25,
      imageUrl: q.imageUrl || '',
      examAppearances: q.examAppearances || [],
      referenceBook: q.referenceBook || '',
    });
  };

  const handleReorderQuestion = async (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= activeQuestions.length) return;
    const reordered = [...activeQuestions];
    const [item] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, item);
    await universalFormatService.reorderSubItems(
      format.id,
      'questions',
      reordered.map((q) => q.id)
    );
    onShowToast('প্রশ্নের ক্রম আপডেট করা হয়েছে');
  };

  const handleConfirmMoveQuestion = async (qId: string) => {
    if (!moveTargetId) {
      onShowToast('টার্গেট প্রশ্নপত্র নির্বাচন করুন');
      return;
    }
    const ok = await universalFormatService.moveQuestion(format.id, qId, moveTargetId);
    if (ok) {
      setMovingQuestionId(null);
      setMoveTargetId('');
      onShowToast('প্রশ্নটি সফলভাবে অন্য প্রশ্নপত্রে সরানো হয়েছে');
    } else {
      onShowToast('প্রশ্ন সরাতে সমস্যা হয়েছে');
    }
  };

  const handleDeleteQuestion = async (qId: string) => {
    try {
      await universalFormatService.deleteQuestion(format.id, qId);
      onShowToast('প্রশ্নটি মুছে ফেলা হয়েছে');
    } catch (err: any) {
      onShowToast(err?.message || 'প্রশ্ন মুছতে ব্যর্থ');
    }
  };

  const handleDeleteFormat = async () => {
    try {
      await universalFormatService.deleteFormat(format.id, true);
      onShowToast(`"${format.titleBn}" মুছে ফেলা হয়েছে`);
      onClose();
      onFormatDeleted?.();
    } catch (err: any) {
      onShowToast(err?.message || 'মুছে ফেলা ব্যর্থ হয়েছে');
    }
  };

  const handleCopyQuestion = async (q: FormatQuestionItem, correctIdx: number) => {
    const opts = (q.optionsBn || [])
      .map((o, i) => `${OPTION_LABELS_BN[i] || i + 1}. ${o}`)
      .join('\n');
    const ansText = q.correctAnswerBn || q.optionsBn?.[correctIdx] || '';
    const txt = [
      q.questionBn,
      opts,
      ansText ? `সঠিক উত্তর: ${ansText}` : '',
      q.explanationBn ? `ব্যাখ্যা: ${q.explanationBn}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(txt);
      onShowToast('প্রশ্ন ও উত্তর কপি হয়েছে');
    } catch {
      onShowToast('কপি করা সম্ভব হয়নি');
    }
  };

  const handleShareQuestion = async (q: FormatQuestionItem, correctIdx: number) => {
    const ansText = q.correctAnswerBn || q.optionsBn?.[correctIdx] || '';
    const text = `${q.questionBn}\n${ansText ? `উত্তর: ${ansText}` : ''}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: format.titleBn, text });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(text);
      onShowToast('শেয়ার টেক্সট কপি হয়েছে');
    } catch {
      onShowToast('শেয়ার করা সম্ভব হয়নি');
    }
  };

  const handleSubmitCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctionTarget || !correctionNote.trim()) {
      onShowToast('সংশোধনীর বিবরণ লিখুন');
      return;
    }
    setSubmittingCorrection(true);
    try {
      await questionBankService.reportQuestionAsync({
        questionId: correctionTarget.id,
        questionText: correctionTarget.questionBn,
        userId: activeUser?.id || 'guest',
        userName: activeUser?.name || 'শিক্ষার্থী',
        issueType: 'wrong_answer',
        comment: correctionNote.trim(),
      });
      setFlaggedIds((p) => ({ ...p, [correctionTarget.id]: true }));
      setCorrectionTarget(null);
      setCorrectionNote('');
      onShowToast('সংশোধনী রিপোর্ট পাঠানো হয়েছে');
    } catch (err: any) {
      onShowToast(err?.message || 'রিপোর্ট পাঠাতে সমস্যা হয়েছে');
    } finally {
      setSubmittingCorrection(false);
    }
  };

  const handleBodyScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (visibleCount < filteredQuestions.length && el.scrollHeight - el.scrollTop - el.clientHeight < 420) {
      setVisibleCount((c) => Math.min(filteredQuestions.length, c + 30));
    }
  };

  const fullScreenNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={format.titleBn}
      className="fixed flex flex-col bg-[#F2FAF7] dark:bg-[#071412] text-[#0F2A24] dark:text-[#ECFDF5] font-hind overflow-hidden"
      style={{
        top: `${vp.offsetTop}px`,
        left: `${vp.offsetLeft}px`,
        width: `${vp.width}px`,
        height: `${vp.height}px`,
        zIndex: resolvedZIndex,
        paddingTop: 'var(--hl-safe-top, env(safe-area-inset-top, 0px))',
        paddingBottom: 'var(--hl-safe-bottom, env(safe-area-inset-bottom, 0px))',
      }}
    >
      {/* Full-Screen Sticky Top Bar (matches QuestionBankScreen app header) */}
      <header className="bg-[#FFFFFF] dark:bg-[#0D1F1D] border-b border-[#CBE6DD] dark:border-[#1E3D38] px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2.5 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#F2FAF7] dark:bg-[#132B28] border border-[#CBE6DD] dark:border-[#244741] hover:border-[#0D9488] text-[#0F2A24] dark:text-[#ECFDF5] flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-all"
            aria-label="ফিরে যান"
          >
            <ArrowLeft className="w-4.5 h-4.5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-[15px] sm:text-base font-bold text-[#0F2A24] dark:text-[#ECFDF5] truncate leading-tight">
              {format.titleBn}
            </h1>
            <p className="text-[11px] text-[#4B6B63] dark:text-[#8FB8AE] font-medium truncate tabular-nums">
              {serialBn ? `সেট ${serialBn} · ` : ''}মোট {toBengaliDigits(activeQuestions.length)}টি প্রশ্ন
              {readCount > 0 ? ` · পড়া হয়েছে ${toBengaliDigits(readCount)}টি (${toBengaliDigits(readPercent)}%)` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <AdminCopyLocationButton modalLocation={modalLocationMeta} variant="light" />
          {activeQuestions.length > 0 && !isLockedForStudent && (
            <button
              type="button"
              onClick={() => onStartPracticeExam(format, activeQuestions)}
              className="min-h-[34px] px-2.5 sm:px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#059669] to-[#0284C7] hover:brightness-105 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shadow-xs active:scale-95 transition-all"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>পরীক্ষা দিন</span>
            </button>
          )}
        </div>
      </header>

      {/* Scrollable Main Area */}
      <div
        onScroll={handleBodyScroll}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y"
      >
        <div className="max-w-4xl mx-auto px-3 sm:px-5 py-2.5 sm:py-3.5 space-y-2.5">
          {/* Compact Search + Progress + Answer Toggle Strip */}
          <div className="space-y-2">
            {activeQuestions.length > 0 && (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setVisibleCount(40);
                    }}
                    placeholder="প্রশ্ন বা অপশন খুঁজুন..."
                    className="w-full min-h-[38px] pl-9 pr-8 py-1.5 rounded-xl bg-[#FFFFFF] dark:bg-[#0D1F1D] border border-[#CBE6DD] dark:border-[#244741] text-xs text-[#0F2A24] dark:text-[#ECFDF5] placeholder:text-[#6B8E85] outline-none focus:border-[#0D9488]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="w-6 h-6 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-[#4B6B63] flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                      aria-label="মুছুন"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {availableTags.length > 1 && (
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
                    <button
                      type="button"
                      onClick={() => setSelectedTag('all')}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer border ${
                        selectedTag === 'all'
                          ? 'bg-[#0F766E] text-white border-[#0F766E]'
                          : 'bg-[#FFFFFF] dark:bg-[#0D1F1D] text-[#4B6B63] dark:text-[#8FB8AE] border-[#CBE6DD] dark:border-[#244741]'
                      }`}
                    >
                      সব ({toBengaliDigits(activeQuestions.length)})
                    </button>
                    {availableTags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSelectedTag(tag)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer border ${
                          selectedTag === tag
                            ? 'bg-[#0F766E] text-white border-[#0F766E]'
                            : 'bg-[#FFFFFF] dark:bg-[#0D1F1D] text-[#4B6B63] dark:text-[#8FB8AE] border-[#CBE6DD] dark:border-[#244741]'
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Slim Progress Line */}
            {activeQuestions.length > 0 && readCount > 0 && (
              <div className="w-full h-1.5 rounded-full bg-[#DCEFE8] dark:bg-[#132B28] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#059669] to-[#0284C7] transition-all duration-300 rounded-full"
                  style={{ width: `${readPercent}%` }}
                />
              </div>
            )}

            {/* Result Count + Show All Answers Row (EXACT Screenshot 2 header strip) */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 text-[12px] sm:text-[13px]">
              <span className="font-semibold text-[#0F2A24] dark:text-[#ECFDF5] tabular-nums">
                মোট {toBengaliDigits(filteredQuestions.length)}টি ফলাফল পাওয়া গেছে
              </span>
              {filteredQuestions.length > 0 && !isLockedForStudent && (
                <button
                  type="button"
                  onClick={() => setShowAllAnswers((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-[11.5px] sm:text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
                >
                  {showAllAnswers ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showAllAnswers ? 'সব উত্তর লুকান' : 'সব উত্তর ও ব্যাখ্যা দেখুন'}</span>
                </button>
              )}
            </div>

            {/* Admin Compact Toolbar */}
            {isAdmin && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={openAddQuestion}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#0D9488] text-white text-[11px] font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>নতুন প্রশ্ন</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsBulkImportOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>বাল্ক আপলোড</span>
                </button>
                <button
                  type="button"
                  onClick={openMetaEditor}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] dark:bg-[#0D1F1D] hover:bg-slate-50 text-[#0F2A24] dark:text-[#ECFDF5] text-[11px] font-bold border border-[#CBE6DD] dark:border-[#244741] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                  <span>তথ্য এডিট</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const isPrem = format.accessLevel === 'locked' || format.accessLevel === 'premium';
                    const nextAccess: UniversalAccessLevel = isPrem ? 'free' : 'premium';
                    await universalFormatService.updateFormat(format.id, { accessLevel: nextAccess });
                    onShowToast(nextAccess === 'premium' ? 'আইটেমটি প্রিমিয়াম করা হয়েছে' : 'আইটেমটি ফ্রি করা হয়েছে');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] dark:bg-[#0D1F1D] text-[#0F2A24] dark:text-[#ECFDF5] text-[11px] font-bold border border-[#CBE6DD] dark:border-[#244741] cursor-pointer"
                >
                  {format.accessLevel === 'locked' || format.accessLevel === 'premium' ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>ফ্রি করুন</span>
                    </>
                  ) : (
                    <>
                      <Crown className="w-3.5 h-3.5 text-amber-500" />
                      <span>প্রিমিয়াম করুন</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAdvancedEditor(format.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold border border-indigo-200 dark:border-indigo-800 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>PDF / ভিডিও</span>
                </button>
                <button
                  type="button"
                  onClick={handleDeleteFormat}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-[11px] font-bold border border-rose-200 dark:border-rose-800 cursor-pointer ml-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>মুছুন</span>
                </button>
              </div>
            )}
          </div>

          {/* Admin Inline Metadata Form */}
          {isAdmin && showMetaEdit && (
            <form
              onSubmit={handleSaveMeta}
              className="bg-[#FFFFFF] dark:bg-[#0D1F1D] rounded-2xl p-3.5 border-2 border-[#0D9488]/40 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-[#0F766E] dark:text-[#2DD4BF] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  {mode === 'subject' ? 'বিষয়ের তথ্য পরিবর্তন' : 'পরীক্ষার তথ্য পরিবর্তন'}
                </h4>
                <button
                  type="button"
                  onClick={() => setShowMetaEdit(false)}
                  className="text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  বাতিল
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    শিরোনাম *
                  </label>
                  <input
                    type="text"
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#F2FAF7] dark:bg-[#091816] border border-[#CBE6DD] dark:border-[#244741] text-xs font-bold outline-none focus:border-[#0D9488]"
                    required
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    তারিখ / সাবটাইটেল
                  </label>
                  <CalendarDatePicker
                    value={metaDate}
                    onChange={setMetaDate}
                    outputFormat="DD/MM/YYYY"
                    placeholder="ক্যালেন্ডার থেকে তারিখ নির্বাচন করুন"
                    className="w-full px-3 py-2 rounded-xl bg-[#F2FAF7] dark:bg-[#091816] border border-[#CBE6DD] dark:border-[#244741] text-xs font-bold text-[#0F2A24] dark:text-[#ECFDF5]"
                    ariaLabel="পরীক্ষার তারিখ"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    স্ট্যাটাস
                  </label>
                  <AutoPositionSelect
                    value={metaStatus}
                    onChange={(val) => setMetaStatus(val as UniversalContentStatus)}
                    options={[
                      { value: 'published', label: 'Published (সবাই দেখবে)' },
                      { value: 'draft', label: 'Draft (শুধু অ্যাডমিন)' },
                    ]}
                    className="w-full px-3 py-2 rounded-xl bg-[#F2FAF7] dark:bg-[#091816] border border-[#CBE6DD] dark:border-[#244741] text-xs font-bold outline-none"
                    ariaLabel="স্ট্যাটাস"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    অ্যাক্সেস লেভেল
                  </label>
                  <AutoPositionSelect
                    value={metaAccess}
                    onChange={(val) => setMetaAccess(val as UniversalAccessLevel)}
                    options={[
                      { value: 'free', label: 'Free (উন্মুক্ত)' },
                      { value: 'locked', label: 'Locked (তালাবদ্ধ)' },
                      { value: 'premium', label: 'Premium (প্রিমিয়াম)' },
                    ]}
                    className="w-full px-3 py-2 rounded-xl bg-[#F2FAF7] dark:bg-[#091816] border border-[#CBE6DD] dark:border-[#244741] text-xs font-bold outline-none"
                    ariaLabel="অ্যাক্সেস লেভেল"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingMeta}
                className="w-full py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingMeta ? 'সংরক্ষণ হচ্ছে...' : 'তথ্য সংরক্ষণ করুন'}</span>
              </button>
            </form>
          )}

          {/* Topic Study Notes (if any) */}
          {Array.isArray(format.metadata?.studyNotesBn) &&
            format.metadata.studyNotesBn.length > 0 &&
            !isLockedForStudent && (
              <div className="bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/80 dark:from-emerald-950/45 dark:via-[#0D1F1D] dark:to-teal-950/35 rounded-2xl p-3.5 border border-[#CBE6DD] dark:border-emerald-800/60 shadow-2xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-xl bg-[#0F766E] text-white flex items-center justify-center shrink-0">
                      <BookOpen className="w-4 h-4" />
                    </span>
                    <div>
                      <h4 className="text-xs sm:text-sm font-extrabold text-emerald-950 dark:text-emerald-100">
                        টপিক সারসংক্ষেপ ও গুরুত্বপূর্ণ নোট
                      </h4>
                      {format.subtitleBn && (
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium tabular-nums">
                          {formatSubtitleDatesToDDMMYYYY(format.subtitleBn)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <ul className="space-y-1.5 pt-1">
                  {(format.metadata.studyNotesBn as string[]).map((note, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs text-[#0F2A24] dark:text-[#D1FAE5] leading-relaxed bg-white/80 dark:bg-[#091816]/70 px-3 py-2 rounded-xl border border-[#CBE6DD]/80 dark:border-emerald-900/40"
                    >
                      <span className="w-4 h-4 rounded-full bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center text-[10px] font-black shrink-0 mt-0.5 tabular-nums">
                        {toBengaliDigits(idx + 1)}
                      </span>
                      <span className="flex-1">{note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

          {/* Premium access notice for student */}
          {isLockedForStudent ? (
            <div className="bg-[#FFFFFF] dark:bg-[#0D1F1D] rounded-2xl p-6 border border-amber-200 dark:border-amber-800/60 text-center space-y-2.5 hl-result-rise">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white mx-auto flex items-center justify-center shadow-md shadow-amber-500/25 hl-crown-float">
                <Crown className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-black text-[#0F2A24] dark:text-white">এটি একটি প্রিমিয়াম প্রশ্ন সেট</h3>
              <p className="text-xs text-[#4B6B63] dark:text-[#8FB8AE] max-w-xs mx-auto leading-relaxed">
                এই সেটের সকল প্রশ্ন ও অনুশীলন পরীক্ষা দেখতে প্রিমিয়াম প্ল্যান চালু করুন।
              </p>
            </div>
          ) : filteredQuestions.length === 0 ? (
            <div className="bg-[#FFFFFF] dark:bg-[#0D1F1D] rounded-2xl p-7 border border-[#CBE6DD] dark:border-[#1E3D38] text-center space-y-2.5">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center">
                {activeQuestions.length === 0 ? <Sparkles className="w-5.5 h-5.5" /> : <BookOpen className="w-5.5 h-5.5" />}
              </div>
              <p className="text-sm font-bold text-[#0F2A24] dark:text-[#ECFDF5]">
                {activeQuestions.length === 0
                  ? 'শিগগিরই এই সেটে নতুন প্রশ্ন যুক্ত হচ্ছে!'
                  : 'অনুসন্ধানের সাথে মিলে এমন কোনো প্রশ্ন পাওয়া যায়নি'}
              </p>
              <p className="text-xs text-[#4B6B63] dark:text-[#8FB8AE] max-w-sm mx-auto leading-relaxed">
                {activeQuestions.length === 0
                  ? 'আমাদের অভিজ্ঞ শিক্ষকমণ্ডলী ও একাডেমিক টিম এই সেটের জন্য মানসম্মত ও আপডেটেড প্রশ্ন প্রস্তুত করছেন।'
                  : 'অন্য কোনো শব্দ দিয়ে খুঁজে দেখুন অথবা সার্চ বক্স খালি করে সব প্রশ্ন দেখুন।'}
              </p>
              {isAdmin && activeQuestions.length === 0 && (
                <button
                  type="button"
                  onClick={openAddQuestion}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F766E] text-white text-xs font-bold mt-2 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>প্রথম প্রশ্ন যোগ করুন</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {/* Exam Paper Header Banner (Identifies which exam paper & full exam metadata) */}
              {(() => {
                const examCfg = format.exams?.[0];
                const totalQ = activeQuestions.length;
                const fullMarksVal = examCfg?.totalMarks || totalQ;
                const durationVal =
                  examCfg?.durationMinutes ||
                  (totalQ >= 150 ? 120 : totalQ >= 80 ? 60 : Math.max(10, totalQ));
                const negVal = examCfg?.negativeMarkRatio ?? 0.25;
                const passVal = examCfg?.passMarks ?? Math.ceil(fullMarksVal * 0.5);
                const dateDisplay = formatSubtitleDatesToDDMMYYYY((format.subtitleEn || format.subtitleBn || '').trim());
                const categoryText =
                  contextLabel ||
                  (mode === 'subject' ? 'বিষয়ভিত্তিক প্রশ্নব্যাংক' : 'বিসিএস প্রিলিমিনারি');

                return (
                  <section
                    aria-label="পরীক্ষার প্রশ্নপত্রের তথ্য"
                    className="rounded-2xl overflow-hidden border border-[#CBE6DD] dark:border-[#1E3D38] bg-[#FFFFFF] dark:bg-[#0D1F1D] shadow-xs"
                  >
                    <div className="bg-gradient-to-r from-[#0F766E] via-[#0D9488] to-[#0284C7] px-4 py-3 text-white text-center space-y-1">
                      <div className="flex items-center justify-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-[10px] font-bold tracking-wide">
                          {categoryText}
                        </span>
                        {serialBn && (
                          <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold tabular-nums">
                            সেট {serialBn}
                          </span>
                        )}
                      </div>
                      <h2 className="text-base sm:text-lg font-black leading-snug tracking-tight">
                        {format.titleBn}
                      </h2>
                      {format.descriptionBn && (
                        <p className="text-[11px] text-white/85 leading-snug max-w-xl mx-auto line-clamp-2">
                          {format.descriptionBn}
                        </p>
                      )}
                    </div>

                    <div className="px-3 py-2.5 bg-[#F7FCFA] dark:bg-[#0A1917] flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[11px] sm:text-xs font-bold text-[#0F2A24] dark:text-[#D1FAE5] tabular-nums border-t border-[#CBE6DD]/60 dark:border-[#1E3D38]">
                      {dateDisplay && (
                        <span className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-300">
                          <Calendar className="w-3.5 h-3.5 shrink-0" />
                          <span>{dateDisplay.startsWith('তারিখ:') ? dateDisplay : `তারিখ: ${dateDisplay}`}</span>
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />
                        <span>মোট প্রশ্ন: {toBengaliDigits(totalQ)}টি</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Award className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                        <span>পূর্ণমান: {toBengaliDigits(fullMarksVal)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span>সময়: {toBengaliDigits(durationVal)} মিনিট</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                        <span>নেগেটিভ: -{toBengaliDigits(negVal)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                        <span>পাস নম্বর: {toBengaliDigits(passVal)}</span>
                      </span>
                    </div>
                  </section>
                );
              })()}

              {filteredQuestions.slice(0, visibleCount).map((q, idx) => {
                const isRead = readQuestionIds.includes(q.id);
                const correctIdx =
                  typeof q.correctIndex === 'number'
                    ? q.correctIndex
                    : Math.max(0, (q.optionsBn || []).findIndex((o) => o === q.correctAnswerBn));
                const ansText = q.correctAnswerBn || q.optionsBn?.[correctIdx] || '';
                const picked = selectedChoices[q.id];
                const isRevealed = showAllAnswers || Boolean(revealedIds[q.id]);
                const isRefOpen = Boolean(openRefIds[q.id]);
                const isFlagged = Boolean(flaggedIds[q.id]);
                const unifiedId = `fmtq:${format.id}:${q.id}`;
                const isBm = bmSet.has(unifiedId) || bmSet.has(q.id);
                const isFav = favSet.has(unifiedId);

                const refParts = extractExamReferenceNames({
                  examAppearances: q.examAppearances,
                  examSourceBn: q.examSourceBn,
                  formatId: format.id,
                  formatTitleBn: format.titleBn,
                  tags: q.tags,
                  subjectNameBn: mode === 'subject' ? format.titleBn : undefined,
                });

                const openDetail = () => {
                  setDetailRecord(buildUnifiedRecord(q, format, idx, refParts));
                };

                return (
                  <article
                    key={q.id}
                    className="rounded-2xl border border-[#CBE6DD] dark:border-[#1E3D38] bg-[#FFFFFF] dark:bg-[#0D1F1D] p-3 sm:p-3.5 space-y-2.5 shadow-[0_3px_14px_-6px_rgba(6,78,59,0.08)]"
                  >
                    {/* Card Top Row: #১ MCQ badge + icons (clean non-overlapping layout) */}
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
                      <div className="flex items-center gap-1.5 min-w-0 shrink-0">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#0F766E] text-white text-[11px] font-bold tabular-nums shrink-0">
                          #{toBengaliDigits(idx + 1)}
                        </span>
                        <span className="text-[11.5px] font-bold text-[#0F2A24] dark:text-[#D1FAE5] shrink-0">
                          {q.questionType === 'written' ? 'Written' : 'MCQ'}
                        </span>
                        {isRead && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        )}
                      </div>

                      <div className="flex items-center gap-1 flex-wrap justify-end">
                        {isAdmin && (
                          <>
                            {!searchQuery.trim() && selectedTag === 'all' && (
                              <>
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => handleReorderQuestion(idx, 'up')}
                                  className="w-6.5 h-6.5 sm:w-7 sm:h-7 rounded-lg bg-[#F2FAF7] dark:bg-[#132B28] border border-[#CBE6DD] dark:border-[#244741] text-[#4B6B63] disabled:opacity-35 flex items-center justify-center cursor-pointer"
                                  title="উপরে নিন"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === activeQuestions.length - 1}
                                  onClick={() => handleReorderQuestion(idx, 'down')}
                                  className="w-7 h-7 rounded-lg bg-[#F2FAF7] dark:bg-[#132B28] border border-[#CBE6DD] dark:border-[#244741] text-[#4B6B63] disabled:opacity-35 flex items-center justify-center cursor-pointer"
                                  title="নিচে নিন"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                              </>
                            )}
                            {resolvedMoveTargets.length > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (movingQuestionId === q.id) {
                                    setMovingQuestionId(null);
                                  } else {
                                    setMovingQuestionId(q.id);
                                    setMoveTargetId(resolvedMoveTargets[0]?.id || '');
                                  }
                                }}
                                className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 flex items-center justify-center cursor-pointer"
                                title="অন্য প্রশ্নপত্রে সরান"
                              >
                                <ArrowRightLeft className="w-3 h-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditQuestion(q)}
                              className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-300 hover:bg-blue-600 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                              title="প্রশ্ন এডিট করুন"
                              aria-label="প্রশ্ন এডিট করুন"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteQuestion(q.id)}
                              className="w-7 h-7 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 hover:bg-rose-600 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                              title="প্রশ্ন মুছুন"
                              aria-label="প্রশ্ন মুছুন"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            const next = await questionBankSearchService.toggleBookmark(unifiedId, q.id);
                            onShowToast(next ? 'বুকমার্কে যোগ হয়েছে' : 'বুকমার্ক সরানো হয়েছে');
                          }}
                          className={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer active:scale-95 transition-all ${
                            isBm
                              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-600 dark:text-amber-400'
                              : 'bg-[#F2FAF7] dark:bg-[#132B28] border-[#CBE6DD] dark:border-[#244741] text-[#4B6B63] hover:text-[#0F2A24] dark:hover:text-white'
                          }`}
                          title="বুকমার্ক"
                          aria-label="বুকমার্ক"
                        >
                          <Bookmark className={`w-3 h-3 ${isBm ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const next = await questionBankSearchService.toggleFavorite(unifiedId);
                            onShowToast(next ? 'পছন্দের তালিকায় যুক্ত' : 'পছন্দ থেকে সরানো হয়েছে');
                          }}
                          className={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer active:scale-95 transition-all ${
                            isFav
                              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700 text-rose-600 dark:text-rose-400'
                              : 'bg-[#F2FAF7] dark:bg-[#132B28] border-[#CBE6DD] dark:border-[#244741] text-[#4B6B63] hover:text-[#0F2A24] dark:hover:text-white'
                          }`}
                          title="পছন্দ"
                          aria-label="পছন্দ"
                        >
                          <Heart className={`w-3 h-3 ${isFav ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </div>

                    {/* Admin Move Question Bar */}
                    {isAdmin && movingQuestionId === q.id && resolvedMoveTargets.length > 0 && (
                      <div className="p-2.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 text-xs">
                        <div className="flex-1">
                          <AutoPositionSelect
                            value={moveTargetId}
                            onChange={(val) => setMoveTargetId(val)}
                            options={resolvedMoveTargets.map((t) => ({ value: t.id, label: t.titleBn }))}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-xs font-bold"
                            ariaLabel="টার্গেট প্রশ্নপত্র"
                          />
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleConfirmMoveQuestion(q.id)}
                            className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
                          >
                            সরান
                          </button>
                          <button
                            type="button"
                            onClick={() => setMovingQuestionId(null)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold cursor-pointer"
                          >
                            বাতিল
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Full-Width Question Stem */}
                    <h2 className="w-full text-[13.5px] sm:text-[14.5px] font-semibold text-[#0F2A24] dark:text-[#ECFDF5] leading-[1.5] font-hind break-words whitespace-normal">
                      <MathMarkdownRenderer content={q.questionBn} inline />
                    </h2>

                    {/* Optional Image */}
                    {q.imageUrl && (
                      <div className="rounded-xl overflow-hidden border border-[#CBE6DD] dark:border-[#1E3D38] bg-[#F2FAF7] dark:bg-[#091816] p-1.5">
                        <img
                          src={q.imageUrl}
                          alt="প্রশ্ন সংযুক্ত ছবি"
                          referrerPolicy="no-referrer"
                          className="max-h-52 w-auto mx-auto rounded-lg object-contain"
                        />
                      </div>
                    )}

                    {/* Clean Options Grid */}
                    {(q.optionsBn || []).length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {q.optionsBn.map((opt, oi) => {
                          const isPicked = picked === oi;
                          const isCorrect = oi === correctIdx;
                          let optClass =
                            'border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#132B28] text-[#0F2A24] dark:text-[#D1FAE5] hover:border-[#0D9488] hover:bg-[#FFFFFF] dark:hover:bg-[#183834]';
                          if (picked !== undefined || isRevealed) {
                            if (isCorrect) {
                              optClass =
                                'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-100 font-medium';
                            } else if (isPicked) {
                              optClass =
                                'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-100 font-medium';
                            }
                          }
                          return (
                            <button
                              key={oi}
                              type="button"
                              onClick={() => {
                                setSelectedChoices((prev) => ({ ...prev, [q.id]: oi }));
                                if (!isRead) {
                                  onToggleQuestionRead(format.id, q.id, true);
                                }
                              }}
                              className={`min-h-[34px] px-2.5 py-1.5 rounded-lg border text-left text-[13px] leading-[1.45] font-hind flex items-start justify-between gap-2 cursor-pointer transition-all duration-150 ${optClass}`}
                            >
                              <span className="flex items-start gap-2 min-w-0 flex-1">
                                <strong className="shrink-0 font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                                  {OPTION_LABELS_BN[oi] || oi + 1}.
                                </strong>
                                <span className="min-w-0 flex-1 break-words whitespace-normal">
                                  <MathMarkdownRenderer content={opt} inline />
                                </span>
                              </span>
                              {(picked !== undefined || isRevealed) && isCorrect && (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                              )}
                              {picked !== undefined && isPicked && !isCorrect && (
                                <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Collapsible Reference Drawer (Exam Name ONLY) */}
                    {isRefOpen && refParts.length > 0 && (
                      <div className="rounded-xl bg-[#F2FAF7] dark:bg-[#091816] border border-[#CBE6DD] dark:border-[#1E3D38] px-3 py-2 flex items-start gap-2 text-[11.5px] text-[#0F2A24] dark:text-[#D1FAE5] leading-relaxed">
                        <BookMarked className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF] shrink-0 mt-0.5" />
                        <span className="min-w-0 flex-1 break-words">
                          <strong className="font-semibold text-[#0F766E] dark:text-[#2DD4BF] mr-1">রেফারেন্স:</strong>
                          {refParts.join(' · ')}
                        </span>
                      </div>
                    )}

                    {/* Answer & Explanation Drawer */}
                    {isRevealed && (ansText || q.explanationBn || q.shortcutFormulaBn) && (
                      <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/75 dark:bg-emerald-950/30 p-3 text-[13.5px] leading-[1.55] font-hind space-y-1.5">
                        {ansText && (
                          <div className="font-semibold text-emerald-800 dark:text-emerald-300 flex items-start gap-1.5">
                            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                            <span className="min-w-0 flex-1 break-words">
                              সঠিক উত্তর: <MathMarkdownRenderer content={ansText} inline />
                            </span>
                          </div>
                        )}
                        {q.explanationBn && (
                          <div className="text-[#0F2A24] dark:text-[#D1FAE5] leading-[1.55]">
                            <MathMarkdownRenderer content={q.explanationBn} />
                          </div>
                        )}
                        {q.shortcutFormulaBn && (
                          <div className="text-[#0F766E] dark:text-[#2DD4BF] font-medium flex items-start gap-1.5 pt-1 border-t border-emerald-200/60 dark:border-emerald-800/40">
                            <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span className="min-w-0 flex-1 break-words">
                              শর্টকাট: <MathMarkdownRenderer content={q.shortcutFormulaBn} inline />
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Exact All-Visible 6-Button Footer (বিস্তারিত, উত্তর, সংশোধন, কপি, শেয়ার, রেফারেন্স) */}
                    <div
                      className={`pt-2 border-t border-[#CBE6DD] dark:border-[#1E3D38] grid ${
                        refParts.length > 0 ? 'grid-cols-6' : 'grid-cols-5'
                      } gap-1`}
                    >
                      <button
                        type="button"
                        onClick={openDetail}
                        className="min-h-[36px] sm:min-h-[30px] px-0.5 sm:px-1.5 py-1 rounded-lg bg-gradient-to-r from-[#059669] to-[#0284C7] hover:brightness-105 text-white text-[9px] sm:text-[10.5px] font-semibold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 leading-tight whitespace-nowrap cursor-pointer active:scale-[0.98] transition-all"
                      >
                        <BookOpen className="w-3 h-3 shrink-0" />
                        <span>বিস্তারিত</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setRevealedIds((p) => ({ ...p, [q.id]: !p[q.id] }));
                          if (!isRead) onToggleQuestionRead(format.id, q.id, true);
                        }}
                        className={`min-h-[36px] sm:min-h-[30px] px-0.5 sm:px-1.5 py-1 rounded-lg border text-[9px] sm:text-[10.5px] font-semibold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 leading-tight whitespace-nowrap cursor-pointer transition-colors ${
                          isRevealed
                            ? 'border-[#0D9488]/40 bg-[#0D9488]/12 text-[#0F766E] dark:text-[#2DD4BF]'
                            : 'border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#132B28] text-[#0F2A24] dark:text-[#D1FAE5] hover:border-[#0D9488]'
                        }`}
                      >
                        {isRevealed ? <EyeOff className="w-3 h-3 shrink-0" /> : <Eye className="w-3 h-3 shrink-0" />}
                        <span>{isRevealed ? 'লুকান' : 'উত্তর'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setCorrectionTarget(q);
                          setCorrectionNote('');
                        }}
                        className={`min-h-[36px] sm:min-h-[30px] px-0.5 sm:px-1.5 py-1 rounded-lg border text-[9px] sm:text-[10.5px] font-semibold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 leading-tight whitespace-nowrap cursor-pointer transition-colors ${
                          isFlagged
                            ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                            : 'border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#132B28] text-[#4B6B63] dark:text-[#8FB8AE] hover:border-amber-400 hover:text-amber-700'
                        }`}
                      >
                        {isFlagged ? <Check className="w-3 h-3 shrink-0" /> : <Flag className="w-3 h-3 shrink-0" />}
                        <span>{isFlagged ? 'রিপোর্ট' : 'সংশোধন'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyQuestion(q, correctIdx)}
                        className="min-h-[36px] sm:min-h-[30px] px-0.5 sm:px-1.5 py-1 rounded-lg border border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#132B28] text-[9px] sm:text-[10.5px] font-semibold text-[#4B6B63] dark:text-[#8FB8AE] hover:text-[#0F2A24] dark:hover:text-white flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 leading-tight whitespace-nowrap cursor-pointer transition-colors"
                      >
                        <Copy className="w-3 h-3 shrink-0" />
                        <span>কপি</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleShareQuestion(q, correctIdx)}
                        className="min-h-[36px] sm:min-h-[30px] px-0.5 sm:px-1.5 py-1 rounded-lg border border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#132B28] text-[9px] sm:text-[10.5px] font-semibold text-[#4B6B63] dark:text-[#8FB8AE] hover:text-[#0F2A24] dark:hover:text-white flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 leading-tight whitespace-nowrap cursor-pointer transition-colors"
                      >
                        <Share2 className="w-3 h-3 shrink-0" />
                        <span>শেয়ার</span>
                      </button>

                      {refParts.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setOpenRefIds((p) => ({ ...p, [q.id]: !p[q.id] }))}
                          className={`min-h-[36px] sm:min-h-[30px] px-0.5 sm:px-1.5 py-1 rounded-lg border text-[9px] sm:text-[10.5px] font-semibold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 leading-tight whitespace-nowrap cursor-pointer transition-colors ${
                            isRefOpen
                              ? 'border-[#0D9488]/50 bg-[#0D9488]/12 text-[#0F766E] dark:text-[#2DD4BF]'
                              : 'border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#132B28] text-[#4B6B63] dark:text-[#8FB8AE] hover:border-[#0D9488]'
                          }`}
                        >
                          <BookMarked className="w-3 h-3 shrink-0" />
                          <span>রেফারেন্স</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}

              {visibleCount < filteredQuestions.length && (
                <div className="flex justify-center pt-2 pb-4">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => Math.min(filteredQuestions.length, c + 40))}
                    className="min-h-[40px] px-5 py-2 rounded-xl border border-[#CBE6DD] dark:border-[#244741] bg-[#FFFFFF] dark:bg-[#0D1F1D] text-xs font-semibold text-[#0F2A24] dark:text-[#ECFDF5] hover:border-[#0D9488] cursor-pointer tabular-nums"
                  >
                    আরও লোড করুন ({toBengaliDigits(filteredQuestions.length - visibleCount)}টি বাকি)
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Admin Add/Edit Question Modal */}
      <CleanQuestionModal
        isOpen={Boolean(isAdmin && editingQuestion)}
        onClose={() => setEditingQuestion(null)}
        currentFormatId={format.id}
        currentFormatTitle={format.titleBn}
        editFormatQuestion={editingQuestion}
        onSaved={({ message }) => {
          onShowToast(message);
          setEditingQuestion(null);
        }}
      />

      {/* Bulk Import Modal */}
      <AdminBulkImportModal
        isOpen={isBulkImportOpen}
        onClose={() => setIsBulkImportOpen(false)}
        targetFormatId={format.id}
        targetFormatTitleBn={format.titleBn}
        targetFormatDefaultTag={mode === 'subject' ? format.titleBn : availableTags[0] || 'সাধারণ জ্ঞান'}
        onSuccess={(count) => {
          onShowToast(`${toBengaliDigits(count)}টি প্রশ্ন সফলভাবে "${format.titleBn}" সেটে যুক্ত হয়েছে`);
        }}
      />

      {/* Question Detail Modal */}
      <QuestionDetailModal
        isOpen={Boolean(detailRecord)}
        question={detailRecord}
        allQuestions={allUnifiedRecords}
        user={activeUser}
        isBookmarked={Boolean(detailRecord && (bmSet.has(detailRecord.id) || bmSet.has(detailRecord.sourceId)))}
        isFavorite={Boolean(detailRecord && favSet.has(detailRecord.id))}
        personalNote={detailRecord ? userState.notes[detailRecord.id] || '' : ''}
        initialSelectedOption={detailRecord ? selectedChoices[detailRecord.sourceId] : undefined}
        onClose={() => setDetailRecord(null)}
        onSelectQuestion={(rq) => setDetailRecord(rq)}
        onToggleBookmark={async (rq) => {
          const next = await questionBankSearchService.toggleBookmark(rq.id, rq.sourceId);
          onShowToast(next ? 'বুকমার্কে যোগ হয়েছে' : 'বুকমার্ক সরানো হয়েছে');
        }}
        onToggleFavorite={async (rq) => {
          const next = await questionBankSearchService.toggleFavorite(rq.id);
          onShowToast(next ? 'পছন্দের তালিকায় যুক্ত' : 'পছন্দ থেকে সরানো হয়েছে');
        }}
        onSelectOption={(rq, optIdx) => {
          setSelectedChoices((p) => ({ ...p, [rq.sourceId]: optIdx }));
          if (!readQuestionIds.includes(rq.sourceId)) {
            onToggleQuestionRead(format.id, rq.sourceId, true);
          }
        }}
        onSaveNote={async (rq, note) => {
          await questionBankSearchService.saveQuestionNote(rq.id, note);
          onShowToast('নোট সংরক্ষিত হয়েছে');
        }}
        onToast={onShowToast}
      />

      {/* Inline Correction / Report Dialog */}
      <AdaptiveModalPortal
        isOpen={Boolean(correctionTarget)}
        onClose={() => setCorrectionTarget(null)}
        baseZIndex={110}
      >
        <form
          onSubmit={handleSubmitCorrection}
          className="bg-[#FFFFFF] dark:bg-[#0D1F1D] border border-[#CBE6DD] dark:border-[#1E3D38] rounded-2xl p-4 w-full max-w-md space-y-3 shadow-2xl"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0F2A24] dark:text-[#ECFDF5]">কনফিউশন বা ভুল সংশোধনী জানান</h3>
            <button
              type="button"
              onClick={() => setCorrectionTarget(null)}
              className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-[#4B6B63] dark:text-[#8FB8AE] line-clamp-2">
            {correctionTarget?.questionBn}
          </p>
          <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-xl px-2.5 py-1.5 leading-snug">
            প্রশ্ন, উত্তর বা সমাধানে কোনো সন্দেহ/কনফিউশন থাকলে লিখুন—আমাদের টিম যাচাই করে সিদ্ধান্ত নেবে ও প্রয়োজনে সংশোধন করবে।
          </p>
          <textarea
            rows={3}
            value={correctionNote}
            onChange={(e) => setCorrectionNote(e.target.value)}
            placeholder="আপনার কনফিউশন, যুক্তি বা সঠিক উত্তর কী হতে পারে লিখুন..."
            className="w-full rounded-xl border border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#091816] p-2.5 text-xs outline-none focus:border-[#0D9488]"
            required
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCorrectionTarget(null)}
              className="px-3 py-1.5 rounded-lg text-xs font-bold text-[#4B6B63] cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={submittingCorrection}
              className="px-4 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#0D9488] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {submittingCorrection ? 'পাঠানো হচ্ছে...' : 'পাঠান'}
            </button>
          </div>
        </form>
      </AdaptiveModalPortal>
    </div>
  );

  return createPortal(fullScreenNode, document.body);
};
