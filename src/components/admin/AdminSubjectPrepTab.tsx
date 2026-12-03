import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen,
  ClipboardList,
  Plus,
  Search,
  Edit3,
  Trash2,
  Lock,
  LockOpen,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Check,
  FileQuestion,
  RotateCw,
  Sparkles,
  Layers,
  X,
} from 'lucide-react';
import { UserProfile } from '../../types';
import {
  PrepHubConfig,
  PrepHubMode,
  SubjectPrepIconKey,
  getPrepHubConfigsByMode,
} from '../../data/subjectPrepSeed';
import { universalFormatService } from '../../services/universalFormatService';
import { UniversalFormatRecord } from '../../types/universalFormat';
import { toBengaliDigits } from '../../utils/bengali';
import { UniversalFormatEditorModal } from './universal/UniversalFormatEditorModal';
import { BcsQuestionSetModal } from '../bcs/BcsQuestionSetModal';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { AutoPositionSelect } from '../common/AutoPositionSelect';
import { UniversalModal } from '../common/UniversalModal';

interface AdminSubjectPrepTabProps {
  user: UserProfile | null;
}

type SubTab = 'exam' | 'year';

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

const MODE_OPTIONS: { id: PrepHubMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'subject_prep', label: 'বিষয়ভিত্তিক প্রস্তুতি (১২ বিষয়)', icon: BookOpen },
  { id: 'chapter_prep', label: 'অধ্যায় ভিত্তিক প্রস্তুতি (১২ বিষয়)', icon: Layers },
  { id: 'recent_affairs', label: 'স্পেশাল ফিচার (৪ বিভাগ)', icon: Sparkles },
];

export const AdminSubjectPrepTab: React.FC<AdminSubjectPrepTabProps> = ({ user }) => {
  const [selectedMode, setSelectedMode] = useState<PrepHubMode>('subject_prep');
  const [selectedHubKey, setSelectedHubKey] = useState<string>('subj_prep_bangla');
  const [subTab, setSubTab] = useState<SubTab>('exam');
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [, setTick] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Modals
  const [editorFormatId, setEditorFormatId] = useState<string | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [questionViewerFormat, setQuestionViewerFormat] = useState<{
    format: UniversalFormatRecord;
    serialBn: string;
  } | null>(null);

  const [itemModal, setItemModal] = useState<{
    open: boolean;
    editing: UniversalFormatRecord | null;
  }>({ open: false, editing: null });
  const [titleInput, setTitleInput] = useState('');
  const [subtitleInput, setSubtitleInput] = useState('');
  const [iconInput, setIconInput] = useState<SubjectPrepIconKey>('bcs');
  const [lockedInput, setLockedInput] = useState(false);
  const [publishedInput, setPublishedInput] = useState(true);
  const [savingItem, setSavingItem] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<UniversalFormatRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  useEffect(() => {
    universalFormatService.syncWithBackend();
    const unsub = universalFormatService.subscribe(() => setTick((t) => t + 1));
    return () => unsub();
  }, []);

  const hubConfigs = useMemo(() => getPrepHubConfigsByMode(selectedMode), [selectedMode]);

  const activeHubConfig = useMemo<PrepHubConfig>(() => {
    return hubConfigs.find((c) => c.key === selectedHubKey) || hubConfigs[0];
  }, [hubConfigs, selectedHubKey]);

  const allCategoryFormats = universalFormatService.getAllFormats(true, activeHubConfig.categoryGroup);

  const belongsTo = (fmt: UniversalFormatRecord, cfg: PrepHubConfig, tab: SubTab) => {
    if (!fmt || !fmt.id.startsWith(cfg.prefix)) return false;
    if (!cfg.hasTabs) return tab === 'exam';
    const metaSub = fmt.metadata?.subType;
    if (metaSub === 'exam' || metaSub === 'year') return metaSub === tab;
    return tab === 'exam' ? fmt.id.includes('_exam_') : fmt.id.includes('_year_');
  };

  const leftItems = useMemo(
    () =>
      allCategoryFormats
        .filter((f) => belongsTo(f, activeHubConfig, 'exam'))
        .sort((a, b) => (a.order || 999) - (b.order || 999)),
    [allCategoryFormats, activeHubConfig]
  );

  const rightItems = useMemo(
    () =>
      allCategoryFormats
        .filter((f) => belongsTo(f, activeHubConfig, 'year'))
        .sort((a, b) => (a.order || 999) - (b.order || 999)),
    [allCategoryFormats, activeHubConfig]
  );

  const effectiveSubTab: SubTab = activeHubConfig.hasTabs ? subTab : 'exam';
  const activeList = effectiveSubTab === 'exam' ? leftItems : rightItems;

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeList;
    return activeList.filter(
      (f) => f.titleBn.toLowerCase().includes(q) || (f.subtitleBn || '').toLowerCase().includes(q)
    );
  }, [activeList, searchQuery]);

  const totalQuestionsInTab = useMemo(
    () =>
      activeList.reduce(
        (sum, f) => sum + (f.questions || []).filter((q) => q && !q.isDeleted).length,
        0
      ),
    [activeList]
  );

  const handleModeChange = (mode: PrepHubMode) => {
    setSelectedMode(mode);
    const list = getPrepHubConfigsByMode(mode);
    if (list.length > 0) setSelectedHubKey(list[0].key);
    setSubTab('exam');
    setSearchQuery('');
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await universalFormatService.syncWithBackend();
    setIsRefreshing(false);
    showToast('ডেটা হালনাগাদ হয়েছে');
  };

  const useExamCardIcon = activeHubConfig.mode === 'subject_prep' && effectiveSubTab === 'exam';

  const openModal = (editing: UniversalFormatRecord | null) => {
    setTitleInput(editing?.titleBn || '');
    setSubtitleInput(editing?.subtitleBn || activeHubConfig.titleBn);
    setIconInput(
      (editing?.metadata?.iconKey as SubjectPrepIconKey) || (useExamCardIcon ? 'bcs' : 'books')
    );
    setLockedInput(
      editing ? editing.accessLevel === 'locked' || editing.accessLevel === 'premium' : false
    );
    setPublishedInput(editing ? editing.status === 'published' : true);
    setItemModal({ open: true, editing });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleInput.trim()) return;
    setSavingItem(true);
    try {
      if (itemModal.editing) {
        await universalFormatService.updateFormat(itemModal.editing.id, {
          titleBn: titleInput.trim(),
          titleEn: titleInput.trim(),
          subtitleBn: subtitleInput.trim() || activeHubConfig.titleBn,
          accessLevel: lockedInput ? 'locked' : 'free',
          status: publishedInput ? 'published' : 'draft',
          metadata: {
            ...(itemModal.editing.metadata || {}),
            subjectKey: activeHubConfig.key,
            subjectTitleBn: activeHubConfig.titleBn,
            subType: effectiveSubTab,
            tabType: effectiveSubTab === 'exam' ? 'left' : 'right',
            iconKey: useExamCardIcon ? iconInput : 'books',
          },
        });
        showToast('আইটেম আপডেট করা হয়েছে');
      } else {
        const maxOrder = activeList.reduce(
          (m, item) => Math.max(m, item.order || 0),
          effectiveSubTab === 'exam' ? 1000 : 1500
        );
        const newId = `${activeHubConfig.prefix}${effectiveSubTab}_${Date.now()}`;
        await universalFormatService.createFormat({
          id: newId,
          key: newId,
          categoryGroup: activeHubConfig.categoryGroup,
          titleBn: titleInput.trim(),
          titleEn: titleInput.trim(),
          subtitleBn: subtitleInput.trim() || activeHubConfig.titleBn,
          iconName: useExamCardIcon ? 'Award' : 'BookOpen',
          themeColor:
            activeHubConfig.mode === 'recent_affairs'
              ? 'from-amber-500 to-orange-600'
              : 'from-emerald-600 to-teal-700',
          order: maxOrder + 1,
          accessLevel: lockedInput ? 'locked' : 'free',
          status: publishedInput ? 'published' : 'draft',
          leftTabTitleBn: activeHubConfig.leftTabTitleBn,
          rightTabTitleBn: activeHubConfig.rightTabTitleBn,
          metadata: {
            subjectKey: activeHubConfig.key,
            subjectTitleBn: activeHubConfig.titleBn,
            subType: effectiveSubTab,
            tabType: effectiveSubTab === 'exam' ? 'left' : 'right',
            iconKey: useExamCardIcon ? iconInput : 'books',
            entryKind: !activeHubConfig.hasTabs
              ? 'topic'
              : useExamCardIcon
                ? 'exam'
                : 'chapter',
          },
        });
        showToast('নতুন আইটেম যোগ করা হয়েছে');
      }
      setItemModal({ open: false, editing: null });
    } catch (err: any) {
      showToast(err?.message || 'সংরক্ষণ ব্যর্থ হয়েছে');
    } finally {
      setSavingItem(false);
    }
  };

  const handleToggleLock = async (fmt: UniversalFormatRecord) => {
    const nextAccess = fmt.accessLevel === 'locked' || fmt.accessLevel === 'premium' ? 'free' : 'locked';
    await universalFormatService.updateFormat(fmt.id, { accessLevel: nextAccess });
    showToast(nextAccess === 'locked' ? 'লক করা হয়েছে' : 'আনলক করা হয়েছে');
  };

  const handleTogglePublish = async (fmt: UniversalFormatRecord) => {
    const nextStatus = fmt.status === 'published' ? 'draft' : 'published';
    await universalFormatService.updateFormat(fmt.id, { status: nextStatus });
    showToast(nextStatus === 'published' ? 'পাবলিশ করা হয়েছে' : 'ড্রাফট করা হয়েছে');
  };

  const handleMove = async (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= activeList.length) return;
    const nextList = [...activeList];
    const [moved] = nextList.splice(idx, 1);
    nextList.splice(targetIdx, 0, moved);
    await universalFormatService.reorderFormats(nextList.map((f) => f.id));
    showToast('ক্রম আপডেট করা হয়েছে');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const ok = await universalFormatService.deleteFormat(deleteTarget.id, true);
      if (ok) {
        showToast(`“${deleteTarget.titleBn}” স্থায়ীভাবে মুছে ফেলা হয়েছে`);
        setTick((t) => t + 1);
      } else {
        showToast('মুছে ফেলতে ব্যর্থ হয়েছে');
      }
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const addBtnLabel = !activeHubConfig.hasTabs
    ? 'নতুন টপিক'
    : activeHubConfig.mode === 'subject_prep'
      ? effectiveSubTab === 'exam'
        ? 'নতুন পরীক্ষা'
        : 'নতুন অধ্যায়'
      : effectiveSubTab === 'exam'
        ? 'নতুন অধ্যায়'
        : 'নতুন আপডেট প্রশ্ন';

  return (
    <div className="space-y-4">
      {/* Header Summary Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-600" />
            <span>বিষয়ভিত্তিক, অধ্যায় ভিত্তিক ও স্পেশাল ফিচার ম্যানেজমেন্ট</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            সকল বিষয় ও স্পেশাল ফিচারের অধ্যায়, পরীক্ষা, আপডেট প্রশ্ন, লক/আনলক, ক্রম ও প্রশ্নাবলী নিয়ন্ত্রণ করুন ({user?.email || 'Admin'})
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <RotateCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>সিঙ্ক রিফ্রেশ</span>
        </button>
      </div>

      {/* 3-Section Mode Switcher */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-2 border border-slate-200 dark:border-slate-800 shadow-2xs grid grid-cols-1 sm:grid-cols-3 gap-1.5">
        {MODE_OPTIONS.map((m) => {
          const Icon = m.icon;
          const active = selectedMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => handleModeChange(m.id)}
              className={`px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                active
                  ? 'bg-slate-900 dark:bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{m.label}</span>
            </button>
          );
        })}
      </div>

      {/* Category / Subject Switcher */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-2 border border-slate-200 dark:border-slate-800 shadow-2xs flex flex-wrap gap-1.5">
        {hubConfigs.map((cfg) => {
          const isActive = activeHubConfig.key === cfg.key;
          const countLeft = allCategoryFormats.filter((f) => belongsTo(f, cfg, 'exam')).length;
          const countRight = cfg.hasTabs
            ? allCategoryFormats.filter((f) => belongsTo(f, cfg, 'year')).length
            : 0;
          return (
            <button
              key={cfg.key}
              type="button"
              onClick={() => {
                setSelectedHubKey(cfg.key);
                setSearchQuery('');
              }}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-slate-700'
              }`}
            >
              <span>{cfg.titleBn}</span>
              <span
                className={`text-[10px] font-black tabular-nums ${
                  isActive ? 'text-emerald-100' : 'text-slate-400'
                }`}
              >
                {cfg.hasTabs
                  ? `(${toBengaliDigits(countLeft)}/${toBengaliDigits(countRight)})`
                  : `(${toBengaliDigits(countLeft)})`}
              </span>
            </button>
          );
        })}
      </div>

      {/* Sub-Tabs & Stats Strip */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-3 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
        {activeHubConfig.hasTabs && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setSubTab('exam')}
              className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-all whitespace-nowrap ${
                subTab === 'exam'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <ClipboardList className="w-4 h-4 shrink-0" />
              <span>
                {activeHubConfig.leftTabTitleBn} ({toBengaliDigits(leftItems.length)})
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab('year')}
              className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-all whitespace-nowrap ${
                subTab === 'year'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>
                {activeHubConfig.rightTabTitleBn} ({toBengaliDigits(rightItems.length)})
              </span>
            </button>
          </div>
        )}

        {/* Search + Add + Total Question Summary */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="শিরোনাম দিয়ে খুঁজুন..."
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 outline-none focus:border-emerald-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums px-2 whitespace-nowrap">
              মোট প্রশ্ন: {toBengaliDigits(totalQuestionsInTab)} টি
            </span>
            <button
              type="button"
              onClick={() => openModal(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{addBtnLabel}</span>
            </button>
          </div>
        </div>

        {/* Items List */}
        <div className="space-y-2">
          {filteredList.map((fmt, idx) => {
            const activeQs = (fmt.questions || []).filter((q) => q && !q.isDeleted);
            const isLocked = fmt.accessLevel === 'locked' || fmt.accessLevel === 'premium';
            const isDraft = fmt.status !== 'published';

            return (
              <div
                key={fmt.id}
                className="bg-slate-50 dark:bg-slate-800/70 rounded-xl p-3 border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {toBengaliDigits(idx + 1)}.
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white break-words">
                      {fmt.titleBn}
                    </h4>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      · প্রশ্ন {toBengaliDigits(activeQs.length)} টি
                    </span>
                    {isLocked && (
                      <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300">
                        · লকড
                      </span>
                    )}
                    {isDraft && (
                      <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400">
                        · ড্রাফট
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setQuestionViewerFormat({
                        format: fmt,
                        serialBn: toBengaliDigits(idx + 1),
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <FileQuestion className="w-3.5 h-3.5" />
                    <span>প্রশ্ন ({toBengaliDigits(activeQs.length)})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleLock(fmt)}
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 whitespace-nowrap ${
                      isLocked
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                    title={isLocked ? 'আনলক করুন' : 'লক করুন'}
                  >
                    {isLocked ? <Lock className="w-3.5 h-3.5" /> : <LockOpen className="w-3.5 h-3.5" />}
                    <span>{isLocked ? 'আনলক' : 'লক'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTogglePublish(fmt)}
                    className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                    title={isDraft ? 'পাবলিশ করুন' : 'ড্রাফট করুন'}
                  >
                    {isDraft ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>

                  {!searchQuery.trim() && (
                    <>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMove(idx, -1)}
                        className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                        title="উপরে নিন"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === activeList.length - 1}
                        onClick={() => handleMove(idx, 1)}
                        className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                        title="নিচে নিন"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => openModal(fmt)}
                    className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 cursor-pointer"
                    title="সম্পাদনা"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(fmt)}
                    className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 cursor-pointer"
                    title="মুছে ফেলুন"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          {filteredList.length === 0 && (
            <div className="p-6 text-center text-xs font-bold text-slate-500 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
              কোনো আইটেম পাওয়া যায়নি।
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Item Modal */}
      <AdaptiveModalPortal
        isOpen={itemModal.open}
        onClose={() => setItemModal({ open: false, editing: null })}
        baseZIndex={85}
        bottomSheetOnMobile
      >
        <div className="bg-white dark:bg-[#131C31] w-full max-w-md max-h-full sm:rounded-3xl rounded-t-3xl border border-slate-200 dark:border-[#27354F] shadow-2xl flex flex-col min-h-0 overflow-hidden">
          <div className="px-4 py-3.5 flex items-center justify-between border-b border-slate-100 dark:border-[#27354F] shrink-0">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              {itemModal.editing ? 'আইটেম সম্পাদনা' : `${addBtnLabel} যোগ করুন`}
            </h3>
            <button
              type="button"
              onClick={() => setItemModal({ open: false, editing: null })}
              className="text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              বাতিল
            </button>
          </div>

          <form onSubmit={handleSave} className="p-4 space-y-3 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                {!activeHubConfig.hasTabs
                  ? 'টপিকের নাম *'
                  : useExamCardIcon
                    ? 'পরীক্ষার নাম *'
                    : 'অধ্যায় / প্রশ্ন সেটের নাম *'}
              </label>
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                সংক্ষিপ্ত বিবরণ
              </label>
              <input
                type="text"
                value={subtitleInput}
                onChange={(e) => setSubtitleInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500"
              />
            </div>

            {useExamCardIcon && (
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  কার্ড আইকন
                </label>
                <AutoPositionSelect
                  value={iconInput}
                  onChange={(val) => setIconInput(String(val) as SubjectPrepIconKey)}
                  options={ICON_OPTIONS.filter((o) => o.value !== 'books')}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                  ariaLabel="কার্ড আইকন"
                />
              </div>
            )}

            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={lockedInput}
                onChange={(e) => setLockedInput(e.target.checked)}
              />
              <span>শিক্ষার্থীদের জন্য লক অবস্থায় রাখুন</span>
            </label>

            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={publishedInput}
                onChange={(e) => setPublishedInput(e.target.checked)}
              />
              <span>পাবলিশড রাখুন</span>
            </label>

            <button
              type="submit"
              disabled={savingItem}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {savingItem ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
            </button>
          </form>
        </div>
      </AdaptiveModalPortal>

      {/* Delete Modal */}
      <UniversalModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="স্থায়ীভাবে মুছুন"
        icon={<Trash2 className="w-5 h-5" />}
        themeColor="rose"
        maxWidth="sm"
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {deleting ? 'মুছছে...' : 'মুছে ফেলুন'}
            </button>
          </div>
        }
      >
        <p className="text-xs text-slate-700 dark:text-slate-200">
          আপনি কি নিশ্চিতভাবে <strong>“{deleteTarget?.titleBn}”</strong> মুছে ফেলতে চান?
        </p>
      </UniversalModal>

      {/* Inline Question Set Viewer & Editor */}
      <BcsQuestionSetModal
        isOpen={Boolean(questionViewerFormat)}
        onClose={() => setQuestionViewerFormat(null)}
        format={
          questionViewerFormat
            ? universalFormatService.getFormatById(questionViewerFormat.format.id) ||
              questionViewerFormat.format
            : null
        }
        serialBn={questionViewerFormat?.serialBn || '১'}
        mode={useExamCardIcon ? 'previous_exam' : 'subject'}
        contextLabel={activeHubConfig.titleBn}
        isAdmin={true}
        readQuestionIds={[]}
        onToggleQuestionRead={() => {}}
        onStartPracticeExam={() => {}}
        onOpenAdvancedEditor={(fmtId) => {
          setQuestionViewerFormat(null);
          setEditorFormatId(fmtId);
          setIsEditorOpen(true);
        }}
        availableMoveTargets={activeList
          .filter((s) => s.id !== questionViewerFormat?.format.id)
          .map((s) => ({ id: s.id, titleBn: s.titleBn }))}
        onFormatDeleted={() => setTick((t) => t + 1)}
        onShowToast={showToast}
      />

      {/* Full Universal Editor Modal */}
      <UniversalFormatEditorModal
        isOpen={isEditorOpen}
        onClose={() => setIsEditorOpen(false)}
        formatId={editorFormatId}
        initialTab="questions"
        onSaved={() => {
          setTick((t) => t + 1);
          showToast('সফলভাবে সংরক্ষিত হয়েছে');
        }}
      />

      {toastMsg && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[90] bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2 border border-slate-700">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
};
