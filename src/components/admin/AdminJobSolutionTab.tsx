import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Briefcase,
  Layers,
  Calendar,
  FileText,
  HelpCircle,
  Plus,
  Trash2,
  Edit2,
  Lock,
  LockOpen,
  ArrowUp,
  ArrowDown,
  ArrowRightLeft,
  CheckCircle2,
  AlertTriangle,
  X,
  Search,
  Shield,
  RefreshCw,
  Settings,
  Image as ImageIcon,
  Upload,
} from 'lucide-react';
import { UserProfile } from '../../types';
import {
  FormatQuestionItem,
  UniversalAccessLevel,
  UniversalContentStatus,
  UniversalEditorTab,
  UniversalFormatRecord,
} from '../../types/universalFormat';
import { universalFormatService } from '../../services/universalFormatService';
import { bcsPreliminaryService, toBengaliDigits } from '../../services/bcsPreliminaryService';
import { useAdminEdit } from '../../context/AdminEditContext';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { AutoPositionSelect } from '../common/AutoPositionSelect';
import { CalendarDatePicker } from '../common/CalendarDatePicker';
import { BcsQuestionSetModal } from '../bcs/BcsQuestionSetModal';
import { UniversalFormatEditorModal } from './universal/UniversalFormatEditorModal';
import { MathSymbolToolbar, MathTargetField } from '../common/MathSymbolToolbar';

interface AdminJobSolutionTabProps {
  user: UserProfile | null;
}

type AdminJobSectionId =
  | 'bcs_preli'
  | 'teacher_recruitment'
  | 'bank_jobs'
  | 'ministries'
  | 'edu_officer'
  | 'judicial'
  | 'admission';

type SubTab = 'categories' | 'years' | 'papers' | 'questions';

const SECTION_DEFINITIONS: {
  id: AdminJobSectionId;
  labelBn: string;
  prefix: string;
  iconName: string;
}[] = [
  { id: 'bcs_preli', labelBn: 'বিসিএস প্রিলি', prefix: 'bcs_', iconName: 'Award' },
  { id: 'teacher_recruitment', labelBn: 'শিক্ষক নিয়োগ', prefix: 'tr_', iconName: 'GraduationCap' },
  { id: 'bank_jobs', labelBn: 'ব্যাংক জবস', prefix: 'bank_', iconName: 'Landmark' },
  { id: 'ministries', labelBn: 'বিভিন্ন মন্ত্রণালয়', prefix: 'min_', iconName: 'Building2' },
  { id: 'edu_officer', labelBn: 'শিক্ষা অফিসার', prefix: 'edu_', iconName: 'GraduationCap' },
  { id: 'judicial', labelBn: 'জুডিসিয়াল সার্ভিস', prefix: 'jud_', iconName: 'Scale' },
  { id: 'admission', labelBn: 'ভর্তি পরীক্ষা', prefix: 'adm_', iconName: 'BookOpen' },
];

const OPTION_LABELS_BN = ['ক', 'খ', 'গ', 'ঘ'];

function resolveRecordSection(fmt: UniversalFormatRecord): AdminJobSectionId | null {
  const sec = fmt.metadata?.section;
  if (
    sec === 'bcs_preli' ||
    sec === 'teacher_recruitment' ||
    sec === 'bank_jobs' ||
    sec === 'ministries' ||
    sec === 'edu_officer' ||
    sec === 'judicial' ||
    sec === 'admission'
  ) {
    return sec;
  }
  if (fmt.id.startsWith('bcs_')) return 'bcs_preli';
  if (fmt.id.startsWith('tr_')) return 'teacher_recruitment';
  if (fmt.id.startsWith('bank_')) return 'bank_jobs';
  if (fmt.id.startsWith('min_')) return 'ministries';
  if (fmt.id.startsWith('edu_')) return 'edu_officer';
  if (fmt.id.startsWith('jud_')) return 'judicial';
  if (fmt.id.startsWith('adm_')) return 'admission';
  return null;
}

export const AdminJobSolutionTab: React.FC<AdminJobSolutionTabProps> = ({ user }) => {
  const { isAdmin } = useAdminEdit();
  const [selectedSection, setSelectedSection] = useState<AdminJobSectionId>('bcs_preli');
  const [activeSubTab, setActiveSubTab] = useState<SubTab>('categories');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPaperFilter, setSelectedPaperFilter] = useState<string>('all');
  const [serviceTick, setServiceTick] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ msg: string; isError?: boolean } | null>(null);

  // Format Create/Edit Modal (Category / Year / Paper)
  const [formatModal, setFormatModal] = useState<{
    open: boolean;
    kind: 'category' | 'year' | 'paper';
    editing: UniversalFormatRecord | null;
  }>({ open: false, kind: 'category', editing: null });
  const [formTitle, setFormTitle] = useState('');
  const [formSubtitle, setFormSubtitle] = useState('');
  const [formYear, setFormYear] = useState<number>(2026);
  const [formCategoryId, setFormCategoryId] = useState('');
  const [formAccess, setFormAccess] = useState<UniversalAccessLevel>('free');
  const [formStatus, setFormStatus] = useState<UniversalContentStatus>('published');
  const [savingFormat, setSavingFormat] = useState(false);

  // Question Create/Edit Modal
  const [questionModal, setQuestionModal] = useState<{
    open: boolean;
    formatId: string;
    editing: FormatQuestionItem | null;
  }>({ open: false, formatId: '', editing: null });
  const [qTextBn, setQTextBn] = useState('');
  const [qOptions, setQOptions] = useState<[string, string, string, string]>(['', '', '', '']);
  const [qCorrectIdx, setQCorrectIdx] = useState(0);
  const [qExplanation, setQExplanation] = useState('');
  const [qShortcut, setQShortcut] = useState('');
  const [qImageUrl, setQImageUrl] = useState('');
  const [qStatus, setQStatus] = useState<UniversalContentStatus>('published');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingQuestion, setSavingQuestion] = useState(false);

  // MathSymbolToolbar cursor refs
  const [activeMathTarget, setActiveMathTarget] = useState<string>('question');
  const qTextRef = useRef<HTMLTextAreaElement | null>(null);
  const qOpt0Ref = useRef<HTMLInputElement | null>(null);
  const qOpt1Ref = useRef<HTMLInputElement | null>(null);
  const qOpt2Ref = useRef<HTMLInputElement | null>(null);
  const qOpt3Ref = useRef<HTMLInputElement | null>(null);
  const qExpRef = useRef<HTMLTextAreaElement | null>(null);
  const qShortRef = useRef<HTMLInputElement | null>(null);

  // Move question state
  const [moveSource, setMoveSource] = useState<{ formatId: string; questionId: string } | null>(null);
  const [moveTargetFormatId, setMoveTargetFormatId] = useState('');

  // Question Set Modal & Advanced Universal Editor Modal
  const [questionSetModalId, setQuestionSetModalId] = useState<string | null>(null);
  const [advancedEditorFormatId, setAdvancedEditorFormatId] = useState<string | null>(null);
  const [advancedEditorTab, setAdvancedEditorTab] = useState<UniversalEditorTab>('questions');
  const [readProgress, setReadProgress] = useState<Record<string, string[]>>(() =>
    bcsPreliminaryService.getCachedReadingProgress()
  );

  const showToast = (msg: string, isError = false) => {
    setToastMessage({ msg, isError });
    setTimeout(() => setToastMessage(null), 3200);
  };

  useEffect(() => {
    universalFormatService.syncWithBackend();
    const unsub = universalFormatService.subscribe(() => {
      setServiceTick((t) => t + 1);
    });
    return () => unsub();
  }, []);

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      await universalFormatService.syncWithBackend();
      setServiceTick((t) => t + 1);
      showToast('সার্ভার ডাটাবেস থেকে সব তথ্য হালনাগাদ হয়েছে');
    } catch (err: any) {
      showToast(err?.message || 'সার্ভার সিঙ্ক ব্যর্থ হয়েছে', true);
    } finally {
      setIsSyncing(false);
    }
  };

  const allJobFormats = useMemo(() => {
    return universalFormatService.getAllFormats(true, 'job_solution');
  }, [serviceTick]);

  const sectionFormats = useMemo(() => {
    return allJobFormats
      .filter((f) => resolveRecordSection(f) === selectedSection)
      .sort((a, b) => (a.order || 999) - (b.order || 999));
  }, [allJobFormats, selectedSection]);

  const categories = useMemo(() => {
    if (selectedSection === 'bcs_preli') {
      return sectionFormats.filter((f) => f.id.startsWith('bcs_subj_'));
    }
    return sectionFormats.filter((f) => f.metadata?.subType === 'category');
  }, [sectionFormats, selectedSection]);

  const years = useMemo(() => {
    return sectionFormats.filter((f) => f.metadata?.subType === 'year');
  }, [sectionFormats]);

  const papers = useMemo(() => {
    if (selectedSection === 'bcs_preli') {
      return sectionFormats.filter(
        (f) => f.id.startsWith('bcs_prev_') || f.id.startsWith('bcs_custom_') || f.id.startsWith('bcs_model_special_')
      );
    }
    return sectionFormats.filter((f) => f.metadata?.subType === 'paper');
  }, [sectionFormats, selectedSection]);

  const questionContainers = useMemo(() => {
    return [...papers, ...categories];
  }, [papers, categories]);

  const allSectionQuestions = useMemo(() => {
    const rows: { format: UniversalFormatRecord; question: FormatQuestionItem; idxInFormat: number; totalInFormat: number }[] = [];
    questionContainers.forEach((fmt) => {
      if (selectedPaperFilter !== 'all' && fmt.id !== selectedPaperFilter) return;
      const activeQs = (fmt.questions || []).filter((q) => q && !q.isDeleted);
      activeQs.forEach((q, idx) => {
        if (searchQuery.trim()) {
          const s = searchQuery.toLowerCase().trim();
          const match =
            q.questionBn.toLowerCase().includes(s) ||
            (q.explanationBn || '').toLowerCase().includes(s) ||
            q.optionsBn.some((o) => o.toLowerCase().includes(s));
          if (!match) return;
        }
        rows.push({
          format: fmt,
          question: q,
          idxInFormat: idx,
          totalInFormat: activeQs.length,
        });
      });
    });
    return rows;
  }, [questionContainers, selectedPaperFilter, searchQuery]);

  const totalSectionQuestionsCount = useMemo(() => {
    const seen = new Set<string>();
    sectionFormats.forEach((fmt) => {
      (fmt.questions || []).forEach((q) => {
        if (q && !q.isDeleted) seen.add(q.id);
      });
    });
    return seen.size;
  }, [sectionFormats]);

  if (!isAdmin || !user) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-rose-200 dark:border-rose-900 text-center space-y-3">
        <Shield className="w-10 h-10 text-rose-500 mx-auto" />
        <h3 className="text-base font-bold text-slate-900 dark:text-white">অনুমোদন প্রয়োজন</h3>
        <p className="text-xs text-slate-500">
          এই অ্যাডমিন কন্ট্রোল প্যানেলটি শুধুমাত্র অনুমোদিত অ্যাডমিনদের জন্য সংরক্ষিত।
        </p>
      </div>
    );
  }

  const sectionMeta = SECTION_DEFINITIONS.find((s) => s.id === selectedSection)!;

  // ============================================================================
  // FORMAT CRUD (Categories / Years / Question Papers)
  // ============================================================================
  const openCreateFormatModal = (kind: 'category' | 'year' | 'paper', editing: UniversalFormatRecord | null) => {
    setFormTitle(
      editing?.titleBn ||
        (kind === 'year' ? `${toBengaliDigits(2026)} সালের পরীক্ষার প্রশ্নপত্র` : '')
    );
    setFormSubtitle(
      String(editing?.metadata?.examDate || editing?.subtitleBn || '')
    );
    setFormYear(
      editing?.metadata?.year !== undefined ? Number(editing.metadata.year) : 2026
    );
    setFormCategoryId(
      editing?.metadata?.categoryId || categories[0]?.id || ''
    );
    setFormAccess(editing?.accessLevel || 'free');
    setFormStatus(editing?.status || 'published');
    setFormatModal({ open: true, kind, editing });
  };

  const handleSaveFormat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    setSavingFormat(true);
    try {
      const { kind, editing } = formatModal;
      if (editing) {
        await universalFormatService.updateFormat(editing.id, {
          titleBn: formTitle.trim(),
          titleEn: formTitle.trim(),
          subtitleBn: formSubtitle.trim(),
          subtitleEn: formSubtitle.trim(),
          accessLevel: formAccess,
          status: formStatus,
          metadata: {
            ...(editing.metadata || {}),
            section: selectedSection,
            subType: kind,
            ...(kind === 'year' ? { year: formYear } : {}),
            ...(kind === 'paper'
              ? {
                  categoryId: formCategoryId,
                  year: formYear,
                  examDate: formSubtitle.trim() || `${toBengaliDigits(formYear)} সাল`,
                }
              : {}),
          },
        });
        showToast('সফলভাবে আপডেট করা হয়েছে');
      } else {
        const ts = Date.now();
        let newId = '';
        let order = sectionFormats.length + 1;
        let metadata: Record<string, any> = { section: selectedSection, subType: kind };

        if (selectedSection === 'bcs_preli') {
          if (kind === 'category') {
            newId = `bcs_subj_${ts}`;
            order = 101 + categories.length;
          } else if (kind === 'paper') {
            newId = `bcs_prev_${ts}`;
            order = 11 + papers.length;
            metadata = { ...metadata, examDate: formSubtitle.trim() };
          } else {
            newId = `bcs_yr_${formYear}_${ts}`;
          }
        } else {
          const typeSlug = kind === 'category' ? 'cat' : kind === 'year' ? 'yr' : 'paper';
          newId =
            kind === 'year'
              ? `${sectionMeta.prefix}${typeSlug}_${formYear}_${ts}`
              : `${sectionMeta.prefix}${typeSlug}_${ts}`;
          if (kind === 'year') metadata.year = formYear;
          if (kind === 'paper') {
            metadata.categoryId = formCategoryId;
            metadata.year = formYear;
            metadata.examDate = formSubtitle.trim() || `${toBengaliDigits(formYear)} সাল`;
          }
        }

        await universalFormatService.createFormat({
          id: newId,
          key: newId,
          categoryGroup: 'job_solution',
          titleBn: formTitle.trim(),
          titleEn: formTitle.trim(),
          subtitleBn:
            formSubtitle.trim() ||
            (kind === 'year' ? String(formYear) : sectionMeta.labelBn),
          subtitleEn: formSubtitle.trim() || sectionMeta.labelBn,
          iconName:
            kind === 'year' ? 'Calendar' : kind === 'paper' ? 'FileText' : sectionMeta.iconName,
          themeColor: 'from-emerald-600 to-teal-700',
          order,
          accessLevel: formAccess,
          status: formStatus,
          metadata,
        });
        showToast('নতুন আইটেম সফলভাবে ডাটাবেসে যুক্ত হয়েছে');
      }
      setFormatModal({ open: false, kind: 'category', editing: null });
    } catch (err: any) {
      showToast(err?.message || 'সংরক্ষণ ব্যর্থ হয়েছে', true);
    } finally {
      setSavingFormat(false);
    }
  };

  const handleToggleLock = async (fmt: UniversalFormatRecord) => {
    try {
      const nextAccess: UniversalAccessLevel =
        fmt.accessLevel === 'locked' || fmt.accessLevel === 'premium' ? 'free' : 'locked';
      await universalFormatService.updateFormat(fmt.id, { accessLevel: nextAccess });
      showToast(nextAccess === 'locked' ? 'লক করা হয়েছে' : 'আনলক (ফ্রি) করা হয়েছে');
    } catch (err: any) {
      showToast(err?.message || 'অ্যাক্সেস আপডেট ব্যর্থ হয়েছে', true);
    }
  };

  const handleDeleteFormat = async (fmt: UniversalFormatRecord) => {
    try {
      const ok = await universalFormatService.deleteFormat(fmt.id, true);
      if (ok) {
        showToast(`"${fmt.titleBn}" স্থায়ীভাবে মুছে ফেলা হয়েছে`);
      } else {
        showToast('মুছে ফেলা ব্যর্থ হয়েছে', true);
      }
    } catch (err: any) {
      showToast(err?.message || 'মুছে ফেলা ব্যর্থ হয়েছে', true);
    }
  };

  const handleReorderFormats = async (
    list: UniversalFormatRecord[],
    idx: number,
    dir: -1 | 1
  ) => {
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const copy = [...list];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    try {
      const ok = await universalFormatService.reorderFormats(copy.map((f) => f.id));
      if (ok) {
        showToast('ক্রম আপডেট ও সংরক্ষিত হয়েছে');
      } else {
        showToast('ক্রম সংরক্ষণ ব্যর্থ হয়েছে', true);
      }
    } catch (err: any) {
      showToast(err?.message || 'ক্রম আপডেট ব্যর্থ হয়েছে', true);
    }
  };

  // ============================================================================
  // QUESTION CRUD + IMAGE UPLOAD + REORDER + MOVE
  // ============================================================================
  const openQuestionModal = (formatId?: string, editing?: FormatQuestionItem | null) => {
    const fallbackId =
      formatId ||
      (selectedPaperFilter !== 'all' ? selectedPaperFilter : questionContainers[0]?.id || '');
    if (!fallbackId) {
      showToast('প্রশ্ন যোগ করার আগে অন্তত একটি প্রশ্নপত্র বা ক্যাটাগরি তৈরি করুন');
      return;
    }
    if (editing) {
      const opts = [...(editing.optionsBn || ['', '', '', ''])];
      while (opts.length < 4) opts.push('');
      const cIdx =
        typeof editing.correctIndex === 'number'
          ? editing.correctIndex
          : Math.max(0, opts.findIndex((o) => o === editing.correctAnswerBn));
      setQTextBn(editing.questionBn);
      setQOptions([opts[0], opts[1], opts[2], opts[3]]);
      setQCorrectIdx(cIdx);
      setQExplanation(editing.explanationBn || '');
      setQShortcut(editing.shortcutFormulaBn || '');
      setQImageUrl(editing.imageUrl || '');
      setQStatus(editing.status || 'published');
    } else {
      setQTextBn('');
      setQOptions(['', '', '', '']);
      setQCorrectIdx(0);
      setQExplanation('');
      setQShortcut('');
      setQImageUrl('');
      setQStatus('published');
    }
    setQuestionModal({ open: true, formatId: fallbackId, editing: editing || null });
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionModal.formatId || !qTextBn.trim()) return;
    setSavingQuestion(true);
    try {
      const cleanOpts = qOptions.map((o, i) => o.trim() || `অপশন ${OPTION_LABELS_BN[i]}`);
      const correctAnswerBn = cleanOpts[qCorrectIdx] || cleanOpts[0];
      if (questionModal.editing) {
        await universalFormatService.updateQuestion(
          questionModal.formatId,
          questionModal.editing.id,
          {
            questionBn: qTextBn.trim(),
            optionsBn: cleanOpts,
            correctIndex: qCorrectIdx,
            correctAnswerBn,
            explanationBn: qExplanation.trim(),
            shortcutFormulaBn: qShortcut.trim(),
            imageUrl: qImageUrl.trim(),
            status: qStatus,
          }
        );
        showToast('প্রশ্ন আপডেট করা হয়েছে');
      } else {
        await universalFormatService.addQuestion(questionModal.formatId, {
          questionBn: qTextBn.trim(),
          questionType: 'mcq',
          optionsBn: cleanOpts,
          correctIndex: qCorrectIdx,
          correctAnswerBn,
          explanationBn: qExplanation.trim(),
          shortcutFormulaBn: qShortcut.trim(),
          imageUrl: qImageUrl.trim(),
          marks: 1,
          negativeMarks: 0.25,
          status: qStatus,
          order: 999,
        });
        showToast('নতুন প্রশ্ন ডাটাবেসে যুক্ত হয়েছে');
      }
      setQuestionModal({ open: false, formatId: '', editing: null });
    } catch (err: any) {
      showToast(err?.message || 'প্রশ্ন সংরক্ষণ ব্যর্থ হয়েছে', true);
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleUploadQImage = async (file: File) => {
    setUploadingImage(true);
    try {
      const res = await universalFormatService.uploadMedia(file, 'image');
      setQImageUrl(res.url);
      showToast('ছবি সফলভাবে আপলোড হয়েছে');
    } catch (err: any) {
      showToast(err?.message || 'ছবি আপলোড ব্যর্থ হয়েছে', true);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleReorderQInFormat = async (
    fmt: UniversalFormatRecord,
    idx: number,
    dir: -1 | 1
  ) => {
    const active = (fmt.questions || []).filter((q) => q && !q.isDeleted);
    const target = idx + dir;
    if (target < 0 || target >= active.length) return;
    const copy = [...active];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    try {
      await universalFormatService.reorderSubItems(
        fmt.id,
        'questions',
        copy.map((q) => q.id)
      );
      showToast('প্রশ্নের ক্রম আপডেট হয়েছে');
    } catch (err: any) {
      showToast(err?.message || 'প্রশ্নের ক্রম আপডেট ব্যর্থ হয়েছে', true);
    }
  };

  const handleMoveQuestionConfirm = async () => {
    if (!moveSource || !moveTargetFormatId) return;
    try {
      const ok = await universalFormatService.moveQuestion(
        moveSource.formatId,
        moveSource.questionId,
        moveTargetFormatId
      );
      if (ok) {
        setMoveSource(null);
        setMoveTargetFormatId('');
        showToast('প্রশ্নটি সফলভাবে স্থানান্তর করা হয়েছে');
      } else {
        showToast('স্থানান্তর ব্যর্থ হয়েছে', true);
      }
    } catch (err: any) {
      showToast(err?.message || 'স্থানান্তর ব্যর্থ হয়েছে', true);
    }
  };

  const filterListBySearch = (list: UniversalFormatRecord[]) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (f) =>
        f.titleBn.toLowerCase().includes(q) ||
        (f.subtitleBn || '').toLowerCase().includes(q)
    );
  };

  const activeQuestionSetFormat = questionSetModalId
    ? universalFormatService.getFormatById(questionSetModalId) || null
    : null;

  return (
    <div className="space-y-4">
      {/* Unified Single-DB Banner & Section Selector */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                জব সলিউশন ও ভর্তি পরীক্ষা ম্যানেজমেন্ট (একক ডাটাবেস)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                ড্যাশবোর্ডের সকল পরিবর্তন সরাসরি হোম পেজ ও অ্যাপের লাইভ সেকশনে আপডেট হয়
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleManualSync}
            disabled={isSyncing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>সিঙ্ক করুন</span>
          </button>
        </div>

        {/* 7 Section Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {SECTION_DEFINITIONS.map((sec) => {
            const active = selectedSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => {
                  setSelectedSection(sec.id);
                  setSelectedPaperFilter('all');
                  setSearchQuery('');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
                  active
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-emerald-50'
                }`}
              >
                {sec.labelBn}
              </button>
            );
          })}
        </div>

        {/* Dynamic Live Counters (Zero Fake Numbers) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50">
            <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">ক্যাটাগরি / বিষয়</div>
            <div className="text-base font-black text-slate-900 dark:text-white tabular-nums">
              {toBengaliDigits(categories.length)} টি
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-800/50">
            <div className="text-[10px] font-bold text-blue-700 dark:text-blue-300">সাল</div>
            <div className="text-base font-black text-slate-900 dark:text-white tabular-nums">
              {toBengaliDigits(years.length)} টি
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-800/50">
            <div className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300">প্রশ্নপত্র / পরীক্ষা</div>
            <div className="text-base font-black text-slate-900 dark:text-white tabular-nums">
              {toBengaliDigits(papers.length)} টি
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50">
            <div className="text-[10px] font-bold text-amber-700 dark:text-amber-300">মোট প্রশ্ন (ডাটাবেস)</div>
            <div className="text-base font-black text-slate-900 dark:text-white tabular-nums">
              {toBengaliDigits(totalSectionQuestionsCount)} টি
            </div>
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs & Search / Create Actions */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-2.5">
          {[
            { id: 'categories' as SubTab, label: 'ক্যাটাগরি / বিষয়', icon: Layers, count: categories.length },
            ...(selectedSection !== 'bcs_preli'
              ? [{ id: 'years' as SubTab, label: 'সাল সমূহ', icon: Calendar, count: years.length }]
              : []),
            { id: 'papers' as SubTab, label: 'প্রশ্নপত্র / পরীক্ষা', icon: FileText, count: papers.length },
            { id: 'questions' as SubTab, label: 'সব প্রশ্ন', icon: HelpCircle, count: totalSectionQuestionsCount },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveSubTab(tab.id);
                  setSearchQuery('');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                <span className={`px-1.5 py-0.5 rounded-md text-[10px] tabular-nums ${active ? 'bg-white/20 text-white' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'}`}>
                  {toBengaliDigits(tab.count)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="খুঁজুন..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-emerald-500"
            />
          </div>

          {activeSubTab === 'questions' && questionContainers.length > 0 && (
            <div className="w-full sm:w-56">
              <AutoPositionSelect
                value={selectedPaperFilter}
                onChange={(val) => setSelectedPaperFilter(val)}
                options={[
                  { value: 'all', label: 'সকল প্রশ্নপত্র ও বিষয়' },
                  ...questionContainers.map((c) => ({ value: c.id, label: c.titleBn })),
                ]}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                ariaLabel="প্রশ্নপত্র ফিল্টার"
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              if (activeSubTab === 'questions') {
                openQuestionModal();
              } else {
                const kind =
                  activeSubTab === 'years'
                    ? 'year'
                    : activeSubTab === 'papers'
                    ? 'paper'
                    : 'category';
                openCreateFormatModal(kind, null);
              }
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>
              {activeSubTab === 'questions'
                ? 'নতুন প্রশ্ন যোগ করুন'
                : activeSubTab === 'years'
                ? 'নতুন সাল'
                : activeSubTab === 'papers'
                ? 'নতুন প্রশ্নপত্র'
                : 'নতুন ক্যাটাগরি / বিষয়'}
            </span>
          </button>
        </div>

        {/* LISTS FOR CATEGORIES, YEARS, PAPERS */}
        {activeSubTab !== 'questions' && (
          <div className="space-y-2">
            {(() => {
              const sourceList =
                activeSubTab === 'categories'
                  ? categories
                  : activeSubTab === 'years'
                  ? years
                  : papers;
              const visible = filterListBySearch(sourceList);
              if (visible.length === 0) {
                return (
                  <div className="py-8 text-center text-xs font-bold text-slate-400">
                    কোনো রেকর্ড পাওয়া যায়নি।
                  </div>
                );
              }
              return visible.map((fmt, idx) => {
                const activeQCount = (fmt.questions || []).filter((q) => q && !q.isDeleted).length;
                const isLocked = fmt.accessLevel === 'locked' || fmt.accessLevel === 'premium';
                const linkedPaperCount =
                  activeSubTab === 'categories'
                    ? papers.filter((p) => p.metadata?.categoryId === fmt.id).length
                    : activeSubTab === 'years'
                    ? papers.filter((p) => p.metadata?.year === fmt.metadata?.year).length
                    : 0;

                return (
                  <div
                    key={fmt.id}
                    className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-black text-xs flex items-center justify-center shrink-0">
                        {toBengaliDigits(idx + 1)}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white break-words">
                            {fmt.titleBn}
                          </h4>
                          {fmt.status === 'draft' && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                              Draft
                            </span>
                          )}
                          {isLocked && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-[10px] font-bold">
                              Locked
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          {activeSubTab === 'papers'
                            ? `মোট প্রশ্ন: ${toBengaliDigits(activeQCount)} টি • ${fmt.subtitleBn || sectionMeta.labelBn}`
                            : activeSubTab === 'years'
                            ? `প্রশ্নপত্র: ${toBengaliDigits(linkedPaperCount)} টি`
                            : `প্রশ্নপত্র: ${toBengaliDigits(linkedPaperCount)} টি • সরাসরি প্রশ্ন: ${toBengaliDigits(activeQCount)} টি`}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1 shrink-0">
                      {(activeSubTab === 'papers' || activeSubTab === 'categories') && (
                        <>
                          <button
                            type="button"
                            onClick={() => setQuestionSetModalId(fmt.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer"
                          >
                            প্রশ্ন ({toBengaliDigits(activeQCount)})
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAdvancedEditorFormatId(fmt.id);
                              setAdvancedEditorTab('questions');
                            }}
                            className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 cursor-pointer"
                            title="উন্নত এডিটর (PDF / ভিডিও / পরীক্ষা)"
                          >
                            <Settings className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}

                      {!searchQuery.trim() && (
                        <>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleReorderFormats(sourceList, idx, -1)}
                            className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 disabled:opacity-35 cursor-pointer"
                            title="উপরে নিন"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === sourceList.length - 1}
                            onClick={() => handleReorderFormats(sourceList, idx, 1)}
                            className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 disabled:opacity-35 cursor-pointer"
                            title="নিচে নিন"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => handleToggleLock(fmt)}
                        className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-amber-600 cursor-pointer"
                        title={isLocked ? 'আনলক করুন' : 'লক করুন'}
                      >
                        {isLocked ? <Lock className="w-3.5 h-3.5" /> : <LockOpen className="w-3.5 h-3.5 text-emerald-600" />}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          openCreateFormatModal(
                            activeSubTab === 'years' ? 'year' : activeSubTab === 'papers' ? 'paper' : 'category',
                            fmt
                          )
                        }
                        className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-blue-600 cursor-pointer"
                        title="সম্পাদনা"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteFormat(fmt)}
                        className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                        title="মুছুন"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        )}

        {/* QUESTIONS BANK TAB */}
        {activeSubTab === 'questions' && (
          <div className="space-y-2.5">
            {allSectionQuestions.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className="text-xs font-bold text-slate-500">
                  এই সেকশনে এখনো কোনো প্রশ্ন নেই।
                </p>
                <button
                  type="button"
                  onClick={() => openQuestionModal()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>প্রথম প্রশ্ন যুক্ত করুন</span>
                </button>
              </div>
            ) : (
              allSectionQuestions.map(({ format: fmt, question: q, idxInFormat, totalInFormat }, rowIdx) => (
                <div
                  key={`${fmt.id}_${q.id}`}
                  className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-black tabular-nums">
                        #{toBengaliDigits(rowIdx + 1)}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold">
                        {fmt.titleBn}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {!searchQuery.trim() && (
                        <>
                          <button
                            type="button"
                            disabled={idxInFormat === 0}
                            onClick={() => handleReorderQInFormat(fmt, idxInFormat, -1)}
                            className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 disabled:opacity-35 cursor-pointer"
                            title="উপরে নিন"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idxInFormat === totalInFormat - 1}
                            onClick={() => handleReorderQInFormat(fmt, idxInFormat, 1)}
                            className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 disabled:opacity-35 cursor-pointer"
                            title="নিচে নিন"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}

                      {questionContainers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const target = questionContainers.find((c) => c.id !== fmt.id);
                            setMoveSource({ formatId: fmt.id, questionId: q.id });
                            setMoveTargetFormatId(target?.id || '');
                          }}
                          className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 cursor-pointer"
                          title="অন্য প্রশ্নপত্রে সরান"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openQuestionModal(fmt.id, q)}
                        className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 cursor-pointer"
                        title="এডিট"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await universalFormatService.deleteQuestion(fmt.id, q.id, true);
                            showToast('প্রশ্নটি মুছে ফেলা হয়েছে');
                          } catch (err: any) {
                            showToast(err?.message || 'প্রশ্ন মুছে ফেলা ব্যর্থ হয়েছে', true);
                          }
                        }}
                        className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 cursor-pointer"
                        title="মুছুন"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {moveSource?.questionId === q.id && moveSource.formatId === fmt.id && (
                    <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 text-xs">
                      <div className="flex-1">
                        <AutoPositionSelect
                          value={moveTargetFormatId}
                          onChange={(val) => setMoveTargetFormatId(val)}
                          options={questionContainers
                            .filter((c) => c.id !== fmt.id)
                            .map((c) => ({ value: c.id, label: c.titleBn }))}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 text-xs font-bold"
                          ariaLabel="টার্গেট প্রশ্নপত্র"
                        />
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={handleMoveQuestionConfirm}
                          className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold cursor-pointer"
                        >
                          স্থানান্তর করুন
                        </button>
                        <button
                          type="button"
                          onClick={() => setMoveSource(null)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 font-bold cursor-pointer"
                        >
                          বাতিল
                        </button>
                      </div>
                    </div>
                  )}

                  <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    {q.questionBn}
                  </p>
                  {q.imageUrl && (
                    <img
                      src={q.imageUrl}
                      alt="প্রশ্নের ছবি"
                      className="max-h-28 rounded-lg border border-slate-200 dark:border-slate-700 object-contain"
                    />
                  )}
                  <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                    {q.optionsBn.map((opt, oIdx) => {
                      const isCorrect =
                        typeof q.correctIndex === 'number'
                          ? oIdx === q.correctIndex
                          : opt === q.correctAnswerBn;
                      return (
                        <div
                          key={oIdx}
                          className={`px-2 py-1 rounded-lg border ${
                            isCorrect
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-800 dark:text-emerald-200 font-bold'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {OPTION_LABELS_BN[oIdx]}. {opt}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Format Create/Edit Modal */}
      <AdaptiveModalPortal
        isOpen={formatModal.open}
        onClose={() => setFormatModal({ open: false, kind: 'category', editing: null })}
        baseZIndex={85}
        bottomSheetOnMobile
      >
        <form
          onSubmit={handleSaveFormat}
          className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl max-w-md w-full p-5 space-y-3 border border-slate-200 dark:border-slate-800 shadow-xl max-h-full overflow-y-auto"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              {formatModal.editing
                ? 'সম্পাদনা করুন'
                : formatModal.kind === 'year'
                ? 'নতুন সাল যোগ করুন'
                : formatModal.kind === 'paper'
                ? 'নতুন প্রশ্নপত্র তৈরি করুন'
                : 'নতুন ক্যাটাগরি / বিষয়'}
            </h3>
            <button
              type="button"
              onClick={() => setFormatModal({ open: false, kind: 'category', editing: null })}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2.5 text-xs">
            {(formatModal.kind === 'year' || formatModal.kind === 'paper') && (
              <div>
                <label className="font-bold block mb-1">সাল (Year)</label>
                <input
                  type="number"
                  min={1990}
                  max={2035}
                  value={formYear}
                  onChange={(e) => {
                    const y = parseInt(e.target.value, 10) || 2026;
                    setFormYear(y);
                    if (formatModal.kind === 'year' && !formatModal.editing) {
                      setFormTitle(`${toBengaliDigits(y)} সালের পরীক্ষার প্রশ্নপত্র`);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
            )}

            <div>
              <label className="font-bold block mb-1">শিরোনাম (বাংলা) *</label>
              <input
                type="text"
                required
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="font-bold block mb-1">পরীক্ষার তারিখ</label>
              <CalendarDatePicker
                value={formSubtitle}
                onChange={(val) => setFormSubtitle(val)}
                onYearChange={(y) => {
                  const parsed = parseInt(y, 10);
                  if (!Number.isNaN(parsed)) setFormYear(parsed);
                }}
                outputFormat="DD/MM/YYYY"
                placeholder="ক্যালেন্ডার থেকে তারিখ নির্বাচন করুন"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                ariaLabel="পরীক্ষার তারিখ"
              />
            </div>

            {formatModal.kind === 'paper' && categories.length > 0 && selectedSection !== 'bcs_preli' && (
              <div>
                <label className="font-bold block mb-1">ক্যাটাগরি</label>
                <AutoPositionSelect
                  value={formCategoryId}
                  onChange={(val) => setFormCategoryId(val)}
                  options={categories.map((c) => ({ value: c.id, label: c.titleBn }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  ariaLabel="ক্যাটাগরি"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-bold block mb-1">অ্যাক্সেস</label>
                <AutoPositionSelect
                  value={formAccess}
                  onChange={(val) => setFormAccess(val as UniversalAccessLevel)}
                  options={[
                    { value: 'free', label: 'ফ্রি (Free)' },
                    { value: 'locked', label: 'লকড (Locked)' },
                    { value: 'premium', label: 'প্রিমিয়াম' },
                  ]}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  ariaLabel="অ্যাক্সেস"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">স্ট্যাটাস</label>
                <AutoPositionSelect
                  value={formStatus}
                  onChange={(val) => setFormStatus(val as UniversalContentStatus)}
                  options={[
                    { value: 'published', label: 'পাবলিশড' },
                    { value: 'draft', label: 'ড্রাফট' },
                  ]}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  ariaLabel="স্ট্যাটাস"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormatModal({ open: false, kind: 'category', editing: null })}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={savingFormat}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {savingFormat ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
            </button>
          </div>
        </form>
      </AdaptiveModalPortal>

      {/* Question Add/Edit Modal */}
      <AdaptiveModalPortal
        isOpen={questionModal.open}
        onClose={() => setQuestionModal({ open: false, formatId: '', editing: null })}
        baseZIndex={90}
        bottomSheetOnMobile
      >
        <form
          onSubmit={handleSaveQuestion}
          className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl max-w-lg w-full p-5 space-y-3 border border-slate-200 dark:border-slate-800 shadow-xl max-h-full overflow-y-auto"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              {questionModal.editing ? 'প্রশ্ন সম্পাদনা করুন' : 'নতুন প্রশ্ন যোগ করুন'}
            </h3>
            <button
              type="button"
              onClick={() => setQuestionModal({ open: false, formatId: '', editing: null })}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2.5 text-xs">
            {!questionModal.editing && (
              <div>
                <label className="font-bold block mb-1">টার্গেট প্রশ্নপত্র / বিষয়</label>
                <AutoPositionSelect
                  value={questionModal.formatId}
                  onChange={(val) => setQuestionModal((p) => ({ ...p, formatId: val }))}
                  options={questionContainers.map((c) => ({ value: c.id, label: c.titleBn }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  ariaLabel="টার্গেট প্রশ্নপত্র"
                />
              </div>
            )}

            <MathSymbolToolbar
              compact
              activeTargetId={activeMathTarget}
              onSelectTargetId={setActiveMathTarget}
              targets={[
                {
                  id: 'question',
                  label: 'প্রশ্ন',
                  value: qTextBn,
                  onChange: setQTextBn,
                  elementRef: qTextRef,
                },
                ...OPTION_LABELS_BN.map((lbl, idx) => ({
                  id: `opt${idx}`,
                  label: `অপশন ${lbl}`,
                  value: qOptions[idx] || '',
                  onChange: (val: string) => {
                    const next = [...qOptions] as [string, string, string, string];
                    next[idx] = val;
                    setQOptions(next);
                  },
                  elementRef: [qOpt0Ref, qOpt1Ref, qOpt2Ref, qOpt3Ref][idx],
                })),
                {
                  id: 'explanation',
                  label: 'ব্যাখ্যা',
                  value: qExplanation,
                  onChange: setQExplanation,
                  elementRef: qExpRef,
                },
                {
                  id: 'shortcut',
                  label: 'শর্টকাট',
                  value: qShortcut,
                  onChange: setQShortcut,
                  elementRef: qShortRef,
                },
              ] satisfies MathTargetField[]}
            />

            <div>
              <label className="font-bold block mb-1">প্রশ্ন *</label>
              <textarea
                ref={qTextRef}
                rows={2}
                required
                value={qTextBn}
                onFocus={() => setActiveMathTarget('question')}
                onChange={(e) => setQTextBn(e.target.value)}
                placeholder="প্রশ্নের টেক্সট লিখুন..."
                className="font-math w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {OPTION_LABELS_BN.map((lbl, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setQCorrectIdx(idx)}
                    className={`w-7 h-7 rounded-lg font-black shrink-0 border cursor-pointer ${
                      qCorrectIdx === idx
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                    }`}
                    title="সঠিক উত্তর"
                  >
                    {lbl}
                  </button>
                  <input
                    ref={[qOpt0Ref, qOpt1Ref, qOpt2Ref, qOpt3Ref][idx]}
                    type="text"
                    value={qOptions[idx]}
                    onFocus={() => setActiveMathTarget(`opt${idx}`)}
                    onChange={(e) => {
                      const next = [...qOptions] as [string, string, string, string];
                      next[idx] = e.target.value;
                      setQOptions(next);
                    }}
                    placeholder={`অপশন ${lbl}`}
                    className="font-math flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="font-bold block mb-1">বিস্তারিত ব্যাখ্যা</label>
              <textarea
                ref={qExpRef}
                rows={2}
                value={qExplanation}
                onFocus={() => setActiveMathTarget('explanation')}
                onChange={(e) => setQExplanation(e.target.value)}
                placeholder="সঠিক উত্তরের ব্যাখ্যা..."
                className="font-math w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="font-bold block mb-1">শর্টকাট সূত্র (ঐচ্ছিক)</label>
                <input
                  ref={qShortRef}
                  type="text"
                  value={qShortcut}
                  onFocus={() => setActiveMathTarget('shortcut')}
                  onChange={(e) => setQShortcut(e.target.value)}
                  className="font-math w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">স্ট্যাটাস</label>
                <AutoPositionSelect
                  value={qStatus}
                  onChange={(val) => setQStatus(val as UniversalContentStatus)}
                  options={[
                    { value: 'published', label: 'পাবলিশড' },
                    { value: 'draft', label: 'ড্রাফট' },
                  ]}
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  ariaLabel="প্রশ্নের স্ট্যাটাস"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold flex items-center gap-1">
                <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
                <span>প্রশ্নের ছবি (ঐচ্ছিক)</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={qImageUrl}
                  onChange={(e) => setQImageUrl(e.target.value)}
                  placeholder="ছবির URL বা আপলোড করুন..."
                  className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
                <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingImage ? '...' : 'আপলোড'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    disabled={uploadingImage}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadQImage(f);
                      e.currentTarget.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              </div>
              {qImageUrl && (
                <div className="relative inline-block">
                  <img
                    src={qImageUrl}
                    alt="প্রিভিউ"
                    className="max-h-28 rounded-xl border border-slate-200 object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => setQImageUrl('')}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setQuestionModal({ open: false, formatId: '', editing: null })}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={savingQuestion}
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {savingQuestion ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
            </button>
          </div>
        </form>
      </AdaptiveModalPortal>

      {/* Inline Question Set Viewer & Editor Modal */}
      <BcsQuestionSetModal
        isOpen={Boolean(questionSetModalId && activeQuestionSetFormat)}
        onClose={() => setQuestionSetModalId(null)}
        format={activeQuestionSetFormat}
        serialBn="১"
        mode="previous_exam"
        contextLabel={sectionMeta.labelBn}
        isAdmin={isAdmin}
        readQuestionIds={questionSetModalId ? readProgress[questionSetModalId] || [] : []}
        onToggleQuestionRead={async (fmtId, qId, nextRead) => {
          const updated = await bcsPreliminaryService.toggleQuestionRead(fmtId, qId, nextRead);
          setReadProgress(updated);
        }}
        onStartPracticeExam={() => {
          showToast('অ্যাডমিন প্রিভিউ মোড — সরাসরি সেকশন থেকে পরীক্ষা শুরু করা যাবে');
        }}
        onOpenAdvancedEditor={(fmtId) => {
          setQuestionSetModalId(null);
          setAdvancedEditorFormatId(fmtId);
          setAdvancedEditorTab('questions');
        }}
        onFormatDeleted={() => setServiceTick((t) => t + 1)}
        onShowToast={showToast}
      />

      {/* Advanced Universal Format Editor Modal */}
      <UniversalFormatEditorModal
        isOpen={Boolean(advancedEditorFormatId)}
        formatId={advancedEditorFormatId}
        initialTab={advancedEditorTab}
        onClose={() => setAdvancedEditorFormatId(null)}
        onSaved={() => setServiceTick((t) => t + 1)}
      />

      {toastMessage && (
        <div
          className={`fixed bottom-16 right-5 z-[95] px-4 py-2.5 rounded-xl text-xs font-semibold shadow-lg flex items-center gap-2 ${
            toastMessage.isError ? 'bg-rose-700 text-white' : 'bg-slate-900 text-white'
          }`}
        >
          {toastMessage.isError ? (
            <AlertTriangle className="w-4 h-4 text-rose-200 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toastMessage.msg}</span>
        </div>
      )}
    </div>
  );
};
