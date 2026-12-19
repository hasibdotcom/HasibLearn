import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  ChevronRight,
  ChevronsRight,
  RotateCw,
  Lock,
  LockOpen,
  Award,
  BookOpen,
  FileText,
  X,
  Sparkles,
  School,
  GraduationCap,
  Briefcase,
  CheckCircle2,
  Bookmark,
  Layers,
  Search,
  Plus,
  Edit2,
  Trash2,
  Copy,
  ChevronUp,
  ChevronDown,
  Settings,
} from 'lucide-react';
import { ScreenType } from '../../types';
import {
  homeContentService,
  HomeCategory,
  HubTabItem,
  SectionType,
} from '../../services/jobSolutionService';
import { UniversalModal } from '../common/UniversalModal';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
import { cmsService } from '../../services/cmsService';
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';
import { AdminTabItemEditorModal } from '../admin/exam/AdminTabItemEditorModal';
import { UniversalFormatEditorModal } from '../admin/universal/UniversalFormatEditorModal';
import { useAdminEdit } from '../../context/AdminEditContext';
import { liveUpdateService } from '../../services/liveUpdateService';
import { safeApiFetch } from '../../services/apiConfig';
import { authService } from '../../services/authService';
import { GlobalExamCard } from '../common/GlobalExamCard';
import { toBengaliDigits } from '../../services/bcsPreliminaryService';
import { resolvePrepHubConfig } from '../../data/subjectPrepSeed';
import { SubjectPreparationScreen } from './SubjectPreparationScreen';
import { universalFormatService } from '../../services/universalFormatService';
import { UniversalFormatRecord, FormatQuestionItem } from '../../types/universalFormat';
import { BcsQuestionSetModal } from '../bcs/BcsQuestionSetModal';

export interface CategoryHubContext {
  sectionType: SectionType;
  categoryId: string;
  categoryTitle: string;
}

interface DynamicCategoryHubScreenProps {
  context: CategoryHubContext;
  onNavigate: (screen: ScreenType) => void;
  onBack?: () => void;
}

export const DynamicCategoryHubScreen: React.FC<DynamicCategoryHubScreenProps> = (props) => {
  const safeContext: CategoryHubContext = props.context || {
    sectionType: 'job_solution',
    categoryId: 'job_bcs_preli',
    categoryTitle: 'বিসিএস প্রিলিমিনারি',
  };
  const hubConfig = resolvePrepHubConfig(safeContext.sectionType, safeContext.categoryId);

  if (hubConfig) {
    return (
      <SubjectPreparationScreen
        hubConfig={hubConfig}
        onNavigate={props.onNavigate}
        onBack={props.onBack}
      />
    );
  }

  return <DynamicCategoryHubInner {...props} context={safeContext} />;
};

const DynamicCategoryHubInner: React.FC<DynamicCategoryHubScreenProps> = ({
  context,
  onNavigate,
  onBack,
}) => {
  const [category, setCategory] = useState<HomeCategory | null>(null);
  const [activeTab, setActiveTab] = useState<'left' | 'right'>('left');
  const [leftItems, setLeftItems] = useState<HubTabItem[]>([]);
  const [rightItems, setRightItems] = useState<HubTabItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const { isEditModeActive } = useEditablePage(
    {
      pageKey: `hub_${context.categoryId}`,
      pageTitleBn: category?.titleBn || context.categoryTitle,
      pageType: 'category_hub',
      categoryId: context.categoryId,
    },
    {
      pageTitleBn: category?.titleBn || context.categoryTitle,
      pageType: 'category_hub',
    }
  );

  const { isAdmin } = useAdminEdit();

  // Admin Modal States
  const [isTabItemModalOpen, setIsTabItemModalOpen] = useState(false);
  const [editingTabItem, setEditingTabItem] = useState<Partial<HubTabItem> | null>(null);
  const [isFormatEditorOpen, setIsFormatEditorOpen] = useState(false);

  // Selected item modal detail
  const [selectedItemDetail, setSelectedItemDetail] = useState<HubTabItem | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [formatVersion, setFormatVersion] = useState(0);
  const [questionSetTarget, setQuestionSetTarget] = useState<{
    format: UniversalFormatRecord;
    serialBn: string;
  } | null>(null);
  const [readQuestionIds, setReadQuestionIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('hasiblearn_hub_read_q_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const applyLocalData = () => {
    const includeUnpublished = isEditModeActive || isAdmin;
    const cat = homeContentService.getCategoryById(context.categoryId);
    if (cat) {
      setCategory(cat);
      setLeftItems(homeContentService.getTabItems(cat.id, 'left', includeUnpublished));
      setRightItems(homeContentService.getTabItems(cat.id, 'right', includeUnpublished));
    } else {
      const sectionCats = homeContentService.getCategoriesBySection(context.sectionType, false);
      const matched = sectionCats.find((c) => c.id === context.categoryId) || sectionCats[0];
      if (matched) {
        setCategory(matched);
        setLeftItems(homeContentService.getTabItems(matched.id, 'left', includeUnpublished));
        setRightItems(homeContentService.getTabItems(matched.id, 'right', includeUnpublished));
      }
    }
  };

  const loadData = async () => {
    applyLocalData();
    await homeContentService.syncTabItemsFromBackend(context.categoryId, isEditModeActive || isAdmin);
    applyLocalData();
  };

  useEffect(() => {
    loadData();
    setActiveTab('left'); // Always default to Left Tab ("সাল ভিত্তিক" or "অধ্যায় ভিত্তিক")
  }, [context.categoryId, context.sectionType, isAdmin, isEditModeActive]);

  // Live OTA sync subscription: when admin publishes on one device, all connected devices update
  useEffect(() => {
    const unsub = liveUpdateService.subscribeToContentUpdates((event) => {
      if (
        event.type === 'content_updated' ||
        event.type === 'cms_updated' ||
        event.type === 'content_version_changed' ||
        event.type === 'full_refresh'
      ) {
        loadData();
      }
    });
    const unsubFmt = universalFormatService.subscribe(() => {
      setFormatVersion((v) => v + 1);
    });
    return () => {
      unsub();
      unsubFmt();
    };
  }, [context.categoryId, isAdmin, isEditModeActive]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2800);
  };

  const handleBack = () => {
    if (selectedItemDetail) {
      setSelectedItemDetail(null);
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
    await loadData();
    setTimeout(() => {
      setIsRefreshing(false);
      showToast('তথ্য সফলভাবে হালনাগাদ করা হয়েছে');
    }, 350);
  };

  const getSectionBreadcrumbLabel = (type: SectionType) => {
    switch (type) {
      case 'job_solution':
        return 'জব সমাধান';
      case 'subject_prep':
        return 'বিষয়ভিত্তিক প্রস্তুতি';
      case 'chapter_prep':
        return 'অধ্যায় ভিত্তিক প্রস্তুতি';
      default:
        return 'প্রস্তুতি';
    }
  };

  // =========================================================================
  // ADMIN TAB ITEM CRUD HANDLERS
  // =========================================================================
  const handleSaveTabItem = async (itemData: Partial<HubTabItem>) => {
    const actor = authService.getCurrentUserSync();
    const payload = {
      ...itemData,
      categoryId: context.categoryId,
      tabType: itemData.tabType || activeTab,
    };

    // Sync to backend persistent store & broadcast live push first
    const res = await safeApiFetch('/api/admin/tab-items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      throw new Error(res.data?.error || 'সংরক্ষণ ব্যর্থ হয়েছে। অনুগ্রহ করে অ্যাডমিন হিসেবে লগইন করুন।');
    }

    const savedFromServer = res.data?.item || payload;
    if (savedFromServer.id) {
      try {
        if (itemData.id) {
          homeContentService.updateTabItem(savedFromServer.id, savedFromServer, actor);
        } else {
          homeContentService.createTabItem(savedFromServer, actor);
        }
      } catch {}
    }

    await loadData();
    showToast('আইটেম সফলভাবে সংরক্ষিত ও লাইভ সিঙ্ক করা হয়েছে');
  };

  const handleDeleteTabItem = async (id: string) => {
    try {
      const actor = authService.getCurrentUserSync();
      const res = await safeApiFetch(`/api/admin/tab-items/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!res.ok) {
        throw new Error(res.data?.error || 'মুছতে সমস্যা হয়েছে');
      }
      try {
        homeContentService.deleteTabItem(id, actor);
      } catch {}
      await loadData();
      showToast('আইটেম মুছে ফেলা হয়েছে');
    } catch (e: any) {
      showToast(e.message || 'মুছতে সমস্যা হয়েছে');
    }
  };

  const handleDuplicateTabItem = async (item: HubTabItem) => {
    await handleSaveTabItem({
      categoryId: item.categoryId,
      tabType: item.tabType,
      titleBn: `${item.titleBn} (কপি)`,
      subtitleBn: item.subtitleBn,
      year: item.year,
      totalQuestions: item.totalQuestions,
      questionCountBn: item.questionCountBn,
      status: 'published',
      isLocked: item.isLocked,
    });
    showToast('আইটেমটি কপি করা হয়েছে');
  };

  const handleMoveTabItem = async (index: number, direction: 'up' | 'down') => {
    const actor = authService.getCurrentUserSync();
    const currentList = activeTab === 'left' ? [...leftItems] : [...rightItems];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= currentList.length) return;

    const temp = currentList[index];
    currentList[index] = currentList[targetIdx];
    currentList[targetIdx] = temp;

    const orderedIds = currentList.map((i) => i.id);
    const res = await safeApiFetch('/api/admin/tab-items/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderedIds }),
    });

    if (!res.ok) {
      showToast(res.data?.error || 'ক্রম বিন্যাস ব্যর্থ হয়েছে');
      return;
    }

    try {
      homeContentService.reorderTabItems(orderedIds, actor);
    } catch {}
    await loadData();
  };

  const currentCategoryTitle = category?.titleBn || context.categoryTitle || 'প্রস্তুতি';
  const leftTabLabel = category?.leftTabTitle || (context.sectionType === 'job_solution' ? 'সাল ভিত্তিক' : 'অধ্যায় ভিত্তিক');
  const rightTabLabel = category?.rightTabTitle || (context.sectionType === 'chapter_prep' ? 'আপডেট প্রশ্ন' : 'পরীক্ষা ভিত্তিক');

  // Filtered lists based on search and CMS overrides
  const currentItems = activeTab === 'left' ? leftItems : rightItems;
  const pageKey = `hub_${context.categoryId}`;
  const mergedItems = cmsService.mergeContentList(pageKey, currentItems, {
    isAdmin: isEditModeActive || isAdmin,
    itemMapper: (elem) => ({
      id: elem.id,
      titleBn: elem.titleBn,
      serialBn: String(elem.order || 1),
      subtitleBn: elem.subtitleBn || '',
      year: elem.metadata?.year,
      questionCount: elem.metadata?.questionCount || 100,
      questionCountBn: `${elem.metadata?.questionCount || 100} টি প্রশ্ন`,
      progressPercent: 0,
      readCountBn: '০ টি',
      isLocked: false,
    } as any),
  });

  const filteredItems = mergedItems.filter((item) =>
    item.titleBn.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (item.subtitleBn && item.subtitleBn.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (item.year && item.year.toString().includes(searchQuery))
  );

  return (
    <div className="flex-1 bg-[#F9FCFA] dark:bg-[#0A120E] min-h-screen pb-28 font-hind text-slate-800 dark:text-slate-100 transition-colors">
      {/* ========================================================
          PAGE HEADER (Soft Green Tone + Brand: "Hasib Learn")
         ======================================================== */}
      <EditableElement
        elementKey={`hub_header_${context.categoryId}`}
        titleBn={`${currentCategoryTitle} হেডার`}
        type="header"
        disableDirectClick
        initialData={{ titleBn: currentCategoryTitle }}
      >
      <header className="bg-gradient-to-b from-[#E2F5E7] via-[#EBF8EF] to-[#F4FAF6] dark:from-[#0B1E15] dark:via-[#0E241A] dark:to-[#112B1F] border-b border-emerald-200/90 dark:border-emerald-800/60 sticky top-0 z-30 shadow-xs rounded-b-2xl sm:rounded-b-3xl transition-colors">
        <div className="max-w-2xl mx-auto px-3.5 sm:px-4 pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+0.75rem)] pb-3.5 space-y-3">
          {/* Rounded rectangular title container */}
          <div className="bg-white/95 dark:bg-emerald-950/80 rounded-2xl p-2.5 px-3 border border-emerald-200 dark:border-emerald-800/80 shadow-2xs flex items-center justify-between gap-2.5">
            {/* Left side: Back Button */}
            <button
              type="button"
              onClick={handleBack}
              className="w-8.5 h-8.5 rounded-xl bg-emerald-50 dark:bg-emerald-900/60 border border-emerald-200/80 dark:border-emerald-700/60 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 active:scale-95 flex items-center justify-center transition-all cursor-pointer shrink-0"
              aria-label="পিছনে যান"
              title="পিছনে যান"
            >
              <ArrowLeft className="w-4.5 h-4.5" />
            </button>

            {/* Center: Small Logo + "Hasib Learn" (Authoritative Brand) */}
            <div className="flex items-center gap-2 min-w-0 flex-1 justify-center">
              <div className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-2xs shrink-0">
                <Briefcase className="w-3.5 h-3.5 text-white" />
              </div>
              <h1 className="text-sm sm:text-base font-extrabold text-emerald-950 dark:text-emerald-50 tracking-tight truncate text-center">
                Hasib Learn
              </h1>
            </div>

            {/* Right: Admin Manage Button & Quick Edit Toggle */}
            <div className="flex items-center gap-1.5 shrink-0">
              <FormatAdminManageButton
                formatKeyOrId={context.categoryId}
                formatTitle={currentCategoryTitle}
                variant="inline"
              />
              <AdminQuickEditToggle tone="emerald" compact />
              <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/40 px-2.5 py-0.5 rounded-lg border border-emerald-200/80 dark:border-emerald-800/60 shrink-0 hidden sm:flex">
                <Sparkles className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>ফরম্যাট প্রস্তুত</span>
              </div>
            </div>
          </div>

          {/* Breadcrumb Navigation Line */}
          <EditableElement
            elementKey="hub_header_title"
            titleBn={currentCategoryTitle}
            type="text"
            initialData={{ titleBn: currentCategoryTitle }}
          >
            <div className="flex items-center gap-1.5 text-xs text-emerald-900/80 dark:text-emerald-300/80 font-medium px-1">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="hover:text-emerald-950 dark:hover:text-emerald-100 transition-colors"
              >
                হোম
              </button>
              <ChevronsRight className="w-3 h-3 text-emerald-600/70" />
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="hover:text-emerald-950 dark:hover:text-emerald-100 transition-colors"
              >
                {getSectionBreadcrumbLabel(context.sectionType)}
              </button>
              <ChevronsRight className="w-3 h-3 text-emerald-600/70" />
              <span className="font-bold text-emerald-950 dark:text-white truncate">
                {currentCategoryTitle}
              </span>
            </div>
          </EditableElement>

          {/* ========================================================
              TWO TABS (Strict Order):
              LEFT TAB = "সাল ভিত্তিক" (or "অধ্যায় ভিত্তিক")
              RIGHT TAB = "পরীক্ষা ভিত্তিক" (or "আপডেট প্রশ্ন")
             ======================================================== */}
          <EditableElement
            elementKey={`hub_tabs_${context.categoryId}`}
            titleBn={`${currentCategoryTitle} ট্যাব বার`}
            type="structure"
            disableDirectClick
          >
          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => setActiveTab('left')}
              className={`py-2 px-2.5 rounded-xl text-xs sm:text-sm font-bold text-center flex items-center justify-center gap-2 transition-all cursor-pointer truncate shadow-2xs active:scale-[0.98] ${
                activeTab === 'left'
                  ? 'bg-emerald-700 text-white shadow-xs border border-emerald-800 ring-2 ring-emerald-500/30'
                  : 'bg-white/95 dark:bg-emerald-950/60 hover:bg-emerald-50 text-slate-700 dark:text-slate-200 border border-emerald-200/70 dark:border-emerald-800/50'
              }`}
            >
              {context.sectionType === 'job_solution' ? (
                <Calendar className="w-4 h-4 shrink-0" />
              ) : (
                <BookOpen className="w-4 h-4 shrink-0" />
              )}
              <span>{leftTabLabel}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                activeTab === 'left' ? 'bg-emerald-800 text-emerald-100' : 'bg-emerald-100 text-emerald-900'
              }`}>
                {leftItems.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('right')}
              className={`py-2 px-2.5 rounded-xl text-xs sm:text-sm font-bold text-center flex items-center justify-center gap-2 transition-all cursor-pointer truncate shadow-2xs active:scale-[0.98] ${
                activeTab === 'right'
                  ? 'bg-emerald-700 text-white shadow-xs border border-emerald-800 ring-2 ring-emerald-500/30'
                  : 'bg-white/95 dark:bg-emerald-950/60 hover:bg-emerald-50 text-slate-700 dark:text-slate-200 border border-emerald-200/70 dark:border-emerald-800/50'
              }`}
            >
              {context.sectionType === 'chapter_prep' ? (
                <Sparkles className="w-4 h-4 shrink-0" />
              ) : (
                <Award className="w-4 h-4 shrink-0" />
              )}
              <span>{rightTabLabel}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                activeTab === 'right' ? 'bg-emerald-800 text-emerald-100' : 'bg-emerald-100 text-emerald-900'
              }`}>
                {rightItems.length}
              </span>
            </button>
          </div>
          </EditableElement>

          {/* Quick Search & Admin Add Action */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-emerald-700/60 dark:text-emerald-400/60 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`${activeTab === 'left' ? leftTabLabel : rightTabLabel}-এর আইটেম খুঁজুন...`}
                className="w-full pl-9 pr-8 py-2 rounded-xl text-xs sm:text-sm bg-white/95 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800/80 text-slate-800 dark:text-slate-100 placeholder:text-emerald-800/50 dark:placeholder:text-emerald-400/50 outline-none focus:ring-2 focus:ring-emerald-500/40 shadow-2xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {(isAdmin || isEditModeActive) && (
              <button
                type="button"
                onClick={() => {
                  setEditingTabItem(null);
                  setIsTabItemModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer active:scale-95 transition-all shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">+ নতুন পরীক্ষা / সাল</span>
                <span className="sm:hidden">+ যোগ</span>
              </button>
            )}
          </div>
        </div>
      </header>
      </EditableElement>

      {/* ========================================================
          MAIN CONTENT AREA (Reusable White Rounded Cards)
         ======================================================== */}
      <main className="max-w-2xl mx-auto px-3.5 sm:px-4 py-3.5 space-y-2.5">
        {filteredItems.length === 0 ? (
          <EditableElement
            elementKey={`hub_empty_${context.categoryId}`}
            titleBn="খালি অবস্থা বার্তা"
            type="card"
            disableDirectClick
          >
          <div className="bg-white dark:bg-[#13221C] rounded-2xl p-8 border border-emerald-100 dark:border-emerald-900/40 text-center space-y-2.5 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
              {searchQuery ? 'অনুসন্ধানের সাথে মিলে এমন কিছু পাওয়া যায়নি' : 'শিগগিরই নতুন প্রশ্ন ও সেট যুক্ত হচ্ছে!'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
              {searchQuery
                ? 'অন্য কোনো শব্দ বা সাল দিয়ে খুঁজে দেখুন অথবা সার্চ রিসেট করুন।'
                : 'আমাদের অভিজ্ঞ শিক্ষকমণ্ডলী এই বিভাগের জন্য মানসম্মত ও আপডেটেড প্রশ্ন প্রস্তুত করছেন। হতাশ হবেন না, খুব শিগগিরই এখানে প্রশ্ন যুক্ত করা হবে!'}
            </p>
            {(isAdmin || isEditModeActive) && (
              <button
                type="button"
                onClick={() => {
                  setEditingTabItem(null);
                  setIsTabItemModalOpen(true);
                }}
                className="mt-2 text-xs font-bold text-emerald-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>নতুন পরীক্ষা বা সাল যোগ করুন</span>
              </button>
            )}
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs text-emerald-700 font-bold hover:underline block mx-auto mt-2 cursor-pointer"
              >
                সার্চ রিসেট করুন
              </button>
            )}
          </div>
          </EditableElement>
        ) : (
          filteredItems.map((item, idx) => {
            const totalQ =
              typeof item.totalQuestions === 'number'
                ? item.totalQuestions
                : Number((item as any).questionCount) || 0;
            const itemStatus = (item as any).status || 'published';
            const canAdminEdit = isAdmin || isEditModeActive;

            return (
              <EditableElement
                key={item.id}
                elementKey={item.id}
                titleBn={item.titleBn}
                type="exam_content"
                initialData={{
                  id: item.id,
                  titleBn: item.titleBn,
                  subtitleBn: item.subtitleBn,
                  badgeText: item.year ? String(item.year) : undefined,
                  visibility: !(item as any)._isHidden,
                }}
              >
                <GlobalExamCard
                  serial={idx + 1}
                  categorySubtitle={
                    item.subtitleBn ||
                    `${currentCategoryTitle} • ${activeTab === 'left' ? leftTabLabel : rightTabLabel}`
                  }
                  title={item.titleBn}
                  badges={
                    itemStatus === 'draft'
                      ? [{ label: 'ড্রাফট', tone: 'amber' }]
                      : undefined
                  }
                  isLocked={Boolean(item.isLocked)}
                  canEdit={canAdminEdit}
                  editTitle="আইটেম সম্পাদনা"
                  onEdit={() => {
                    setEditingTabItem(item);
                    setIsTabItemModalOpen(true);
                  }}
                  dateLabel={
                    item.year ? `বছর: ${toBengaliDigits(item.year)}` : undefined
                  }
                  statsMode="reading"
                  totalQuestions={totalQ}
                  answeredCount={0}
                  unansweredCount={totalQ}
                  scorePercent={item.progressPercent || 0}
                  onCardClick={() => setSelectedItemDetail(item)}
                  onStartExam={() => setSelectedItemDetail(item)}
                  primaryActionLabel="পরীক্ষা ও প্রশ্ন দেখুন"
                  publishStatus={itemStatus}
                  canTogglePublish={canAdminEdit}
                  onTogglePublish={async () => {
                    try {
                      await handleSaveTabItem({
                        ...item,
                        status: itemStatus === 'published' ? 'draft' : 'published',
                      });
                    } catch (e: any) {
                      showToast(e?.message || 'স্ট্যাটাস পরিবর্তন ব্যর্থ হয়েছে');
                    }
                  }}
                  adminActionsSlot={
                    canAdminEdit ? (
                      <div className="flex items-center justify-between w-full gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-slate-400 font-medium">
                            অ্যাডমিন:
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingTabItem(item);
                              setIsTabItemModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 hover:text-blue-700 text-slate-600 dark:text-slate-300 cursor-pointer transition-colors"
                            title="সম্পাদনা"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDuplicateTabItem(item);
                            }}
                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 hover:text-blue-700 text-slate-600 dark:text-slate-300 cursor-pointer transition-colors"
                            title="কপি করুন"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveTabItem(idx, 'up');
                            }}
                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                            title="উপরে নিন"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === filteredItems.length - 1}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveTabItem(idx, 'down');
                            }}
                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                            title="নিচে নিন"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {pendingDeleteId === item.id ? (
                          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPendingDeleteId(null);
                                handleDeleteTabItem(item.id);
                              }}
                              className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                            >
                              মুছুন
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPendingDeleteId(null);
                              }}
                              className="px-1.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold cursor-pointer"
                            >
                              না
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPendingDeleteId(item.id);
                            }}
                            className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-600 cursor-pointer transition-colors"
                            title="মুছে ফেলুন"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ) : undefined
                  }
                />
              </EditableElement>
            );
          })
        )}
      </main>

      {/* ========================================================
          FLOATING REFRESH BUTTON (Bottom-Right)
         ======================================================== */}
      <button
        type="button"
        onClick={handleFloatingRefresh}
        className="fixed bottom-20 sm:bottom-8 right-4 sm:right-6 z-40 w-12 h-12 rounded-full bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white shadow-lg shadow-emerald-600/30 flex items-center justify-center transition-all cursor-pointer border-2 border-white dark:border-emerald-950"
        title="রিফ্রেশ করুন"
        aria-label="তথ্য হালনাগাদ করুন"
      >
        <RotateCw className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : ''}`} />
      </button>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-24 sm:bottom-20 left-1/2 -translate-x-1/2 z-50 bg-slate-900/90 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-lg backdrop-blur-xs flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ========================================================
          ITEM DETAIL & FORMAT MODAL
         ======================================================== */}
      {(() => {
        void formatVersion;
        const matchedFmt = selectedItemDetail
          ? universalFormatService.getFormatById(selectedItemDetail.id) ||
            universalFormatService.getFormatByKey(selectedItemDetail.id) ||
            universalFormatService.getFormatById(context.categoryId) ||
            universalFormatService.getFormatByKey(context.categoryId)
          : undefined;
        const activeQuestions: FormatQuestionItem[] = matchedFmt
          ? (matchedFmt.questions || []).filter(
              (q) => q && !q.isDeleted && (isAdmin || isEditModeActive || (q.status || 'published') === 'published')
            )
          : [];
        const resolvedQuestionCount =
          activeQuestions.length > 0
            ? `${toBengaliDigits(activeQuestions.length)} টি প্রশ্ন`
            : selectedItemDetail?.questionCountBn || '০ টি প্রশ্ন';

        return (
          <UniversalModal
            isOpen={Boolean(selectedItemDetail)}
            onClose={() => setSelectedItemDetail(null)}
            title={selectedItemDetail?.titleBn}
            subtitle={activeTab === 'left' ? leftTabLabel : rightTabLabel}
            badge={activeQuestions.length > 0 ? 'প্রশ্ন প্রস্তুত' : 'শীঘ্রই আসছে'}
            themeColor="emerald"
            icon={
              <span className="font-bold text-sm">
                {selectedItemDetail?.serialBn}
              </span>
            }
            footer={
              <div className="flex items-center justify-between w-full gap-2">
                {(isAdmin || isEditModeActive) && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsFormatEditorOpen(true);
                    }}
                    className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-all cursor-pointer shadow-xs inline-flex items-center gap-1.5"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>ফরম্যাট ও প্রশ্নাবলী সম্পাদনা</span>
                  </button>
                )}

                {matchedFmt && activeQuestions.length > 0 && selectedItemDetail && (
                  <button
                    type="button"
                    onClick={() => {
                      const targetFmt = matchedFmt;
                      const serial = selectedItemDetail.serialBn || '১';
                      setSelectedItemDetail(null);
                      setQuestionSetTarget({ format: targetFmt, serialBn: serial });
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all cursor-pointer shadow-xs inline-flex items-center gap-1.5 ml-auto"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>প্রশ্ন ও সমাধান খুলুন</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedItemDetail(null)}
                  className={`px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] text-white font-bold text-xs transition-all cursor-pointer shadow-xs text-center ${
                    !(matchedFmt && activeQuestions.length > 0) ? 'ml-auto' : ''
                  }`}
                >
                  ঠিক আছে
                </button>
              </div>
            }
          >
            <div className="space-y-3.5">
              {activeQuestions.length > 0 ? (
                <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>প্রশ্ন ও সমাধান পড়ার জন্য প্রস্তুত</span>
                  </div>
                  <p className="text-xs text-emerald-800/90 dark:text-emerald-300/90 leading-relaxed font-medium">
                    এই অংশে {toBengaliDigits(activeQuestions.length)}টি প্রশ্ন ও বিস্তারিত ব্যাখ্যা যুক্ত রয়েছে। নিচের বাটনে চাপ দিয়ে সব প্রশ্ন পড়ুন এবং অনুশীলন করুন।
                  </p>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-center space-y-1.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 mx-auto flex items-center justify-center">
                    <Sparkles className="w-4.5 h-4.5" />
                  </div>
                  <div className="text-xs font-bold text-emerald-950 dark:text-emerald-100">
                    শিগগিরই এই অংশের প্রশ্ন যুক্ত করা হবে!
                  </div>
                  <p className="text-xs text-emerald-800/90 dark:text-emerald-300/90 leading-relaxed font-medium">
                    আমাদের অভিজ্ঞ শিক্ষকমণ্ডলী এই বিষয়ের জন্য মানসম্মত প্রশ্ন ও বিস্তারিত ব্যাখ্যা প্রস্তুত করছেন। হতাশ হবেন না, খুব শিগগিরই নিয়মিত প্রশ্ন এখানে পেয়ে যাবেন!
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800">
                  <div className="text-slate-500 dark:text-slate-400 text-[10px] font-bold">মোট প্রশ্ন</div>
                  <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                    {resolvedQuestionCount}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800">
                  <div className="text-slate-500 dark:text-slate-400 text-[10px] font-bold">স্ট্যাটাস</div>
                  <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {selectedItemDetail?.isLocked ? 'প্রিমিয়াম লক' : 'উন্মুক্ত ফরম্যাট'}
                  </div>
                </div>
              </div>

              {selectedItemDetail?.year && (
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-semibold">পরীক্ষার বছর:</span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">{selectedItemDetail.year.toLocaleString('bn-BD')}</span>
                </div>
              )}
            </div>
          </UniversalModal>
        );
      })()}

      {/* ========================================================
          QUESTION SET READER MODAL (WHEN QUESTIONS EXIST)
         ======================================================== */}
      <BcsQuestionSetModal
        isOpen={Boolean(questionSetTarget)}
        onClose={() => setQuestionSetTarget(null)}
        format={
          questionSetTarget
            ? universalFormatService.getFormatById(questionSetTarget.format.id) || questionSetTarget.format
            : null
        }
        serialBn={questionSetTarget?.serialBn || '১'}
        mode={activeTab === 'left' ? 'subject' : 'previous_exam'}
        contextLabel={currentCategoryTitle}
        isAdmin={isAdmin || isEditModeActive}
        readQuestionIds={readQuestionIds}
        onToggleQuestionRead={(_fmtId, qId, nextRead) => {
          setReadQuestionIds((prev) => {
            const next = nextRead
              ? Array.from(new Set([...prev, qId]))
              : prev.filter((id) => id !== qId);
            try {
              localStorage.setItem('hasiblearn_hub_read_q_v1', JSON.stringify(next));
            } catch {}
            return next;
          });
        }}
        onStartPracticeExam={() => {
          setQuestionSetTarget(null);
          onNavigate('exam_hub');
        }}
        onOpenAdvancedEditor={() => {
          setQuestionSetTarget(null);
          setIsFormatEditorOpen(true);
        }}
        onFormatDeleted={() => {
          setQuestionSetTarget(null);
          loadData();
        }}
        onShowToast={showToast}
      />

      {/* ========================================================
          ADMIN TAB ITEM EDITOR MODAL (Screenshot 1: Add/Edit Exam)
         ======================================================== */}
      <AdminTabItemEditorModal
        isOpen={isTabItemModalOpen}
        onClose={() => {
          setIsTabItemModalOpen(false);
          setEditingTabItem(null);
        }}
        tabItem={editingTabItem}
        categoryId={context.categoryId}
        tabType={activeTab}
        leftTabLabel={leftTabLabel}
        rightTabLabel={rightTabLabel}
        onSave={handleSaveTabItem}
        onDelete={handleDeleteTabItem}
        onDuplicate={handleDuplicateTabItem}
      />

      {/* ========================================================
          UNIVERSAL FORMAT EDITOR MODAL (Screenshot 2: Format Edit)
         ======================================================== */}
      <UniversalFormatEditorModal
        isOpen={isFormatEditorOpen}
        onClose={() => setIsFormatEditorOpen(false)}
        formatId={context.categoryId}
        initialTab="questions"
        onSaved={() => {
          setFormatVersion((v) => v + 1);
          loadData();
        }}
      />
    </div>
  );
};
