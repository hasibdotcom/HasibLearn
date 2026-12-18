import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Layers,
  Save,
  Trash2,
  RotateCcw,
  Plus,
  Edit2,
  Check,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  Eye,
  Settings,
  FileText,
  Video,
  BookOpen,
  Award,
  Globe,
  Calculator,
  Cpu,
  ShieldCheck,
  Compass,
  Brain,
  Scale,
  Flame,
  HelpCircle,
  Sliders,
  Sparkles,
  School,
  GraduationCap,
  Building2,
  Landmark,
  CheckCircle2,
  AlertCircle,
  Lock,
  Unlock,
  Upload,
  ExternalLink,
  Search,
  Image as ImageIcon,
} from 'lucide-react';
import {
  UniversalFormatRecord,
  FormatQuestionItem,
  FormatExamItem,
  FormatVideoItem,
  FormatPdfItem,
  FormatFileItem,
  UniversalEditorTab,
  FormatCategoryGroup,
  UniversalContentStatus,
  UniversalAccessLevel,
} from '../../../types/universalFormat';
import { universalFormatService } from '../../../services/universalFormatService';
import { homeContentService } from '../../../services/jobSolutionService';
import { DynamicCmsIcon } from '../../cms/DynamicCmsIcon';
import { AdaptiveModalPortal } from '../../common/AdaptiveModalPortal';
import { AutoPositionSelect } from '../../common/AutoPositionSelect';
import { MathSymbolToolbar, MathTargetField } from '../../common/MathSymbolToolbar';
import { ExamAppearancesEditor } from '../../question/ExamAppearancesEditor';
import { AdminBulkImportModal } from '../AdminBulkImportModal';

interface UniversalFormatEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  formatId?: string | null;
  initialTab?: UniversalEditorTab;
  onSaved?: (format: UniversalFormatRecord) => void;
}

export const UniversalFormatEditorModal: React.FC<UniversalFormatEditorModalProps> = ({
  isOpen,
  onClose,
  formatId,
  initialTab = 'overview',
  onSaved,
}) => {
  const [activeTab, setActiveTab] = useState<UniversalEditorTab>(initialTab);
  const [format, setFormat] = useState<UniversalFormatRecord | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Sub-modals & editing states
  const [editingQuestion, setEditingQuestion] = useState<Partial<FormatQuestionItem> | null>(null);
  const [editingExam, setEditingExam] = useState<Partial<FormatExamItem> | null>(null);
  const [editingVideo, setEditingVideo] = useState<Partial<FormatVideoItem> | null>(null);
  const [editingPdf, setEditingPdf] = useState<Partial<FormatPdfItem> | null>(null);
  const [editingFile, setEditingFile] = useState<Partial<FormatFileItem> | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgressMsg, setUploadProgressMsg] = useState<string | null>(null);
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);

  // Search in tabs
  const [searchQuery, setSearchQuery] = useState('');

  // MathSymbolToolbar cursor refs
  const [activeMathTarget, setActiveMathTarget] = useState<string>('question');
  const qTextRef = useRef<HTMLTextAreaElement | null>(null);
  const qOpt0Ref = useRef<HTMLInputElement | null>(null);
  const qOpt1Ref = useRef<HTMLInputElement | null>(null);
  const qOpt2Ref = useRef<HTMLInputElement | null>(null);
  const qOpt3Ref = useRef<HTMLInputElement | null>(null);
  const qExpRef = useRef<HTMLTextAreaElement | null>(null);
  const qShortRef = useRef<HTMLInputElement | null>(null);

  const loadFormat = (overrideId?: string) => {
    const targetKeyOrId = overrideId || formatId;
    if (targetKeyOrId) {
      const found =
        universalFormatService.getFormatById(targetKeyOrId) ||
        universalFormatService.getFormatByKey(targetKeyOrId);
      if (found) {
        setFormat(JSON.parse(JSON.stringify(found)));
        return;
      }
    }

    const matchedCategory = targetKeyOrId ? homeContentService.getCategoryById(targetKeyOrId) : undefined;
    const mappedGroup: FormatCategoryGroup =
      matchedCategory?.sectionType === 'job_solution'
        ? 'job_solution'
        : matchedCategory?.sectionType === 'subject_prep'
        ? 'subject_prep'
        : matchedCategory?.sectionType === 'chapter_prep'
        ? 'chapter_prep'
        : 'custom';

    const defaultId = targetKeyOrId
      ? targetKeyOrId.startsWith('fmt_')
        ? targetKeyOrId
        : `fmt_${targetKeyOrId}`
      : `fmt_${Date.now()}`;
    const defaultKey = targetKeyOrId || `custom_${Date.now()}`;

    // New format default (preserving passed formatId/category metadata when triggered from a specific hub/category)
    const newFmt: UniversalFormatRecord = {
      id: defaultId,
      key: defaultKey,
      categoryGroup: mappedGroup,
      titleBn: matchedCategory?.titleBn || 'নতুন কনটেন্ট ফরম্যাট',
      titleEn: matchedCategory?.titleEn || matchedCategory?.titleBn || 'New Content Format',
      subtitleBn: matchedCategory?.subtitleBn || 'কাস্টম পরীক্ষা, প্রশ্ন ও রিসোর্স মডিউল',
      subtitleEn: 'Custom exam, questions & resources',
      descriptionBn:
        matchedCategory?.subtitleBn ||
        'এই ফরম্যাটে আপনি কাস্টম প্রশ্ন, ব্যাখ্যা, মডেল টেস্ট, ভিডিও এবং PDF লেকচার শিট পরিচালনা করতে পারবেন।',
      iconName: matchedCategory?.iconName || 'Layers',
      themeColor: 'from-indigo-600 to-purple-700',
      order: 1,
      accessLevel: 'free',
      status: 'published',
      leftTabTitleBn:
        matchedCategory?.leftTabTitle ||
        (mappedGroup === 'job_solution' ? 'সাল ভিত্তিক' : 'অধ্যায় ভিত্তিক'),
      rightTabTitleBn:
        matchedCategory?.rightTabTitle ||
        (mappedGroup === 'chapter_prep' ? 'আপডেট প্রশ্ন' : 'পরীক্ষা ভিত্তিক'),
      questions: [],
      exams: [],
      videos: [],
      pdfs: [],
      files: [],
      isSystemDefault: false,
      isDeleted: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setFormat(newFmt);
  };

  useEffect(() => {
    if (isOpen) {
      loadFormat();
      setActiveTab(initialTab);
      setSaveSuccessMsg(null);
      setErrorMsg(null);
    }
  }, [isOpen, formatId, initialTab]);

  if (!isOpen || !format) return null;

  const showSuccess = (msg: string) => {
    setSaveSuccessMsg(msg);
    setTimeout(() => setSaveSuccessMsg(null), 3500);
  };

  const handleSaveWholeFormat = async () => {
    if (!format.titleBn.trim()) {
      setErrorMsg('ফরম্যাটের বাংলা শিরোনাম প্রদান করা আবশ্যক।');
      return;
    }
    setIsSaving(true);
    setErrorMsg(null);
    try {
      let saved: UniversalFormatRecord;
      if (universalFormatService.getFormatById(format.id)) {
        saved = await universalFormatService.updateFormat(format.id, format);
      } else {
        saved = await universalFormatService.createFormat(format);
      }
      setFormat(JSON.parse(JSON.stringify(saved)));
      showSuccess(`"${saved.titleBn}" ফরম্যাটটি সফলভাবে ডাটাবেসে সংরক্ষিত হয়েছে!`);
      if (onSaved) onSaved(saved);
    } catch (err: any) {
      setErrorMsg(err.message || 'সংরক্ষণ ব্যর্থ হয়েছে।');
    } finally {
      setIsSaving(false);
    }
  };

  const ensureFormatExists = async (): Promise<UniversalFormatRecord> => {
    const existing =
      universalFormatService.getFormatById(format.id) ||
      universalFormatService.getFormatByKey(format.key);
    if (existing) return existing;
    return await universalFormatService.createFormat(format);
  };

  // --------------------------------------------------------------------------
  // QUESTION HANDLERS
  // --------------------------------------------------------------------------
  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion || !editingQuestion.questionBn?.trim()) return;

    try {
      const activeFormat = await ensureFormatExists();
      const normalizedOpts =
        Array.isArray(editingQuestion.optionsBn) && editingQuestion.optionsBn.length > 0
          ? editingQuestion.optionsBn
          : ['ক', 'খ', 'গ', 'ঘ'];
      const normalizedIndex =
        typeof editingQuestion.correctIndex === 'number' &&
        editingQuestion.correctIndex >= 0 &&
        editingQuestion.correctIndex < normalizedOpts.length
          ? editingQuestion.correctIndex
          : Math.max(
              0,
              normalizedOpts.findIndex((o) => o && o === editingQuestion.correctAnswerBn)
            );
      const normalizedAnswer =
        normalizedOpts[normalizedIndex] || editingQuestion.correctAnswerBn || '';

      if (editingQuestion.id) {
        await universalFormatService.updateQuestion(activeFormat.id, editingQuestion.id, {
          ...editingQuestion,
          optionsBn: normalizedOpts,
          correctIndex: normalizedIndex,
          correctAnswerBn: normalizedAnswer,
        });
      } else {
        await universalFormatService.addQuestion(activeFormat.id, {
          questionBn: editingQuestion.questionBn,
          questionEn: editingQuestion.questionEn || '',
          questionType: editingQuestion.questionType || 'mcq',
          optionsBn: normalizedOpts,
          correctAnswerBn: normalizedAnswer,
          correctIndex: normalizedIndex,
          marks: Number(editingQuestion.marks) || 1,
          negativeMarks: Number(editingQuestion.negativeMarks) || 0.25,
          explanationBn: editingQuestion.explanationBn || '',
          shortcutFormulaBn: editingQuestion.shortcutFormulaBn || '',
          imageUrl: editingQuestion.imageUrl || '',
          examAppearances: editingQuestion.examAppearances || [],
          referenceBook: editingQuestion.referenceBook || '',
          status: editingQuestion.status || 'published',
          order: editingQuestion.order || activeFormat.questions.length + 1,
        });
      }
      setEditingQuestion(null);
      loadFormat(activeFormat.id);
      const updated = universalFormatService.getFormatById(activeFormat.id);
      if (updated && onSaved) onSaved(updated);
      showSuccess('প্রশ্ন সফলভাবে সংরক্ষিত হয়েছে!');
    } catch (err: any) {
      setErrorMsg(err.message || 'প্রশ্ন সংরক্ষণে ত্রুটি।');
    }
  };

  const handleReorderQuestion = async (qId: string, direction: 'up' | 'down') => {
    try {
      const active = format.questions.filter((q) => !q.isDeleted);
      const idx = active.findIndex((q) => q.id === qId);
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (idx < 0 || targetIdx < 0 || targetIdx >= active.length) return;
      const reordered = [...active];
      const [item] = reordered.splice(idx, 1);
      reordered.splice(targetIdx, 0, item);
      await universalFormatService.reorderSubItems(
        format.id,
        'questions',
        reordered.map((q) => q.id)
      );
      loadFormat(format.id);
      showSuccess('প্রশ্নের ক্রম আপডেট হয়েছে।');
    } catch (err: any) {
      setErrorMsg(err.message || 'ক্রম পরিবর্তনে ত্রুটি।');
    }
  };

  const handleDeleteQuestion = async (qId: string) => {
    if (!window.confirm('আপনি কি এই প্রশ্নটি মুছে ফেলতে চান?')) return;
    try {
      await universalFormatService.deleteQuestion(format.id, qId);
      loadFormat(format.id);
      const updated = universalFormatService.getFormatById(format.id);
      if (updated && onSaved) onSaved(updated);
      showSuccess('প্রশ্নটি মুছে ফেলা হয়েছে।');
    } catch (err: any) {
      setErrorMsg(err.message || 'প্রশ্ন মুছতে ত্রুটি।');
    }
  };

  // --------------------------------------------------------------------------
  // EXAM HANDLERS
  // --------------------------------------------------------------------------
  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExam || !editingExam.titleBn?.trim()) return;

    try {
      const activeFormat = await ensureFormatExists();
      if (editingExam.id) {
        await universalFormatService.updateExam(activeFormat.id, editingExam.id, editingExam);
      } else {
        await universalFormatService.addExam(activeFormat.id, {
          titleBn: editingExam.titleBn,
          titleEn: editingExam.titleEn || '',
          examType: editingExam.examType || 'model_test',
          durationMinutes: Number(editingExam.durationMinutes) || 45,
          totalMarks: Number(editingExam.totalMarks) || 50,
          passMarks: Number(editingExam.passMarks) || 20,
          negativeMarkRatio: Number(editingExam.negativeMarkRatio) || 0.25,
          questionIds: editingExam.questionIds || [],
          instructionsBn: editingExam.instructionsBn || '',
          accessLevel: editingExam.accessLevel || 'free',
          status: editingExam.status || 'published',
          order: editingExam.order || activeFormat.exams.length + 1,
        });
      }
      setEditingExam(null);
      loadFormat(activeFormat.id);
      const updated = universalFormatService.getFormatById(activeFormat.id);
      if (updated && onSaved) onSaved(updated);
      showSuccess('পরীক্ষা সফলভাবে সংরক্ষিত হয়েছে!');
    } catch (err: any) {
      setErrorMsg(err.message || 'পরীক্ষা সংরক্ষণে ত্রুটি।');
    }
  };

  // --------------------------------------------------------------------------
  // VIDEO HANDLERS
  // --------------------------------------------------------------------------
  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVideo || !editingVideo.titleBn?.trim()) return;

    try {
      const activeFormat = await ensureFormatExists();
      if (editingVideo.id) {
        await universalFormatService.updateVideo(activeFormat.id, editingVideo.id, editingVideo);
      } else {
        await universalFormatService.addVideo(activeFormat.id, {
          titleBn: editingVideo.titleBn,
          titleEn: editingVideo.titleEn || '',
          descriptionBn: editingVideo.descriptionBn || '',
          videoProvider: editingVideo.videoProvider || 'youtube',
          videoUrl: editingVideo.videoUrl || '',
          durationMinutes: Number(editingVideo.durationMinutes) || 30,
          isFreePreview: Boolean(editingVideo.isFreePreview),
          order: editingVideo.order || activeFormat.videos.length + 1,
          status: editingVideo.status || 'published',
        });
      }
      setEditingVideo(null);
      loadFormat(activeFormat.id);
      const updated = universalFormatService.getFormatById(activeFormat.id);
      if (updated && onSaved) onSaved(updated);
      showSuccess('ভিডিও ক্লাস সংরক্ষিত হয়েছে!');
    } catch (err: any) {
      setErrorMsg(err.message || 'ভিডিও সংরক্ষণে ত্রুটি।');
    }
  };

  // --------------------------------------------------------------------------
  // PDF HANDLERS
  // --------------------------------------------------------------------------
  const handleSavePdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPdf || !editingPdf.titleBn?.trim()) return;

    try {
      const activeFormat = await ensureFormatExists();
      if (editingPdf.id) {
        await universalFormatService.updatePdf(activeFormat.id, editingPdf.id, editingPdf);
      } else {
        await universalFormatService.addPdf(activeFormat.id, {
          titleBn: editingPdf.titleBn,
          titleEn: editingPdf.titleEn || '',
          descriptionBn: editingPdf.descriptionBn || '',
          pdfUrl: editingPdf.pdfUrl || '',
          fileSize: editingPdf.fileSize || '৩.২ MB',
          pagesCount: Number(editingPdf.pagesCount) || 10,
          isPremium: Boolean(editingPdf.isPremium),
          order: editingPdf.order || activeFormat.pdfs.length + 1,
          status: editingPdf.status || 'published',
        });
      }
      setEditingPdf(null);
      loadFormat(activeFormat.id);
      const updated = universalFormatService.getFormatById(activeFormat.id);
      if (updated && onSaved) onSaved(updated);
      showSuccess('PDF লেকচার শিট সংরক্ষিত হয়েছে!');
    } catch (err: any) {
      setErrorMsg(err.message || 'PDF সংরক্ষণে ত্রুটি।');
    }
  };

  // --------------------------------------------------------------------------
  // FILE HANDLERS
  // --------------------------------------------------------------------------
  const handleSaveFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFile || !editingFile.fileTitleBn?.trim()) return;

    try {
      const activeFormat = await ensureFormatExists();
      if (editingFile.id) {
        await universalFormatService.updateFile(activeFormat.id, editingFile.id, editingFile);
      } else {
        await universalFormatService.addFile(activeFormat.id, {
          fileName: editingFile.fileName || 'file',
          fileTitleBn: editingFile.fileTitleBn,
          fileType: editingFile.fileType || 'pdf',
          fileUrl: editingFile.fileUrl || '',
          fileSize: editingFile.fileSize || '১.৫ MB',
          descriptionBn: editingFile.descriptionBn || '',
          order: editingFile.order || activeFormat.files.length + 1,
          status: editingFile.status || 'published',
        });
      }
      setEditingFile(null);
      loadFormat(activeFormat.id);
      const updated = universalFormatService.getFormatById(activeFormat.id);
      if (updated && onSaved) onSaved(updated);
      showSuccess('ফাইল সংরক্ষিত হয়েছে!');
    } catch (err: any) {
      setErrorMsg(err.message || 'ফাইল সংরক্ষণে ত্রুটি।');
    }
  };

  const navTabs: { id: UniversalEditorTab; labelBn: string; icon: any; count?: number }[] = [
    { id: 'overview', labelBn: 'সারসংক্ষেপ', icon: Sparkles },
    { id: 'questions', labelBn: 'প্রশ্নসমূহ', icon: Layers, count: format.questions.filter((q) => !q.isDeleted).length },
    { id: 'explanations', labelBn: 'ব্যাখ্যা ও সমাধান', icon: HelpCircle },
    { id: 'exams', labelBn: 'মডেল টেস্ট ও পরীক্ষা', icon: Award, count: format.exams.filter((e) => !e.isDeleted).length },
    { id: 'videos', labelBn: 'ভিডিও ক্লাস', icon: Video, count: format.videos.filter((v) => !v.isDeleted).length },
    { id: 'pdfs', labelBn: 'PDF ও লেকচার শিট', icon: FileText, count: format.pdfs.filter((p) => !p.isDeleted).length },
    { id: 'files', labelBn: 'অন্যান্য ফাইল', icon: Upload, count: format.files.filter((f) => !f.isDeleted).length },
    { id: 'title_desc', labelBn: 'শিরোনাম ও বিবরণ', icon: Edit2 },
    { id: 'settings', labelBn: 'ফরম্যাট সেটিংস', icon: Settings },
    { id: 'preview', labelBn: 'রিয়েল-টাইম প্রিভিউ', icon: Eye },
    { id: 'publish', labelBn: 'পাবলিশ ও স্ট্যাটাস', icon: CheckCircle2 },
  ];

  return (
    <AdaptiveModalPortal
      isOpen={isOpen}
      onClose={onClose}
      baseZIndex={100}
      backdropClassName="bg-slate-950/80 backdrop-blur-md"
      containerClassName="p-2 sm:p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-5xl max-h-full flex flex-col min-h-0 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Top Header Bar */}
        <div className="px-4 sm:px-6 py-3.5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between gap-3 border-b border-indigo-900/40">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center font-bold shrink-0 border border-indigo-400/30">
              <DynamicCmsIcon iconName={format.iconName || 'Layers'} className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 border border-indigo-400/30">
                  Universal Format Editor
                </span>
                <span className="text-[10px] text-slate-400 font-mono truncate">{format.key}</span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-white truncate leading-tight mt-0.5">
                {format.titleBn}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSaveWholeFormat}
              disabled={isSaving}
              className="px-3.5 py-1.5 sm:px-4 sm:py-2 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'সংরক্ষণ হচ্ছে...' : 'Save All'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Success or Error Banners */}
        {saveSuccessMsg && (
          <div className="px-4 py-2 bg-emerald-500/10 border-b border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{saveSuccessMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="px-4 py-2 bg-rose-500/10 border-b border-rose-500/30 text-rose-700 dark:text-rose-400 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Horizontal Navigation Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-none px-3 sm:px-5 py-2.5 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 touch-pan-x">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700/80'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.labelBn}</span>
                {tab.count !== undefined && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Body Content */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-4 sm:p-6 text-slate-800 dark:text-slate-200">
          
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-5">
              <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-indigo-50/80 via-purple-50/40 to-slate-50/80 dark:from-indigo-950/40 dark:via-purple-950/20 dark:to-slate-900/40 border border-indigo-100 dark:border-indigo-800/40 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-600 text-white">
                      {format.categoryGroup}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      {format.status === 'published' ? 'লাইভ পাবলিশড' : format.status}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">{format.titleBn}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 max-w-xl">{format.descriptionBn || format.subtitleBn}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('questions')}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>প্রশ্ন যোগ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('preview')}
                    className="px-3 py-1.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>প্রিভিউ</span>
                  </button>
                </div>
              </div>

              {/* Statistics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div
                  onClick={() => setActiveTab('questions')}
                  className="p-3.5 bg-white dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs cursor-pointer hover:border-indigo-400 transition-colors"
                >
                  <div className="flex items-center justify-between text-slate-400">
                    <Layers className="w-4 h-4 text-indigo-500" />
                    <span className="text-[10px] text-indigo-500 font-bold">ম্যানেজ &rarr;</span>
                  </div>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                    {format.questions.filter((q) => !q.isDeleted).length}টি
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">মোট প্রশ্ন</p>
                </div>

                <div
                  onClick={() => setActiveTab('exams')}
                  className="p-3.5 bg-white dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs cursor-pointer hover:border-emerald-400 transition-colors"
                >
                  <div className="flex items-center justify-between text-slate-400">
                    <Award className="w-4 h-4 text-emerald-500" />
                    <span className="text-[10px] text-emerald-500 font-bold">ম্যানেজ &rarr;</span>
                  </div>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                    {format.exams.filter((e) => !e.isDeleted).length}টি
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">মডেল টেস্ট</p>
                </div>

                <div
                  onClick={() => setActiveTab('videos')}
                  className="p-3.5 bg-white dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs cursor-pointer hover:border-purple-400 transition-colors"
                >
                  <div className="flex items-center justify-between text-slate-400">
                    <Video className="w-4 h-4 text-purple-500" />
                    <span className="text-[10px] text-purple-500 font-bold">ম্যানেজ &rarr;</span>
                  </div>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                    {format.videos.filter((v) => !v.isDeleted).length}টি
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">ভিডিও ক্লাস</p>
                </div>

                <div
                  onClick={() => setActiveTab('pdfs')}
                  className="p-3.5 bg-white dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs cursor-pointer hover:border-blue-400 transition-colors"
                >
                  <div className="flex items-center justify-between text-slate-400">
                    <FileText className="w-4 h-4 text-blue-500" />
                    <span className="text-[10px] text-blue-500 font-bold">ম্যানেজ &rarr;</span>
                  </div>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                    {format.pdfs.filter((p) => !p.isDeleted).length}টি
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">PDF শিট</p>
                </div>

                <div
                  onClick={() => setActiveTab('files')}
                  className="p-3.5 bg-white dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs cursor-pointer hover:border-amber-400 transition-colors"
                >
                  <div className="flex items-center justify-between text-slate-400">
                    <Upload className="w-4 h-4 text-amber-500" />
                    <span className="text-[10px] text-amber-500 font-bold">ম্যানেজ &rarr;</span>
                  </div>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                    {format.files.filter((f) => !f.isDeleted).length}টি
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">সাপোর্টিং ফাইল</p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: QUESTIONS */}
          {activeTab === 'questions' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="প্রশ্ন খুঁজুন..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
                  />
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      const activeFmt = await ensureFormatExists();
                      if (activeFmt.id !== format.id) {
                        loadFormat(activeFmt.id);
                      }
                      setIsBulkImportOpen(true);
                    }}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>বাল্ক আপলোড</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingQuestion({
                        questionBn: '',
                        questionEn: '',
                        questionType: 'mcq',
                        optionsBn: ['', '', '', ''],
                        correctAnswerBn: '',
                        correctIndex: 0,
                        marks: 1,
                        negativeMarks: 0.25,
                        explanationBn: '',
                        shortcutFormulaBn: '',
                        examAppearances: [],
                        referenceBook: '',
                        status: 'published',
                      })
                    }
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>নতুন প্রশ্ন যোগ করুন</span>
                  </button>
                </div>
              </div>

              {/* Questions List */}
              {format.questions.filter((q) => !q.isDeleted).length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                  <Layers className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">এখনও কোনো প্রশ্ন যুক্ত করা হয়নি</p>
                  <p className="text-xs text-slate-500 mt-0.5">নতুন প্রশ্ন তৈরি করতে উপরের বাটনে চাপুন।</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {format.questions
                    .filter((q) => !q.isDeleted)
                    .filter((q) => !searchQuery || q.questionBn.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((q, idx) => (
                      <div
                        key={q.id}
                        className="p-3.5 bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xs hover:border-indigo-300 transition-colors flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-md bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 flex items-center justify-center text-[10px] font-bold">
                              {idx + 1}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                              {q.questionType === 'mcq' ? 'MCQ' : 'লিখিত'}
                            </span>
                            <span className="text-[10px] text-slate-400">মান: {q.marks}</span>
                          </div>
                          <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                            {q.questionBn}
                          </p>
                          {q.imageUrl && (
                            <img
                              src={q.imageUrl}
                              alt="প্রশ্ন ছবি"
                              className="max-h-24 rounded-lg border border-slate-200 dark:border-slate-700 object-contain"
                            />
                          )}
                          {q.optionsBn && q.optionsBn.length > 0 && (
                            <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px]">
                              {q.optionsBn.map((opt, oIdx) => {
                                const isCorrectOpt =
                                  typeof q.correctIndex === 'number'
                                    ? oIdx === q.correctIndex
                                    : Boolean(q.correctAnswerBn) && opt === q.correctAnswerBn;
                                return (
                                  <div
                                    key={oIdx}
                                    className={`px-2.5 py-1 rounded-lg border ${
                                      isCorrectOpt
                                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 text-emerald-800 dark:text-emerald-300 font-bold'
                                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                                    }`}
                                  >
                                    {isCorrectOpt && <Check className="w-3 h-3 inline mr-1 text-emerald-600" />}
                                    <span>{opt}</span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                          {q.explanationBn && (
                            <p className="text-[11px] text-indigo-600 dark:text-indigo-400 pt-1 line-clamp-1">
                              <strong>ব্যাখ্যা:</strong> {q.explanationBn}
                            </p>
                          )}
                          {((q.examAppearances && q.examAppearances.length > 0) || q.referenceBook) && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px]">
                              {(q.examAppearances || []).map((ap, apIdx) => (
                                <span
                                  key={`${ap.examName}_${ap.year}_${apIdx}`}
                                  className="px-1.5 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 font-bold"
                                >
                                  {ap.examName} ({ap.year}){ap.boardOrSet ? ` · ${ap.boardOrSet}` : ''}
                                </span>
                              ))}
                              {q.referenceBook && (
                                <span className="text-slate-500 dark:text-slate-400 font-medium">
                                  বই: {q.referenceBook}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {!searchQuery && (
                            <>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleReorderQuestion(q.id, 'up')}
                                className="p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg disabled:opacity-35 cursor-pointer"
                                title="উপরে নিন"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === format.questions.filter((item) => !item.isDeleted).length - 1}
                                onClick={() => handleReorderQuestion(q.id, 'down')}
                                className="p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg disabled:opacity-35 cursor-pointer"
                                title="নিচে নিন"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setEditingQuestion(q)}
                            className="p-1.5 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-lg cursor-pointer"
                            title="এডিট"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuestion(q.id)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg cursor-pointer"
                            title="মুছুন"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: EXPLANATIONS */}
          {activeTab === 'explanations' && (
            <div className="space-y-4">
              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-2xl text-xs text-indigo-900 dark:text-indigo-200">
                💡 <strong>ব্যাখ্যা ও সমাধান হাব:</strong> প্রতিটি প্রশ্নের বিস্তারিত ব্যাখ্যা, শর্টকাট সূত্র বা সমাধান টেকনিক সরাসরি এখান থেকে দ্রুত সম্পাদনা করুন।
              </div>
              {format.questions.filter((q) => !q.isDeleted).length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl space-y-2">
                  <HelpCircle className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">এখনও কোনো প্রশ্ন ও ব্যাখ্যা যুক্ত করা হয়নি</p>
                  <p className="text-xs text-slate-500">প্রথমে প্রশ্ন যুক্ত করলে এখান থেকে প্রতিটি প্রশ্নের বিস্তারিত ব্যাখ্যা ও শর্টকাট সূত্র সম্পাদনা করতে পারবেন।</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('questions')}
                    className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>প্রশ্নসমূহ ট্যাবে যান</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {format.questions.filter((q) => !q.isDeleted).map((q, idx) => (
                    <div key={q.id} className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                          প্রশ্ন {idx + 1}: {q.questionBn}
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingQuestion(q)}
                          className="text-xs text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer font-bold shrink-0"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>ব্যাখ্যা এডিট</span>
                        </button>
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                        {q.explanationBn ? (
                          <div>
                            <p><strong>বিস্তারিত ব্যাখ্যা:</strong> {q.explanationBn}</p>
                            {q.shortcutFormulaBn && <p className="mt-1 text-emerald-600 font-semibold"><strong>শর্টকাট সূত্র:</strong> {q.shortcutFormulaBn}</p>}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">এখনও কোনো ব্যাখ্যা যোগ করা হয়নি। &ldquo;ব্যাখ্যা এডিট&rdquo; এ চাপ দিয়ে যুক্ত করুন।</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: EXAMS */}
          {activeTab === 'exams' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">মডেল টেস্ট ও পরীক্ষা তালিকা</h3>
                <button
                  type="button"
                  onClick={() =>
                    setEditingExam({
                      titleBn: '',
                      titleEn: '',
                      examType: 'model_test',
                      durationMinutes: 45,
                      totalMarks: 50,
                      passMarks: 20,
                      negativeMarkRatio: 0.25,
                      questionIds: [],
                      accessLevel: 'free',
                      status: 'published',
                    })
                  }
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>নতুন পরীক্ষা তৈরি</span>
                </button>
              </div>

              {format.exams.filter((e) => !e.isDeleted).length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                  <Award className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">কোনো পরীক্ষা যুক্ত করা হয়নি</p>
                  <p className="text-xs text-slate-500 mt-0.5">মডেল টেস্ট যোগ করতে উপরের বাটনে চাপুন।</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {format.exams.filter((e) => !e.isDeleted).map((ex) => (
                    <div key={ex.id} className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          {ex.examType}
                        </span>
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => setEditingExam(ex)} className="p-1 text-indigo-600 hover:bg-indigo-50 rounded-md cursor-pointer">
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (window.confirm('পরীক্ষাটি মুছবেন?')) {
                                try {
                                  await universalFormatService.deleteExam(format.id, ex.id);
                                  loadFormat(format.id);
                                  showSuccess('পরীক্ষাটি মুছে ফেলা হয়েছে।');
                                } catch (err: any) {
                                  setErrorMsg(err?.message || 'পরীক্ষা মুছতে ত্রুটি।');
                                }
                              }
                            }}
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded-md cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">{ex.titleBn}</h4>
                      <div className="flex items-center gap-3 text-[11px] text-slate-500">
                        <span>সময়: {ex.durationMinutes} মি.</span>
                        <span>পূর্ণমান: {ex.totalMarks}</span>
                        <span>পাস মার্ক: {ex.passMarks}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: VIDEOS */}
          {activeTab === 'videos' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">ভিডিও ক্লাস ও লেকচার</h3>
                <button
                  type="button"
                  onClick={() =>
                    setEditingVideo({
                      titleBn: '',
                      titleEn: '',
                      descriptionBn: '',
                      videoProvider: 'youtube',
                      videoUrl: '',
                      durationMinutes: 30,
                      isFreePreview: false,
                      status: 'published',
                    })
                  }
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>নতুন ভিডিও ক্লাস</span>
                </button>
              </div>

              {format.videos.filter((v) => !v.isDeleted).length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                  <Video className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">কোনো ভিডিও ক্লাস যুক্ত করা হয়নি</p>
                  <p className="text-xs text-slate-500 mt-0.5">ইউটিউব/ভিমিও লিংক বা ভিডিও ফাইল আপলোড করতে উপরে চাপুন।</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {format.videos.filter((v) => !v.isDeleted).map((vid) => (
                    <div key={vid.id} className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                          {vid.videoProvider}
                        </span>
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => setEditingVideo(vid)} className="p-1 text-indigo-600 hover:bg-indigo-50 rounded-md cursor-pointer">
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (window.confirm('ভিডিওটি মুছবেন?')) {
                                try {
                                  await universalFormatService.deleteVideo(format.id, vid.id);
                                  loadFormat(format.id);
                                  showSuccess('ভিডিওটি মুছে ফেলা হয়েছে।');
                                } catch (err: any) {
                                  setErrorMsg(err?.message || 'ভিডিও মুছতে ত্রুটি।');
                                }
                              }
                            }}
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded-md cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">{vid.titleBn}</h4>
                      <p className="text-[11px] text-slate-500 truncate">{vid.videoUrl || 'ফাইল আপলোড করা হয়েছে'}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: PDFS */}
          {activeTab === 'pdfs' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">PDF ও লেকচার শিট</h3>
                <button
                  type="button"
                  onClick={() =>
                    setEditingPdf({
                      titleBn: '',
                      titleEn: '',
                      descriptionBn: '',
                      pdfUrl: '',
                      fileSize: '৩.৫ MB',
                      pagesCount: 12,
                      isPremium: false,
                      status: 'published',
                    })
                  }
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>PDF আপলোড / লিংক</span>
                </button>
              </div>

              {format.pdfs.filter((p) => !p.isDeleted).length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                  <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">কোনো PDF যুক্ত করা হয়নি</p>
                  <p className="text-xs text-slate-500 mt-0.5">লেকচার শিট বা হ্যান্ডনোট PDF যুক্ত করতে উপরে চাপুন।</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {format.pdfs.filter((p) => !p.isDeleted).map((pdf) => (
                    <div key={pdf.id} className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                          {pdf.fileSize} • {pdf.pagesCount} পৃষ্ঠা
                        </span>
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => setEditingPdf(pdf)} className="p-1 text-indigo-600 hover:bg-indigo-50 rounded-md cursor-pointer">
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (window.confirm('PDF মুছবেন?')) {
                                try {
                                  await universalFormatService.deletePdf(format.id, pdf.id);
                                  loadFormat(format.id);
                                  showSuccess('PDF মুছে ফেলা হয়েছে।');
                                } catch (err: any) {
                                  setErrorMsg(err?.message || 'PDF মুছতে ত্রুটি।');
                                }
                              }
                            }}
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded-md cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">{pdf.titleBn}</h4>
                      <p className="text-[11px] text-slate-500 truncate">{pdf.pdfUrl}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 7: FILES */}
          {activeTab === 'files' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">অন্যান্য সাপোর্টিং ফাইল</h3>
                <button
                  type="button"
                  onClick={() =>
                    setEditingFile({
                      fileName: 'document',
                      fileTitleBn: '',
                      fileType: 'pdf',
                      fileUrl: '',
                      fileSize: '১.০ MB',
                      descriptionBn: '',
                      status: 'published',
                    })
                  }
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>নতুন ফাইল আপলোড</span>
                </button>
              </div>

              {format.files.filter((f) => !f.isDeleted).length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                  <Upload className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">কোনো ফাইল যুক্ত করা হয়নি</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {format.files.filter((f) => !f.isDeleted).map((fil) => (
                    <div key={fil.id} className="p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">{fil.fileTitleBn}</p>
                        <p className="text-[10px] text-slate-500">{fil.fileType} • {fil.fileSize}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => setEditingFile(fil)} className="p-1 text-indigo-600 hover:bg-indigo-50 rounded-md cursor-pointer">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (window.confirm('ফাইলটি মুছবেন?')) {
                              try {
                                await universalFormatService.deleteFile(format.id, fil.id);
                                loadFormat(format.id);
                                showSuccess('ফাইলটি মুছে ফেলা হয়েছে।');
                              } catch (err: any) {
                                setErrorMsg(err?.message || 'ফাইল মুছতে ত্রুটি।');
                              }
                            }
                          }}
                          className="p-1 text-rose-500 hover:bg-rose-50 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 8: TITLE & DESCRIPTION */}
          {activeTab === 'title_desc' && (
            <div className="space-y-4 max-w-2xl">
              <div>
                <label className="block text-xs font-bold mb-1">বাংলা শিরোনাম*</label>
                <input
                  type="text"
                  value={format.titleBn}
                  onChange={(e) => setFormat({ ...format, titleBn: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">ইংরেজি শিরোনাম</label>
                <input
                  type="text"
                  value={format.titleEn}
                  onChange={(e) => setFormat({ ...format, titleEn: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">বাংলা সাবটাইটেল</label>
                <input
                  type="text"
                  value={format.subtitleBn || ''}
                  onChange={(e) => setFormat({ ...format, subtitleBn: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">বিস্তারিত বিবরণ</label>
                <textarea
                  rows={4}
                  value={format.descriptionBn || ''}
                  onChange={(e) => setFormat({ ...format, descriptionBn: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                />
              </div>
            </div>
          )}

          {/* TAB 9: FORMAT SETTINGS */}
          {activeTab === 'settings' && (
            <div className="space-y-4 max-w-2xl">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">ক্যাটাগরি গ্রুপ</label>
                  <AutoPositionSelect
                    value={format.categoryGroup}
                    onChange={(val) => setFormat({ ...format, categoryGroup: val as FormatCategoryGroup })}
                    options={[
                      { value: 'job_solution', label: 'জব সমাধান (Job Solution)' },
                      { value: 'subject_prep', label: 'বিষয়ভিত্তিক প্রস্তুতি (Subject Prep)' },
                      { value: 'chapter_prep', label: 'অধ্যায়ভিত্তিক প্রস্তুতি (Chapter Prep)' },
                      { value: 'board_books', label: 'বোর্ড বই ও শ্রেণি (Board Books)' },
                      { value: 'academic', label: 'সিলেবাস স্তর (Academic Level)' },
                      { value: 'study_room', label: 'অনলাইন স্টাডি রুম (Study Room)' },
                      { value: 'recent_affairs', label: 'স্পেশাল ফিচার (Special Feature)' },
                      { value: 'custom', label: 'কাস্টম ফরম্যাট (Custom Format)' },
                    ]}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100"
                    ariaLabel="ক্যাটাগরি গ্রুপ"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">আইকন নাম (Lucide)</label>
                  <input
                    type="text"
                    value={format.iconName}
                    onChange={(e) => setFormat({ ...format, iconName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">বামদিকের ট্যাব নাম (দ্বিমুখী)</label>
                  <input
                    type="text"
                    value={format.leftTabTitleBn || ''}
                    onChange={(e) => setFormat({ ...format, leftTabTitleBn: e.target.value })}
                    placeholder="যেমন: সাল ভিত্তিক বা অধ্যায় ভিত্তিক"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">ডানদিকের ট্যাব নাম (দ্বিমুখী)</label>
                  <input
                    type="text"
                    value={format.rightTabTitleBn || ''}
                    onChange={(e) => setFormat({ ...format, rightTabTitleBn: e.target.value })}
                    placeholder="যেমন: পরীক্ষা ভিত্তিক বা আপডেট প্রশ্ন"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">অ্যাক্সেস লেভেল</label>
                <div className="flex items-center gap-3">
                  {(['free', 'premium', 'locked'] as UniversalAccessLevel[]).map((lvl) => (
                    <label key={lvl} className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="radio"
                        name="accessLevel"
                        value={lvl}
                        checked={format.accessLevel === lvl}
                        onChange={() => setFormat({ ...format, accessLevel: lvl })}
                      />
                      <span className="capitalize">{lvl === 'free' ? 'ফ্রি' : lvl === 'premium' ? 'প্রিমিয়াম' : 'লকড'}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 10: REAL-TIME PREVIEW */}
          {activeTab === 'preview' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-500">
                শিক্ষার্থী হিসেবে অ্যাপে এই ফরম্যাটটি যেভাবে প্রদর্শিত হবে:
              </p>
              <div className="max-w-md mx-auto p-4 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center font-bold">
                    <DynamicCmsIcon iconName={format.iconName} className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{format.titleBn}</h3>
                    <p className="text-xs text-slate-500">{format.subtitleBn || 'প্রস্তুতিমূলক ফরম্যাট'}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-center pt-2">
                  <div className="p-2 bg-slate-50 dark:bg-slate-900 rounded-xl">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{format.leftTabTitleBn || 'সাল ভিত্তিক'}</p>
                    <p className="text-[10px] text-slate-400">প্রশ্ন: {format.questions.length}টি</p>
                  </div>
                  <div className="p-2 bg-slate-50 dark:bg-slate-900 rounded-xl">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{format.rightTabTitleBn || 'পরীক্ষা ভিত্তিক'}</p>
                    <p className="text-[10px] text-slate-400">টেস্ট: {format.exams.length}টি</p>
                  </div>
                </div>

                <button
                  type="button"
                  className="w-full py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                >
                  প্রস্তুতি শুরু করুন &rarr;
                </button>
              </div>
            </div>
          )}

          {/* TAB 11: PUBLISH SETTINGS */}
          {activeTab === 'publish' && (
            <div className="space-y-4 max-w-xl">
              <div>
                <label className="block text-xs font-bold mb-1.5">পাবলিশ স্ট্যাটাস</label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {(['published', 'draft', 'hidden', 'archived'] as UniversalContentStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setFormat({ ...format, status: st })}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                        format.status === st
                          ? 'bg-indigo-50 dark:bg-indigo-950 border-indigo-400 text-indigo-700 dark:text-indigo-300 font-bold'
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <p className="capitalize">
                        {st === 'published' ? '✅ প্রকাশিত (Live)' : st === 'draft' ? '📝 ড্রাফট (Draft)' : st === 'hidden' ? '👁️ গোপন (Hidden)' : '📦 আর্কাইভড (Archived)'}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {st === 'published' ? 'সকল শিক্ষার্থী দেখতে পারবেন' : 'শুধুমাত্র অ্যাডমিন দেখতে পারবেন'}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <button
                  type="button"
                  onClick={async () => {
                    if (window.confirm('আপনি কি এই ফরম্যাটটি মুছে ফেলতে চান?')) {
                      await universalFormatService.deleteFormat(format.id);
                      onClose();
                    }
                  }}
                  className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>ফরম্যাট মুছে ফেলুন</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveWholeFormat}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>সংরক্ষণ করুন</span>
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Question Modal Sub-form */}
        <AdaptiveModalPortal
          isOpen={Boolean(editingQuestion)}
          onClose={() => setEditingQuestion(null)}
          baseZIndex={110}
          backdropClassName="bg-slate-950/80 backdrop-blur-xs"
          containerClassName="p-3"
        >
          {editingQuestion && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-5 shadow-2xl space-y-3.5 max-h-full overflow-y-auto overscroll-contain">
              <div className="flex items-center justify-between border-b pb-2">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {editingQuestion.id ? 'প্রশ্ন সম্পাদনা' : 'নতুন প্রশ্ন তৈরি'}
                </h4>
                <button type="button" onClick={() => setEditingQuestion(null)} className="p-1 text-slate-400 hover:text-slate-600">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveQuestion} className="space-y-3 text-xs">
                <MathSymbolToolbar
                  compact
                  activeTargetId={activeMathTarget}
                  onSelectTargetId={setActiveMathTarget}
                  targets={[
                    {
                      id: 'question',
                      label: 'প্রশ্ন',
                      value: editingQuestion.questionBn || '',
                      onChange: (val) => setEditingQuestion((prev) => (prev ? { ...prev, questionBn: val } : prev)),
                      elementRef: qTextRef,
                    },
                    ...[0, 1, 2, 3].map((idx) => ({
                      id: `opt${idx}`,
                      label: `অপশন ${['ক', 'খ', 'গ', 'ঘ'][idx]}`,
                      value: (editingQuestion.optionsBn || ['', '', '', ''])[idx] || '',
                      onChange: (val: string) =>
                        setEditingQuestion((prev) => {
                          if (!prev) return prev;
                          const nextOpts = [...(prev.optionsBn || ['', '', '', ''])];
                          nextOpts[idx] = val;
                          const selectedIdx = typeof prev.correctIndex === 'number' ? prev.correctIndex : 0;
                          return {
                            ...prev,
                            optionsBn: nextOpts,
                            correctAnswerBn: selectedIdx === idx ? val : prev.correctAnswerBn,
                          };
                        }),
                      elementRef: [qOpt0Ref, qOpt1Ref, qOpt2Ref, qOpt3Ref][idx],
                    })),
                    {
                      id: 'explanation',
                      label: 'ব্যাখ্যা',
                      value: editingQuestion.explanationBn || '',
                      onChange: (val) => setEditingQuestion((prev) => (prev ? { ...prev, explanationBn: val } : prev)),
                      elementRef: qExpRef,
                    },
                    {
                      id: 'shortcut',
                      label: 'শর্টকাট সূত্র',
                      value: editingQuestion.shortcutFormulaBn || '',
                      onChange: (val) => setEditingQuestion((prev) => (prev ? { ...prev, shortcutFormulaBn: val } : prev)),
                      elementRef: qShortRef,
                    },
                  ] satisfies MathTargetField[]}
                />

                <div>
                  <label className="block font-bold mb-1">প্রশ্নের মূল বক্তব্য (বাংলা)*</label>
                  <textarea
                    ref={qTextRef}
                    rows={2}
                    required
                    value={editingQuestion.questionBn || ''}
                    onFocus={() => setActiveMathTarget('question')}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, questionBn: e.target.value })}
                    placeholder="যেমন: বাংলাদেশের সংবিধান কত তারিখে কার্যকর হয়?"
                    className="font-math w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block font-bold">৪টি অপশন (MCQ)* — সঠিক উত্তরের রেডিও বাটনে টিক দিন</label>
                  {(editingQuestion.optionsBn || ['', '', '', '']).map((opt, oIdx) => {
                    const currentCorrectIdx =
                      typeof editingQuestion.correctIndex === 'number'
                        ? editingQuestion.correctIndex
                        : Math.max(
                            0,
                            (editingQuestion.optionsBn || []).findIndex(
                              (o) => o && o === editingQuestion.correctAnswerBn
                            )
                          );
                    return (
                      <div key={oIdx} className="flex items-center gap-2">
                        <span className="w-6 text-center font-bold text-slate-500">
                          {['ক', 'খ', 'গ', 'ঘ'][oIdx] || oIdx + 1}
                        </span>
                        <input
                          ref={[qOpt0Ref, qOpt1Ref, qOpt2Ref, qOpt3Ref][oIdx]}
                          type="text"
                          value={opt}
                          onFocus={() => setActiveMathTarget(`opt${oIdx}`)}
                          onChange={(e) => {
                            const nextVal = e.target.value;
                            const newOpts = [...(editingQuestion.optionsBn || ['', '', '', ''])];
                            newOpts[oIdx] = nextVal;
                            setEditingQuestion({
                              ...editingQuestion,
                              optionsBn: newOpts,
                              correctIndex: currentCorrectIdx,
                              correctAnswerBn:
                                currentCorrectIdx === oIdx ? nextVal : editingQuestion.correctAnswerBn,
                            });
                          }}
                          placeholder={`অপশন ${['ক', 'খ', 'গ', 'ঘ'][oIdx]}`}
                          className="font-math flex-1 px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
                          required
                        />
                        <input
                          type="radio"
                          name="correctOpt"
                          checked={currentCorrectIdx === oIdx}
                          onChange={() =>
                            setEditingQuestion({
                              ...editingQuestion,
                              correctAnswerBn: opt,
                              correctIndex: oIdx,
                            })
                          }
                          title="সঠিক উত্তর হিসেবে চিহ্নিত করুন"
                          className="w-4 h-4 text-emerald-600 cursor-pointer"
                        />
                      </div>
                    );
                  })}
                </div>

                <div>
                  <label className="block font-bold mb-1">বিস্তারিত ব্যাখ্যা (Explanation)</label>
                  <textarea
                    ref={qExpRef}
                    rows={3}
                    value={editingQuestion.explanationBn || ''}
                    onFocus={() => setActiveMathTarget('explanation')}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, explanationBn: e.target.value })}
                    placeholder="প্রশ্নের বিস্তারিত ব্যাখ্যা ও তথ্যসূত্র..."
                    className="font-math w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1">সংক্ষিপ্ত সূত্র বা সমাধান টেকনিক (Shortcut)</label>
                  <input
                    ref={qShortRef}
                    type="text"
                    value={editingQuestion.shortcutFormulaBn || ''}
                    onFocus={() => setActiveMathTarget('shortcut')}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, shortcutFormulaBn: e.target.value })}
                    placeholder="যেমন: শতকরা হার = (লাভ/ক্রয়মূল্য) × ১০০"
                    className="font-math w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
                  />
                </div>

                <ExamAppearancesEditor
                  compact
                  appearances={editingQuestion.examAppearances || []}
                  onChangeAppearances={(next) =>
                    setEditingQuestion((prev) => (prev ? { ...prev, examAppearances: next } : prev))
                  }
                  referenceBook={editingQuestion.referenceBook || ''}
                  onChangeReferenceBook={(val) =>
                    setEditingQuestion((prev) => (prev ? { ...prev, referenceBook: val } : prev))
                  }
                />

                <div className="space-y-1.5">
                  <label className="font-bold flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
                    <span>প্রশ্নের ছবি / ডায়াগ্রাম (ঐচ্ছিক)</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={editingQuestion.imageUrl || ''}
                      onChange={(e) => setEditingQuestion({ ...editingQuestion, imageUrl: e.target.value })}
                      placeholder="ছবির URL বা আপলোড করুন..."
                      className="flex-1 px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
                    />
                    <label className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploading ? '...' : 'আপলোড'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        disabled={isUploading}
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          setIsUploading(true);
                          try {
                            const res = await universalFormatService.uploadMedia(f, 'image');
                            setEditingQuestion((prev) => (prev ? { ...prev, imageUrl: res.url } : null));
                            showSuccess('প্রশ্নের ছবি আপলোড হয়েছে!');
                          } catch (err: any) {
                            setErrorMsg(err?.message || 'ছবি আপলোড ব্যর্থ।');
                          } finally {
                            setIsUploading(false);
                          }
                          e.currentTarget.value = '';
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {editingQuestion.imageUrl && (
                    <div className="relative inline-block">
                      <img
                        src={editingQuestion.imageUrl}
                        alt="প্রশ্নের ছবি"
                        className="max-h-28 rounded-xl border border-slate-200 object-contain"
                      />
                      <button
                        type="button"
                        onClick={() => setEditingQuestion({ ...editingQuestion, imageUrl: '' })}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setEditingQuestion(null)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-bold cursor-pointer"
                  >
                    বাতিল
                  </button>
                  <button type="submit" className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold cursor-pointer">
                    সংরক্ষণ করুন
                  </button>
                </div>
              </form>
            </div>
          )}
        </AdaptiveModalPortal>

        {/* Video Class Sub-form Modal */}
        <AdaptiveModalPortal
          isOpen={Boolean(editingVideo)}
          onClose={() => setEditingVideo(null)}
          baseZIndex={110}
          backdropClassName="bg-slate-950/80 backdrop-blur-xs"
          containerClassName="p-3"
        >
          {editingVideo && (
            <div className="bg-white dark:bg-slate-900 border rounded-3xl max-w-md w-full p-5 space-y-3 max-h-full overflow-y-auto overscroll-contain">
              <div className="flex items-center justify-between border-b pb-2">
                <h4 className="text-sm font-bold">ভিডিও ক্লাস এডিটর</h4>
                <button type="button" onClick={() => setEditingVideo(null)} className="p-1 text-slate-400">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveVideo} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold mb-1">ক্লাসের শিরোনাম*</label>
                  <input
                    type="text"
                    required
                    value={editingVideo.titleBn || ''}
                    onChange={(e) => setEditingVideo({ ...editingVideo, titleBn: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border rounded-xl"
                  />
                </div>

                {/* Device Video File Picker with Real Backend Upload */}
                <div className="p-3 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block font-bold text-purple-900 dark:text-purple-200 text-xs">
                      ডিভাইস থেকে ভিডিও ফাইল আপলোড (সার্ভার স্টোরেজ)
                    </label>
                    {isUploading && (
                      <span className="text-[10px] text-purple-600 font-bold animate-pulse">
                        {uploadProgressMsg || 'আপলোড হচ্ছে...'}
                      </span>
                    )}
                  </div>
                  <input
                    type="file"
                    accept="video/*"
                    disabled={isUploading}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setIsUploading(true);
                      setUploadProgressMsg('ভিডিও আপলোড হচ্ছে...');
                      try {
                        const res = await universalFormatService.uploadMedia(file, 'video');
                        setEditingVideo({
                          ...editingVideo,
                          titleBn: editingVideo.titleBn || file.name.replace(/\.[^/.]+$/, ''),
                          videoProvider: 'custom',
                          videoUrl: res.url,
                        });
                        showSuccess('ভিডিও সার্ভারে সংরক্ষিত হয়েছে!');
                      } catch (err: any) {
                        setErrorMsg('ভিডিও আপলোড ব্যর্থ: ' + err.message);
                      } finally {
                        setIsUploading(false);
                        setUploadProgressMsg(null);
                      }
                    }}
                    className="w-full text-xs cursor-pointer"
                  />
                  {editingVideo.videoUrl && (
                    <p className="text-[10px] text-emerald-600 font-mono truncate">
                      সংরক্ষিত: {editingVideo.videoUrl}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block font-bold mb-1">অথবা অনলাইন ভিডিও লিংক (YouTube/Vimeo/Drive)</label>
                  <input
                    type="url"
                    value={editingVideo.videoUrl || ''}
                    onChange={(e) => setEditingVideo({ ...editingVideo, videoUrl: e.target.value })}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border rounded-xl"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t">
                  <button type="button" onClick={() => setEditingVideo(null)} className="px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl font-bold">
                    বাতিল
                  </button>
                  <button type="submit" disabled={isUploading} className="px-5 py-2 bg-purple-600 text-white rounded-xl font-bold">
                    সংরক্ষণ করুন
                  </button>
                </div>
              </form>
            </div>
          )}
        </AdaptiveModalPortal>

        {/* PDF Sub-form Modal with Real Storage Upload */}
        <AdaptiveModalPortal
          isOpen={Boolean(editingPdf)}
          onClose={() => setEditingPdf(null)}
          baseZIndex={110}
          backdropClassName="bg-slate-950/80 backdrop-blur-xs"
          containerClassName="p-3"
        >
          {editingPdf && (
            <div className="bg-white dark:bg-slate-900 border rounded-3xl max-w-md w-full p-5 space-y-3 max-h-full overflow-y-auto overscroll-contain">
              <div className="flex items-center justify-between border-b pb-2">
                <h4 className="text-sm font-bold">PDF লেকচার শিট এডিটর</h4>
                <button type="button" onClick={() => setEditingPdf(null)} className="p-1 text-slate-400">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSavePdf} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold mb-1">PDF শিরোনাম*</label>
                  <input
                    type="text"
                    required
                    value={editingPdf.titleBn || ''}
                    onChange={(e) => setEditingPdf({ ...editingPdf, titleBn: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border rounded-xl"
                  />
                </div>

                {/* Device PDF File Picker with Real Backend Upload */}
                <div className="p-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block font-bold text-blue-900 dark:text-blue-200 text-xs">
                      ডিভাইস থেকে PDF ফাইল আপলোড (সার্ভার স্টোরেজ)
                    </label>
                    {isUploading && (
                      <span className="text-[10px] text-blue-600 font-bold animate-pulse">
                        {uploadProgressMsg || 'আপলোড হচ্ছে...'}
                      </span>
                    )}
                  </div>
                  <input
                    type="file"
                    accept="application/pdf"
                    disabled={isUploading}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setIsUploading(true);
                      setUploadProgressMsg('PDF আপলোড হচ্ছে...');
                      try {
                        const res = await universalFormatService.uploadMedia(file, 'pdf');
                        setEditingPdf({
                          ...editingPdf,
                          titleBn: editingPdf.titleBn || file.name.replace(/\.pdf$/i, ''),
                          fileSize: res.sizeStr,
                          pdfUrl: res.url,
                        });
                        showSuccess('PDF সার্ভারে সংরক্ষিত হয়েছে!');
                      } catch (err: any) {
                        setErrorMsg('PDF আপলোড ব্যর্থ: ' + err.message);
                      } finally {
                        setIsUploading(false);
                        setUploadProgressMsg(null);
                      }
                    }}
                    className="w-full text-xs cursor-pointer"
                  />
                  {editingPdf.pdfUrl && (
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-emerald-600 font-mono truncate">{editingPdf.pdfUrl}</span>
                      <span className="font-bold text-slate-500">{editingPdf.fileSize}</span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-bold mb-1">অথবা সরাসরি PDF ডাউনলোড লিঙ্ক</label>
                  <input
                    type="url"
                    value={editingPdf.pdfUrl || ''}
                    onChange={(e) => setEditingPdf({ ...editingPdf, pdfUrl: e.target.value })}
                    placeholder="https://example.com/sheet.pdf"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border rounded-xl"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t">
                  <button type="button" onClick={() => setEditingPdf(null)} className="px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl font-bold">
                    বাতিল
                  </button>
                  <button type="submit" disabled={isUploading} className="px-5 py-2 bg-blue-600 text-white rounded-xl font-bold">
                    সংরক্ষণ করুন
                  </button>
                </div>
              </form>
            </div>
          )}
        </AdaptiveModalPortal>

        {/* General Supporting File Sub-form Modal */}
        <AdaptiveModalPortal
          isOpen={Boolean(editingFile)}
          onClose={() => setEditingFile(null)}
          baseZIndex={110}
          backdropClassName="bg-slate-950/80 backdrop-blur-xs"
          containerClassName="p-3"
        >
          {editingFile && (
            <div className="bg-white dark:bg-slate-900 border rounded-3xl max-w-md w-full p-5 space-y-3 max-h-full overflow-y-auto overscroll-contain">
              <div className="flex items-center justify-between border-b pb-2">
                <h4 className="text-sm font-bold">সাপোর্টিং ফাইল এডিটর</h4>
                <button type="button" onClick={() => setEditingFile(null)} className="p-1 text-slate-400">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveFile} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold mb-1">ফাইলের শিরোনাম*</label>
                  <input
                    type="text"
                    required
                    value={editingFile.fileTitleBn || ''}
                    onChange={(e) => setEditingFile({ ...editingFile, fileTitleBn: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border rounded-xl"
                  />
                </div>

                {/* Device File Picker with Real Backend Upload */}
                <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block font-bold text-amber-900 dark:text-amber-200 text-xs">
                      ডিভাইস থেকে ফাইল আপলোড (সার্ভার স্টোরেজ)
                    </label>
                    {isUploading && (
                      <span className="text-[10px] text-amber-600 font-bold animate-pulse">
                        {uploadProgressMsg || 'আপলোড হচ্ছে...'}
                      </span>
                    )}
                  </div>
                  <input
                    type="file"
                    disabled={isUploading}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setIsUploading(true);
                      setUploadProgressMsg('ফাইল আপলোড হচ্ছে...');
                      try {
                        const res = await universalFormatService.uploadMedia(file, 'file');
                        setEditingFile({
                          ...editingFile,
                          fileTitleBn: editingFile.fileTitleBn || file.name.replace(/\.[^/.]+$/, ''),
                          fileName: file.name,
                          fileSize: res.sizeStr,
                          fileUrl: res.url,
                        });
                        showSuccess('ফাইল সার্ভারে সংরক্ষিত হয়েছে!');
                      } catch (err: any) {
                        setErrorMsg('ফাইল আপলোড ব্যর্থ: ' + err.message);
                      } finally {
                        setIsUploading(false);
                        setUploadProgressMsg(null);
                      }
                    }}
                    className="w-full text-xs cursor-pointer"
                  />
                  {editingFile.fileUrl && (
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-emerald-600 font-mono truncate">{editingFile.fileUrl}</span>
                      <span className="font-bold text-slate-500">{editingFile.fileSize}</span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-bold mb-1">অথবা সরাসরি ফাইল ইউআরএল (URL)</label>
                  <input
                    type="url"
                    value={editingFile.fileUrl || ''}
                    onChange={(e) => setEditingFile({ ...editingFile, fileUrl: e.target.value })}
                    placeholder="https://example.com/file.docx"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border rounded-xl"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t">
                  <button type="button" onClick={() => setEditingFile(null)} className="px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl font-bold">
                    বাতিল
                  </button>
                  <button type="submit" disabled={isUploading} className="px-5 py-2 bg-amber-600 text-white rounded-xl font-bold">
                    সংরক্ষণ করুন
                  </button>
                </div>
              </form>
            </div>
          )}
        </AdaptiveModalPortal>

        <AdminBulkImportModal
          isOpen={isBulkImportOpen}
          onClose={() => setIsBulkImportOpen(false)}
          targetFormatId={format.id}
          targetFormatTitleBn={format.titleBn}
          targetFormatDefaultTag={format.titleBn}
          onSuccess={(count) => {
            setIsBulkImportOpen(false);
            loadFormat(format.id);
            const updated = universalFormatService.getFormatById(format.id);
            if (updated && onSaved) onSaved(updated);
            showSuccess(`${count}টি প্রশ্ন সফলভাবে বাল্ক আপলোড হয়েছে!`);
          }}
        />
      </div>
    </AdaptiveModalPortal>
  );
};
