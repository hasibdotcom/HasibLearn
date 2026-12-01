import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Bookmark,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  Clock,
  Compass,
  FileText,
  Filter,
  Flame,
  GraduationCap,
  Heart,
  History,
  Layers,
  Play,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Square,
  StickyNote,
  Target,
  Trash2,
  TrendingUp,
  Video,
  X,
} from 'lucide-react';
import { ScreenType, StudyContentType, StudyItem, UserProfile } from '../../types';
import {
  StudyDateFilter,
  StudyProgressFilter,
  StudySortOption,
  StudyStatusFilter,
  formatReadingDateBn,
  formatRelativeTimeBn,
  formatStudyDurationBn,
  studyTrackerService,
} from '../../services/studyTrackerService';
import { universalFormatService } from '../../services/universalFormatService';
import { contentService } from '../../services/contentService';
import { bcsPreliminaryService } from '../../services/bcsPreliminaryService';
import { AutoPositionSelect } from '../common/AutoPositionSelect';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { StudyReaderModal } from '../study/StudyReaderModal';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';
import { useAdminEdit } from '../../context/AdminEditContext';

interface StudyScreenProps {
  user: UserProfile | null;
  onNavigate: (screen: ScreenType) => void;
}

const STATUS_TABS: { id: StudyStatusFilter | 'history'; label: string }[] = [
  { id: 'all', label: 'সব পড়া' },
  { id: 'currently_reading', label: 'বর্তমানে পড়ছি' },
  { id: 'recently_read', label: 'সম্প্রতি পড়া' },
  { id: 'in_progress', label: 'চলমান' },
  { id: 'completed', label: 'সম্পূর্ণ পড়েছি' },
  { id: 'bookmarked', label: 'বুকমার্ক' },
  { id: 'favorites', label: 'পছন্দ' },
  { id: 'history', label: 'পড়ার ইতিহাস' },
];

const SORT_OPTIONS: { value: StudySortOption; label: string }[] = [
  { value: 'recent', label: 'সর্বশেষ অ্যাক্টিভিটি (উপরে)' },
  { value: 'progress_desc', label: 'অগ্রগতি (বেশি → কম)' },
  { value: 'progress_asc', label: 'অগ্রগতি (কম → বেশি)' },
  { value: 'title_asc', label: 'নাম অনুযায়ী (A → Z)' },
  { value: 'title_desc', label: 'নাম অনুযায়ী (Z → A)' },
];

const CONTENT_TYPE_OPTIONS: { value: StudyContentType | 'all'; label: string }[] = [
  { value: 'all', label: 'সব ধরনের কনটেন্ট' },
  { value: 'book', label: 'বই (Book)' },
  { value: 'pdf', label: 'PDF' },
  { value: 'video', label: 'ভিডিও ক্লাস' },
  { value: 'note', label: 'হ্যান্ডনোট' },
  { value: 'course', label: 'কোর্স' },
  { value: 'chapter', label: 'অধ্যায়' },
  { value: 'topic', label: 'বিষয় ও টপিক' },
  { value: 'question_set', label: 'প্রশ্ন সেট' },
];

const DATE_FILTER_OPTIONS: { value: StudyDateFilter; label: string }[] = [
  { value: 'all', label: 'সব তারিখ' },
  { value: 'today', label: 'আজকে পড়া হয়েছে' },
  { value: 'last_7_days', label: 'গত ৭ দিনে পড়া' },
  { value: 'last_30_days', label: 'গত ৩০ দিনে পড়া' },
];

const PROGRESS_FILTER_OPTIONS: { value: StudyProgressFilter; label: string }[] = [
  { value: 'all', label: 'যেকোনো অগ্রগতি (%)' },
  { value: '1_25', label: '১% – ২৫% সম্পন্ন' },
  { value: '26_50', label: '২৬% – ৫০% সম্পন্ন' },
  { value: '51_75', label: '৫১% – ৭৫% সম্পন্ন' },
  { value: '76_99', label: '৭৬% – ৯৯% সম্পন্ন' },
  { value: '100', label: '১০০% সম্পূর্ণ' },
];

type ConfirmDialogState =
  | { kind: 'reset_single'; item: StudyItem }
  | { kind: 'reset_batch'; itemIds: string[] }
  | { kind: 'delete_single'; item: StudyItem }
  | { kind: 'delete_session'; sessionId: string; titleBn: string }
  | null;

function getProgressTone(percentage: number, isCompleted: boolean) {
  if (isCompleted || percentage >= 100) {
    return {
      barClass: 'bg-gradient-to-r from-[#10B981] to-[#059669]',
      textClass: 'text-[#059669] dark:text-[#34D399]',
      badgeClass: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60',
    };
  }
  if (percentage >= 61) {
    return {
      barClass: 'bg-gradient-to-r from-[#20B8A5] to-[#0D9488]',
      textClass: 'text-[#0D9488] dark:text-[#20B8A5]',
      badgeClass: 'bg-[#20B8A5]/12 dark:bg-[#20B8A5]/20 text-[#0F766E] dark:text-[#5EEAD4] border-[#20B8A5]/30',
    };
  }
  if (percentage >= 31) {
    return {
      barClass: 'bg-gradient-to-r from-[#6554D9] to-[#5146C8]',
      textClass: 'text-[#5146C8] dark:text-[#A49BFF]',
      badgeClass: 'bg-[#6554D9]/12 dark:bg-[#6554D9]/25 text-[#5146C8] dark:text-[#C4BFFF] border-[#6554D9]/30',
    };
  }
  return {
    barClass: 'bg-gradient-to-r from-[#69A9FF] to-[#477BFF]',
    textClass: 'text-[#2563EB] dark:text-[#69A9FF]',
    badgeClass: 'bg-[#69A9FF]/15 dark:bg-[#69A9FF]/20 text-[#1D4ED8] dark:text-[#93C5FD] border-[#69A9FF]/35',
  };
}

function getStatusVisual(item: StudyItem, isCompleted: boolean) {
  if (isCompleted) {
    return {
      label: item.statusLabelBn || 'সম্পূর্ণ পড়েছি',
      tone: 'text-[#059669] dark:text-[#34D399]',
      dotBg: 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/60',
      icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
    };
  }
  const lastMs = item.lastActivityAt ? new Date(item.lastActivityAt).getTime() : 0;
  const isRecentlyRead = item.status === 're_reading' || (lastMs > 0 && Date.now() - lastMs < 24 * 60 * 60 * 1000 && item.percentage >= 50);

  if (item.status === 're_reading' || isRecentlyRead) {
    return {
      label: item.status === 're_reading' ? 'আবার পড়ছি' : 'সম্প্রতি পড়া',
      tone: 'text-[#0D9488] dark:text-[#20B8A5]',
      dotBg: 'bg-[#20B8A5]/10 dark:bg-[#20B8A5]/20 border-[#20B8A5]/30',
      icon: <Sparkles className="w-3.5 h-3.5 shrink-0" />,
    };
  }
  if (item.percentage >= 31) {
    return {
      label: item.statusLabelBn || 'চলমান',
      tone: 'text-[#5146C8] dark:text-[#A49BFF]',
      dotBg: 'bg-[#6554D9]/10 dark:bg-[#6554D9]/20 border-[#6554D9]/30',
      icon: <TrendingUp className="w-3.5 h-3.5 shrink-0" />,
    };
  }
  return {
    label: item.statusLabelBn || 'পড়ছি',
    tone: 'text-[#2563EB] dark:text-[#69A9FF]',
    dotBg: 'bg-[#69A9FF]/12 dark:bg-[#69A9FF]/20 border-[#69A9FF]/30',
    icon: <BookOpen className="w-3.5 h-3.5 shrink-0" />,
  };
}

function ContentCoverThumb({ item }: { item: StudyItem }) {
  const [imgError, setImgError] = useState(false);

  if (item.thumbnailUrl && !imgError) {
    return (
      <div className="w-15 h-18 sm:w-16 sm:h-20 rounded-2xl overflow-hidden border border-[#E6E8F2] dark:border-[#2B3B5E] shrink-0 bg-[#F5F6FC] dark:bg-[#1A243D] shadow-xs">
        <img
          src={item.thumbnailUrl}
          alt={item.titleBn}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const coverStyle =
    item.contentType === 'video' || item.contentType === 'course'
      ? 'from-[#14213D] to-[#6554D9] text-white'
      : item.contentType === 'pdf'
        ? 'from-[#312E81] to-[#4F46E5] text-white'
        : item.contentType === 'book' || item.contentType === 'chapter'
          ? 'from-[#0F4C5C] to-[#20B8A5] text-white'
          : 'from-[#1E3A8A] to-[#477BFF] text-white';

  const IconComp =
    item.contentType === 'video' || item.contentType === 'course'
      ? Video
      : item.contentType === 'pdf' || item.contentType === 'note'
        ? FileText
        : item.contentType === 'chapter' || item.contentType === 'topic'
          ? Layers
          : BookOpen;

  return (
    <div
      className={`relative w-15 h-18 sm:w-16 sm:h-20 rounded-2xl bg-gradient-to-br ${coverStyle} shrink-0 flex flex-col items-center justify-center gap-1 shadow-sm overflow-hidden`}
    >
      <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-white/15" aria-hidden="true" />
      <IconComp className="w-5 h-5 sm:w-6 sm:h-6" />
      <span className="text-[9px] font-semibold tracking-tight max-w-[54px] truncate px-1 text-white/90">
        {item.contentTypeLabelBn}
      </span>
    </div>
  );
}

export const StudyScreen: React.FC<StudyScreenProps> = ({ user, onNavigate }) => {
  const { isAdmin } = useAdminEdit();
  useEditablePage({
    pageKey: 'study_tracker',
    pageTitleBn: 'পড়ালেখা ও প্রগতি ড্যাশবোর্ড',
    pageType: 'study',
  });

  const [version, setVersion] = useState(0);
  const [isInitialSyncing, setIsInitialSyncing] = useState(true);
  const [activeTab, setActiveTab] = useState<StudyStatusFilter | 'history'>('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<StudySortOption>('recent');

  // Multi-filter state
  const [classFilter, setClassFilter] = useState('all');
  const [courseFilter, setCourseFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [chapterFilter, setChapterFilter] = useState('all');
  const [contentTypeFilter, setContentTypeFilter] = useState<StudyContentType | 'all'>('all');
  const [dateFilter, setDateFilter] = useState<StudyDateFilter>('all');
  const [customDate, setCustomDate] = useState('');
  const [progressFilter, setProgressFilter] = useState<StudyProgressFilter>('all');
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);

  // Batch reset selection
  const [batchMode, setBatchMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Reader modal & Confirmation Dialog
  const [activeReaderItem, setActiveReaderItem] = useState<StudyItem | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>(null);

  // Daily goal editor
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState('30');

  // Pagination & Toast
  const [visibleLimit, setVisibleLimit] = useState(24);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    let mounted = true;
    Promise.all([
      studyTrackerService.syncWithBackend(user),
      bcsPreliminaryService.fetchReadingProgress(),
    ]).finally(() => {
      if (mounted) {
        setTimeout(() => {
          if (mounted) setIsInitialSyncing(false);
        }, 120);
      }
    });

    const u1 = studyTrackerService.subscribe(() => setVersion((v) => v + 1));
    const u2 = universalFormatService.subscribe(() => setVersion((v) => v + 1));
    const u3 = contentService.subscribe(() => setVersion((v) => v + 1));
    return () => {
      mounted = false;
      u1();
      u2();
      u3();
    };
  }, [user?.uid, user?.id]);

  // ONLY eligible read content (never unopened books/PDFs/chapters/videos)
  const allReadItems = useMemo(() => studyTrackerService.getAllStudyItems(user), [user, version]);
  const facets = useMemo(() => studyTrackerService.getAvailableFacets(allReadItems), [allReadItems]);
  const summary = useMemo(
    () => studyTrackerService.getSummaryStats(allReadItems, user),
    [allReadItems, user, version]
  );

  useEffect(() => {
    setGoalInput(String(summary.goalMinutes));
  }, [summary.goalMinutes]);

  const effectiveDateFilter = customDate ? customDate : dateFilter;

  const filteredItems = useMemo(() => {
    if (activeTab === 'history') return [];
    return studyTrackerService.filterAndSortStudyItems(allReadItems, {
      search,
      status: activeTab,
      className: classFilter,
      courseName: courseFilter,
      subjectName: subjectFilter,
      chapterName: chapterFilter,
      contentType: contentTypeFilter,
      readingDate: effectiveDateFilter,
      progressRange: progressFilter,
      sortBy,
    });
  }, [
    allReadItems,
    activeTab,
    search,
    classFilter,
    courseFilter,
    subjectFilter,
    chapterFilter,
    contentTypeFilter,
    effectiveDateFilter,
    progressFilter,
    sortBy,
  ]);

  // Split active vs completed items cleanly when on 'all' + 'recent' sort
  const shouldSplitCompletedSection = activeTab === 'all' && sortBy === 'recent';
  const activeReadingList = useMemo(
    () =>
      shouldSplitCompletedSection
        ? filteredItems.filter((i) => i.status !== 'completed' && i.percentage < 100)
        : filteredItems,
    [filteredItems, shouldSplitCompletedSection]
  );
  const completedReadingList = useMemo(
    () =>
      shouldSplitCompletedSection
        ? filteredItems.filter((i) => i.status === 'completed' || i.percentage >= 100)
        : [],
    [filteredItems, shouldSplitCompletedSection]
  );

  const activeFilterChips = useMemo(() => {
    const chips: { key: string; label: string; clear: () => void }[] = [];
    if (contentTypeFilter !== 'all') {
      const lbl = CONTENT_TYPE_OPTIONS.find((o) => o.value === contentTypeFilter)?.label || contentTypeFilter;
      chips.push({ key: 'type', label: `ধরন: ${lbl}`, clear: () => setContentTypeFilter('all') });
    }
    if (progressFilter !== 'all') {
      const lbl = PROGRESS_FILTER_OPTIONS.find((o) => o.value === progressFilter)?.label || progressFilter;
      chips.push({ key: 'prog', label: `অগ্রগতি: ${lbl}`, clear: () => setProgressFilter('all') });
    }
    if (effectiveDateFilter !== 'all') {
      const lbl =
        customDate ||
        DATE_FILTER_OPTIONS.find((o) => o.value === dateFilter)?.label ||
        effectiveDateFilter;
      chips.push({
        key: 'date',
        label: `তারিখ: ${lbl}`,
        clear: () => {
          setDateFilter('all');
          setCustomDate('');
        },
      });
    }
    if (classFilter !== 'all') {
      chips.push({ key: 'cls', label: `শ্রেণি: ${classFilter}`, clear: () => setClassFilter('all') });
    }
    if (courseFilter !== 'all') {
      chips.push({ key: 'crs', label: `কোর্স: ${courseFilter}`, clear: () => setCourseFilter('all') });
    }
    if (subjectFilter !== 'all') {
      chips.push({ key: 'sub', label: `বিষয়: ${subjectFilter}`, clear: () => setSubjectFilter('all') });
    }
    if (chapterFilter !== 'all') {
      chips.push({ key: 'ch', label: `অধ্যায়: ${chapterFilter}`, clear: () => setChapterFilter('all') });
    }
    return chips;
  }, [
    contentTypeFilter,
    progressFilter,
    effectiveDateFilter,
    customDate,
    dateFilter,
    classFilter,
    courseFilter,
    subjectFilter,
    chapterFilter,
  ]);

  const activeFilterCount = activeFilterChips.length;

  const clearAllFilters = () => {
    setSearch('');
    setClassFilter('all');
    setCourseFilter('all');
    setSubjectFilter('all');
    setChapterFilter('all');
    setContentTypeFilter('all');
    setDateFilter('all');
    setCustomDate('');
    setProgressFilter('all');
    setActiveTab('all');
    setSortBy('recent');
  };

  const handleOpenItem = (item: StudyItem) => {
    setActiveReaderItem(item);
  };

  const handleSingleComplete = async (item: StudyItem) => {
    await studyTrackerService.updateItemProgress(item, { markCompleted: true }, user);
    showToast(`"${item.titleBn}" সম্পূর্ণ চিহ্নিত হয়েছে`);
  };

  const handleSingleReRead = async (item: StudyItem) => {
    await studyTrackerService.updateItemProgress(
      item,
      { completedUnits: 0, reRead: true },
      user
    );
    setActiveReaderItem({ ...item, completedUnits: 0, status: 're_reading', percentage: 0 });
  };

  const handleToggleBookmark = async (item: StudyItem) => {
    const next = !item.isBookmarked;
    await studyTrackerService.updateItemProgress(item, { isBookmarked: next }, user);
    showToast(next ? 'বুকমার্কে সংরক্ষিত হয়েছে' : 'বুকমার্ক সরানো হয়েছে');
  };

  const handleToggleFavorite = async (item: StudyItem) => {
    const next = !item.isFavorite;
    await studyTrackerService.updateItemProgress(item, { isFavorite: next }, user);
    showToast(next ? 'পছন্দের তালিকায় যুক্ত হয়েছে' : 'পছন্দের তালিকা থেকে সরানো হয়েছে');
  };

  const handleConfirmAction = async () => {
    if (!confirmDialog) return;
    if (confirmDialog.kind === 'reset_single') {
      await studyTrackerService.updateItemProgress(confirmDialog.item, { reset: true }, user);
      showToast(`"${confirmDialog.item.titleBn}" রিসেট করা হয়েছে (পুনরায় পড়লে তালিকায় ফিরবে)`);
    } else if (confirmDialog.kind === 'reset_batch') {
      await studyTrackerService.batchResetProgress(confirmDialog.itemIds, user);
      showToast(`${confirmDialog.itemIds.length}টি আইটেমের অগ্রগতি রিসেট করা হয়েছে`);
      setSelectedIds(new Set());
      setBatchMode(false);
    } else if (confirmDialog.kind === 'delete_single') {
      await studyTrackerService.deleteItemHistory(confirmDialog.item, user);
      showToast(`"${confirmDialog.item.titleBn}"-এর পড়ার ইতিহাস মুছে ফেলা হয়েছে`);
    } else if (confirmDialog.kind === 'delete_session') {
      await studyTrackerService.deleteSessionHistory(confirmDialog.sessionId, user);
      showToast('সেশনের ইতিহাস মুছে ফেলা হয়েছে');
    }
    setConfirmDialog(null);
  };

  const handleSaveGoal = async () => {
    const mins = Math.max(5, Math.min(720, Number(goalInput) || 30));
    await studyTrackerService.updateDailyGoal(mins, user);
    setIsEditingGoal(false);
    showToast(`দৈনিক লক্ষ্য ${mins} মিনিট সেট করা হয়েছে`);
  };

  const overallRingCircumference = 2 * Math.PI * 19;
  const overallRingOffset =
    overallRingCircumference - (summary.overallPercentage / 100) * overallRingCircumference;

  const renderProgressCard = (item: StudyItem) => {
    const isSelected = selectedIds.has(item.id);
    const isCompleted = item.status === 'completed' || item.percentage >= 100;
    const remainingPct = Math.max(0, 100 - item.percentage);
    const progressTone = getProgressTone(item.percentage, isCompleted);
    const statusVisual = getStatusVisual(item, isCompleted);

    return (
      <EditableElement
        key={item.id}
        elementKey={`study_card_${item.id}`}
        titleBn={item.titleBn}
        type="card"
        disableDirectClick
      >
        <article
          className={`rounded-[20px] border bg-[#FFFFFF] dark:bg-[#131B30] p-4 sm:p-5 transition-all duration-200 shadow-[0_6px_24px_-8px_rgba(20,33,61,0.08)] hover:shadow-[0_12px_30px_-10px_rgba(101,84,217,0.18)] ${
            isSelected
              ? 'border-rose-400 dark:border-rose-700 ring-2 ring-rose-500/20'
              : 'border-[#E6E8F2] dark:border-[#25314D] hover:border-[#6554D9]/50 dark:hover:border-[#6554D9]/60'
          }`}
        >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0 flex-1">
            {batchMode && (
              <button
                type="button"
                onClick={() => {
                  const next = new Set(selectedIds);
                  if (next.has(item.id)) next.delete(item.id);
                  else next.add(item.id);
                  setSelectedIds(next);
                }}
                className="mt-1 text-[#7B879A] dark:text-[#94A3B8] cursor-pointer shrink-0 min-w-[34px] min-h-[34px] flex items-center justify-center"
                aria-label="আইটেম নির্বাচন করুন"
              >
                {isSelected ? (
                  <CheckSquare className="w-5 h-5 text-rose-600" />
                ) : (
                  <Square className="w-5 h-5" />
                )}
              </button>
            )}

            <ContentCoverThumb item={item} />

            <div className="min-w-0 flex-1 space-y-1.5">
              {/* Dual-coded Status + Clean Unboxed Metadata */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#7B879A] dark:text-[#94A3B8]">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border font-semibold ${statusVisual.tone} ${statusVisual.dotBg}`}
                >
                  {statusVisual.icon}
                  <span>{statusVisual.label}</span>
                </span>
                {[item.classNameBn, item.courseNameBn, item.subjectNameBn]
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((meta, idx) => (
                    <React.Fragment key={idx}>
                      <span aria-hidden="true">·</span>
                      <span className="truncate max-w-[140px] font-medium">{meta}</span>
                    </React.Fragment>
                  ))}
              </div>

              <h3
                onClick={() => handleOpenItem(item)}
                className="text-sm sm:text-base font-bold text-[#1C2942] dark:text-[#F1F5FB] leading-snug cursor-pointer hover:text-[#6554D9] dark:hover:text-[#69A9FF] transition-colors line-clamp-2"
              >
                {item.titleBn}
              </h3>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#7B879A] dark:text-[#94A3B8] tabular-nums">
                {item.chapterNameBn && (
                  <>
                    <span className="truncate max-w-[180px]">{item.chapterNameBn}</span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span>
                  সর্বশেষ পড়া: {formatReadingDateBn(item.lastActivityAt)} ({formatRelativeTimeBn(item.lastActivityAt)})
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => handleToggleBookmark(item)}
              className={`min-h-[40px] min-w-[40px] p-2 rounded-xl border cursor-pointer transition-all duration-150 flex items-center justify-center active:scale-95 ${
                item.isBookmarked
                  ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-600 dark:text-amber-400'
                  : 'bg-[#F5F6FC] dark:bg-[#1A243D] border-[#E6E8F2] dark:border-[#2B3B5E] text-[#7B879A] hover:text-[#1C2942] dark:hover:text-white'
              }`}
              title="বুকমার্ক"
              aria-label="বুকমার্ক"
            >
              <Bookmark className={`w-4 h-4 ${item.isBookmarked ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => handleToggleFavorite(item)}
              className={`min-h-[40px] min-w-[40px] p-2 rounded-xl border cursor-pointer transition-all duration-150 flex items-center justify-center active:scale-95 ${
                item.isFavorite
                  ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-700 text-rose-600 dark:text-rose-400'
                  : 'bg-[#F5F6FC] dark:bg-[#1A243D] border-[#E6E8F2] dark:border-[#2B3B5E] text-[#7B879A] hover:text-[#1C2942] dark:hover:text-white'
              }`}
              title="পছন্দ"
              aria-label="পছন্দ"
            >
              <Heart className={`w-4 h-4 ${item.isFavorite ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>

        {/* Unit Breakdown & Dynamic Progress Bar */}
        <div className="mt-4 pt-3.5 border-t border-[#E6E8F2] dark:border-[#25314D] space-y-2.5">
          <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
            <div className="rounded-xl bg-[#F5F6FC] dark:bg-[#0E162B] px-2.5 py-2">
              <div className="text-[11px] text-[#7B879A] dark:text-[#94A3B8]">মোট {item.unitLabelBn}</div>
              <div className="font-bold text-[#1C2942] dark:text-[#F1F5FB] mt-0.5">{item.totalUnits}</div>
            </div>
            <div className="rounded-xl bg-[#F5F6FC] dark:bg-[#0E162B] px-2.5 py-2">
              <div className="text-[11px] text-[#7B879A] dark:text-[#94A3B8]">পড়া হয়েছে</div>
              <div className={`font-bold mt-0.5 ${progressTone.textClass}`}>{item.completedUnits}</div>
            </div>
            <div className="rounded-xl bg-[#F5F6FC] dark:bg-[#0E162B] px-2.5 py-2">
              <div className="text-[11px] text-[#7B879A] dark:text-[#94A3B8]">বাকি আছে</div>
              <div className="font-bold text-[#1C2942] dark:text-[#CBD5E1] mt-0.5">{item.remainingUnits}</div>
            </div>
          </div>

          <div className="w-full h-2.5 bg-[#ECEEF7] dark:bg-[#1E2942] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-[width] duration-700 ease-out ${progressTone.barClass}`}
              style={{ width: `${item.percentage}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
            <span className={`inline-flex items-center px-2 py-0.5 rounded-lg border text-[11px] ${progressTone.badgeClass}`}>
              সম্পন্ন: {item.percentage}%
            </span>
            <span className="text-[#7B879A] dark:text-[#94A3B8]">
              বাকি: {remainingPct}%
              {item.timeSpentSeconds > 0 ? ` · ${formatStudyDurationBn(item.timeSpentSeconds)}` : ''}
            </span>
          </div>
        </div>

        {item.personalNote && (
          <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300 truncate">
            <StickyNote className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{item.personalNote}</span>
          </div>
        )}

        {/* Card Footer Actions */}
        <div className="mt-3.5 pt-3 border-t border-[#E6E8F2] dark:border-[#25314D] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {!isCompleted ? (
              <button
                type="button"
                onClick={() => handleSingleComplete(item)}
                className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-[#E6E8F2] dark:border-[#2B3B5E] bg-[#F5F6FC] dark:bg-[#1A243D] text-[11px] font-semibold text-[#1C2942] dark:text-[#E2E8F0] hover:border-[#20B8A5] hover:text-[#0D9488] dark:hover:text-[#20B8A5] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                <span>সম্পূর্ণ</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSingleReRead(item)}
                className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-[#20B8A5]/35 bg-[#20B8A5]/10 text-[11px] font-semibold text-[#0F766E] dark:text-[#20B8A5] flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>আবার পড়ুন</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setConfirmDialog({ kind: 'reset_single', item })}
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-[#E6E8F2] dark:border-[#2B3B5E] bg-[#F5F6FC] dark:bg-[#1A243D] text-[11px] font-semibold text-[#7B879A] dark:text-[#94A3B8] hover:border-amber-300 hover:text-amber-700 dark:hover:text-amber-400 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
              title="অগ্রগতি রিসেট করুন"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>রিসেট</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmDialog({ kind: 'delete_single', item })}
              className="min-h-[38px] min-w-[38px] p-1.5 rounded-xl border border-[#E6E8F2] dark:border-[#2B3B5E] bg-[#F5F6FC] dark:bg-[#1A243D] text-[#7B879A] dark:text-[#94A3B8] hover:border-rose-300 hover:text-rose-600 flex items-center justify-center cursor-pointer transition-colors"
              title="ইতিহাস মুছুন"
              aria-label="ইতিহাস মুছুন"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleOpenItem(item)}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#14213D] via-[#3A3D8F] to-[#6554D9] hover:brightness-110 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-xs shadow-[#6554D9]/25 transition-all active:scale-[0.98]"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{isCompleted ? 'রিভিশন দেখুন' : 'Continue Reading'}</span>
          </button>
        </div>
      </article>
      </EditableElement>
    );
  };

  return (
    <div className="flex-1 bg-[#F5F6FC] dark:bg-[#0B1020] text-[#1C2942] dark:text-[#F1F5FB] pb-24 transition-colors duration-200">
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-[#14213D] dark:bg-[#6554D9] text-white text-xs font-semibold shadow-xl border border-white/10 animate-fade-up">
          {toast}
        </div>
      )}

      <div className="max-w-6xl mx-auto px-3.5 sm:px-6 pt-3.5 sm:pt-5 space-y-5">
        {/* Premium Gradient Study Dashboard Header */}
        <EditableElement
          elementKey="study_dashboard_header"
          titleBn="পড়ালেখা ড্যাশবোর্ড হেডার"
          type="header"
          disableDirectClick
        >
          <header className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#14213D] via-[#252D5C] to-[#5645C0] text-white p-4 sm:p-6 shadow-[0_14px_34px_-12px_rgba(20,33,61,0.45)] border border-white/10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -right-10 w-56 h-56 rounded-full bg-[#20B8A5]/18 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-16 left-1/4 w-64 h-40 rounded-full bg-[#69A9FF]/16 blur-2xl"
            />

            <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3.5">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shrink-0">
                  <BookOpen className="w-6 h-6 sm:w-7 sm:h-7 text-[#20B8A5]" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white leading-tight">
                    পড়ালেখা ও প্রগতি ড্যাশবোর্ড
                  </h1>
                  <p className="text-xs sm:text-sm text-[#D6DEF5] mt-0.5">
                    আপনার বাস্তব পড়ার ইতিহাস, চলমান অধ্যায় ও দৈনিক অধ্যয়ন লক্ষ্যমাত্রা
                  </p>
                </div>
              </div>

              <div className="flex items-center flex-wrap gap-2 shrink-0">
                {isAdmin && (
                  <FormatAdminManageButton
                    formatKeyOrId="study_tracker"
                    formatTitle="পড়ালেখা পরিচালনা"
                    variant="inline"
                    onManageClick={() => onNavigate('admin_panel')}
                  />
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('subjects')}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#20B8A5] to-[#179989] hover:brightness-105 text-white text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap shadow-sm active:scale-[0.98] transition-all"
                >
                  বিষয়সমূহ
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('notes')}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 text-white text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap backdrop-blur-sm active:scale-[0.98] transition-all"
                >
                  বই ও PDF
                </button>
              </div>
            </div>
          </header>
        </EditableElement>

        {/* 6 Real-Data Statistics Dashboard Cards */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* 1. Total Read Content */}
          <div className="rounded-[20px] border border-[#E6E8F2] dark:border-[#25314D] bg-[#FFFFFF] dark:bg-[#131B30] p-4 shadow-[0_4px_18px_-8px_rgba(20,33,61,0.08)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[#7B879A] dark:text-[#94A3B8]">
                মোট পড়া শুরু
              </span>
              <span className="w-7 h-7 rounded-xl bg-[#14213D]/8 dark:bg-[#69A9FF]/15 text-[#14213D] dark:text-[#69A9FF] flex items-center justify-center shrink-0">
                <BookOpen className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-2 text-xl sm:text-2xl font-bold tabular-nums text-[#1C2942] dark:text-[#F1F5FB]">
              {summary.totalItems}টি
            </div>
            <div className="text-[11px] text-[#7B879A] dark:text-[#94A3B8] mt-0.5">
              পঠিত কনটেন্ট
            </div>
          </div>

          {/* 2. Currently Reading */}
          <div className="rounded-[20px] border border-[#E6E8F2] dark:border-[#25314D] bg-[#FFFFFF] dark:bg-[#131B30] p-4 shadow-[0_4px_18px_-8px_rgba(20,33,61,0.08)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[#7B879A] dark:text-[#94A3B8]">
                বর্তমানে পড়ছি
              </span>
              <span className="w-7 h-7 rounded-xl bg-[#69A9FF]/15 text-[#2563EB] dark:text-[#69A9FF] flex items-center justify-center shrink-0">
                <Compass className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-2 text-xl sm:text-2xl font-bold tabular-nums text-[#2563EB] dark:text-[#69A9FF]">
              {summary.currentlyReadingCount}টি
            </div>
            <div className="text-[11px] text-[#7B879A] dark:text-[#94A3B8] mt-0.5">
              চলমান অধ্যয়ন
            </div>
          </div>

          {/* 3. Completed Content */}
          <div className="rounded-[20px] border border-[#E6E8F2] dark:border-[#25314D] bg-[#FFFFFF] dark:bg-[#131B30] p-4 shadow-[0_4px_18px_-8px_rgba(20,33,61,0.08)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[#7B879A] dark:text-[#94A3B8]">
                সম্পূর্ণ পড়েছি
              </span>
              <span className="w-7 h-7 rounded-xl bg-[#20B8A5]/15 text-[#0D9488] dark:text-[#20B8A5] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-2 text-xl sm:text-2xl font-bold tabular-nums text-[#0D9488] dark:text-[#20B8A5]">
              {summary.completedItemsCount}টি
            </div>
            <div className="text-[11px] text-[#7B879A] dark:text-[#94A3B8] mt-0.5">
              ১০০% সম্পন্ন
            </div>
          </div>

          {/* 4. Total Reading Time */}
          <div className="rounded-[20px] border border-[#E6E8F2] dark:border-[#25314D] bg-[#FFFFFF] dark:bg-[#131B30] p-4 shadow-[0_4px_18px_-8px_rgba(20,33,61,0.08)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[#7B879A] dark:text-[#94A3B8]">
                মোট পড়ার সময়
              </span>
              <span className="w-7 h-7 rounded-xl bg-[#6554D9]/15 text-[#6554D9] dark:text-[#A49BFF] flex items-center justify-center shrink-0">
                <Clock className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-2 text-lg sm:text-xl font-bold tabular-nums text-[#1C2942] dark:text-[#F1F5FB] truncate">
              {formatStudyDurationBn(summary.totalStudySeconds)}
            </div>
            <div className="text-[11px] text-[#7B879A] dark:text-[#94A3B8] mt-0.5 tabular-nums flex items-center gap-1">
              <Flame className="w-3 h-3 text-amber-500" />
              <span>স্ট্রিক: {summary.currentStreak} দিন</span>
            </div>
          </div>

          {/* 5. Overall Progress Ring */}
          <div className="rounded-[20px] border border-[#E6E8F2] dark:border-[#25314D] bg-[#FFFFFF] dark:bg-[#131B30] p-4 shadow-[0_4px_18px_-8px_rgba(20,33,61,0.08)] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[#7B879A] dark:text-[#94A3B8]">
                সামগ্রিক অগ্রগতি
              </div>
              <div className="mt-1.5 text-xl sm:text-2xl font-bold tabular-nums text-[#1C2942] dark:text-[#F1F5FB]">
                {summary.overallPercentage}%
              </div>
              <div className="text-[11px] text-[#7B879A] dark:text-[#94A3B8]">গড় সম্পন্ন</div>
            </div>
            <svg className="w-12 h-12 shrink-0 -rotate-90" viewBox="0 0 46 46" aria-hidden="true">
              <circle
                cx="23"
                cy="23"
                r="19"
                fill="none"
                strokeWidth="4"
                className="stroke-[#ECEEF7] dark:stroke-[#1E2942]"
              />
              <circle
                cx="23"
                cy="23"
                r="19"
                fill="none"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={overallRingCircumference}
                strokeDashoffset={overallRingOffset}
                className="stroke-[#20B8A5] transition-all duration-700 ease-out"
              />
            </svg>
          </div>

          {/* 6. Today's Reading Goal */}
          <div className="rounded-[20px] border border-[#E6E8F2] dark:border-[#25314D] bg-[#FFFFFF] dark:bg-[#131B30] p-4 shadow-[0_4px_18px_-8px_rgba(20,33,61,0.08)]">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-semibold text-[#7B879A] dark:text-[#94A3B8] flex items-center gap-1">
                <Target className="w-3.5 h-3.5 text-[#6554D9] dark:text-[#A49BFF]" />
                <span>আজকের পড়া</span>
              </span>
              <button
                type="button"
                onClick={() => setIsEditingGoal((v) => !v)}
                className="text-[11px] font-semibold text-[#6554D9] dark:text-[#A49BFF] hover:underline cursor-pointer"
              >
                {isEditingGoal ? 'বাতিল' : 'লক্ষ্য'}
              </button>
            </div>
            {isEditingGoal ? (
              <div className="mt-2 flex items-center gap-1">
                <input
                  type="number"
                  min={5}
                  max={720}
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  className="w-14 px-2 py-1 rounded-lg border border-[#E6E8F2] dark:border-[#2B3B5E] bg-[#F5F6FC] dark:bg-[#0D1528] text-xs font-bold tabular-nums"
                />
                <button
                  type="button"
                  onClick={handleSaveGoal}
                  className="px-2.5 py-1 rounded-lg bg-[#6554D9] text-white text-[11px] font-semibold cursor-pointer"
                >
                  সেভ
                </button>
              </div>
            ) : (
              <>
                <div className="mt-2 text-base sm:text-lg font-bold tabular-nums text-[#1C2942] dark:text-[#F1F5FB]">
                  {summary.todayMinutes} / {summary.goalMinutes} মি.
                </div>
                <div className="mt-2 h-1.5 bg-[#ECEEF7] dark:bg-[#1E2942] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#6554D9] to-[#20B8A5] rounded-full transition-[width] duration-500"
                    style={{ width: `${summary.goalPercentage}%` }}
                  />
                </div>
              </>
            )}
          </div>
        </section>

        {/* Continue Reading Spotlight (ONLY if real eligible read item exists) */}
        {summary.continueItem && (
          <section className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#14213D] via-[#31357E] to-[#6554D9] text-white p-4 sm:p-6 shadow-[0_12px_30px_-10px_rgba(101,84,217,0.4)] border border-white/10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -bottom-12 w-48 h-48 rounded-full bg-[#20B8A5]/20 blur-2xl"
            />
            <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="text-[11px] font-semibold text-[#69A9FF] flex items-center gap-1.5">
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>সর্বশেষ পঠিত · যেখান থেকে শেষ করেছিলেন</span>
                </div>
                <h2 className="text-base sm:text-xl font-bold leading-snug truncate text-white">
                  {summary.continueItem.titleBn}
                </h2>
                <p className="text-xs text-[#D6DEF5] truncate tabular-nums">
                  {[
                    summary.continueItem.contentTypeLabelBn,
                    summary.continueItem.subjectNameBn || summary.continueItem.classNameBn,
                    `${summary.continueItem.completedUnits}/${summary.continueItem.totalUnits} ${summary.continueItem.unitLabelBn}`,
                    formatRelativeTimeBn(summary.continueItem.lastActivityAt),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                <div className="text-left sm:text-right tabular-nums">
                  <div className="text-xl sm:text-2xl font-bold text-white">
                    {summary.continueItem.percentage}%
                  </div>
                  <div className="text-[11px] text-[#D6DEF5]">
                    বাকি {100 - summary.continueItem.percentage}%
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenItem(summary.continueItem!)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FFFFFF] text-[#14213D] hover:bg-[#F5F6FC] text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-sm active:scale-[0.98] transition-transform"
                >
                  <span>Continue Reading</span>
                  <ArrowRight className="w-4 h-4 text-[#6554D9]" />
                </button>
              </div>
            </div>

            <div className="relative mt-4 h-2 bg-white/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#69A9FF] to-[#20B8A5] rounded-full transition-[width] duration-700 ease-out"
                style={{ width: `${summary.continueItem.percentage}%` }}
              />
            </div>
          </section>
        )}

        {/* Skeleton Loading on Initial Sync */}
        {isInitialSyncing && allReadItems.length === 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5" aria-label="লোড হচ্ছে">
            {[1, 2].map((idx) => (
              <div
                key={idx}
                className="rounded-[20px] border border-[#E6E8F2] dark:border-[#25314D] bg-[#FFFFFF] dark:bg-[#131B30] p-5 space-y-4"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-16 h-20 rounded-2xl bg-[#E6E8F2] dark:bg-[#25314D] skeleton-shimmer shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-32 rounded-lg bg-[#E6E8F2] dark:bg-[#25314D] skeleton-shimmer" />
                    <div className="h-5 w-4/5 rounded-lg bg-[#E6E8F2] dark:bg-[#25314D] skeleton-shimmer" />
                    <div className="h-3.5 w-1/2 rounded-lg bg-[#E6E8F2] dark:bg-[#25314D] skeleton-shimmer" />
                  </div>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#ECEEF7] dark:bg-[#1E2942] skeleton-shimmer" />
              </div>
            ))}
          </div>
        ) : allReadItems.length === 0 && activeTab !== 'history' ? (
          /* Premium Empty State when user has ZERO real reading history */
          <section className="rounded-[24px] border border-[#E6E8F2] dark:border-[#25314D] bg-[#FFFFFF] dark:bg-[#131B30] px-6 py-12 sm:py-16 text-center shadow-[0_8px_28px_-12px_rgba(20,33,61,0.08)]">
            <div className="max-w-md mx-auto space-y-5">
              {/* Custom SVG Book & Progress Illustration */}
              <div className="mx-auto w-28 h-28 flex items-center justify-center">
                <svg
                  viewBox="0 0 120 120"
                  className="w-full h-full"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <circle cx="60" cy="60" r="52" className="fill-[#F5F6FC] dark:fill-[#1A243D]" />
                  <path
                    d="M28 42C28 38.6863 30.6863 36 34 36H56C58.2091 36 60 37.7909 60 40V84C60 81.7909 58.2091 80 56 80H34C30.6863 80 28 77.3137 28 74V42Z"
                    className="fill-[#FFFFFF] dark:fill-[#131B30] stroke-[#6554D9] dark:stroke-[#69A9FF]"
                    strokeWidth="2.5"
                  />
                  <path
                    d="M92 42C92 38.6863 89.3137 36 86 36H64C61.7909 36 60 37.7909 60 40V84C60 81.7909 61.7909 80 64 80H86C89.3137 80 92 77.3137 92 74V42Z"
                    className="fill-[#F5F6FC] dark:fill-[#1E2942] stroke-[#6554D9] dark:stroke-[#69A9FF]"
                    strokeWidth="2.5"
                  />
                  <path d="M36 47H52M36 55H52M36 63H48" className="stroke-[#69A9FF]" strokeWidth="2.5" strokeLinecap="round" />
                  <path d="M68 47H84M68 55H84M68 63H80" className="stroke-[#20B8A5]" strokeWidth="2.5" strokeLinecap="round" />
                  <circle cx="88" cy="34" r="10" className="fill-[#20B8A5]" />
                  <path d="M84 34L87 37L93 31" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>

              <div className="space-y-2">
                <h2 className="text-lg sm:text-xl font-bold text-[#1C2942] dark:text-[#F1F5FB]">
                  এখনো কোনো পড়ার ইতিহাস নেই!
                </h2>
                <p className="text-xs sm:text-sm text-[#7B879A] dark:text-[#94A3B8] leading-relaxed">
                  আপনি যখন কোনো বই, অধ্যায় বা বিষয় পড়া শুরু করবেন, তখন আপনার পড়ার অগ্রগতি ও ইতিহাস এখানে স্বয়ংক্রিয়ভাবে দেখা যাবে।
                </p>
              </div>

              <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('subjects')}
                  className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-2xl bg-gradient-to-r from-[#14213D] via-[#46429E] to-[#6554D9] hover:brightness-110 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-[#6554D9]/25 active:scale-[0.98] transition-all"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>পড়াশোনা শুরু করুন</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('notes')}
                  className="w-full sm:w-auto min-h-[46px] px-5 py-2.5 rounded-2xl border border-[#E6E8F2] dark:border-[#2B3B5E] bg-[#F5F6FC] dark:bg-[#1A243D] text-xs font-semibold text-[#1C2942] dark:text-[#E2E8F0] hover:border-[#6554D9] cursor-pointer"
                >
                  হ্যান্ডনোট ও PDF দেখুন
                </button>
              </div>

              {summary.sessions.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('history')}
                  className="text-xs font-semibold text-[#6554D9] dark:text-[#A49BFF] hover:underline cursor-pointer"
                >
                  পূর্ববর্তী পড়ার সেশন ইতিহাস দেখুন ({summary.sessions.length}টি)
                </button>
              )}
            </div>
          </section>
        ) : (
          <>
            {/* Search + Filter + Sort Toolbar */}
            <section className="rounded-[22px] border border-[#E6E8F2] dark:border-[#25314D] bg-[#FFFFFF] dark:bg-[#131B30] p-3.5 sm:p-4 space-y-3 shadow-[0_6px_22px_-10px_rgba(20,33,61,0.08)]">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <div className="flex items-center w-full min-h-[46px] rounded-2xl border border-[#E6E8F2] dark:border-[#2B3B5E] bg-[#F5F6FC] dark:bg-[#0D1528] focus-within:bg-[#FFFFFF] dark:focus-within:bg-[#101A31] focus-within:border-[#6554D9] focus-within:ring-4 focus-within:ring-[#6554D9]/15 transition-all duration-200">
                    <Search className="w-4 h-4 text-[#6554D9] dark:text-[#69A9FF] ml-3.5 shrink-0" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="পড়া বই, কোর্স, অধ্যায়, বিষয় বা নোট খুঁজুন..."
                      className="w-full min-h-[44px] px-3 py-2 !bg-transparent !border-0 text-xs sm:text-sm text-[#1C2942] dark:text-[#F1F5FB] placeholder:text-[#7B879A] outline-none"
                    />
                    {search && (
                      <button
                        type="button"
                        onClick={() => setSearch('')}
                        className="min-h-[36px] min-w-[36px] mr-1 rounded-xl text-[#7B879A] hover:text-[#1C2942] dark:hover:text-white flex items-center justify-center cursor-pointer"
                        aria-label="সার্চ মুছুন"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsFilterSheetOpen(true)}
                  className={`min-h-[46px] px-4 py-2 rounded-2xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all duration-150 ${
                    activeFilterCount > 0
                      ? 'border-[#6554D9] bg-[#6554D9] text-white shadow-xs'
                      : 'border-[#E6E8F2] dark:border-[#2B3B5E] bg-[#F5F6FC] dark:bg-[#1A243D] text-[#1C2942] dark:text-[#E2E8F0] hover:border-[#6554D9]'
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>ফিল্টার</span>
                  {activeFilterCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-md bg-white/20 text-[10px] font-bold tabular-nums">
                      {activeFilterCount}
                    </span>
                  )}
                </button>

                <div className="w-full sm:w-56">
                  <AutoPositionSelect
                    value={sortBy}
                    onChange={(v) => setSortBy(v as StudySortOption)}
                    options={SORT_OPTIONS}
                    className="w-full min-h-[46px] px-3.5 py-2 rounded-2xl border border-[#E6E8F2] dark:border-[#2B3B5E] bg-[#F5F6FC] dark:bg-[#0D1528] text-xs font-semibold text-[#1C2942] dark:text-[#F1F5FB]"
                    ariaLabel="সর্টিং নির্বাচন"
                  />
                </div>
              </div>

              {/* Status Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {STATUS_TABS.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all duration-150 cursor-pointer whitespace-nowrap active:scale-[0.98] ${
                        active
                          ? 'bg-[#6554D9] border-[#6554D9] text-white shadow-xs shadow-[#6554D9]/25'
                          : 'bg-[#F5F6FC] dark:bg-[#1A243D] border-[#E6E8F2] dark:border-[#2A395B] text-[#7B879A] dark:text-[#B6C2D9] hover:border-[#6554D9]/50 hover:text-[#1C2942] dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Highlighted Active Filter Chips */}
              {activeFilterChips.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeFilterChips.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={chip.clear}
                      className="inline-flex items-center gap-1.5 min-h-[32px] px-2.5 py-1 rounded-lg bg-[#6554D9]/12 dark:bg-[#6554D9]/25 border border-[#6554D9]/30 text-[#5146C8] dark:text-[#C4BFFF] text-[11px] font-semibold cursor-pointer"
                    >
                      <span>{chip.label}</span>
                      <X className="w-3 h-3 shrink-0" />
                    </button>
                  ))}
                </div>
              )}

              {/* Count + Batch Reset Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#E6E8F2] dark:border-[#25314D]">
                <span className="text-xs font-semibold text-[#7B879A] dark:text-[#94A3B8] tabular-nums">
                  {activeTab === 'history'
                    ? `পড়ার সেশন: ${summary.sessions.length}টি`
                    : `পঠিত কনটেন্ট: ${filteredItems.length}টি`}
                </span>

                <div className="flex items-center gap-2.5">
                  {(activeFilterCount > 0 || search) && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                    >
                      ফিল্টার মুছুন
                    </button>
                  )}

                  {activeTab !== 'history' && filteredItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setBatchMode((m) => !m);
                        setSelectedIds(new Set());
                      }}
                      className={`min-h-[36px] px-3 py-1 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                        batchMode
                          ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                          : 'border-[#E6E8F2] dark:border-[#2B3B5E] bg-[#F5F6FC] dark:bg-[#1A243D] text-[#7B879A] dark:text-[#94A3B8] hover:text-[#1C2942] dark:hover:text-white'
                      }`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{batchMode ? 'সিলেকশন বাতিল' : 'একাধিক রিসেট'}</span>
                    </button>
                  )}
                </div>
              </div>

              {batchMode && selectedIds.size > 0 && (
                <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800">
                  <span className="text-xs font-semibold text-rose-800 dark:text-rose-200 tabular-nums">
                    {selectedIds.size}টি আইটেম নির্বাচিত
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmDialog({ kind: 'reset_batch', itemIds: Array.from(selectedIds) })}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>নির্বাচিতগুলো রিসেট করুন</span>
                  </button>
                </div>
              )}
            </section>

            {/* Reading History Sessions Tab */}
            {activeTab === 'history' ? (
              <section className="space-y-3">
                {summary.sessions.length === 0 ? (
                  <div className="rounded-[20px] border border-[#E6E8F2] dark:border-[#25314D] bg-[#FFFFFF] dark:bg-[#131B30] p-8 text-center space-y-2">
                    <History className="w-8 h-8 text-[#7B879A] mx-auto" />
                    <div className="text-sm font-bold text-[#1C2942] dark:text-[#F1F5FB]">
                      এখনো কোনো পড়ার সেশন রেকর্ড হয়নি
                    </div>
                    <p className="text-xs text-[#7B879A] dark:text-[#94A3B8]">
                      বই, নোট বা ক্লাস পড়া শুরু করলে আপনার সেশন ইতিহাস এখানে জমা হবে।
                    </p>
                  </div>
                ) : (
                  summary.sessions.map((sess) => {
                    const target = allReadItems.find((i) => i.id === sess.itemId);
                    return (
                      <div
                        key={sess.id}
                        className="rounded-[20px] border border-[#E6E8F2] dark:border-[#25314D] bg-[#FFFFFF] dark:bg-[#131B30] p-4 flex items-center justify-between gap-3 shadow-xs"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#1C2942] dark:text-[#F1F5FB] truncate">
                            {sess.titleBn}
                          </div>
                          <div className="text-xs text-[#7B879A] dark:text-[#94A3B8] mt-0.5 tabular-nums">
                            সময়: {formatStudyDurationBn(sess.durationSeconds)} ·{' '}
                            {sess.unitsDelta > 0 ? `+${sess.unitsDelta} ইউনিট · ` : ''}
                            {formatReadingDateBn(sess.recordedAt)} ({formatRelativeTimeBn(sess.recordedAt)})
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {target && (
                            <button
                              type="button"
                              onClick={() => handleOpenItem(target)}
                              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#6554D9]/12 text-[#5146C8] dark:text-[#C4BFFF] text-xs font-semibold cursor-pointer whitespace-nowrap"
                            >
                              পড়ুন
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDialog({
                                kind: 'delete_session',
                                sessionId: sess.id,
                                titleBn: sess.titleBn,
                              })
                            }
                            className="min-h-[38px] min-w-[38px] p-1.5 rounded-xl border border-[#E6E8F2] dark:border-[#2B3B5E] text-[#7B879A] hover:text-rose-600 cursor-pointer flex items-center justify-center"
                            title="সেশন মুছুন"
                            aria-label="সেশন মুছুন"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </section>
            ) : filteredItems.length === 0 ? (
              <section className="rounded-[22px] border border-[#E6E8F2] dark:border-[#25314D] bg-[#FFFFFF] dark:bg-[#131B30] p-8 text-center space-y-3">
                <BookOpen className="w-8 h-8 text-[#6554D9] mx-auto" />
                <div className="text-sm font-bold text-[#1C2942] dark:text-[#F1F5FB]">
                  নির্বাচিত ফিল্টারে কোনো পঠিত কনটেন্ট পাওয়া যায়নি
                </div>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#5146C8] to-[#6554D9] text-white text-xs font-semibold cursor-pointer"
                >
                  সব ফিল্টার মুছুন
                </button>
              </section>
            ) : (
              <>
                {/* Active / Main Reading Progress Cards */}
                {activeReadingList.length > 0 && (
                  <section className="space-y-3">
                    {shouldSplitCompletedSection && completedReadingList.length > 0 && (
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-bold text-[#1C2942] dark:text-[#F1F5FB] tabular-nums">
                          চলমান ও সাম্প্রতিক পড়া ({activeReadingList.length})
                        </h2>
                      </div>
                    )}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {activeReadingList.slice(0, visibleLimit).map((item) => renderProgressCard(item))}
                    </div>
                  </section>
                )}

                {/* Dedicated Completed Section */}
                {shouldSplitCompletedSection && completedReadingList.length > 0 && (
                  <section className="space-y-3 pt-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#20B8A5]" />
                      <h2 className="text-sm font-bold text-[#1C2942] dark:text-[#F1F5FB] tabular-nums">
                        সম্পূর্ণ পড়েছি ({completedReadingList.length})
                      </h2>
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {completedReadingList.slice(0, visibleLimit).map((item) => renderProgressCard(item))}
                    </div>
                  </section>
                )}

                {filteredItems.length > visibleLimit && (
                  <div className="flex justify-center pt-2">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((l) => l + 24)}
                      className="min-h-[44px] px-6 py-2 rounded-2xl border border-[#E6E8F2] dark:border-[#2B3B5E] bg-[#FFFFFF] dark:bg-[#131B30] text-xs font-semibold text-[#1C2942] dark:text-[#F1F5FB] hover:border-[#6554D9] cursor-pointer tabular-nums"
                    >
                      আরও দেখুন ({filteredItems.length - visibleLimit}টি বাকি)
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>

      {/* Premium Study Filter Bottom Sheet */}
      <AdaptiveModalPortal
        isOpen={isFilterSheetOpen}
        onClose={() => setIsFilterSheetOpen(false)}
        bottomSheetOnMobile
      >
        <div className="w-full max-w-xl bg-[#FFFFFF] dark:bg-[#131B30] rounded-t-[26px] sm:rounded-[24px] border border-[#E6E8F2] dark:border-[#25314D] shadow-2xl overflow-hidden flex flex-col max-h-[88vh] animate-sheet-up">
          <div className="sm:hidden flex justify-center pt-3 pb-1">
            <div className="w-10 h-1.5 rounded-full bg-[#E6E8F2] dark:bg-[#2B3B5E]" />
          </div>

          <div className="px-5 py-3.5 border-b border-[#E6E8F2] dark:border-[#25314D] flex items-center justify-between bg-gradient-to-r from-[#14213D]/5 via-[#6554D9]/8 to-transparent">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#6554D9]/15 text-[#6554D9] dark:text-[#A49BFF] flex items-center justify-center">
                <Filter className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-[#1C2942] dark:text-[#F1F5FB]">
                  অ্যাডভান্সড স্টাডি ফিল্টার
                </h3>
                <p className="text-[11px] text-[#7B879A] dark:text-[#94A3B8] tabular-nums">
                  {activeFilterCount > 0 ? `${activeFilterCount}টি ফিল্টার সক্রিয়` : 'একাধিক ফিল্টার একসাথে প্রয়োগ করুন'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsFilterSheetOpen(false)}
              className="min-h-[38px] min-w-[38px] rounded-full hover:bg-[#F5F6FC] dark:hover:bg-[#1A243D] text-[#7B879A] flex items-center justify-center cursor-pointer"
              aria-label="বন্ধ করুন"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
            {/* Status Chips */}
            <div className="rounded-2xl border border-[#E6E8F2] dark:border-[#25314D] bg-[#F5F6FC]/70 dark:bg-[#0E162B] p-3 space-y-2">
              <div className="text-xs font-semibold text-[#1C2942] dark:text-[#F1F5FB] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#6554D9] dark:text-[#A49BFF]" />
                <span>অবস্থা (Status)</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {STATUS_TABS.filter((t) => t.id !== 'history').map((tab) => {
                  const selected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`min-h-[34px] px-3 py-1 rounded-xl border text-xs font-medium cursor-pointer transition-all duration-150 ${
                        selected
                          ? 'bg-[#5146C8] border-[#5146C8] text-white shadow-xs'
                          : 'bg-[#FFFFFF] dark:bg-[#15203B] border-[#E6E8F2] dark:border-[#2A395B] text-[#7B879A] dark:text-[#B6C2D9]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Content Type Chips */}
            <div className="rounded-2xl border border-[#E6E8F2] dark:border-[#25314D] bg-[#F5F6FC]/70 dark:bg-[#0E162B] p-3 space-y-2">
              <div className="text-xs font-semibold text-[#1C2942] dark:text-[#F1F5FB] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#6554D9] dark:text-[#A49BFF]" />
                <span>কনটেন্ট ধরন (Book / PDF / Video)</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CONTENT_TYPE_OPTIONS.map((opt) => {
                  const selected = contentTypeFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setContentTypeFilter(opt.value)}
                      className={`min-h-[34px] px-3 py-1 rounded-xl border text-xs font-medium cursor-pointer transition-all duration-150 ${
                        selected
                          ? 'bg-[#5146C8] border-[#5146C8] text-white shadow-xs'
                          : 'bg-[#FFFFFF] dark:bg-[#15203B] border-[#E6E8F2] dark:border-[#2A395B] text-[#7B879A] dark:text-[#B6C2D9]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Progress Percentage Chips */}
            <div className="rounded-2xl border border-[#E6E8F2] dark:border-[#25314D] bg-[#F5F6FC]/70 dark:bg-[#0E162B] p-3 space-y-2">
              <div className="text-xs font-semibold text-[#1C2942] dark:text-[#F1F5FB] flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-[#20B8A5]" />
                <span>পড়ার অগ্রগতি (%)</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PROGRESS_FILTER_OPTIONS.map((opt) => {
                  const selected = progressFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setProgressFilter(opt.value)}
                      className={`min-h-[34px] px-3 py-1 rounded-xl border text-xs font-medium cursor-pointer transition-all duration-150 ${
                        selected
                          ? 'bg-[#5146C8] border-[#5146C8] text-white shadow-xs'
                          : 'bg-[#FFFFFF] dark:bg-[#15203B] border-[#E6E8F2] dark:border-[#2A395B] text-[#7B879A] dark:text-[#B6C2D9]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Reading Date Chips + Custom Date */}
            <div className="rounded-2xl border border-[#E6E8F2] dark:border-[#25314D] bg-[#F5F6FC]/70 dark:bg-[#0E162B] p-3 space-y-2.5">
              <div className="text-xs font-semibold text-[#1C2942] dark:text-[#F1F5FB] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#6554D9] dark:text-[#A49BFF]" />
                <span>পড়ার তারিখ (Reading Date)</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DATE_FILTER_OPTIONS.map((opt) => {
                  const selected = !customDate && dateFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setCustomDate('');
                        setDateFilter(opt.value);
                      }}
                      className={`min-h-[34px] px-3 py-1 rounded-xl border text-xs font-medium cursor-pointer transition-all duration-150 ${
                        selected
                          ? 'bg-[#5146C8] border-[#5146C8] text-white shadow-xs'
                          : 'bg-[#FFFFFF] dark:bg-[#15203B] border-[#E6E8F2] dark:border-[#2A395B] text-[#7B879A] dark:text-[#B6C2D9]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <input
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[#E6E8F2] dark:border-[#2B3B5E] bg-[#FFFFFF] dark:bg-[#15203B] text-xs font-semibold"
                aria-label="নির্দিষ্ট তারিখ"
              />
            </div>

            {facets.classes.length > 0 && (
              <StudyFacetSelector
                icon={<GraduationCap className="w-3.5 h-3.5" />}
                label="শ্রেণি / বিভাগ (Class)"
                allLabel="সকল শ্রেণি"
                value={classFilter}
                options={facets.classes}
                onChange={setClassFilter}
              />
            )}

            {facets.courses.length > 0 && (
              <StudyFacetSelector
                icon={<BookOpen className="w-3.5 h-3.5" />}
                label="কোর্স (Course)"
                allLabel="সকল কোর্স"
                value={courseFilter}
                options={facets.courses}
                onChange={setCourseFilter}
              />
            )}

            {facets.subjects.length > 0 && (
              <StudyFacetSelector
                icon={<Layers className="w-3.5 h-3.5" />}
                label="বিষয় (Subject)"
                allLabel="সকল বিষয়"
                value={subjectFilter}
                options={facets.subjects}
                onChange={setSubjectFilter}
              />
            )}

            {facets.chapters.length > 0 && (
              <StudyFacetSelector
                icon={<FileText className="w-3.5 h-3.5" />}
                label="অধ্যায় (Chapter)"
                allLabel="সকল অধ্যায়"
                value={chapterFilter}
                options={facets.chapters}
                onChange={setChapterFilter}
              />
            )}
          </div>

          <div className="p-4 border-t border-[#E6E8F2] dark:border-[#25314D] flex items-center justify-between gap-2.5 bg-[#F5F6FC] dark:bg-[#0E162B]">
            <button
              type="button"
              onClick={clearAllFilters}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E6E8F2] dark:border-[#2B3B5E] bg-[#FFFFFF] dark:bg-[#131B30] text-xs font-semibold text-[#7B879A] dark:text-[#94A3B8] hover:text-[#1C2942] dark:hover:text-white cursor-pointer"
            >
              রিসেট
            </button>
            <button
              type="button"
              onClick={() => setIsFilterSheetOpen(false)}
              className="min-h-[44px] flex-1 py-2 px-5 rounded-xl bg-gradient-to-r from-[#5146C8] to-[#6554D9] hover:brightness-105 text-white text-xs sm:text-sm font-semibold cursor-pointer tabular-nums shadow-md shadow-[#6554D9]/25 active:scale-[0.98] transition-all"
            >
              প্রয়োগ করুন ({filteredItems.length}টি আইটেম)
            </button>
          </div>
        </div>
      </AdaptiveModalPortal>

      {/* Confirmation Dialog for Reset & Delete History */}
      <AdaptiveModalPortal
        isOpen={Boolean(confirmDialog)}
        onClose={() => setConfirmDialog(null)}
      >
        {confirmDialog && (
          <div className="w-full max-w-md bg-[#FFFFFF] dark:bg-[#131B30] rounded-[24px] border border-[#E6E8F2] dark:border-[#25314D] p-5 shadow-2xl space-y-4 animate-fade-up">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#1C2942] dark:text-[#F1F5FB]">
                  {confirmDialog.kind === 'reset_single' || confirmDialog.kind === 'reset_batch'
                    ? 'পড়ার অগ্রগতি রিসেট নিশ্চিত করুন'
                    : 'পড়ার ইতিহাস স্থায়ীভাবে মুছে ফেলুন'}
                </h3>
                <p className="text-xs text-[#7B879A] dark:text-[#94A3B8] leading-relaxed">
                  {confirmDialog.kind === 'reset_single' &&
                    `"${confirmDialog.item.titleBn}" রিসেট করলে এর অগ্রগতি ০% হবে এবং পুনরায় পড়া শুরু না করা পর্যন্ত এটি Read Content তালিকায় দেখাবে না।`}
                  {confirmDialog.kind === 'reset_batch' &&
                    `নির্বাচিত ${confirmDialog.itemIds.length}টি কনটেন্টের অগ্রগতি ০% করা হবে এবং পুনরায় পড়া শুরু না করা পর্যন্ত তালিকা থেকে সরানো হবে।`}
                  {confirmDialog.kind === 'delete_single' &&
                    `"${confirmDialog.item.titleBn}"-এর সমস্ত অগ্রগতি ও সেশন ইতিহাস স্থায়ীভাবে মুছে ফেলা হবে।`}
                  {confirmDialog.kind === 'delete_session' &&
                    `"${confirmDialog.titleBn}"-এর এই পড়ার সেশন রেকর্ডটি স্থায়ীভাবে মুছে ফেলা হবে।`}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E6E8F2] dark:border-[#2B3B5E] text-xs font-semibold text-[#1C2942] dark:text-[#E2E8F0] cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                {confirmDialog.kind === 'reset_single' || confirmDialog.kind === 'reset_batch'
                  ? 'হ্যাঁ, রিসেট করুন'
                  : 'হ্যাঁ, মুছে ফেলুন'}
              </button>
            </div>
          </div>
        )}
      </AdaptiveModalPortal>

      {/* Interactive Study Reader Modal */}
      <StudyReaderModal
        isOpen={Boolean(activeReaderItem)}
        item={activeReaderItem}
        user={user}
        onClose={() => setActiveReaderItem(null)}
        onProgressUpdated={() => setVersion((v) => v + 1)}
      />
    </div>
  );
};

const StudyFacetSelector: React.FC<{
  icon: React.ReactNode;
  label: string;
  allLabel: string;
  value: string;
  options: string[];
  onChange: (val: string) => void;
}> = ({ icon, label, allLabel, value, options, onChange }) => {
  const showChips = options.length <= 12;

  return (
    <div className="rounded-2xl border border-[#E6E8F2] dark:border-[#25314D] bg-[#F5F6FC]/70 dark:bg-[#0E162B] p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#1C2942] dark:text-[#F1F5FB] flex items-center gap-1.5">
          <span className="text-[#6554D9] dark:text-[#A49BFF]">{icon}</span>
          <span>{label}</span>
        </span>
        {value !== 'all' && (
          <button
            type="button"
            onClick={() => onChange('all')}
            className="text-[11px] font-semibold text-[#6554D9] dark:text-[#A49BFF] hover:underline cursor-pointer"
          >
            রিসেট
          </button>
        )}
      </div>

      {showChips ? (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onChange('all')}
            className={`min-h-[34px] px-3 py-1 rounded-xl border text-xs font-medium cursor-pointer transition-all duration-150 ${
              value === 'all'
                ? 'bg-[#5146C8] border-[#5146C8] text-white shadow-xs'
                : 'bg-[#FFFFFF] dark:bg-[#15203B] border-[#E6E8F2] dark:border-[#2A395B] text-[#7B879A] dark:text-[#B6C2D9]'
            }`}
          >
            {allLabel}
          </button>
          {options.map((opt) => {
            const selected = value === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => onChange(selected ? 'all' : opt)}
                className={`min-h-[34px] px-3 py-1 rounded-xl border text-xs font-medium cursor-pointer transition-all duration-150 ${
                  selected
                    ? 'bg-[#5146C8] border-[#5146C8] text-white shadow-xs'
                    : 'bg-[#FFFFFF] dark:bg-[#15203B] border-[#E6E8F2] dark:border-[#2A395B] text-[#1C2942] dark:text-[#E2E8F0]'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      ) : (
        <AutoPositionSelect
          value={value}
          onChange={(v) => onChange(String(v))}
          options={[{ value: 'all', label: allLabel }, ...options.map((o) => ({ value: o, label: o }))]}
          className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold ${
            value !== 'all'
              ? 'border-[#5146C8] bg-[#5146C8]/10 text-[#5146C8] dark:text-[#C4BFFF]'
              : 'border-[#E6E8F2] dark:border-[#2B3B5E] bg-[#FFFFFF] dark:bg-[#15203B] text-[#1C2942] dark:text-[#F1F5FB]'
          }`}
        />
      )}
    </div>
  );
};
