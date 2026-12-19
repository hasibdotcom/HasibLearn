import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookMarked,
  BookOpen,
  BookOpenCheck,
  Bookmark,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Edit2,
  Eye,
  EyeOff,
  FileText,
  Filter,
  Flag,
  GraduationCap,
  Heart,
  HelpCircle,
  History,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  List,
  Play,
  Plus,
  RotateCcw,
  Save,
  Search,
  Share2,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Trash2,
  TrendingUp,
  X,
  XCircle,
  Zap,
  ZoomIn,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MCQQuestion,
  ScreenType,
  UnifiedQuestionRecord,
  UserProfile,
} from '../../types';
import {
  DEFAULT_QBANK_FILTERS,
  QBankAdvancedFilters,
  QBankSortOption,
  questionBankSearchService,
} from '../../services/questionBankSearchService';
import { questionBankService } from '../../services/questionBankService';
import { universalFormatService } from '../../services/universalFormatService';
import { examService } from '../../services/examService';
import { contentService } from '../../services/contentService';
import { PracticeModeModal } from './PracticeModeModal';
import { MathMarkdownRenderer } from '../common/MathMarkdownRenderer';
import { AutoPositionSelect } from '../common/AutoPositionSelect';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { QuestionDetailModal } from '../qbank/QuestionDetailModal';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';
import { useAdminEdit } from '../../context/AdminEditContext';
import { usePersistentDraft } from '../../hooks/usePersistentDraft';
import { toBengaliDigits } from '../../utils/bengali';
import { CleanQuestionModal } from '../question/CleanQuestionModal';

interface QuestionBankScreenProps {
  user: UserProfile | null;
  onNavigate: (screen: ScreenType) => void;
  onStartCustomExam: (questions: MCQQuestion[]) => void;
}

const SORT_OPTIONS: { value: QBankSortOption; label: string }[] = [
  { value: 'relevance', label: 'প্রাসঙ্গিকতা (Relevance)' },
  { value: 'newest', label: 'নতুন যোগ করা' },
  { value: 'oldest', label: 'পুরাতন যোগ করা' },
  { value: 'alpha_asc', label: 'বর্ণানুক্রমিক (A–Z)' },
  { value: 'year_desc', label: 'সাল (নতুন → পুরাতন)' },
  { value: 'subject_asc', label: 'বিষয় অনুযায়ী' },
  { value: 'chapter_asc', label: 'অধ্যায় অনুযায়ী' },
  { value: 'difficulty_asc', label: 'কঠিন্য (সহজ → কঠিন)' },
  { value: 'most_solved', label: 'সর্বাধিক সমাধানকৃত' },
  { value: 'wrong_first', label: 'ভুল উত্তর সবার আগে' },
  { value: 'bookmarked_first', label: 'বুকমার্ক সবার আগে' },
];

const QUICK_STATUS_TABS: { id: QBankAdvancedFilters['statusFilter']; label: string }[] = [
  { id: 'all', label: 'সব প্রশ্ন' },
  { id: 'unsolved', label: 'অসমাধিত' },
  { id: 'correct', label: 'সঠিক' },
  { id: 'wrong', label: 'ভুল উত্তর' },
  { id: 'bookmarked', label: 'বুকমার্ক' },
  { id: 'favorite', label: 'পছন্দ' },
  { id: 'recent', label: 'সাম্প্রতিক' },
];

const SEARCH_SCOPE_OPTIONS: { id: QBankAdvancedFilters['searchScope']; label: string }[] = [
  { id: 'all', label: 'সবখানে' },
  { id: 'question', label: 'শুধু প্রশ্ন' },
  { id: 'options', label: 'অপশন' },
  { id: 'explanation', label: 'উত্তর ও ব্যাখ্যা' },
  { id: 'reference', label: 'বই/রেফারেন্স' },
  { id: 'tags', label: 'ট্যাগ ও বিষয়' },
];

const SOURCE_KIND_LABELS: Record<QBankAdvancedFilters['sourceKind'], string> = {
  all: 'সব সোর্স',
  qbank: 'প্রশ্নব্যাংক',
  universal_format: 'বই ও প্রশ্ন সেট',
  exam: 'পরীক্ষার প্রশ্ন',
  note: 'হ্যান্ডনোট/PDF',
};

const ACCESS_LEVEL_LABELS: Record<QBankAdvancedFilters['accessLevel'], string> = {
  all: 'সব অ্যাক্সেস',
  free: 'ফ্রি',
  premium: 'প্রিমিয়াম',
};

const DATE_RANGE_LABELS: Record<QBankAdvancedFilters['dateRange'], string> = {
  all: 'সব সময়',
  '7d': 'গত ৭ দিন',
  '30d': 'গত ৩০ দিন',
  '90d': 'গত ৯০ দিন',
  '365d': 'গত ১ বছর',
};

const OPTION_COUNT_LABELS: Record<QBankAdvancedFilters['optionCount'], string> = {
  all: 'সব',
  '4': '৪টি অপশন',
  '5plus': '৫+ অপশন',
  none: 'লিখিত/অপশন ছাড়া',
};

const DIFFICULTY_LABELS: Record<string, string> = {
  Easy: 'সহজ',
  Medium: 'মাঝারি',
  Hard: 'কঠিন',
};

const FILTER_LABELS: Partial<Record<keyof QBankAdvancedFilters, string>> = {
  className: 'শ্রেণি',
  courseName: 'কোর্স',
  subjectName: 'বিষয়',
  chapterName: 'অধ্যায়',
  topicName: 'টপিক',
  subtopicName: 'সাবটপিক',
  examName: 'পরীক্ষা',
  examType: 'পরীক্ষার ধরন',
  boardName: 'বোর্ড',
  year: 'সাল',
  questionType: 'ধরন',
  difficulty: 'কঠিন্য',
  referenceBook: 'রেফারেন্স',
  searchScope: 'সার্চ ক্ষেত্র',
  accessLevel: 'অ্যাক্সেস',
  sourceKind: 'সোর্স',
  dateRange: 'সময়কাল',
  optionCount: 'অপশন সংখ্যা',
  tag: 'ট্যাগ',
  hasImage: 'ছবি',
  hasExplanation: 'ব্যাখ্যা',
  hasAnswer: 'উত্তর',
  hasNote: 'নোট',
  hasShortcut: 'শর্টকাট',
  statusFilter: 'অবস্থা',
};

export const QuestionBankScreen: React.FC<QuestionBankScreenProps> = ({
  user,
  onNavigate,
  onStartCustomExam,
}) => {
  const { isAdmin, openEditor } = useAdminEdit();
  const [isAddQuestionOpen, setIsAddQuestionOpen] = useState(false);
  const [editingMcq, setEditingMcq] = useState<MCQQuestion | null>(null);
  const [deletingQuestion, setDeletingQuestion] = useState<UnifiedQuestionRecord | null>(null);
  useEditablePage({
    pageKey: 'question_bank',
    pageTitleBn: 'প্রশ্ন ব্যাংক',
    pageType: 'question_bank',
  });

  const [version, setVersion] = useState(0);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [search, setSearch] = usePersistentDraft<string>('qbank_search_term', '');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filters, setFilters] = useState<QBankAdvancedFilters>(DEFAULT_QBANK_FILTERS);
  const [sortBy, setSortBy] = useState<QBankSortOption>('relevance');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const [filterSheetSearch, setFilterSheetSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(20);

  // Card states
  const [selectedOptions, setSelectedOptions] = useState<Record<string, number>>({});
  const [revealedAnswers, setRevealedAnswers] = useState<Record<string, boolean>>({});
  const [detailQuestion, setDetailQuestion] = useState<UnifiedQuestionRecord | null>(null);
  const [zoomImgUrl, setZoomImgUrl] = useState<string | null>(null);

  // Contextual Preset & Dynamic Studio Modes
  type QBankPresetType = 'with_explanation' | 'correction' | 'dynamic_qa' | 'add_option_practice' | null;
  const [activePreset, setActivePreset] = useState<QBankPresetType>(null);
  const [showAllAnswers, setShowAllAnswers] = useState(false);
  const [shuffleOrderNonce, setShuffleOrderNonce] = useState(0);

  // Question correction report state
  const FLAGGED_KEY = 'hl_qbank_flagged_v1';
  const [flaggedIds, setFlaggedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FLAGGED_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const [correctionTarget, setCorrectionTarget] = useState<UnifiedQuestionRecord | null>(null);
  const [correctionNote, setCorrectionNote] = useState('');

  // Save search preset UI
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [presetName, setPresetName] = usePersistentDraft<string>('qbank_preset_name', '');

  // Custom Exam & Practice Mode
  const [isPracticeModalOpen, setIsPracticeModalOpen] = useState(false);
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [toast, setToast] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('hl_qbank_preset') as QBankPresetType;
      if (raw) {
        sessionStorage.removeItem('hl_qbank_preset');
        setActivePreset(raw);
        if (raw === 'with_explanation') {
          setFilters((f) => ({ ...f, hasExplanation: 'yes' }));
          setShowAllAnswers(true);
        } else if (raw === 'correction') {
          setSortBy('wrong_first');
        } else if (raw === 'dynamic_qa') {
          setShuffleOrderNonce((n) => n + 1 || 1);
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    let mounted = true;
    Promise.resolve(questionBankSearchService.syncWithBackend(user)).finally(() => {
      if (mounted) {
        setTimeout(() => {
          if (mounted) setIsInitialLoading(false);
        }, 120);
      }
    });

    const u1 = questionBankSearchService.subscribe(() => setVersion((v) => v + 1));
    const u2 = questionBankService.subscribe(() => setVersion((v) => v + 1));
    const u3 = universalFormatService.subscribe(() => setVersion((v) => v + 1));
    const u4 = examService.subscribe(() => setVersion((v) => v + 1));
    const u5 = contentService.subscribe(() => setVersion((v) => v + 1));
    return () => {
      mounted = false;
      u1();
      u2();
      u3();
      u4();
      u5();
    };
  }, [user?.uid, user?.id]);

  const userState = useMemo(() => questionBankSearchService.getUserStateSync(user), [user, version]);
  const allRecords = useMemo(() => questionBankSearchService.getAllIndexedQuestions(user), [user, version]);
  const facets = useMemo(() => questionBankSearchService.getDynamicFacets(allRecords), [allRecords]);
  const popularSearches = useMemo(() => questionBankSearchService.getPopularSearches(allRecords), [allRecords, version]);

  const kpiStats = useMemo(() => {
    const attemptList = Object.values(userState.attempts || {});
    const solvedCount = attemptList.length;
    const correctCount = attemptList.filter((a) => a.isCorrect).length;
    const accuracyPct = solvedCount > 0 ? Math.round((correctCount / solvedCount) * 100) : 0;
    return {
      totalCount: allRecords.length,
      solvedCount,
      accuracyPct,
      bookmarkCount: (userState.bookmarks || []).length,
    };
  }, [allRecords.length, userState]);

  const suggestions = useMemo(
    () => (showSuggestions && search.trim() ? questionBankSearchService.getAutocompleteSuggestions(allRecords, search) : []),
    [allRecords, search, showSuggestions]
  );

  const filteredQuestions = useMemo(() => {
    const base = questionBankSearchService.searchAndFilter(allRecords, search, filters, sortBy, userState);
    if (shuffleOrderNonce <= 0) return base;
    const copy = [...base];
    let seed = shuffleOrderNonce * 2654435761;
    for (let i = copy.length - 1; i > 0; i--) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const j = seed % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [allRecords, search, filters, sortBy, userState, shuffleOrderNonce]);

  useEffect(() => {
    setVisibleCount(20);
  }, [search, filters, sortBy, shuffleOrderNonce]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && visibleCount < filteredQuestions.length) {
          setVisibleCount((c) => Math.min(filteredQuestions.length, c + 20));
        }
      },
      { rootMargin: '220px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visibleCount, filteredQuestions.length]);

  const activeFilterEntries = useMemo(() => {
    const list: { key: keyof QBankAdvancedFilters; label: string; value: string }[] = [];
    (Object.keys(DEFAULT_QBANK_FILTERS) as (keyof QBankAdvancedFilters)[]).forEach((k) => {
      if (filters[k] !== DEFAULT_QBANK_FILTERS[k]) {
        let displayVal = String(filters[k]);
        if (k === 'hasImage') displayVal = filters[k] === 'yes' ? 'ছবি আছে' : 'ছবি নেই';
        else if (k === 'hasExplanation') displayVal = filters[k] === 'yes' ? 'ব্যাখ্যা আছে' : 'ব্যাখ্যা নেই';
        else if (k === 'hasAnswer') displayVal = filters[k] === 'yes' ? 'উত্তর আছে' : 'উত্তর নেই';
        else if (k === 'hasNote') displayVal = filters[k] === 'yes' ? 'নোট আছে' : 'নোট নেই';
        else if (k === 'hasShortcut') displayVal = filters[k] === 'yes' ? 'শর্টকাট আছে' : 'শর্টকাট নেই';
        else if (k === 'searchScope') displayVal = SEARCH_SCOPE_OPTIONS.find((s) => s.id === filters[k])?.label || displayVal;
        else if (k === 'accessLevel') displayVal = ACCESS_LEVEL_LABELS[filters[k]] || displayVal;
        else if (k === 'sourceKind') displayVal = SOURCE_KIND_LABELS[filters[k]] || displayVal;
        else if (k === 'dateRange') displayVal = DATE_RANGE_LABELS[filters[k]] || displayVal;
        else if (k === 'optionCount') displayVal = OPTION_COUNT_LABELS[filters[k]] || displayVal;
        else if (k === 'difficulty') displayVal = DIFFICULTY_LABELS[filters[k]] || displayVal;
        else if (k === 'statusFilter') {
          displayVal = QUICK_STATUS_TABS.find((t) => t.id === filters[k])?.label || displayVal;
        }
        list.push({
          key: k,
          label: FILTER_LABELS[k] || k,
          value: displayVal,
        });
      }
    });
    return list;
  }, [filters]);

  const activeFilterCount = activeFilterEntries.length;

  const clearAllFilters = () => {
    setSearch('');
    setFilters(DEFAULT_QBANK_FILTERS);
    setSortBy('relevance');
  };

  const commitSearch = (qText: string) => {
    setSearch(qText);
    setShowSuggestions(false);
    if (qText.trim().length >= 2) {
      questionBankSearchService.addRecentSearch(qText, user);
    }
  };

  const handleSelectOption = async (rec: UnifiedQuestionRecord, optIdx: number) => {
    setSelectedOptions((p) => ({ ...p, [rec.id]: optIdx }));
    setRevealedAnswers((p) => ({ ...p, [rec.id]: true }));
    await questionBankSearchService.recordAttempt(rec, optIdx, user);
  };

  const handleToggleBookmark = async (rec: UnifiedQuestionRecord) => {
    const added = await questionBankSearchService.toggleBookmark(rec.id, rec.sourceId, user);
    showToast(added ? 'বুকমার্ক করা হয়েছে' : 'বুকমার্ক সরানো হয়েছে');
  };

  const handleToggleFavorite = async (rec: UnifiedQuestionRecord) => {
    const added = await questionBankSearchService.toggleFavorite(rec.id, user);
    showToast(added ? 'পছন্দের তালিকায় যুক্ত হয়েছে' : 'পছন্দের তালিকা থেকে সরানো হয়েছে');
  };

  const handleCopyQuestion = async (rec: UnifiedQuestionRecord) => {
    const opts = rec.optionsBn.map((o, i) => `${['ক', 'খ', 'গ', 'ঘ'][i] || i + 1}. ${o}`).join('\n');
    const txt = [
      rec.questionBn,
      opts,
      rec.correctAnswerTextBn ? `উত্তর: ${rec.correctAnswerTextBn}` : '',
      rec.explanationBn ? `ব্যাখ্যা: ${rec.explanationBn}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(txt);
      showToast('প্রশ্ন কপি হয়েছে');
    } catch {}
  };

  const handleShareQuestion = async (rec: UnifiedQuestionRecord) => {
    const txt = `${rec.questionBn}${rec.correctAnswerTextBn ? `\nউত্তর: ${rec.correctAnswerTextBn}` : ''}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: rec.subjectNameBn || 'Hasib Learn প্রশ্নব্যাংক', text: txt });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(txt);
      showToast('শেয়ার টেক্সট কপি হয়েছে');
    } catch {}
  };

  const handleSaveSearchPreset = async (e: React.FormEvent) => {
    e.preventDefault();
    await questionBankSearchService.saveSearchPreset(presetName, search, filters, user);
    setPresetName('');
    setSaveModalOpen(false);
    showToast('সার্চ ও ফিল্টার সংরক্ষিত হয়েছে');
  };

  const handleLaunchCustomExam = () => {
    const selectedRecs = allRecords.filter((r) => selectedIds.has(r.id) && r.rawMcq);
    if (selectedRecs.length === 0) {
      showToast('কমপক্ষে একটি MCQ প্রশ্ন নির্বাচন করুন');
      return;
    }
    onStartCustomExam(selectedRecs.map((r) => r.rawMcq!));
  };

  const handleSubmitCorrection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctionTarget) return;
    setFlaggedIds((prev) => {
      const next = prev.includes(correctionTarget.id) ? prev : [...prev, correctionTarget.id];
      try {
        localStorage.setItem(FLAGGED_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    setCorrectionTarget(null);
    setCorrectionNote('');
    showToast('সংশোধনী প্রস্তাব টিমের কাছে জমা হয়েছে');
  };

  const bmSet = useMemo(() => new Set(userState.bookmarks), [userState.bookmarks]);
  const favSet = useMemo(() => new Set(userState.favorites), [userState.favorites]);
  const flaggedSet = useMemo(() => new Set(flaggedIds), [flaggedIds]);

  const presetMetaMap: Record<Exclude<typeof activePreset, null>, { title: string; desc: string }> = {
    with_explanation: {
      title: 'ব্যাখ্যাযুক্ত প্রশ্নোত্তর মোড সক্রিয়',
      desc: 'বিস্তারিত ব্যাখ্যা ও শর্টকাট ফর্মুলাসহ প্রশ্নগুলো ফিল্টার করে দেখানো হচ্ছে।',
    },
    correction: {
      title: 'প্রশ্ন সংশোধন ও রিভিউ মোড',
      desc: 'ভুল উত্তর ও কনফিউজিং প্রশ্নগুলোতে ফ্ল্যাগ আইকনে ক্লিক করে সংশোধন প্রস্তাব দিন।',
    },
    dynamic_qa: {
      title: 'পরিবর্তনশীল ডায়নামিক প্রশ্নব্যাংক মোড',
      desc: 'প্রশ্নগুলো র‍্যান্ডম ক্রমে সাজানো হয়েছে — শাফল ও তাৎক্ষণিক উত্তর চেক ব্যবহার করুন।',
    },
    add_option_practice: {
      title: 'বহুনির্বাচনী অপশন প্র্যাকটিস মোড',
      desc: 'প্রতিটি প্রশ্নের চারটি অপশন থেকে সঠিক উত্তর যাচাই করে তাৎক্ষণিক ব্যাখ্যা দেখুন।',
    },
  };

  return (
    <div className="flex-1 bg-[#F2FAF7] dark:bg-[#071312] text-[#0F2A24] dark:text-[#ECFDF5] pb-24 transition-colors duration-200">
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-[#064E3B] dark:bg-[#0D9488] text-white text-xs font-semibold shadow-xl border border-white/15"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-6xl mx-auto px-3.5 sm:px-6 pt-3.5 sm:pt-5 space-y-4 sm:space-y-5">
        {/* Deep Forest Emerald & Ocean Teal Gradient Hero */}
        <EditableElement
          elementKey="qbank_hero_header"
          titleBn="প্রশ্নব্যাংক হেডার"
          type="header"
          disableDirectClick
        >
          <motion.header
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#064E3B] via-[#0F766E] to-[#0284C7] text-white p-4 sm:p-6 shadow-[0_14px_34px_-12px_rgba(6,78,59,0.45)] border border-white/15"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -right-12 w-56 h-56 rounded-full bg-[#34D399]/20 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 left-1/3 w-64 h-40 rounded-full bg-[#38BDF8]/18 blur-2xl"
            />

            <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3.5">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/12 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0 shadow-inner">
                  <BookOpenCheck className="w-6 h-6 sm:w-7 sm:h-7 text-[#6EE7B7]" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white leading-tight">
                    প্রশ্নব্যাংক (Question Bank)
                  </h1>
                  <p className="text-xs sm:text-sm text-[#D1FAE5] mt-0.5 font-medium">
                    বিষয়, অধ্যায় ও পরীক্ষাভিত্তিক স্মার্ট প্রশ্ন অনুসন্ধান ও অনুশীলন
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-[#A7F3D0] tabular-nums">
                    <span>মোট প্রশ্ন: {toBengaliDigits(allRecords.length)}টি</span>
                    <span aria-hidden="true">·</span>
                    <span>তাৎক্ষণিক সমাধান ও ব্যাখ্যা</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center flex-wrap gap-2 shrink-0">
                <AdminQuickEditToggle tone="dark" compact />
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingMcq(null);
                        setIsAddQuestionOpen(true);
                      }}
                      className="min-h-[42px] px-3.5 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-sm active:scale-[0.98] transition-all"
                      title="নতুন প্রশ্ন যোগ করুন"
                    >
                      <Plus className="w-4 h-4 stroke-[2.5]" />
                      <span>প্রশ্ন যোগ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openEditor({
                          id: 'qbank_hero_header',
                          elementKey: 'qbank_hero_header',
                          titleBn: 'প্রশ্নব্যাংক হেডার',
                          type: 'header',
                        })
                      }
                      className="min-h-[42px] min-w-[42px] rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white flex items-center justify-center cursor-pointer transition-colors"
                      title="হেডার এডিট করুন"
                      aria-label="হেডার এডিট করুন"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <FormatAdminManageButton
                      formatKeyOrId="question_bank"
                      formatTitle="প্রশ্নব্যাংক পরিচালনা"
                      variant="inline"
                      onManageClick={() => {
                        setEditingMcq(null);
                        setIsAddQuestionOpen(true);
                      }}
                    />
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setIsPracticeModalOpen(true)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-white text-[#064E3B] hover:bg-[#ECFDF5] text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-md shadow-[#064E3B]/25 active:scale-[0.98] transition-all duration-150"
                >
                  <Play className="w-4 h-4 fill-current text-[#059669]" />
                  <span>প্র্যাকটিস মোড</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsSelectMode((m) => !m);
                    setSelectedIds(new Set());
                  }}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap active:scale-[0.98] transition-all duration-150 ${
                    isSelectMode
                      ? 'border-[#6EE7B7] bg-[#064E3B] text-white'
                      : 'border-white/25 bg-white/12 hover:bg-white/20 text-white backdrop-blur-sm'
                  }`}
                >
                  {isSelectMode ? 'নির্বাচন বাতিল' : 'কাস্টম পরীক্ষা'}
                </button>
              </div>
            </div>
          </motion.header>
        </EditableElement>

        {/* Contextual Preset Mode Banner */}
        <AnimatePresence>
          {activePreset && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="rounded-2xl border border-[#0D9488]/30 bg-[#E8F6F1] dark:bg-[#0D2623] px-4 py-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#0D9488] text-white flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#064E3B] dark:text-[#6EE7B7]">
                    {presetMetaMap[activePreset].title}
                  </p>
                  <p className="text-[11px] text-[#4B6B63] dark:text-[#99F6E4]/80 leading-snug">
                    {presetMetaMap[activePreset].desc}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActivePreset(null)}
                className="min-h-[36px] min-w-[36px] rounded-xl text-[#4B6B63] dark:text-[#8FB8AE] hover:bg-white/70 dark:hover:bg-[#132B28] flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="মোড বন্ধ করুন"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 4-KPI Compact Summary Strip */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.04 }}
          className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3"
        >
          <div className="rounded-2xl border border-[#CBE6DD] dark:border-[#1E3D38] bg-[#FFFFFF] dark:bg-[#0D1F1D] p-3.5 shadow-2xs">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] font-semibold text-[#4B6B63] dark:text-[#8FB8AE]">মোট প্রশ্ন</span>
              <span className="w-7 h-7 rounded-lg bg-[#0D9488]/12 text-[#0D9488] dark:text-[#2DD4BF] flex items-center justify-center">
                <Layers className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1.5 text-lg sm:text-xl font-bold tabular-nums text-[#0F2A24] dark:text-[#ECFDF5]">
              {toBengaliDigits(kpiStats.totalCount)}টি
            </div>
          </div>

          <div className="rounded-2xl border border-[#CBE6DD] dark:border-[#1E3D38] bg-[#FFFFFF] dark:bg-[#0D1F1D] p-3.5 shadow-2xs">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] font-semibold text-[#4B6B63] dark:text-[#8FB8AE]">সমাধানকৃত</span>
              <span className="w-7 h-7 rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1.5 text-lg sm:text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
              {toBengaliDigits(kpiStats.solvedCount)}টি
            </div>
          </div>

          <div className="rounded-2xl border border-[#CBE6DD] dark:border-[#1E3D38] bg-[#FFFFFF] dark:bg-[#0D1F1D] p-3.5 shadow-2xs">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] font-semibold text-[#4B6B63] dark:text-[#8FB8AE]">নির্ভুলতা হার</span>
              <span className="w-7 h-7 rounded-lg bg-sky-500/12 text-sky-700 dark:text-sky-400 flex items-center justify-center">
                <TrendingUp className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1.5 text-lg sm:text-xl font-bold tabular-nums text-sky-700 dark:text-sky-400">
              {toBengaliDigits(kpiStats.accuracyPct)}%
            </div>
          </div>

          <div className="rounded-2xl border border-[#CBE6DD] dark:border-[#1E3D38] bg-[#FFFFFF] dark:bg-[#0D1F1D] p-3.5 shadow-2xs">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] font-semibold text-[#4B6B63] dark:text-[#8FB8AE]">বুকমার্ক</span>
              <span className="w-7 h-7 rounded-lg bg-amber-500/12 text-amber-700 dark:text-amber-400 flex items-center justify-center">
                <Bookmark className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1.5 text-lg sm:text-xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
              {toBengaliDigits(kpiStats.bookmarkCount)}টি
            </div>
          </div>
        </motion.section>

        {/* Elevated Search & Filter Hub */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.08 }}
          className="rounded-[22px] border border-[#CBE6DD] dark:border-[#1E3D38] bg-[#FFFFFF] dark:bg-[#0D1F1D] p-3.5 sm:p-5 space-y-3.5 shadow-[0_10px_28px_-14px_rgba(6,78,59,0.12)] dark:shadow-[0_12px_32px_-12px_rgba(0,0,0,0.45)]"
        >
          <div className="relative">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              {/* Primary Rounded Search Input */}
              <div className="relative flex-1 group">
                <div className="flex items-center w-full min-h-[52px] rounded-2xl border border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#091816] shadow-[inset_0_1px_2px_rgba(6,78,59,0.04)] focus-within:bg-[#FFFFFF] dark:focus-within:bg-[#0C211E] focus-within:border-[#0D9488] focus-within:ring-4 focus-within:ring-[#0D9488]/15 transition-all duration-200">
                  <Search className="w-4.5 h-4.5 text-[#0D9488] dark:text-[#2DD4BF] ml-3.5 shrink-0 transition-transform duration-200 group-focus-within:scale-105" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={search}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setShowSuggestions(true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        commitSearch(search);
                      }
                    }}
                    placeholder="প্রশ্ন, অপশন, উত্তর, ব্যাখ্যা, বই, অধ্যায় বা সাল লিখে খুঁজুন..."
                    className="w-full min-h-[50px] px-3 py-2.5 !bg-transparent !border-0 text-xs sm:text-sm text-[#0F2A24] dark:text-[#ECFDF5] placeholder:text-[#4B6B63] dark:placeholder:text-[#6E968D] outline-none"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      className="min-h-[38px] min-w-[38px] mr-1 rounded-xl text-[#4B6B63] hover:text-[#0F2A24] dark:hover:text-white hover:bg-[#E8F6F1] dark:hover:bg-[#132B28] flex items-center justify-center cursor-pointer transition-colors"
                      aria-label="সার্চ মুছুন"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsFilterSheetOpen(true)}
                    className={`min-h-[40px] px-3 mr-1.5 rounded-xl flex items-center gap-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap transition-all duration-150 ${
                      activeFilterCount > 0
                        ? 'bg-[#0D9488] text-white shadow-xs'
                        : 'bg-[#FFFFFF] dark:bg-[#132B28] border border-[#CBE6DD] dark:border-[#244741] text-[#0F2A24] dark:text-[#D1FAE5] hover:border-[#0D9488]'
                    }`}
                    aria-label="অ্যাডভান্সড ফিল্টার"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>ফিল্টার</span>
                    {activeFilterCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-md bg-white/20 text-[10px] font-bold tabular-nums">
                        {toBengaliDigits(activeFilterCount)}
                      </span>
                    )}
                  </button>
                </div>

                {/* Live Autocomplete Suggestions & Quick Recent Searches */}
                {showSuggestions && (suggestions.length > 0 || (!search.trim() && userState.recentSearches.length > 0)) && (
                  <div className="absolute left-0 right-0 top-[58px] z-30 rounded-2xl border border-[#CBE6DD] dark:border-[#244741] bg-[#FFFFFF] dark:bg-[#0D1F1D] shadow-[0_18px_40px_-12px_rgba(6,78,59,0.22)] p-2 space-y-1 max-h-72 overflow-y-auto animate-fade-up">
                    {suggestions.length > 0 ? (
                      <>
                        <div className="px-2.5 py-1 text-[11px] font-semibold text-[#4B6B63] dark:text-[#8FB8AE]">
                          তাৎক্ষণিক সাজেশন
                        </div>
                        {suggestions.map((sug, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              commitSearch(sug);
                            }}
                            className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-[#E8F6F1] dark:hover:bg-[#132B28] text-xs font-medium text-[#0F2A24] dark:text-[#ECFDF5] flex items-center gap-2.5 cursor-pointer transition-colors"
                          >
                            <Search className="w-3.5 h-3.5 text-[#0D9488] shrink-0" />
                            <span className="truncate">{sug}</span>
                          </button>
                        ))}
                      </>
                    ) : (
                      <>
                        <div className="px-2.5 py-1 text-[11px] font-semibold text-[#4B6B63] dark:text-[#8FB8AE] flex items-center gap-1.5">
                          <History className="w-3.5 h-3.5 text-[#0D9488]" />
                          <span>সাম্প্রতিক সার্চ</span>
                        </div>
                        {userState.recentSearches.slice(0, 6).map((rs) => (
                          <button
                            key={rs}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              commitSearch(rs);
                            }}
                            className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#E8F6F1] dark:hover:bg-[#132B28] text-xs font-medium text-[#0F2A24] dark:text-[#ECFDF5] flex items-center gap-2.5 cursor-pointer"
                          >
                            <History className="w-3.5 h-3.5 text-[#4B6B63] shrink-0" />
                            <span className="truncate">{rs}</span>
                          </button>
                        ))}
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Sort + Shuffle + Grid/List Controls */}
              <div className="flex items-center gap-2">
                <div className="flex-1 sm:w-48">
                  <AutoPositionSelect
                    value={sortBy}
                    onChange={(v) => setSortBy(v as QBankSortOption)}
                    options={SORT_OPTIONS}
                    className="w-full min-h-[50px] px-3.5 py-2 rounded-2xl border border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#091816] text-xs font-semibold text-[#0F2A24] dark:text-[#ECFDF5]"
                    ariaLabel="সর্ট নির্বাচন"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShuffleOrderNonce((n) => n + 1);
                    showToast('প্রশ্নগুলো র‍্যান্ডমভাবে সাজানো হয়েছে');
                  }}
                  className={`min-h-[50px] px-3 rounded-2xl border flex items-center gap-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap transition-all active:scale-95 ${
                    shuffleOrderNonce > 0
                      ? 'bg-[#0D9488] border-[#0D9488] text-white shadow-xs'
                      : 'bg-[#F2FAF7] dark:bg-[#091816] border-[#CBE6DD] dark:border-[#244741] text-[#0F2A24] dark:text-[#D1FAE5] hover:border-[#0D9488]'
                  }`}
                  title="প্রশ্ন শাফল করুন"
                >
                  <Shuffle className="w-4 h-4" />
                  <span className="hidden md:inline">শাফল</span>
                </button>

                <div
                  className="hidden sm:flex items-center p-1 rounded-2xl border border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#091816]"
                  role="group"
                  aria-label="ভিউ পরিবর্তন"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center cursor-pointer transition-all duration-150 ${
                      viewMode === 'list'
                        ? 'bg-[#FFFFFF] dark:bg-[#132B28] text-[#0D9488] dark:text-[#2DD4BF] shadow-xs'
                        : 'text-[#4B6B63] hover:text-[#0F2A24] dark:hover:text-white'
                    }`}
                    title="লিস্ট ভিউ"
                    aria-label="লিস্ট ভিউ"
                  >
                    <List className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center cursor-pointer transition-all duration-150 ${
                      viewMode === 'grid'
                        ? 'bg-[#FFFFFF] dark:bg-[#132B28] text-[#0D9488] dark:text-[#2DD4BF] shadow-xs'
                        : 'text-[#4B6B63] hover:text-[#0F2A24] dark:hover:text-white'
                    }`}
                    title="গ্রিড ভিউ"
                    aria-label="গ্রিড ভিউ"
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Search Scope Selector Strip right under Search Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            <span className="text-[11px] font-bold text-[#4B6B63] dark:text-[#8FB8AE] whitespace-nowrap shrink-0 mr-0.5">
              খুঁজুন:
            </span>
            {SEARCH_SCOPE_OPTIONS.map((sc) => {
              const active = filters.searchScope === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, searchScope: sc.id }))}
                  className={`min-h-[30px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-all ${
                    active
                      ? 'bg-[#0284C7] border-[#0284C7] text-white shadow-2xs'
                      : 'bg-[#F2FAF7] dark:bg-[#091816] border-[#CBE6DD] dark:border-[#244741] text-[#4B6B63] dark:text-[#99F6E4]/85 hover:border-[#0284C7]/60'
                  }`}
                >
                  {sc.label}
                </button>
              );
            })}
          </div>

          {/* Inline 1-Tap Quick Filters Row (Year / Difficulty / Source / Access / Smart Toggles) */}
          <div className="flex flex-wrap items-center gap-2">
            {facets.years.length > 0 && (
              <div className="w-[122px] sm:w-[136px]">
                <AutoPositionSelect
                  value={filters.year}
                  onChange={(v) => setFilters((f) => ({ ...f, year: v }))}
                  options={[{ value: 'all', label: 'সাল: সকল' }, ...facets.years.map((y) => ({ value: y, label: y }))]}
                  className={`w-full min-h-[36px] px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition-colors ${
                    filters.year !== 'all'
                      ? 'border-[#0D9488] bg-[#0D9488]/12 text-[#0F766E] dark:text-[#5EEAD4]'
                      : 'border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#091816] text-[#0F2A24] dark:text-[#D1FAE5]'
                  }`}
                  ariaLabel="সাল ফিল্টার"
                />
              </div>
            )}

            <div className="w-[122px] sm:w-[136px]">
              <AutoPositionSelect
                value={filters.difficulty}
                onChange={(v) => setFilters((f) => ({ ...f, difficulty: v }))}
                options={[
                  { value: 'all', label: 'কঠিন্য: সকল' },
                  { value: 'Easy', label: 'সহজ' },
                  { value: 'Medium', label: 'মাঝারি' },
                  { value: 'Hard', label: 'কঠিন' },
                ]}
                className={`w-full min-h-[36px] px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition-colors ${
                  filters.difficulty !== 'all'
                    ? 'border-[#0D9488] bg-[#0D9488]/12 text-[#0F766E] dark:text-[#5EEAD4]'
                    : 'border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#091816] text-[#0F2A24] dark:text-[#D1FAE5]'
                }`}
                ariaLabel="কঠিন্য ফিল্টার"
              />
            </div>

            <div className="w-[136px] sm:w-[152px]">
              <AutoPositionSelect
                value={filters.sourceKind}
                onChange={(v) => setFilters((f) => ({ ...f, sourceKind: v as QBankAdvancedFilters['sourceKind'] }))}
                options={Object.entries(SOURCE_KIND_LABELS).map(([value, label]) => ({ value, label }))}
                className={`w-full min-h-[36px] px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition-colors ${
                  filters.sourceKind !== 'all'
                    ? 'border-[#0D9488] bg-[#0D9488]/12 text-[#0F766E] dark:text-[#5EEAD4]'
                    : 'border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#091816] text-[#0F2A24] dark:text-[#D1FAE5]'
                }`}
                ariaLabel="সোর্স ফিল্টার"
              />
            </div>

            <div className="w-[122px] sm:w-[132px]">
              <AutoPositionSelect
                value={filters.accessLevel}
                onChange={(v) => setFilters((f) => ({ ...f, accessLevel: v as QBankAdvancedFilters['accessLevel'] }))}
                options={Object.entries(ACCESS_LEVEL_LABELS).map(([value, label]) => ({ value, label }))}
                className={`w-full min-h-[36px] px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition-colors ${
                  filters.accessLevel !== 'all'
                    ? 'border-[#0D9488] bg-[#0D9488]/12 text-[#0F766E] dark:text-[#5EEAD4]'
                    : 'border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#091816] text-[#0F2A24] dark:text-[#D1FAE5]'
                }`}
                ariaLabel="অ্যাক্সেস ফিল্টার"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                setFilters((f) => ({ ...f, hasExplanation: f.hasExplanation === 'yes' ? 'all' : 'yes' }))
              }
              className={`min-h-[36px] px-2.5 py-1 rounded-xl border text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-all ${
                filters.hasExplanation === 'yes'
                  ? 'bg-[#059669] border-[#059669] text-white shadow-2xs'
                  : 'bg-[#F2FAF7] dark:bg-[#091816] border-[#CBE6DD] dark:border-[#244741] text-[#0F2A24] dark:text-[#D1FAE5] hover:border-[#059669]'
              }`}
            >
              ব্যাখ্যাসহ
            </button>

            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, hasImage: f.hasImage === 'yes' ? 'all' : 'yes' }))}
              className={`min-h-[36px] px-2.5 py-1 rounded-xl border text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-all ${
                filters.hasImage === 'yes'
                  ? 'bg-[#0284C7] border-[#0284C7] text-white shadow-2xs'
                  : 'bg-[#F2FAF7] dark:bg-[#091816] border-[#CBE6DD] dark:border-[#244741] text-[#0F2A24] dark:text-[#D1FAE5] hover:border-[#0284C7]'
              }`}
            >
              ছবিসহ
            </button>

            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, hasShortcut: f.hasShortcut === 'yes' ? 'all' : 'yes' }))}
              className={`min-h-[36px] px-2.5 py-1 rounded-xl border text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-all ${
                filters.hasShortcut === 'yes'
                  ? 'bg-violet-600 border-violet-600 text-white shadow-2xs'
                  : 'bg-[#F2FAF7] dark:bg-[#091816] border-[#CBE6DD] dark:border-[#244741] text-[#0F2A24] dark:text-[#D1FAE5] hover:border-violet-500'
              }`}
            >
              শর্টকাটসহ
            </button>

            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, hasNote: f.hasNote === 'yes' ? 'all' : 'yes' }))}
              className={`min-h-[36px] px-2.5 py-1 rounded-xl border text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-all ${
                filters.hasNote === 'yes'
                  ? 'bg-amber-500 border-amber-500 text-white shadow-2xs'
                  : 'bg-[#F2FAF7] dark:bg-[#091816] border-[#CBE6DD] dark:border-[#244741] text-[#0F2A24] dark:text-[#D1FAE5] hover:border-amber-500'
              }`}
            >
              নোটসহ
            </button>
          </div>

          {/* 1-Tap Subject Quick-Filter Strip */}
          {facets.subjects.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              <button
                type="button"
                onClick={() => setFilters((f) => ({ ...f, subjectName: 'all' }))}
                className={`min-h-[34px] px-3 py-1 rounded-xl border text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-all ${
                  filters.subjectName === 'all'
                    ? 'bg-[#064E3B] border-[#064E3B] text-white shadow-2xs'
                    : 'bg-[#E8F6F1]/70 dark:bg-[#132B28] border-[#CBE6DD] dark:border-[#244741] text-[#0F2A24] dark:text-[#D1FAE5] hover:border-[#0D9488]'
                }`}
              >
                সব বিষয়
              </button>
              {facets.subjects.slice(0, 14).map((subj) => {
                const active = filters.subjectName === subj;
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() =>
                      setFilters((f) => ({
                        ...f,
                        subjectName: active ? 'all' : subj,
                      }))
                    }
                    className={`min-h-[34px] px-3 py-1 rounded-xl border text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-all ${
                      active
                        ? 'bg-[#064E3B] border-[#064E3B] text-white shadow-2xs'
                        : 'bg-[#E8F6F1]/70 dark:bg-[#132B28] border-[#CBE6DD] dark:border-[#244741] text-[#0F2A24] dark:text-[#D1FAE5] hover:border-[#0D9488]'
                    }`}
                  >
                    {subj}
                  </button>
                );
              })}
            </div>
          )}

          {/* Interactive Status Filter Segmented Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {QUICK_STATUS_TABS.map((tab) => {
              const active = filters.statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, statusFilter: tab.id }))}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap transition-all duration-150 active:scale-[0.98] ${
                    active
                      ? 'bg-[#0D9488] border-[#0D9488] text-white shadow-xs shadow-[#0D9488]/25'
                      : 'bg-[#F2FAF7] dark:bg-[#132B28] border-[#CBE6DD] dark:border-[#244741] text-[#4B6B63] dark:text-[#99F6E4]/80 hover:border-[#0D9488]/60 hover:text-[#0F2A24] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Active Filter Chips Row */}
          {activeFilterEntries.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {activeFilterEntries.map((entry) => (
                <button
                  key={entry.key}
                  type="button"
                  onClick={() =>
                    setFilters((f) => ({
                      ...f,
                      [entry.key]: DEFAULT_QBANK_FILTERS[entry.key],
                    }))
                  }
                  className="inline-flex items-center gap-1.5 min-h-[32px] px-2.5 py-1 rounded-lg bg-[#0D9488]/12 dark:bg-[#0D9488]/25 border border-[#0D9488]/30 text-[#0F766E] dark:text-[#5EEAD4] text-[11px] font-semibold cursor-pointer hover:bg-[#0D9488]/20 transition-colors"
                >
                  <span>
                    {entry.label}: {entry.value}
                  </span>
                  <X className="w-3 h-3 shrink-0" />
                </button>
              ))}
            </div>
          )}

          {/* Result Counter + Active Filters Counter + Quick Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#CBE6DD] dark:border-[#1E3D38]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums">
              <span className="font-semibold text-[#0F2A24] dark:text-[#ECFDF5]">
                মোট {toBengaliDigits(filteredQuestions.length)}টি ফলাফল পাওয়া গেছে
              </span>
              {activeFilterCount > 0 && (
                <>
                  <span className="text-[#4B6B63]" aria-hidden="true">·</span>
                  <span className="font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                    সক্রিয় ফিল্টার: {toBengaliDigits(activeFilterCount)}টি
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShowAllAnswers((v) => !v)}
                className="min-h-[34px] text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] flex items-center gap-1 hover:underline cursor-pointer"
              >
                {showAllAnswers ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showAllAnswers ? 'সব উত্তর লুকান' : 'সব উত্তর ও ব্যাখ্যা দেখুন'}</span>
              </button>
              {(search.trim() || activeFilterCount > 0 || shuffleOrderNonce > 0) && (
                <>
                  {(search.trim() || activeFilterCount > 0) && (
                    <button
                      type="button"
                      onClick={() => setSaveModalOpen(true)}
                      className="min-h-[34px] text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>সার্চ সেভ</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      clearAllFilters();
                      setShuffleOrderNonce(0);
                      setShowAllAnswers(false);
                    }}
                    className="min-h-[34px] text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                  >
                    সব ফিল্টার মুছুন
                  </button>
                </>
              )}
            </div>
          </div>
        </motion.section>

        {/* Custom Exam Floating Selection Banner */}
        {isSelectMode && (
          <div className="rounded-[18px] border border-[#0D9488]/35 dark:border-[#0D9488]/60 bg-[#E8F6F1] dark:bg-[#0D2623] p-3.5 flex items-center justify-between gap-3 animate-fade-up">
            <span className="text-xs sm:text-sm font-semibold text-[#0F2A24] dark:text-white tabular-nums">
              কাস্টম পরীক্ষার জন্য নির্বাচিত প্রশ্ন: {toBengaliDigits(selectedIds.size)}টি
            </span>
            <button
              type="button"
              onClick={handleLaunchCustomExam}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#059669] to-[#0284C7] text-white text-xs font-semibold cursor-pointer shadow-sm active:scale-[0.98] transition-transform whitespace-nowrap"
            >
              নির্বাচিত প্রশ্নে পরীক্ষা দিন
            </button>
          </div>
        )}

        {/* Recent, Saved & Popular Discovery Strip */}
        {(userState.recentSearches.length > 0 ||
          popularSearches.length > 0 ||
          userState.savedSearches.length > 0) && (
          <section className="rounded-[20px] border border-[#CBE6DD] dark:border-[#1E3D38] bg-[#FFFFFF] dark:bg-[#0D1F1D] p-3.5 sm:p-4 space-y-3 text-xs shadow-[0_4px_18px_-8px_rgba(6,78,59,0.06)]">
            {userState.recentSearches.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#4B6B63] dark:text-[#8FB8AE] flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                    <span>সাম্প্রতিক সার্চ</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => questionBankSearchService.clearRecentSearches(user)}
                    className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                  >
                    সব মুছুন
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {userState.recentSearches.slice(0, 8).map((rs) => (
                    <div
                      key={rs}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#132B28]"
                    >
                      <button
                        type="button"
                        onClick={() => commitSearch(rs)}
                        className="font-medium text-[#0F2A24] dark:text-[#D1FAE5] hover:text-[#0D9488] cursor-pointer"
                      >
                        {rs}
                      </button>
                      <button
                        type="button"
                        onClick={() => questionBankSearchService.removeRecentSearch(rs, user)}
                        className="text-[#4B6B63] hover:text-rose-500 cursor-pointer p-0.5"
                        aria-label="মুছুন"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {userState.savedSearches.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#CBE6DD] dark:border-[#1E3D38]">
                <span className="font-semibold text-[#4B6B63] dark:text-[#8FB8AE] flex items-center gap-1.5">
                  <Bookmark className="w-3.5 h-3.5 text-[#0284C7]" />
                  <span>সংরক্ষিত সার্চ</span>
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {userState.savedSearches.map((ss) => (
                    <div
                      key={ss.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#0D9488]/30 bg-[#0D9488]/8 dark:bg-[#0D9488]/15"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSearch(ss.query || '');
                          setFilters({ ...DEFAULT_QBANK_FILTERS, ...(ss.filters || {}) });
                        }}
                        className="font-semibold text-[#0F766E] dark:text-[#5EEAD4] cursor-pointer"
                      >
                        {ss.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => questionBankSearchService.deleteSavedSearch(ss.id, user)}
                        className="text-[#4B6B63] hover:text-rose-500 cursor-pointer"
                        aria-label="সংরক্ষিত সার্চ মুছুন"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {popularSearches.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#CBE6DD] dark:border-[#1E3D38]">
                <span className="font-semibold text-[#4B6B63] dark:text-[#8FB8AE] flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                  <span>জনপ্রিয় বিষয় ও সার্চ</span>
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {popularSearches.map((pq) => (
                    <button
                      key={pq}
                      type="button"
                      onClick={() => commitSearch(pq)}
                      className="px-3 py-1.5 rounded-xl border border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#132B28] hover:border-[#0D9488] hover:text-[#0D9488] font-medium text-[#0F2A24] dark:text-[#D1FAE5] cursor-pointer transition-colors"
                    >
                      {pq}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Skeleton Loading State */}
        {isInitialLoading && allRecords.length === 0 ? (
          <div className="space-y-3.5" aria-label="লোড হচ্ছে">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="rounded-[20px] border border-[#CBE6DD] dark:border-[#1E3D38] bg-[#FFFFFF] dark:bg-[#0D1F1D] p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="h-4 w-48 rounded-lg bg-[#E8F6F1] dark:bg-[#1E3D38] skeleton-shimmer" />
                  <div className="h-8 w-20 rounded-xl bg-[#E8F6F1] dark:bg-[#1E3D38] skeleton-shimmer" />
                </div>
                <div className="space-y-2">
                  <div className="h-5 w-4/5 rounded-lg bg-[#E8F6F1] dark:bg-[#1E3D38] skeleton-shimmer" />
                  <div className="h-5 w-2/3 rounded-lg bg-[#E8F6F1] dark:bg-[#1E3D38] skeleton-shimmer" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[1, 2, 3, 4].map((o) => (
                    <div key={o} className="h-11 rounded-xl bg-[#F2FAF7] dark:bg-[#132B28] skeleton-shimmer" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : filteredQuestions.length === 0 ? (
          /* Encouraging Empty State (Zero Fake Results) */
          <section className="rounded-[22px] border border-[#CBE6DD] dark:border-[#1E3D38] bg-[#FFFFFF] dark:bg-[#0D1F1D] p-8 sm:p-12 text-center space-y-5 shadow-[0_8px_28px_-12px_rgba(6,78,59,0.08)]">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#0D9488]/15 to-[#0284C7]/20 border border-[#0D9488]/25 text-[#0F766E] dark:text-[#2DD4BF] flex items-center justify-center mx-auto">
              {allRecords.length === 0 ? <Sparkles className="w-7 h-7" /> : <Search className="w-7 h-7" />}
            </div>
            <div className="max-w-lg mx-auto space-y-2">
              <h2 className="text-base sm:text-lg font-bold text-[#0F2A24] dark:text-[#ECFDF5]">
                {allRecords.length === 0
                  ? 'শিগগিরই নতুন প্রশ্ন যুক্ত হচ্ছে!'
                  : 'এই ফিল্টার বা সার্চে এখনো প্রশ্ন যুক্ত হয়নি'}
              </h2>
              <p className="text-xs sm:text-sm text-[#4B6B63] dark:text-[#8FB8AE] leading-relaxed">
                {allRecords.length === 0
                  ? 'আমাদের অভিজ্ঞ শিক্ষকমণ্ডলী ও একাডেমিক টিম প্রশ্নব্যাংকের জন্য মানসম্মত ও আপডেটেড প্রশ্ন প্রস্তুত করছেন। হতাশ হবেন না, খুব শিগগিরই এখানে নিয়মিত প্রশ্ন ও বিস্তারিত সমাধান পেয়ে যাবেন!'
                  : 'আপনার নির্বাচিত বিষয়, সাল বা অনুসন্ধানে এখনো প্রশ্ন যুক্ত হয়নি — তবে শিগগিরই নতুন প্রশ্ন যোগ করা হবে! অনুগ্রহ করে অন্য ফিল্টার চেষ্টা করুন অথবা ফিল্টারগুলো সরিয়ে দেখুন।'}
              </p>
            </div>
            {allRecords.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    searchInputRef.current?.focus();
                    setShowSuggestions(true);
                  }}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#059669] to-[#0284C7] text-white text-xs font-semibold cursor-pointer shadow-sm active:scale-[0.98] transition-transform"
                >
                  সার্চ পুনরায় চেষ্টা করুন
                </button>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="min-h-[44px] px-5 py-2 rounded-xl border border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#132B28] text-xs font-semibold text-[#0F2A24] dark:text-[#D1FAE5] hover:border-[#0D9488] cursor-pointer"
                >
                  ফিল্টার সরান
                </button>
              </div>
            )}
          </section>
        ) : (
          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
                : 'space-y-4'
            }
          >
            {filteredQuestions.slice(0, visibleCount).map((q, index) => {
              const isBm = bmSet.has(q.id) || bmSet.has(q.sourceId);
              const isFav = favSet.has(q.id);
              const isFlagged = flaggedSet.has(q.id);
              const picked = selectedOptions[q.id];
              const isRevealed = showAllAnswers || Boolean(revealedAnswers[q.id]);
              const isCheckedForExam = selectedIds.has(q.id);
              const metaParts = [
                q.difficultyBn,
                q.classNameBn,
                q.subjectNameBn,
                q.chapterNameBn,
                q.examNameBn,
                q.yearBn,
              ].filter(Boolean);

              return (
                <EditableElement
                  key={q.id}
                  elementKey={`qbank_${q.id}`}
                  titleBn={q.subjectNameBn || `প্রশ্ন #${index + 1}`}
                  type="exam_content"
                  disableDirectClick
                  initialData={{
                    id: q.id,
                    titleBn: q.questionBn.slice(0, 90),
                    subtitleBn: q.subjectNameBn,
                    descriptionBn: q.explanationBn,
                  }}
                >
                  <motion.article
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, delay: Math.min(index, 6) * 0.03 }}
                    className={`rounded-[20px] border bg-[#FFFFFF] dark:bg-[#0D1F1D] p-4 sm:p-5 space-y-3.5 transition-all duration-200 shadow-[0_4px_20px_-6px_rgba(6,78,59,0.08)] hover:shadow-[0_10px_28px_-8px_rgba(13,148,136,0.18)] ${
                      isCheckedForExam
                        ? 'border-[#0D9488] ring-2 ring-[#0D9488]/20'
                        : 'border-[#CBE6DD] dark:border-[#1E3D38] hover:border-[#0D9488]/60 dark:hover:border-[#2DD4BF]/50'
                    }`}
                  >
                    {/* Card Top Row: Number Badge + Question Type + Quiet Metadata + Actions */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#4B6B63] dark:text-[#8FB8AE]">
                          {isSelectMode && q.rawMcq && (
                            <input
                              type="checkbox"
                              checked={isCheckedForExam}
                              onChange={() => {
                                const next = new Set(selectedIds);
                                if (next.has(q.id)) next.delete(q.id);
                                else next.add(q.id);
                                setSelectedIds(next);
                              }}
                              className="w-4 h-4 accent-[#0D9488] cursor-pointer"
                              aria-label="প্রশ্ন নির্বাচন করুন"
                            />
                          )}
                          <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-[#064E3B] dark:bg-[#0D9488] text-white font-bold tabular-nums text-[11px]">
                            #{toBengaliDigits(index + 1)}
                          </span>
                          {q.questionTypeLabel && (
                            <span className="font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                              {q.questionTypeLabel}
                            </span>
                          )}
                          {metaParts.length > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate font-medium">{metaParts.join(' · ')}</span>
                            </>
                          )}
                        </div>

                        <h2 className="text-[15px] sm:text-base font-semibold text-[#0F2A24] dark:text-[#ECFDF5] leading-relaxed">
                          <MathMarkdownRenderer content={q.questionBn} inline />
                        </h2>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                const targetMcq: MCQQuestion = q.rawMcq || {
                                  id: q.sourceId || q.id,
                                  subjectId: q.subjectId || 'gk',
                                  topicId: '',
                                  questionText: q.questionBn,
                                  questionBn: q.questionBn,
                                  options: q.optionsBn,
                                  optionsBn: q.optionsBn,
                                  correctAnswer: q.correctIndex,
                                  correctOptionIndex: q.correctIndex,
                                  explanation: q.explanationBn,
                                  explanationBn: q.explanationBn,
                                  reference: q.referenceBn || q.examNameBn || '',
                                  referenceBook: q.referenceBn || q.examNameBn || '',
                                  difficulty: 'মাঝারি',
                                  status: 'published',
                                };
                                setEditingMcq(targetMcq);
                                setIsAddQuestionOpen(true);
                              }}
                              className="min-h-[36px] min-w-[36px] p-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-300 hover:bg-blue-600 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                              title="প্রশ্ন এডিট করুন"
                              aria-label="প্রশ্ন এডিট করুন"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingQuestion(q)}
                              className="min-h-[36px] min-w-[36px] p-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 hover:bg-rose-600 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                              title="প্রশ্ন মুছুন"
                              aria-label="প্রশ্ন মুছুন"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                            <FormatAdminManageButton
                              formatKeyOrId={q.sourceId || q.id}
                              formatTitle={q.subjectNameBn || 'প্রশ্ন'}
                              variant="icon"
                            />
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleBookmark(q)}
                          className={`min-h-[40px] min-w-[40px] p-2 rounded-xl border cursor-pointer transition-all duration-150 flex items-center justify-center active:scale-95 ${
                            isBm
                              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-600 dark:text-amber-400'
                              : 'bg-[#F2FAF7] dark:bg-[#132B28] border-[#CBE6DD] dark:border-[#244741] text-[#4B6B63] hover:text-[#0F2A24] dark:hover:text-white'
                          }`}
                          title="বুকমার্ক"
                          aria-label="বুকমার্ক"
                        >
                          <Bookmark className={`w-4 h-4 ${isBm ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleFavorite(q)}
                          className={`min-h-[40px] min-w-[40px] p-2 rounded-xl border cursor-pointer transition-all duration-150 flex items-center justify-center active:scale-95 ${
                            isFav
                              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700 text-rose-600 dark:text-rose-400'
                              : 'bg-[#F2FAF7] dark:bg-[#132B28] border-[#CBE6DD] dark:border-[#244741] text-[#4B6B63] hover:text-[#0F2A24] dark:hover:text-white'
                          }`}
                          title="পছন্দ"
                          aria-label="পছন্দ"
                        >
                          <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </div>

                  {/* Image Preview */}
                  {q.imageUrl && (
                    <div className="relative rounded-2xl overflow-hidden border border-[#CBE6DD] dark:border-[#1E3D38] bg-[#F2FAF7] dark:bg-[#091816]">
                      <img
                        src={q.imageUrl}
                        alt={q.imageCaptionBn || 'প্রশ্নের ছবি'}
                        referrerPolicy="no-referrer"
                        onClick={() => setZoomImgUrl(q.imageUrl!)}
                        className="w-full max-h-52 object-contain cursor-zoom-in"
                      />
                      <button
                        type="button"
                        onClick={() => setZoomImgUrl(q.imageUrl!)}
                        className="absolute bottom-2.5 right-2.5 px-2.5 py-1.5 rounded-xl bg-[#064E3B]/90 backdrop-blur-sm text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer hover:bg-[#064E3B]"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                        <span>জুম</span>
                      </button>
                    </div>
                  )}

                  {/* Options Grid */}
                  {q.optionsBn.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.optionsBn.map((opt, oi) => {
                        const isPicked = picked === oi;
                        const isCorrect = oi === q.correctIndex;
                        let optClass =
                          'border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#132B28] text-[#0F2A24] dark:text-[#D1FAE5] hover:border-[#0D9488] hover:bg-[#FFFFFF] dark:hover:bg-[#183834]';
                        if (picked !== undefined || isRevealed) {
                          if (isCorrect) {
                            optClass =
                              'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-100 font-semibold';
                          } else if (isPicked) {
                            optClass =
                              'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-100 font-semibold';
                          }
                        }
                        return (
                          <button
                            key={oi}
                            type="button"
                            onClick={() => handleSelectOption(q, oi)}
                            className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-[13px] flex items-center justify-between gap-2 cursor-pointer transition-all duration-150 ${optClass}`}
                          >
                            <span className="leading-snug">
                              <strong className="mr-1.5 text-[#0F766E] dark:text-[#2DD4BF]">
                                {['ক', 'খ', 'গ', 'ঘ'][oi] || oi + 1}.
                              </strong>
                              <MathMarkdownRenderer content={opt} inline />
                            </span>
                            {(picked !== undefined || isRevealed) && isCorrect && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            )}
                            {picked !== undefined && isPicked && !isCorrect && (
                              <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Dedicated Reference Section */}
                  {(q.referenceBn || q.bookNameBn || q.tags.length > 0) && (
                    <div className="rounded-xl bg-[#F2FAF7] dark:bg-[#091816] border border-[#CBE6DD] dark:border-[#1E3D38] px-3.5 py-2 flex items-center gap-2 text-[11px] text-[#4B6B63] dark:text-[#8FB8AE]">
                      <BookMarked className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
                      <span className="truncate">
                        রেফারেন্স: {[q.referenceBn, q.bookNameBn, ...q.tags.slice(0, 3)].filter(Boolean).join(' · ')}
                      </span>
                    </div>
                  )}

                  {/* Dedicated Answer & Explanation Section */}
                  <AnimatePresence>
                    {isRevealed && (q.correctAnswerTextBn || q.explanationBn || q.shortcutFormulaBn) && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.18 }}
                        className="rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/75 dark:bg-emerald-950/30 p-3.5 text-xs space-y-2"
                      >
                        {q.correctAnswerTextBn && (
                          <div className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>সঠিক উত্তর: {q.correctAnswerTextBn}</span>
                          </div>
                        )}
                        {q.explanationBn && (
                          <div className="text-[#0F2A24] dark:text-[#D1FAE5] leading-relaxed">
                            <MathMarkdownRenderer content={q.explanationBn} />
                          </div>
                        )}
                        {q.shortcutFormulaBn && (
                          <div className="text-[#0F766E] dark:text-[#2DD4BF] font-semibold flex items-center gap-1.5 pt-1 border-t border-emerald-200/60 dark:border-emerald-800/40">
                            <Sparkles className="w-3.5 h-3.5 shrink-0" />
                            <span>শর্টকাট: {q.shortcutFormulaBn}</span>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Card Footer */}
                  <div className="pt-3 border-t border-[#CBE6DD] dark:border-[#1E3D38] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setRevealedAnswers((p) => ({ ...p, [q.id]: !p[q.id] }))}
                        className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                          isRevealed
                            ? 'border-[#0D9488]/40 bg-[#0D9488]/12 text-[#0F766E] dark:text-[#2DD4BF]'
                            : 'border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#132B28] text-[#0F2A24] dark:text-[#D1FAE5] hover:border-[#0D9488]'
                        }`}
                      >
                        {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{isRevealed ? 'উত্তর লুকান' : 'উত্তর ও ব্যাখ্যা'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyQuestion(q)}
                        className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#132B28] text-[11px] font-semibold text-[#4B6B63] dark:text-[#8FB8AE] hover:text-[#0F2A24] dark:hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>কপি</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleShareQuestion(q)}
                        className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#132B28] text-[11px] font-semibold text-[#4B6B63] dark:text-[#8FB8AE] hover:text-[#0F2A24] dark:hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>শেয়ার</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCorrectionTarget(q);
                          setCorrectionNote('');
                        }}
                        className={`min-h-[38px] px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                          isFlagged
                            ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                            : 'border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#132B28] text-[#4B6B63] dark:text-[#8FB8AE] hover:border-amber-400 hover:text-amber-700'
                        }`}
                        title="ভুল বা সংশোধনী জানান"
                      >
                        {isFlagged ? <Check className="w-3.5 h-3.5" /> : <Flag className="w-3.5 h-3.5" />}
                        <span>{isFlagged ? 'রিপোর্টকৃত' : 'সংশোধন'}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDetailQuestion(q)}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#059669] to-[#0284C7] hover:brightness-105 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shadow-xs active:scale-[0.98] transition-all"
                    >
                      বিস্তারিত দেখুন
                    </button>
                  </div>
                </motion.article>
                </EditableElement>
              );
            })}

            {visibleCount < filteredQuestions.length && (
              <div ref={sentinelRef} className="col-span-full flex justify-center pt-2">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => Math.min(filteredQuestions.length, c + 20))}
                  className="min-h-[44px] px-6 py-2.5 rounded-2xl border border-[#CBE6DD] dark:border-[#244741] bg-[#FFFFFF] dark:bg-[#0D1F1D] text-xs font-semibold text-[#0F2A24] dark:text-[#ECFDF5] hover:border-[#0D9488] cursor-pointer tabular-nums shadow-xs"
                >
                  আরও লোড করুন ({toBengaliDigits(filteredQuestions.length - visibleCount)}টি বাকি)
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Premium Advanced Filters Bottom Sheet */}
      <AdaptiveModalPortal
        isOpen={isFilterSheetOpen}
        onClose={() => setIsFilterSheetOpen(false)}
      >
        <div className="w-full max-w-2xl bg-[#FFFFFF] dark:bg-[#0D1F1D] rounded-2xl sm:rounded-[24px] border border-[#CBE6DD] dark:border-[#1E3D38] shadow-2xl overflow-hidden flex flex-col min-h-0 max-h-full animate-in fade-in zoom-in-95 duration-200">
          {/* Sheet Header */}
          <div className="px-5 py-3.5 border-b border-[#CBE6DD] dark:border-[#1E3D38] flex items-center justify-between shrink-0 bg-gradient-to-r from-[#064E3B]/6 via-[#0D9488]/10 to-transparent">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#0D9488]/15 text-[#0D9488] dark:text-[#2DD4BF] flex items-center justify-center">
                <Filter className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-[#0F2A24] dark:text-[#ECFDF5]">
                  অ্যাডভান্সড প্রশ্ন ফিল্টার
                </h3>
                <p className="text-[11px] text-[#4B6B63] dark:text-[#8FB8AE] tabular-nums">
                  {activeFilterCount > 0 ? `${toBengaliDigits(activeFilterCount)}টি ফিল্টার সক্রিয়` : 'পছন্দমতো ক্যাটাগরি নির্বাচন করুন'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsFilterSheetOpen(false)}
              className="min-h-[38px] min-w-[38px] rounded-full hover:bg-[#E8F6F1] dark:hover:bg-[#132B28] text-[#4B6B63] flex items-center justify-center cursor-pointer"
              aria-label="বন্ধ করুন"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Active Chips inside Drawer */}
          {activeFilterEntries.length > 0 && (
            <div className="px-5 py-2.5 border-b border-[#CBE6DD] dark:border-[#1E3D38] bg-[#F2FAF7] dark:bg-[#091816] flex flex-wrap gap-1.5 shrink-0">
              {activeFilterEntries.map((entry) => (
                <button
                  key={entry.key}
                  type="button"
                  onClick={() =>
                    setFilters((f) => ({
                      ...f,
                      [entry.key]: DEFAULT_QBANK_FILTERS[entry.key],
                    }))
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0D9488] text-white text-[11px] font-semibold cursor-pointer"
                >
                  <span>{entry.label}: {entry.value}</span>
                  <X className="w-3 h-3" />
                </button>
              ))}
            </div>
          )}

          {/* Filter Groups Body */}
          <div className="p-4 sm:p-5 space-y-4 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
            {/* Search inside filter sheet */}
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#091816] focus-within:border-[#0D9488]">
              <Search className="w-4 h-4 text-[#0D9488] shrink-0" />
              <input
                type="text"
                value={filterSheetSearch}
                onChange={(e) => setFilterSheetSearch(e.target.value)}
                placeholder="ফিল্টার অপশন খুঁজুন (যেমন: BCS, বাংলা, ২০২৪)..."
                className="flex-1 min-w-0 bg-transparent text-xs text-[#0F2A24] dark:text-[#ECFDF5] placeholder:text-[#4B6B63] outline-none"
              />
              {filterSheetSearch && (
                <button
                  type="button"
                  onClick={() => setFilterSheetSearch('')}
                  className="text-[#4B6B63] hover:text-[#0F2A24] cursor-pointer"
                  aria-label="মুছুন"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Search Scope */}
            <div className="rounded-2xl border border-[#CBE6DD] dark:border-[#1E3D38] bg-[#F2FAF7]/80 dark:bg-[#091816] p-3 space-y-2">
              <span className="text-xs font-semibold text-[#0F2A24] dark:text-[#ECFDF5] flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                <span>সার্চ ক্ষেত্র (কোথায় খুঁজবেন)</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SEARCH_SCOPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFilters((f) => ({ ...f, searchScope: opt.id }))}
                    className={`min-h-[34px] px-3 py-1 rounded-xl border text-xs font-medium cursor-pointer transition-all ${
                      filters.searchScope === opt.id
                        ? 'bg-[#0284C7] border-[#0284C7] text-white shadow-xs'
                        : 'bg-[#FFFFFF] dark:bg-[#132B28] border-[#CBE6DD] dark:border-[#244741] text-[#0F2A24] dark:text-[#D1FAE5]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Source Kind, Access Level, Date Range, Option Count */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-[#CBE6DD] dark:border-[#1E3D38] bg-[#F2FAF7]/80 dark:bg-[#091816] p-3 space-y-2">
                <span className="text-xs font-semibold text-[#0F2A24] dark:text-[#ECFDF5] flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                  <span>সোর্স / উৎস</span>
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(SOURCE_KIND_LABELS) as QBankAdvancedFilters['sourceKind'][]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setFilters((f) => ({ ...f, sourceKind: k }))}
                      className={`min-h-[32px] px-2.5 py-1 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                        filters.sourceKind === k
                          ? 'bg-[#0D9488] border-[#0D9488] text-white'
                          : 'bg-[#FFFFFF] dark:bg-[#132B28] border-[#CBE6DD] dark:border-[#244741] text-[#0F2A24] dark:text-[#D1FAE5]'
                      }`}
                    >
                      {SOURCE_KIND_LABELS[k]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#CBE6DD] dark:border-[#1E3D38] bg-[#F2FAF7]/80 dark:bg-[#091816] p-3 space-y-2">
                <span className="text-xs font-semibold text-[#0F2A24] dark:text-[#ECFDF5] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                  <span>অ্যাক্সেস ধরন</span>
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(Object.keys(ACCESS_LEVEL_LABELS) as QBankAdvancedFilters['accessLevel'][]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setFilters((f) => ({ ...f, accessLevel: k }))}
                      className={`min-h-[34px] px-2 py-1 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                        filters.accessLevel === k
                          ? 'bg-[#0D9488] border-[#0D9488] text-white'
                          : 'bg-[#FFFFFF] dark:bg-[#132B28] border-[#CBE6DD] dark:border-[#244741] text-[#0F2A24] dark:text-[#D1FAE5]'
                      }`}
                    >
                      {ACCESS_LEVEL_LABELS[k]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#CBE6DD] dark:border-[#1E3D38] bg-[#F2FAF7]/80 dark:bg-[#091816] p-3 space-y-2">
                <span className="text-xs font-semibold text-[#0F2A24] dark:text-[#ECFDF5] flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                  <span>সময়কাল (কখন যুক্ত হয়েছে)</span>
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(DATE_RANGE_LABELS) as QBankAdvancedFilters['dateRange'][]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setFilters((f) => ({ ...f, dateRange: k }))}
                      className={`min-h-[32px] px-2.5 py-1 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                        filters.dateRange === k
                          ? 'bg-[#0D9488] border-[#0D9488] text-white'
                          : 'bg-[#FFFFFF] dark:bg-[#132B28] border-[#CBE6DD] dark:border-[#244741] text-[#0F2A24] dark:text-[#D1FAE5]'
                      }`}
                    >
                      {DATE_RANGE_LABELS[k]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#CBE6DD] dark:border-[#1E3D38] bg-[#F2FAF7]/80 dark:bg-[#091816] p-3 space-y-2">
                <span className="text-xs font-semibold text-[#0F2A24] dark:text-[#ECFDF5] flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                  <span>অপশন সংখ্যা</span>
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(OPTION_COUNT_LABELS) as QBankAdvancedFilters['optionCount'][]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setFilters((f) => ({ ...f, optionCount: k }))}
                      className={`min-h-[32px] px-2.5 py-1 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                        filters.optionCount === k
                          ? 'bg-[#0D9488] border-[#0D9488] text-white'
                          : 'bg-[#FFFFFF] dark:bg-[#132B28] border-[#CBE6DD] dark:border-[#244741] text-[#0F2A24] dark:text-[#D1FAE5]'
                      }`}
                    >
                      {OPTION_COUNT_LABELS[k]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {facets.classes.length > 0 && (
              <PremiumFilterGroup
                icon={<GraduationCap className="w-3.5 h-3.5" />}
                label="শ্রেণি (Class)"
                value={filters.className}
                options={facets.classes}
                filterQuery={filterSheetSearch}
                onChange={(v) => setFilters((f) => ({ ...f, className: v }))}
              />
            )}
            {facets.courses.length > 0 && (
              <PremiumFilterGroup
                icon={<BookOpen className="w-3.5 h-3.5" />}
                label="কোর্স (Course)"
                value={filters.courseName}
                options={facets.courses}
                filterQuery={filterSheetSearch}
                onChange={(v) => setFilters((f) => ({ ...f, courseName: v }))}
              />
            )}
            {facets.subjects.length > 0 && (
              <PremiumFilterGroup
                icon={<Layers className="w-3.5 h-3.5" />}
                label="বিষয় (Subject)"
                value={filters.subjectName}
                options={facets.subjects}
                filterQuery={filterSheetSearch}
                onChange={(v) => setFilters((f) => ({ ...f, subjectName: v }))}
              />
            )}
            {facets.chapters.length > 0 && (
              <PremiumFilterGroup
                icon={<FileText className="w-3.5 h-3.5" />}
                label="অধ্যায় (Chapter)"
                value={filters.chapterName}
                options={facets.chapters}
                filterQuery={filterSheetSearch}
                onChange={(v) => setFilters((f) => ({ ...f, chapterName: v }))}
              />
            )}
            {facets.topics.length > 0 && (
              <PremiumFilterGroup
                icon={<Tag className="w-3.5 h-3.5" />}
                label="টপিক (Topic)"
                value={filters.topicName}
                options={facets.topics}
                filterQuery={filterSheetSearch}
                onChange={(v) => setFilters((f) => ({ ...f, topicName: v }))}
              />
            )}
            {facets.subtopics.length > 0 && (
              <PremiumFilterGroup
                icon={<Tag className="w-3.5 h-3.5" />}
                label="সাবটপিক (Subtopic)"
                value={filters.subtopicName}
                options={facets.subtopics}
                filterQuery={filterSheetSearch}
                onChange={(v) => setFilters((f) => ({ ...f, subtopicName: v }))}
              />
            )}
            {facets.exams.length > 0 && (
              <PremiumFilterGroup
                icon={<Award className="w-3.5 h-3.5" />}
                label="পরীক্ষা (Exam)"
                value={filters.examName}
                options={facets.exams}
                filterQuery={filterSheetSearch}
                onChange={(v) => setFilters((f) => ({ ...f, examName: v }))}
              />
            )}
            {facets.examTypes.length > 0 && (
              <PremiumFilterGroup
                icon={<SlidersHorizontal className="w-3.5 h-3.5" />}
                label="পরীক্ষার ধরন (Exam Type)"
                value={filters.examType}
                options={facets.examTypes}
                filterQuery={filterSheetSearch}
                onChange={(v) => setFilters((f) => ({ ...f, examType: v }))}
              />
            )}
            {facets.boards.length > 0 && (
              <PremiumFilterGroup
                icon={<BookOpenCheck className="w-3.5 h-3.5" />}
                label="বোর্ড (Board)"
                value={filters.boardName}
                options={facets.boards}
                filterQuery={filterSheetSearch}
                onChange={(v) => setFilters((f) => ({ ...f, boardName: v }))}
              />
            )}
            {facets.years.length > 0 && (
              <PremiumFilterGroup
                icon={<Calendar className="w-3.5 h-3.5" />}
                label="সাল (Year)"
                value={filters.year}
                options={facets.years}
                filterQuery={filterSheetSearch}
                onChange={(v) => setFilters((f) => ({ ...f, year: v }))}
              />
            )}
            {facets.questionTypes.length > 0 && (
              <PremiumFilterGroup
                icon={<HelpCircle className="w-3.5 h-3.5" />}
                label="প্রশ্নের ধরন"
                value={filters.questionType}
                options={facets.questionTypes}
                filterQuery={filterSheetSearch}
                onChange={(v) => setFilters((f) => ({ ...f, questionType: v }))}
              />
            )}
            {facets.difficulties.length > 0 && (
              <PremiumFilterGroup
                icon={<Sparkles className="w-3.5 h-3.5" />}
                label="কঠিন্য (Difficulty)"
                value={filters.difficulty}
                options={facets.difficulties}
                optionLabels={DIFFICULTY_LABELS}
                filterQuery={filterSheetSearch}
                onChange={(v) => setFilters((f) => ({ ...f, difficulty: v }))}
              />
            )}
            {facets.referenceBooks.length > 0 && (
              <PremiumFilterGroup
                icon={<BookMarked className="w-3.5 h-3.5" />}
                label="রেফারেন্স / বই / লেখক"
                value={filters.referenceBook}
                options={facets.referenceBooks}
                filterQuery={filterSheetSearch}
                onChange={(v) => setFilters((f) => ({ ...f, referenceBook: v }))}
              />
            )}
            {facets.tags.length > 0 && (
              <PremiumFilterGroup
                icon={<Tag className="w-3.5 h-3.5" />}
                label="ট্যাগ (Tags)"
                value={filters.tag}
                options={facets.tags}
                filterQuery={filterSheetSearch}
                onChange={(v) => setFilters((f) => ({ ...f, tag: v }))}
              />
            )}

            {/* Toggle Chip Groups: Image / Explanation / Answer / Personal Note / Shortcut Formula */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <TriStateChipGroup
                icon={<ImageIcon className="w-3.5 h-3.5" />}
                label="ছবি"
                value={filters.hasImage}
                yesLabel="আছে"
                noLabel="নেই"
                onChange={(v) => setFilters((f) => ({ ...f, hasImage: v }))}
              />
              <TriStateChipGroup
                icon={<FileText className="w-3.5 h-3.5" />}
                label="ব্যাখ্যা"
                value={filters.hasExplanation}
                yesLabel="আছে"
                noLabel="নেই"
                onChange={(v) => setFilters((f) => ({ ...f, hasExplanation: v }))}
              />
              <TriStateChipGroup
                icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                label="উত্তর"
                value={filters.hasAnswer}
                yesLabel="আছে"
                noLabel="নেই"
                onChange={(v) => setFilters((f) => ({ ...f, hasAnswer: v }))}
              />
              <TriStateChipGroup
                icon={<Bookmark className="w-3.5 h-3.5" />}
                label="ব্যক্তিগত নোট"
                value={filters.hasNote}
                yesLabel="আছে"
                noLabel="নেই"
                onChange={(v) => setFilters((f) => ({ ...f, hasNote: v }))}
              />
              <TriStateChipGroup
                icon={<Zap className="w-3.5 h-3.5" />}
                label="শর্টকাট সূত্র"
                value={filters.hasShortcut}
                yesLabel="আছে"
                noLabel="নেই"
                onChange={(v) => setFilters((f) => ({ ...f, hasShortcut: v }))}
              />
            </div>
          </div>

          {/* Sheet Footer */}
          <div className="p-4 border-t border-[#CBE6DD] dark:border-[#1E3D38] flex items-center justify-between gap-2.5 bg-[#F2FAF7] dark:bg-[#091816]">
            <button
              type="button"
              onClick={clearAllFilters}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#CBE6DD] dark:border-[#244741] bg-[#FFFFFF] dark:bg-[#0D1F1D] text-xs font-semibold text-[#4B6B63] dark:text-[#8FB8AE] hover:text-[#0F2A24] dark:hover:text-white flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>সব মুছুন</span>
            </button>
            <button
              type="button"
              onClick={() => setIsFilterSheetOpen(false)}
              className="min-h-[44px] flex-1 py-2 px-5 rounded-xl bg-gradient-to-r from-[#059669] to-[#0284C7] hover:brightness-105 text-white text-xs sm:text-sm font-semibold cursor-pointer tabular-nums shadow-md shadow-[#059669]/25 active:scale-[0.98] transition-all"
            >
              ফিল্টার প্রয়োগ করুন ({toBengaliDigits(filteredQuestions.length)}টি)
            </button>
          </div>
        </div>
      </AdaptiveModalPortal>

      {/* Question Correction / Flag Modal */}
      <AdaptiveModalPortal isOpen={Boolean(correctionTarget)} onClose={() => setCorrectionTarget(null)}>
        {correctionTarget && (
          <form
            onSubmit={handleSubmitCorrection}
            className="w-full max-w-md bg-[#FFFFFF] dark:bg-[#0D1F1D] rounded-[22px] border border-[#CBE6DD] dark:border-[#1E3D38] p-5 space-y-3.5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Flag className="w-4 h-4" />
                </div>
                <div className="text-sm font-bold text-[#0F2A24] dark:text-[#ECFDF5]">
                  প্রশ্ন সংশোধন প্রস্তাব
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCorrectionTarget(null)}
                className="min-h-[34px] min-w-[34px] rounded-xl text-[#4B6B63] hover:bg-[#F2FAF7] dark:hover:bg-[#132B28] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#4B6B63] dark:text-[#8FB8AE] line-clamp-2 bg-[#F2FAF7] dark:bg-[#091816] p-2.5 rounded-xl border border-[#CBE6DD] dark:border-[#1E3D38]">
              {correctionTarget.questionBn}
            </p>
            <textarea
              rows={3}
              required
              value={correctionNote}
              onChange={(e) => setCorrectionNote(e.target.value)}
              placeholder="প্রশ্ন, অপশন বা উত্তরে কী ভুল রয়েছে তা সংক্ষেপে লিখুন..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#091816] text-xs text-[#0F2A24] dark:text-[#ECFDF5] outline-none focus:border-[#0D9488]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCorrectionTarget(null)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold text-[#4B6B63] cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                className="min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#059669] to-[#0284C7] text-white text-xs font-semibold cursor-pointer"
              >
                জমা দিন
              </button>
            </div>
          </form>
        )}
      </AdaptiveModalPortal>

      {/* Save Search Modal */}
      <AdaptiveModalPortal isOpen={saveModalOpen} onClose={() => setSaveModalOpen(false)}>
        <form
          onSubmit={handleSaveSearchPreset}
          className="w-full max-w-sm bg-[#FFFFFF] dark:bg-[#0D1F1D] rounded-[22px] border border-[#CBE6DD] dark:border-[#1E3D38] p-5 space-y-3.5 shadow-2xl"
        >
          <div className="text-sm font-bold text-[#0F2A24] dark:text-[#ECFDF5]">
            সার্চ ও ফিল্টার সংরক্ষণ করুন
          </div>
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="যেমন: ৫০তম বিসিএস মানসিক দক্ষতা"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#CBE6DD] dark:border-[#244741] bg-[#F2FAF7] dark:bg-[#091816] text-xs outline-none focus:border-[#0D9488]"
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSaveModalOpen(false)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold text-[#4B6B63] cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              className="min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#059669] to-[#0284C7] text-white text-xs font-semibold cursor-pointer"
            >
              সংরক্ষণ
            </button>
          </div>
        </form>
      </AdaptiveModalPortal>

      {/* Question Card Image Quick Zoom */}
      <AdaptiveModalPortal isOpen={Boolean(zoomImgUrl)} onClose={() => setZoomImgUrl(null)}>
        <div className="relative max-w-3xl w-full bg-[#064E3B] rounded-3xl border border-[#1E3D38] p-3 flex flex-col items-center">
          <button
            type="button"
            onClick={() => setZoomImgUrl(null)}
            className="self-end p-2 rounded-xl bg-rose-600 text-white cursor-pointer mb-2"
            aria-label="বন্ধ করুন"
          >
            <X className="w-4 h-4" />
          </button>
          {zoomImgUrl && <img src={zoomImgUrl} alt="প্রশ্ন জুম" className="max-h-[75vh] object-contain" />}
        </div>
      </AdaptiveModalPortal>

      {/* Full Question Detail Modal */}
      <QuestionDetailModal
        isOpen={Boolean(detailQuestion)}
        question={detailQuestion}
        allQuestions={allRecords}
        user={user}
        isBookmarked={Boolean(detailQuestion && (bmSet.has(detailQuestion.id) || bmSet.has(detailQuestion.sourceId)))}
        isFavorite={Boolean(detailQuestion && favSet.has(detailQuestion.id))}
        personalNote={detailQuestion ? userState.notes[detailQuestion.id] || '' : ''}
        initialSelectedOption={detailQuestion ? selectedOptions[detailQuestion.id] : undefined}
        onClose={() => setDetailQuestion(null)}
        onSelectQuestion={(q) => setDetailQuestion(q)}
        onToggleBookmark={handleToggleBookmark}
        onToggleFavorite={handleToggleFavorite}
        onSelectOption={handleSelectOption}
        onSaveNote={async (q, note) => {
          await questionBankSearchService.saveQuestionNote(q.id, note, user);
          showToast('নোট সংরক্ষিত হয়েছে');
        }}
        onToast={showToast}
      />

      {/* Admin Clean Question Create / Edit Modal */}
      {isAdmin && (
        <CleanQuestionModal
          isOpen={isAddQuestionOpen}
          onClose={() => {
            setIsAddQuestionOpen(false);
            setEditingMcq(null);
          }}
          user={user}
          editMcqQuestion={editingMcq}
          onSaved={({ message }) => {
            showToast(message);
            setVersion((v) => v + 1);
          }}
        />
      )}

      {/* Admin Delete Question Confirm Modal */}
      <AdaptiveModalPortal
        isOpen={Boolean(isAdmin && deletingQuestion)}
        onClose={() => setDeletingQuestion(null)}
        backdropClassName="bg-slate-950/60 backdrop-blur-sm"
      >
        <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xl">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              প্রশ্নটি মুছে ফেলবেন?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3">
              {deletingQuestion?.questionBn}
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeletingQuestion(null)}
              className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!deletingQuestion) return;
                try {
                  if (deletingQuestion.rawMcq) {
                    await questionBankService.deleteQuestionAsync(deletingQuestion.rawMcq.id);
                  } else if (deletingQuestion.formatId) {
                    await universalFormatService.deleteQuestion(
                      deletingQuestion.formatId,
                      deletingQuestion.sourceId || deletingQuestion.id
                    );
                  } else {
                    await questionBankService.deleteQuestionAsync(deletingQuestion.sourceId || deletingQuestion.id);
                  }
                  showToast('প্রশ্নটি মুছে ফেলা হয়েছে');
                  setVersion((v) => v + 1);
                } catch {
                  showToast('প্রশ্ন মুছতে সমস্যা হয়েছে');
                } finally {
                  setDeletingQuestion(null);
                }
              }}
              className="min-h-[40px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
            >
              মুছে ফেলুন
            </button>
          </div>
        </div>
      </AdaptiveModalPortal>

      {/* Practice Mode Modal */}
      {isPracticeModalOpen && (
        <PracticeModeModal
          user={user}
          onClose={() => setIsPracticeModalOpen(false)}
        />
      )}
    </div>
  );
};

const PremiumFilterGroup: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  options: string[];
  optionLabels?: Record<string, string>;
  filterQuery?: string;
  onChange: (val: string) => void;
}> = ({ icon, label, value, options, optionLabels, filterQuery, onChange }) => {
  const q = (filterQuery || '').trim().toLowerCase();
  const visibleOptions = q
    ? options.filter((opt) => {
        const display = (optionLabels?.[opt] || opt).toLowerCase();
        return opt.toLowerCase().includes(q) || display.includes(q) || label.toLowerCase().includes(q);
      })
    : options;

  if (q && visibleOptions.length === 0) return null;

  const showChipsDirectly = visibleOptions.length <= 14;

  return (
    <div className="rounded-2xl border border-[#CBE6DD] dark:border-[#1E3D38] bg-[#F2FAF7]/80 dark:bg-[#091816] p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#0F2A24] dark:text-[#ECFDF5] flex items-center gap-1.5">
          <span className="text-[#0D9488] dark:text-[#2DD4BF]">{icon}</span>
          <span>{label}</span>
        </span>
        {value !== 'all' && (
          <button
            type="button"
            onClick={() => onChange('all')}
            className="text-[11px] font-semibold text-[#0D9488] dark:text-[#2DD4BF] hover:underline cursor-pointer"
          >
            রিসেট
          </button>
        )}
      </div>

      {showChipsDirectly ? (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onChange('all')}
            className={`min-h-[34px] px-3 py-1 rounded-xl border text-xs font-medium cursor-pointer transition-all duration-150 ${
              value === 'all'
                ? 'bg-[#0D9488] border-[#0D9488] text-white shadow-xs'
                : 'bg-[#FFFFFF] dark:bg-[#132B28] border-[#CBE6DD] dark:border-[#244741] text-[#4B6B63] dark:text-[#99F6E4]/80 hover:border-[#0D9488]'
            }`}
          >
            সকল
          </button>
          {visibleOptions.map((opt) => {
            const selected = value === opt;
            const displayLabel = optionLabels?.[opt] || opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => onChange(selected ? 'all' : opt)}
                className={`min-h-[34px] px-3 py-1 rounded-xl border text-xs font-medium cursor-pointer transition-all duration-150 active:scale-[0.97] ${
                  selected
                    ? 'bg-[#0D9488] border-[#0D9488] text-white shadow-xs'
                    : 'bg-[#FFFFFF] dark:bg-[#132B28] border-[#CBE6DD] dark:border-[#244741] text-[#0F2A24] dark:text-[#D1FAE5] hover:border-[#0D9488]'
                }`}
              >
                {displayLabel}
              </button>
            );
          })}
        </div>
      ) : (
        <AutoPositionSelect
          value={value}
          onChange={onChange}
          options={[
            { value: 'all', label: 'সকল' },
            ...visibleOptions.map((o) => ({ value: o, label: optionLabels?.[o] || o })),
          ]}
          className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
            value !== 'all'
              ? 'border-[#0D9488] bg-[#0D9488]/10 text-[#0F766E] dark:text-[#5EEAD4]'
              : 'border-[#CBE6DD] dark:border-[#244741] bg-[#FFFFFF] dark:bg-[#132B28] text-[#0F2A24] dark:text-[#ECFDF5]'
          }`}
        />
      )}
    </div>
  );
};

const TriStateChipGroup: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: 'all' | 'yes' | 'no';
  yesLabel: string;
  noLabel: string;
  onChange: (val: 'all' | 'yes' | 'no') => void;
}> = ({ icon, label, value, yesLabel, noLabel, onChange }) => (
  <div className="rounded-2xl border border-[#CBE6DD] dark:border-[#1E3D38] bg-[#F2FAF7]/80 dark:bg-[#091816] p-3 space-y-2">
    <span className="text-xs font-semibold text-[#0F2A24] dark:text-[#ECFDF5] flex items-center gap-1.5">
      <span className="text-[#0D9488] dark:text-[#2DD4BF]">{icon}</span>
      <span>{label}</span>
    </span>
    <div className="grid grid-cols-3 gap-1">
      {(
        [
          { id: 'all', text: 'সব' },
          { id: 'yes', text: yesLabel },
          { id: 'no', text: noLabel },
        ] as const
      ).map((opt) => {
        const selected = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`min-h-[34px] px-2 py-1 rounded-xl border text-[11px] font-semibold cursor-pointer transition-all duration-150 ${
              selected
                ? 'bg-[#0D9488] border-[#0D9488] text-white'
                : 'bg-[#FFFFFF] dark:bg-[#132B28] border-[#CBE6DD] dark:border-[#244741] text-[#4B6B63] dark:text-[#99F6E4]/80'
            }`}
          >
            {opt.text}
          </button>
        );
      })}
    </div>
  </div>
);
