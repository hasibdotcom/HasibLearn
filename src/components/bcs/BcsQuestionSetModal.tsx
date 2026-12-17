import React, { useState, useMemo, useRef } from 'react';
import {
  X,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Play,
  Plus,
  Edit3,
  Trash2,
  Search,
  Lock,
  LockOpen,
  Settings,
  Save,
  Check,
  HelpCircle,
  Sparkles,
  ArrowUp,
  ArrowDown,
  ArrowRightLeft,
  Image as ImageIcon,
  Upload,
  FileSpreadsheet,
} from 'lucide-react';
import {
  FormatQuestionItem,
  UniversalAccessLevel,
  UniversalContentStatus,
  UniversalFormatRecord,
} from '../../types/universalFormat';
import { universalFormatService } from '../../services/universalFormatService';
import { toBengaliDigits } from '../../services/bcsPreliminaryService';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { AutoPositionSelect } from '../common/AutoPositionSelect';
import { MathSymbolToolbar, MathTargetField } from '../common/MathSymbolToolbar';
import { MathMarkdownRenderer } from '../common/MathMarkdownRenderer';
import { ExamAppearancesEditor } from '../question/ExamAppearancesEditor';
import { AdminBulkImportModal } from '../admin/AdminBulkImportModal';
import { QuestionExamAppearance } from '../../types';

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
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [hideAnswers, setHideAnswers] = useState(false);
  const [selfTestChoices, setSelfTestChoices] = useState<Record<string, number>>({});

  // Admin inline metadata editor
  const [showMetaEdit, setShowMetaEdit] = useState(false);
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDate, setMetaDate] = useState('');
  const [metaStatus, setMetaStatus] = useState<UniversalContentStatus>('published');
  const [metaAccess, setMetaAccess] = useState<UniversalAccessLevel>('free');
  const [savingMeta, setSavingMeta] = useState(false);

  // Admin inline question editor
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
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [movingQuestionId, setMovingQuestionId] = useState<string | null>(null);
  const [moveTargetId, setMoveTargetId] = useState<string>('');

  // MathSymbolToolbar cursor refs
  const [activeMathTarget, setActiveMathTarget] = useState<string>('question');
  const qTextRef = useRef<HTMLTextAreaElement | null>(null);
  const qOpt0Ref = useRef<HTMLInputElement | null>(null);
  const qOpt1Ref = useRef<HTMLInputElement | null>(null);
  const qOpt2Ref = useRef<HTMLInputElement | null>(null);
  const qOpt3Ref = useRef<HTMLInputElement | null>(null);
  const qShortRef = useRef<HTMLInputElement | null>(null);
  const qExpRef = useRef<HTMLTextAreaElement | null>(null);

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

  if (!isOpen || !format) return null;

  const isLockedForStudent = !isAdmin && (format.accessLevel === 'locked' || format.accessLevel === 'premium');
  const readCount = activeQuestions.filter((q) => readQuestionIds.includes(q.id)).length;
  const readPercent = activeQuestions.length > 0 ? Math.round((readCount / activeQuestions.length) * 100) : 0;

  const openMetaEditor = () => {
    setMetaTitle(format.titleBn);
    setMetaDate(format.subtitleBn || '');
    setMetaStatus(format.status);
    setMetaAccess(format.accessLevel);
    setShowMetaEdit(true);
  };

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!metaTitle.trim()) return;
    setSavingMeta(true);
    try {
      await universalFormatService.updateFormat(format.id, {
        titleBn: metaTitle.trim(),
        titleEn: metaTitle.trim(),
        subtitleBn: metaDate.trim(),
        subtitleEn: metaDate.trim(),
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
      negativeMarks: 0.5,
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
      negativeMarks: q.negativeMarks ?? 0.5,
      imageUrl: q.imageUrl || '',
      examAppearances: q.examAppearances || [],
      referenceBook: q.referenceBook || '',
    });
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion || !editingQuestion.questionBn.trim()) {
      onShowToast('প্রশ্নের টেক্সট প্রদান করা আবশ্যক');
      return;
    }
    const cleanOptions = editingQuestion.optionsBn.map((o, idx) => o.trim() || `অপশন ${OPTION_LABELS_BN[idx]}`);
    const correctAnswerBn = cleanOptions[editingQuestion.correctIndex] || cleanOptions[0];

    setSavingQuestion(true);
    try {
      if (editingQuestion.id) {
        await universalFormatService.updateQuestion(format.id, editingQuestion.id, {
          questionBn: editingQuestion.questionBn.trim(),
          optionsBn: cleanOptions,
          correctIndex: editingQuestion.correctIndex,
          correctAnswerBn,
          explanationBn: editingQuestion.explanationBn.trim(),
          shortcutFormulaBn: editingQuestion.shortcutFormulaBn.trim(),
          tags: [editingQuestion.subjectTag.trim() || format.titleBn],
          marks: Number(editingQuestion.marks) || 1,
          negativeMarks: Number(editingQuestion.negativeMarks ?? 0.5),
          imageUrl: editingQuestion.imageUrl.trim(),
          examAppearances: editingQuestion.examAppearances.length > 0 ? editingQuestion.examAppearances : undefined,
          referenceBook: editingQuestion.referenceBook.trim() || undefined,
        });
        onShowToast('প্রশ্ন সফলভাবে আপডেট করা হয়েছে');
      } else {
        await universalFormatService.addQuestion(format.id, {
          questionBn: editingQuestion.questionBn.trim(),
          questionType: 'mcq',
          optionsBn: cleanOptions,
          correctIndex: editingQuestion.correctIndex,
          correctAnswerBn,
          explanationBn: editingQuestion.explanationBn.trim(),
          shortcutFormulaBn: editingQuestion.shortcutFormulaBn.trim(),
          tags: [editingQuestion.subjectTag.trim() || format.titleBn],
          marks: Number(editingQuestion.marks) || 1,
          negativeMarks: Number(editingQuestion.negativeMarks ?? 0.5),
          imageUrl: editingQuestion.imageUrl.trim(),
          examAppearances: editingQuestion.examAppearances.length > 0 ? editingQuestion.examAppearances : undefined,
          referenceBook: editingQuestion.referenceBook.trim() || undefined,
          status: 'published',
          order: activeQuestions.length + 1,
        });
        onShowToast('নতুন প্রশ্ন সফলভাবে যোগ করা হয়েছে');
      }
      setEditingQuestion(null);
    } catch (err: any) {
      onShowToast(err?.message || 'প্রশ্ন সংরক্ষণে সমস্যা হয়েছে');
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleUploadQuestionImage = async (file: File) => {
    if (!editingQuestion) return;
    setUploadingImage(true);
    try {
      const uploaded = await universalFormatService.uploadMedia(file, 'image');
      setEditingQuestion((prev) => (prev ? { ...prev, imageUrl: uploaded.url } : null));
      onShowToast('প্রশ্নের ছবি সফলভাবে আপলোড হয়েছে');
    } catch (err: any) {
      onShowToast(err?.message || 'ছবি আপলোড ব্যর্থ হয়েছে');
    } finally {
      setUploadingImage(false);
    }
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

  return (
    <AdaptiveModalPortal isOpen={isOpen && Boolean(format)} onClose={onClose} baseZIndex={80} bottomSheetOnMobile>
      <div className="bg-[#F1F5F9] dark:bg-[#0B1120] w-full max-w-2xl max-h-full sm:max-h-[94dvh] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#27354F] shadow-2xl flex flex-col min-h-0 overflow-hidden animate-in fade-in duration-150">
        {/* Header */}
        <div className="bg-white dark:bg-[#131C31] px-4 py-3.5 border-b border-slate-200 dark:border-[#27354F] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-black text-sm flex items-center justify-center shrink-0">
              {serialBn}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                {format.titleBn}
              </h2>
              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                <span className="truncate">{format.subtitleBn || contextLabel || (mode === 'subject' ? 'বিষয়ভিত্তিক প্রশ্নব্যাংক' : 'বিসিএস প্রিলিমিনারি')}</span>
                <span>•</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold tabular-nums">
                  মোট {toBengaliDigits(activeQuestions.length)} টি প্রশ্ন
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="বন্ধ করুন"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Reading Progress & Controls Strip */}
        <div className="bg-white dark:bg-[#131C31] px-4 py-2.5 border-b border-slate-200/80 dark:border-[#27354F] space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-700 dark:text-slate-200">
                পড়া হয়েছে: <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">{toBengaliDigits(readCount)} / {toBengaliDigits(activeQuestions.length)}</span>
              </span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-black text-[10px] tabular-nums">
                {toBengaliDigits(readPercent)}%
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setHideAnswers((v) => !v);
                  setSelfTestChoices({});
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                  hideAnswers
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                {hideAnswers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{hideAnswers ? 'উত্তর দেখুন' : 'উত্তর লুকান'}</span>
              </button>

              {activeQuestions.length > 0 && !isLockedForStudent && (
                <button
                  type="button"
                  onClick={() => onStartPracticeExam(format, activeQuestions)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-2xs cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>পরীক্ষা দিন</span>
                </button>
              )}
            </div>
          </div>

          <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all duration-300 rounded-full"
              style={{ width: `${readPercent}%` }}
            />
          </div>

          {/* Search & Tag Filters */}
          {activeQuestions.length > 0 && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="প্রশ্ন বা ব্যাখ্যা খুঁজুন..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 outline-none focus:border-blue-500"
                />
              </div>

              {availableTags.length > 1 && (
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
                  <button
                    type="button"
                    onClick={() => setSelectedTag('all')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer ${
                      selectedTag === 'all'
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    সব ({toBengaliDigits(activeQuestions.length)})
                  </button>
                  {availableTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setSelectedTag(tag)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer ${
                        selectedTag === tag
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Admin Toolbar */}
          {isAdmin && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <button
                type="button"
                onClick={openAddQuestion}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ নতুন প্রশ্ন</span>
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
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-[11px] font-bold border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                <span>তথ্য এডিট</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  const nextAccess: UniversalAccessLevel = format.accessLevel === 'locked' ? 'free' : 'locked';
                  await universalFormatService.updateFormat(format.id, { accessLevel: nextAccess });
                  onShowToast(nextAccess === 'locked' ? 'লক করা হয়েছে' : 'আনলক (ফ্রি) করা হয়েছে');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-[11px] font-bold border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                {format.accessLevel === 'locked' ? (
                  <>
                    <LockOpen className="w-3.5 h-3.5 text-emerald-600" />
                    <span>আনলক করুন</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 text-amber-600" />
                    <span>লক করুন</span>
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

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-3.5 sm:p-4 space-y-3">
          {/* Admin Inline Metadata Form */}
          {isAdmin && showMetaEdit && (
            <form
              onSubmit={handleSaveMeta}
              className="bg-white dark:bg-[#131C31] rounded-2xl p-3.5 border-2 border-blue-500/40 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-blue-700 dark:text-blue-400 flex items-center gap-1.5">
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
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    তারিখ / সাবটাইটেল
                  </label>
                  <input
                    type="text"
                    value={metaDate}
                    onChange={(e) => setMetaDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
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
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none"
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
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none"
                    ariaLabel="অ্যাক্সেস লেভেল"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingMeta}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingMeta ? 'সংরক্ষণ হচ্ছে...' : 'তথ্য সংরক্ষণ করুন'}</span>
              </button>
            </form>
          )}

          {/* Admin Inline Question Form */}
          {isAdmin && editingQuestion && (
            <form
              onSubmit={handleSaveQuestion}
              className="bg-white dark:bg-[#131C31] rounded-2xl p-4 border-2 border-blue-500/50 shadow-md space-y-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-blue-700 dark:text-blue-400">
                  {editingQuestion.id ? 'প্রশ্ন সম্পাদনা করুন' : 'নতুন প্রশ্ন যোগ করুন'}
                </h4>
                <button
                  type="button"
                  onClick={() => setEditingQuestion(null)}
                  className="text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  বাতিল
                </button>
              </div>

              <MathSymbolToolbar
                compact
                activeTargetId={activeMathTarget}
                onSelectTargetId={setActiveMathTarget}
                targets={[
                  {
                    id: 'question',
                    label: 'প্রশ্ন',
                    value: editingQuestion.questionBn,
                    onChange: (val) =>
                      setEditingQuestion((prev) => (prev ? { ...prev, questionBn: val } : prev)),
                    elementRef: qTextRef,
                  },
                  ...OPTION_LABELS_BN.map((lbl, idx) => ({
                    id: `opt${idx}`,
                    label: `অপশন ${lbl}`,
                    value: editingQuestion.optionsBn[idx] || '',
                    onChange: (val: string) =>
                      setEditingQuestion((prev) => {
                        if (!prev) return prev;
                        const nextOpts = [...prev.optionsBn] as [string, string, string, string];
                        nextOpts[idx] = val;
                        return { ...prev, optionsBn: nextOpts };
                      }),
                    elementRef: [qOpt0Ref, qOpt1Ref, qOpt2Ref, qOpt3Ref][idx],
                  })),
                  {
                    id: 'explanation',
                    label: 'ব্যাখ্যা',
                    value: editingQuestion.explanationBn,
                    onChange: (val) =>
                      setEditingQuestion((prev) => (prev ? { ...prev, explanationBn: val } : prev)),
                    elementRef: qExpRef,
                  },
                  {
                    id: 'shortcut',
                    label: 'শর্টকাট',
                    value: editingQuestion.shortcutFormulaBn,
                    onChange: (val) =>
                      setEditingQuestion((prev) => (prev ? { ...prev, shortcutFormulaBn: val } : prev)),
                    elementRef: qShortRef,
                  },
                ] satisfies MathTargetField[]}
              />

              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  প্রশ্ন *
                </label>
                <textarea
                  ref={qTextRef}
                  rows={2}
                  value={editingQuestion.questionBn}
                  onFocus={() => setActiveMathTarget('question')}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, questionBn: e.target.value })}
                  placeholder="এখানে প্রশ্ন লিখুন..."
                  className="font-math w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {OPTION_LABELS_BN.map((lbl, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingQuestion({ ...editingQuestion, correctIndex: idx })}
                      className={`w-7 h-7 rounded-lg text-xs font-black shrink-0 border cursor-pointer transition-all ${
                        editingQuestion.correctIndex === idx
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                      title="সঠিক উত্তর হিসেবে নির্বাচন করুন"
                    >
                      {lbl}
                    </button>
                    <input
                      ref={[qOpt0Ref, qOpt1Ref, qOpt2Ref, qOpt3Ref][idx]}
                      type="text"
                      value={editingQuestion.optionsBn[idx]}
                      onFocus={() => setActiveMathTarget(`opt${idx}`)}
                      onChange={(e) => {
                        const nextOpts = [...editingQuestion.optionsBn] as [string, string, string, string];
                        nextOpts[idx] = e.target.value;
                        setEditingQuestion({ ...editingQuestion, optionsBn: nextOpts });
                      }}
                      placeholder={`অপশন ${lbl}`}
                      className="font-math flex-1 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
                    />
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                টিপস: সবুজ চিহ্নিত ({OPTION_LABELS_BN[editingQuestion.correctIndex]}) অপশনটি সঠিক উত্তর হিসেবে সেট করা আছে।
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    বিষয় / ট্যাগ
                  </label>
                  <input
                    type="text"
                    value={editingQuestion.subjectTag}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, subjectTag: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    শর্টকাট সূত্র (ঐচ্ছিক)
                  </label>
                  <input
                    ref={qShortRef}
                    type="text"
                    value={editingQuestion.shortcutFormulaBn}
                    onFocus={() => setActiveMathTarget('shortcut')}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, shortcutFormulaBn: e.target.value })}
                    className="font-math w-full px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  বিস্তারিত ব্যাখ্যা
                </label>
                <textarea
                  ref={qExpRef}
                  rows={2}
                  value={editingQuestion.explanationBn}
                  onFocus={() => setActiveMathTarget('explanation')}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, explanationBn: e.target.value })}
                  placeholder="সঠিক উত্তরের ব্যাখ্যা লিখুন..."
                  className="font-math w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

                <ExamAppearancesEditor
                  appearances={editingQuestion.examAppearances}
                  onChangeAppearances={(next) =>
                    setEditingQuestion({ ...editingQuestion, examAppearances: next })
                  }
                  referenceBook={editingQuestion.referenceBook}
                  onChangeReferenceBook={(next) =>
                    setEditingQuestion({ ...editingQuestion, referenceBook: next })
                  }
                  compact
                />

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
                  <span>প্রশ্নের ছবি / ডায়াগ্রাম (ঐচ্ছিক)</span>
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={editingQuestion.imageUrl}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, imageUrl: e.target.value })}
                    placeholder="ছবির URL বা আপলোড করুন..."
                    className="flex-1 min-w-[160px] px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
                  />
                  <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingImage ? 'আপলোড হচ্ছে...' : 'ছবি আপলোড'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      disabled={uploadingImage}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadQuestionImage(f);
                        e.currentTarget.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
                {editingQuestion.imageUrl && (
                  <div className="relative inline-block mt-1">
                    <img
                      src={editingQuestion.imageUrl}
                      alt="প্রশ্নের ছবি প্রিভিউ"
                      className="max-h-32 rounded-xl border border-slate-200 dark:border-slate-700 object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setEditingQuestion({ ...editingQuestion, imageUrl: '' })}
                      className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow cursor-pointer"
                      title="ছবি সরান"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={savingQuestion}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingQuestion ? 'সংরক্ষণ হচ্ছে...' : 'প্রশ্ন সংরক্ষণ করুন'}</span>
              </button>
            </form>
          )}

          {/* Topic Study Notes & Key Points Card (for স্পেশাল ফিচার & অধ্যায়ভিত্তিক টপিকস) */}
          {Array.isArray(format.metadata?.studyNotesBn) &&
            format.metadata.studyNotesBn.length > 0 &&
            !isLockedForStudent && (
              <div className="bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/80 dark:from-emerald-950/45 dark:via-[#131C31] dark:to-teal-950/35 rounded-2xl p-3.5 sm:p-4 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                      <BookOpen className="w-4 h-4" />
                    </span>
                    <div>
                      <h4 className="text-xs sm:text-sm font-extrabold text-emerald-950 dark:text-emerald-100">
                        টপিক সারসংক্ষেপ ও গুরুত্বপূর্ণ নোট
                      </h4>
                      {format.subtitleBn && (
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
                          {format.subtitleBn}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 text-[10px] font-bold shrink-0">
                    স্টাডি নোট
                  </span>
                </div>

                <ul className="space-y-1.5 pt-1">
                  {(format.metadata.studyNotesBn as string[]).map((note, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200 leading-relaxed bg-white/80 dark:bg-[#0D1528]/70 px-3 py-2 rounded-xl border border-emerald-100/80 dark:border-emerald-900/40"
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

          {/* Locked notice for student */}
          {isLockedForStudent ? (
            <div className="bg-white dark:bg-[#131C31] rounded-2xl p-6 border border-amber-200 dark:border-amber-800/60 text-center space-y-2.5">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 mx-auto flex items-center justify-center">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">এই সেটটি বর্তমানে লক করা রয়েছে</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
                অ্যাডমিন অনুমোদিত প্রিমিয়াম বা নির্ধারিত সময়ে এই প্রশ্ন সেটটি আনলক করা হবে।
              </p>
            </div>
          ) : filteredQuestions.length === 0 ? (
            <div className="bg-white dark:bg-[#131C31] rounded-2xl p-7 border border-emerald-100 dark:border-[#27354F] text-center space-y-2.5">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center">
                {activeQuestions.length === 0 ? <Sparkles className="w-5.5 h-5.5" /> : <BookOpen className="w-5.5 h-5.5" />}
              </div>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                {activeQuestions.length === 0
                  ? 'শিগগিরই এই সেটে নতুন প্রশ্ন যুক্ত হচ্ছে!'
                  : 'অনুসন্ধানের সাথে মিলে এমন কোনো প্রশ্ন পাওয়া যায়নি'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                {activeQuestions.length === 0
                  ? 'আমাদের অভিজ্ঞ শিক্ষকমণ্ডলী ও একাডেমিক টিম এই সেটের জন্য মানসম্মত ও আপডেটেড প্রশ্ন প্রস্তুত করছেন। হতাশ হবেন না, খুব শিগগিরই এখানে নিয়মিত প্রশ্ন ও বিস্তারিত ব্যাখ্যা যুক্ত করা হবে!'
                  : 'অন্য কোনো শব্দ দিয়ে খুঁজে দেখুন অথবা সার্চ বক্স খালি করে সব প্রশ্ন দেখুন।'}
              </p>
              {isAdmin && activeQuestions.length === 0 && (
                <button
                  type="button"
                  onClick={openAddQuestion}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold mt-2 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>প্রথম প্রশ্ন যোগ করুন</span>
                </button>
              )}
            </div>
          ) : (
            filteredQuestions.map((q, idx) => {
              const isRead = readQuestionIds.includes(q.id);
              const correctIdx =
                typeof q.correctIndex === 'number'
                  ? q.correctIndex
                  : Math.max(0, q.optionsBn.findIndex((o) => o === q.correctAnswerBn));
              const selfChoice = selfTestChoices[q.id];
              const revealAnswer = !hideAnswers || selfChoice !== undefined;

              return (
                <div
                  key={q.id}
                  className="bg-white dark:bg-[#131C31] rounded-2xl p-3.5 sm:p-4 border border-slate-200 dark:border-[#27354F] shadow-2xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-lg bg-blue-600 text-white text-[11px] font-black tabular-nums">
                        প্রশ্ন {toBengaliDigits(idx + 1)}
                      </span>
                      {Array.isArray(q.tags) && q.tags[0] && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold">
                          {q.tags[0]}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleQuestionRead(format.id, q.id, !isRead)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                          isRead
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{isRead ? 'পড়া হয়েছে' : 'পড়ুন ✓'}</span>
                      </button>

                      {isAdmin && (
                        <>
                          {!searchQuery.trim() && selectedTag === 'all' && (
                            <>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleReorderQuestion(idx, 'up')}
                                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 disabled:opacity-35 cursor-pointer"
                                title="উপরে নিন"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === activeQuestions.length - 1}
                                onClick={() => handleReorderQuestion(idx, 'down')}
                                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 disabled:opacity-35 cursor-pointer"
                                title="নিচে নিন"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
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
                              className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 hover:bg-amber-100 cursor-pointer"
                              title="অন্য প্রশ্নপত্রে সরান"
                            >
                              <ArrowRightLeft className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditQuestion(q)}
                            className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 hover:bg-blue-100 cursor-pointer"
                            title="প্রশ্ন এডিট"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuestion(q.id)}
                            className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-100 cursor-pointer"
                            title="প্রশ্ন মুছুন"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {isAdmin && movingQuestionId === q.id && resolvedMoveTargets.length > 0 && (
                    <div className="p-2.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 text-xs">
                      <div className="flex-1">
                        <AutoPositionSelect
                          value={moveTargetId}
                          onChange={(val) => setMoveTargetId(val)}
                          options={resolvedMoveTargets.map((t) => ({ value: t.id, label: t.titleBn }))}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-xs font-bold text-slate-800 dark:text-slate-100"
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

                  <div className="font-math text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-relaxed">
                    <MathMarkdownRenderer content={q.questionBn} inline />
                  </div>

                  {((q.examAppearances && q.examAppearances.length > 0) || q.referenceBook || q.examSourceBn) && (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                      {(q.examAppearances || []).map((app, aIdx) => (
                        <span key={aIdx} className="font-bold text-amber-700 dark:text-amber-300">
                          {app.examName} · {app.year}
                          {app.boardOrSet ? ` (${app.boardOrSet})` : ''}
                        </span>
                      ))}
                      {q.examSourceBn && <span>· {q.examSourceBn}</span>}
                      {q.referenceBook && <span>· রেফারেন্স: {q.referenceBook}</span>}
                    </div>
                  )}

                  {q.imageUrl && (
                    <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 p-1.5">
                      <img
                        src={q.imageUrl}
                        alt="প্রশ্ন সংযুক্ত ছবি"
                        className="max-h-56 w-auto mx-auto rounded-lg object-contain"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {q.optionsBn.map((opt, optIdx) => {
                      const isCorrectOpt = optIdx === correctIdx;
                      const isChosen = selfChoice === optIdx;
                      let optClass =
                        'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200';
                      if (revealAnswer) {
                        if (isCorrectOpt) {
                          optClass =
                            'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-600 text-emerald-900 dark:text-emerald-200 font-bold';
                        } else if (isChosen && !isCorrectOpt) {
                          optClass =
                            'bg-rose-50 dark:bg-rose-950/40 border-rose-400 dark:border-rose-600 text-rose-900 dark:text-rose-200';
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => {
                            if (hideAnswers && selfChoice === undefined) {
                              setSelfTestChoices((prev) => ({ ...prev, [q.id]: optIdx }));
                            }
                            if (!isRead) {
                              onToggleQuestionRead(format.id, q.id, true);
                            }
                          }}
                          className={`text-left px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 transition-all cursor-pointer ${optClass}`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-6 h-6 rounded-lg flex items-center justify-center font-black text-[11px] shrink-0 ${
                                revealAnswer && isCorrectOpt
                                  ? 'bg-emerald-600 text-white'
                                  : revealAnswer && isChosen && !isCorrectOpt
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600'
                              }`}
                            >
                              {OPTION_LABELS_BN[optIdx] || optIdx + 1}
                            </span>
                            <span className="font-math break-words leading-snug">
                              <MathMarkdownRenderer content={opt} inline />
                            </span>
                          </div>
                          {revealAnswer && isCorrectOpt && (
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {revealAnswer && (q.explanationBn || q.shortcutFormulaBn) && (
                    <div className="p-2.5 rounded-xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/50 text-xs text-blue-950 dark:text-blue-200 space-y-1">
                      <div className="font-bold text-blue-800 dark:text-blue-300 flex items-center gap-1">
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>ব্যাখ্যা ও সমাধান</span>
                      </div>
                      {q.explanationBn && (
                        <div className="font-math leading-relaxed">
                          <MathMarkdownRenderer content={q.explanationBn} />
                        </div>
                      )}
                      {q.shortcutFormulaBn && (
                        <div className="font-math font-bold text-indigo-700 dark:text-indigo-300">
                          শর্টকাট: <MathMarkdownRenderer content={q.shortcutFormulaBn} inline />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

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
    </AdaptiveModalPortal>
  );
};
