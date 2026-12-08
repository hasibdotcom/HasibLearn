import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Palette,
  Sparkles,
  Layers,
  History,
  Eye,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Edit2,
  ArrowUp,
  ArrowDown,
  Lock,
  LockOpen,
  Save,
  RotateCcw,
  Smartphone,
  X,
  Search,
  Check,
  Briefcase,
  BookOpen,
  School,
  GraduationCap,
  Landmark,
  Building2,
  Scale,
  Award,
  Globe,
  Calculator,
  Cpu,
  ShieldCheck,
  Compass,
  Brain,
  Flame,
  ArrowRight,
  Shield,
  ChevronsRight,
  Calendar,
} from 'lucide-react';
import { UserProfile, ScreenType } from '../../types';
import {
  appControlService,
  DynamicSection,
  DynamicItem,
  DynamicBanner,
  ComponentVisibility,
  LayoutPreset,
  AppControlVersion,
} from '../../services/appControlService';
import {
  themeEngineService,
  SectionThemeConfig,
  ColorPalette,
  PRESET_THEME_PALETTES,
  generateHarmonicPalette,
} from '../../services/themeEngineService';
import {
  animationSystemService,
  ANIMATION_PRESETS,
  AnimationPresetConfig,
} from '../../services/animationSystem';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { AutoPositionSelect } from '../common/AutoPositionSelect';

interface AppControlCenterScreenProps {
  user: UserProfile | null;
  onNavigate?: (screen: ScreenType) => void;
}

type ControlTab = 'builder' | 'themes' | 'animations' | 'history';

export const AppControlCenterScreen: React.FC<AppControlCenterScreenProps> = ({ user, onNavigate }) => {
  const [activeTab, setActiveTab] = useState<ControlTab>('builder');
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(null);
  const [saving, setSaving] = useState(false);

  // Builder States (Draft mode)
  const [sections, setSections] = useState<DynamicSection[]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState<string>('sec_job_solution');
  const [items, setItems] = useState<DynamicItem[]>([]);
  const [hasChanges, setHasChanges] = useState<boolean>(false);

  // Theme Engine States
  const [allThemes, setAllThemes] = useState<Record<string, SectionThemeConfig>>({});
  const [selectedThemeSection, setSelectedThemeSection] = useState<string>('job_teacher_recruit');
  const [customHex, setCustomHex] = useState<string>('#059669');

  // Animation Engine States
  const [reducedMotion, setReducedMotion] = useState<boolean>(animationSystemService.isReducedMotion());
  const [animationSettings, setAnimationSettings] = useState(animationSystemService.getScreenSettings('global'));
  const [previewAnimTrigger, setPreviewAnimTrigger] = useState<string | null>(null);

  // Version History States
  const [history, setHistory] = useState<AppControlVersion[]>([]);

  // Modals
  const [showSectionModal, setShowSectionModal] = useState(false);
  const [editingSection, setEditingSection] = useState<DynamicSection | null>(null);
  const [sectionForm, setSectionForm] = useState({
    titleBn: '',
    titleEn: '',
    subtitleBn: '',
    iconName: 'Briefcase',
    visibility: 'published' as ComponentVisibility,
    layout: 'two_col_grid' as LayoutPreset,
    isLocked: false,
    themeId: 'blue',
  });

  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState<DynamicItem | null>(null);
  const [itemForm, setItemForm] = useState({
    titleBn: '',
    titleEn: '',
    subtitleBn: '',
    iconName: 'Award',
    visibility: 'published' as ComponentVisibility,
    isLocked: false,
    themeId: 'blue',
    leftTabTitle: 'সাল ভিত্তিক',
    rightTabTitle: 'পরীক্ষা ভিত্তিক',
  });

  const [showPreviewModal, setShowPreviewModal] = useState(false);

  const showToast = (msg: string, isError = false) => {
    setToast({ msg, isError });
    setTimeout(() => setToast(null), isError ? 4200 : 3000);
  };

  const refreshData = () => {
    const secList = appControlService.getSections('home', true);
    setSections(secList);
    setHasChanges(appControlService.hasDraftChanges());

    const activeSec = secList.find((s) => s.id === selectedSectionId) || secList[0];
    if (activeSec) {
      setSelectedSectionId(activeSec.id);
      setItems(appControlService.getItemsBySection(activeSec.id, true));
    } else {
      setItems([]);
    }

    setAllThemes(themeEngineService.getAllThemes());
    setHistory(appControlService.getHistory());
    setReducedMotion(animationSystemService.isReducedMotion());
    setAnimationSettings(animationSystemService.getScreenSettings('global'));
  };

  useEffect(() => {
    refreshData();
    const unsubApp = appControlService.subscribe(refreshData);
    const unsubTheme = themeEngineService.subscribe(refreshData);
    const unsubAnim = animationSystemService.subscribe(refreshData);
    return () => {
      unsubApp();
      unsubTheme();
      unsubAnim();
    };
  }, [selectedSectionId]);

  const isAdmin = appControlService.isAdmin(user);

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto my-12 p-8 bg-white dark:bg-slate-900 rounded-3xl border border-rose-200 dark:border-rose-900 text-center space-y-3 shadow-lg">
        <Shield className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">
          অননুমোদিত অ্যাক্সেস
        </h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          Hasib Learn অ্যাপ কন্ট্রোল সেন্টার শুধুমাত্র প্ল্যাটফর্মের প্রধান অ্যাডমিনিস্ট্রেটরের জন্য সংরক্ষিত।
        </p>
      </div>
    );
  }

  // =========================================================================
  // SECTION CRUD
  // =========================================================================

  const handleOpenSectionModal = (sec?: DynamicSection) => {
    if (sec) {
      setEditingSection(sec);
      setSectionForm({
        titleBn: sec.titleBn,
        titleEn: sec.titleEn || '',
        subtitleBn: sec.subtitleBn || '',
        iconName: sec.iconName,
        visibility: sec.visibility,
        layout: sec.layout,
        isLocked: sec.isLocked,
        themeId: sec.themeId || 'blue',
      });
    } else {
      setEditingSection(null);
      setSectionForm({
        titleBn: '',
        titleEn: '',
        subtitleBn: '',
        iconName: 'Briefcase',
        visibility: 'published',
        layout: 'two_col_grid',
        isLocked: false,
        themeId: 'blue',
      });
    }
    setShowSectionModal(true);
  };

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sectionForm.titleBn.trim()) {
      showToast('সেকশনের শিরোনাম লিখুন', true);
      return;
    }

    setSaving(true);
    try {
      if (editingSection) {
        await appControlService.updateSectionAsync(editingSection.id, sectionForm, user);
        showToast('সেকশন আপডেট সম্পন্ন হয়েছে');
      } else {
        await appControlService.createSectionAsync(
          {
            ...sectionForm,
            screenId: 'home',
            order: sections.length + 1,
            expandedDefault: false,
          },
          user
        );
        showToast('নতুন সেকশন ড্রাফটে তৈরি হয়েছে');
      }
      setShowSectionModal(false);
      refreshData();
    } catch (err: any) {
      showToast(err?.message || 'সেকশন সংরক্ষণ ব্যর্থ হয়েছে', true);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSection = async (sec: DynamicSection) => {
    const childCount = items.length;
    const confirmMsg = childCount > 0
      ? `সতর্কতা: "${sec.titleBn}" সেকশনের অধীনে ${childCount}টি আইটেম রয়েছে। এগুলো আর্কাইভে চলে যাবে। আপনি কি নিশ্চিত?`
      : `আপনি কি "${sec.titleBn}" সেকশনটি মুছে ফেলতে চান?`;

    if (!window.confirm(confirmMsg)) return;
    setSaving(true);
    try {
      await appControlService.deleteSectionAsync(sec.id, user);
      showToast('সেকশন মুছে ফেলা হয়েছে');
      refreshData();
    } catch (err: any) {
      showToast(err?.message || 'সেকশন মুছতে ব্যর্থ হয়েছে', true);
    } finally {
      setSaving(false);
    }
  };

  const handleMoveSection = async (index: number, direction: 'up' | 'down') => {
    const newIdx = direction === 'up' ? index - 1 : index + 1;
    if (newIdx < 0 || newIdx >= sections.length) return;
    const list = [...sections];
    const [moved] = list.splice(index, 1);
    list.splice(newIdx, 0, moved);
    try {
      await appControlService.reorderSectionsAsync(list.map((s) => s.id), user);
      refreshData();
    } catch (err: any) {
      showToast(err?.message || 'ক্রম পরিবর্তন ব্যর্থ হয়েছে', true);
    }
  };

  // =========================================================================
  // ITEM CRUD
  // =========================================================================

  const handleOpenItemModal = (item?: DynamicItem) => {
    if (item) {
      setEditingItem(item);
      setItemForm({
        titleBn: item.titleBn,
        titleEn: item.titleEn || '',
        subtitleBn: item.subtitleBn || '',
        iconName: item.iconName,
        visibility: item.visibility,
        isLocked: item.isLocked,
        themeId: item.themeId || 'blue',
        leftTabTitle: item.leftTabTitle || 'সাল ভিত্তিক',
        rightTabTitle: item.rightTabTitle || 'পরীক্ষা ভিত্তিক',
      });
    } else {
      setEditingItem(null);
      setItemForm({
        titleBn: '',
        titleEn: '',
        subtitleBn: '',
        iconName: 'Award',
        visibility: 'published',
        isLocked: false,
        themeId: 'blue',
        leftTabTitle: 'সাল ভিত্তিক',
        rightTabTitle: 'পরীক্ষা ভিত্তিক',
      });
    }
    setShowItemModal(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemForm.titleBn.trim()) {
      showToast('আইটেমের নাম দিন', true);
      return;
    }

    setSaving(true);
    try {
      if (editingItem) {
        await appControlService.updateItemAsync(editingItem.id, itemForm, user);
        showToast('আইটেম আপডেট হয়েছে');
      } else {
        await appControlService.createItemAsync(
          {
            ...itemForm,
            sectionId: selectedSectionId,
            actionScreen: 'category_hub',
            order: items.length + 1,
            questionCount: 0,
            questionCountBn: 'মোট প্রশ্ন : ০ টি',
          },
          user
        );
        showToast('নতুন আইটেম ড্রাফটে যুক্ত হয়েছে');
      }
      setShowItemModal(false);
      refreshData();
    } catch (err: any) {
      showToast(err?.message || 'আইটেম সংরক্ষণ ব্যর্থ হয়েছে', true);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteItem = async (item: DynamicItem) => {
    if (!window.confirm(`আপনি কি "${item.titleBn}" আইটেমটি মুছে ফেলতে চান?`)) return;
    setSaving(true);
    try {
      await appControlService.deleteItemAsync(item.id, user);
      showToast('আইটেম মুছে ফেলা হয়েছে');
      refreshData();
    } catch (err: any) {
      showToast(err?.message || 'আইটেম মুছতে ব্যর্থ হয়েছে', true);
    } finally {
      setSaving(false);
    }
  };

  const handleMoveItem = async (index: number, direction: 'up' | 'down') => {
    const newIdx = direction === 'up' ? index - 1 : index + 1;
    if (newIdx < 0 || newIdx >= items.length) return;
    const list = [...items];
    const [moved] = list.splice(index, 1);
    list.splice(newIdx, 0, moved);
    try {
      await appControlService.reorderItemsAsync(list.map((i) => i.id), user);
      refreshData();
    } catch (err: any) {
      showToast(err?.message || 'আইটেম ক্রম পরিবর্তন ব্যর্থ হয়েছে', true);
    }
  };

  // =========================================================================
  // PUBLISH & DISCARD
  // =========================================================================

  const handlePublishAll = async () => {
    if (!window.confirm('সকল ড্রাফট পরিবর্তন কি মূল অ্যাপে লাইভ প্রকাশ করতে চান?')) return;
    setSaving(true);
    try {
      await appControlService.publishChangesAsync(user, 'অ্যাডমিন কন্ট্রোল সেন্টার থেকে লাইভ আপডেট');
      showToast('সকল পরিবর্তন সফলভাবে লাইভ প্রকাশ করা হয়েছে!');
      refreshData();
    } catch (err: any) {
      showToast(err?.message || 'পাবলিশ করতে ব্যর্থ হয়েছে', true);
    } finally {
      setSaving(false);
    }
  };

  const handleDiscardDraft = async () => {
    if (!window.confirm('আপনি কি ড্রাফটের পরিবর্তনগুলো বাতিল করে সর্বশেষ পাবলিশড অবস্থায় ফিরে যেতে চান?')) return;
    setSaving(true);
    try {
      await appControlService.discardDraftAsync(user);
      showToast('ড্রাফট বাতিল করা হয়েছে');
      refreshData();
    } catch (err: any) {
      showToast(err?.message || 'ড্রাফট বাতিল ব্যর্থ হয়েছে', true);
    } finally {
      setSaving(false);
    }
  };

  // =========================================================================
  // THEME ENGINE CUSTOMIZATION
  // =========================================================================

  const activeThemeConfig = allThemes[selectedThemeSection] || themeEngineService.getTheme(selectedThemeSection);

  const handleSelectPresetColor = async (hex: string) => {
    setCustomHex(hex);
    setSaving(true);
    try {
      await themeEngineService.updateSectionThemeAsync(selectedThemeSection, hex, true, user);
      showToast('থিম রঙ সফলভাবে আপডেট ও সংরক্ষণ হয়েছে');
      refreshData();
    } catch (err: any) {
      showToast(err?.message || 'থিম রঙ সংরক্ষণ ব্যর্থ হয়েছে', true);
    } finally {
      setSaving(false);
    }
  };

  const handleCustomHexSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^#[0-9A-F]{6}$/i.test(customHex)) {
      showToast('সঠিক হেক্স কোড দিন (যেমন: #059669)', true);
      return;
    }
    setSaving(true);
    try {
      await themeEngineService.updateSectionThemeAsync(selectedThemeSection, customHex, true, user);
      showToast('কাস্টম থিম রঙ প্রয়োগ ও সংরক্ষণ করা হয়েছে');
      refreshData();
    } catch (err: any) {
      showToast(err?.message || 'কাস্টম থিম সংরক্ষণ ব্যর্থ হয়েছে', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto px-2 sm:px-4 py-4 w-full font-hind text-slate-800 dark:text-slate-100">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 text-white px-4 py-2.5 rounded-2xl shadow-xl border text-xs sm:text-sm font-bold flex items-center gap-2 ${
            toast.isError
              ? 'bg-rose-600 border-rose-500'
              : 'bg-slate-900 border-slate-700 animate-bounce'
          }`}
        >
          {toast.isError ? (
            <AlertCircle className="w-4 h-4 text-white shrink-0" />
          ) : (
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Top Header Card */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 text-white rounded-3xl p-4 sm:p-6 shadow-xl border border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center font-bold shadow-md shadow-emerald-500/20 shrink-0">
              <Sliders className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-xl font-black tracking-tight text-white">
                  Hasib Learn অ্যাপ কন্ট্রোল সেন্টার
                </h1>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Dynamic Engine
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                কোড পরিবর্তন ছাড়াই সম্পূর্ণ অ্যাপ্লিকেশনের কনটেন্ট, থিম, অ্যানিমেশন ও লেআউট ডাইনামিকালি নিয়ন্ত্রণ করুন
              </p>
            </div>
          </div>

          {/* Action Buttons: Live Preview + Publish / Discard */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setShowPreviewModal(true)}
              className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
            >
              <Smartphone className="w-4 h-4 text-cyan-400" />
              <span>লাইভ প্রিভিউ</span>
            </button>

            {hasChanges && (
              <>
                <button
                  type="button"
                  onClick={handleDiscardDraft}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-rose-300 border border-rose-500/30 transition-all cursor-pointer active:scale-95"
                  title="ড্রাফট পরিবর্তনগুলো বাদ দিন"
                >
                  ড্রাফট বাতিল
                </button>
                <button
                  type="button"
                  onClick={handlePublishAll}
                  className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-emerald-600/30 active:scale-95 animate-pulse"
                >
                  <Save className="w-4 h-4" />
                  <span>পাবলিশ করুন (লাইভ)</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 bg-slate-800/80 p-1 rounded-2xl border border-slate-700/60 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab('builder')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
              activeTab === 'builder'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>পেজ ও সেকশন বিল্ডার</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('themes')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
              activeTab === 'themes'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>গ্লোবাল থিম ইঞ্জিন</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('animations')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
              activeTab === 'animations'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>অ্যানিমেশন কন্ট্রোল</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
              activeTab === 'history'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <History className="w-4 h-4" />
            <span>ভার্সন ও হিস্ট্রি</span>
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: PAGE & SECTION BUILDER                                         */}
      {/* ===================================================================== */}
      {activeTab === 'builder' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* LEFT: Sections List */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>হোম সেকশনসমূহ</span>
                <span className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-full font-bold">
                  {sections.length}
                </span>
              </h2>
              <button
                type="button"
                onClick={() => handleOpenSectionModal()}
                className="px-2.5 py-1 rounded-xl text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80 hover:bg-emerald-100 transition-all flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>নতুন সেকশন</span>
              </button>
            </div>

            <div className="space-y-2">
              {sections.map((sec, idx) => {
                const isSelected = sec.id === selectedSectionId;
                return (
                  <div
                    key={sec.id}
                    onClick={() => setSelectedSectionId(sec.id)}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-emerald-50/80 dark:bg-emerald-950/50 border-emerald-500 shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-300 font-bold text-xs shrink-0">
                        {sec.order}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                          {sec.titleBn}
                        </h4>
                        <p className="text-[10px] text-slate-500 truncate">
                          লেআউট: {sec.layout} • {sec.visibility}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => handleMoveSection(idx, 'up')}
                        disabled={idx === 0}
                        className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
                        title="উপরে নিন"
                      >
                        <ArrowUp className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveSection(idx, 'down')}
                        disabled={idx === sections.length - 1}
                        className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
                        title="নিচে নিন"
                      >
                        <ArrowDown className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenSectionModal(sec)}
                        className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                        title="সম্পাদনা"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSection(sec)}
                        className="p-1 rounded-lg hover:bg-rose-100 text-rose-500 cursor-pointer"
                        title="মুছে ফেলুন"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Items & Categories under Selected Section */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>ক্যাটাগরি ও কার্ড তালিকা</span>
                  <span className="text-xs bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full font-bold">
                    {items.length}টি আইটেম
                  </span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  আইটেমগুলোর নাম, আইকন, ট্যাব শিরোনাম, থিম ও ক্রম পরিবর্তন করতে পারবেন
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleOpenItemModal()}
                className="px-3 py-1.5 rounded-xl text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-all flex items-center gap-1.5 cursor-pointer shadow-xs self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                <span>নতুন ক্যাটাগরি / কার্ড</span>
              </button>
            </div>

            {items.length === 0 ? (
              <div className="p-8 text-center text-slate-400 space-y-2">
                <p className="text-sm font-semibold">এই সেকশনে কোনো আইটেম নেই</p>
                <p className="text-xs">উপরের বাটনে ক্লিক করে নতুন আইটেম যোগ করুন।</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300 flex items-center justify-between gap-3 transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-300/80 dark:border-emerald-800 flex items-center justify-center font-bold text-xs shrink-0">
                        {item.order}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                            {item.titleBn}
                          </h4>
                          {item.isLocked && (
                            <Lock className="w-3 h-3 text-amber-500 shrink-0" />
                          )}
                          <span className={`text-[10px] px-1.5 py-0.2 rounded-md font-bold uppercase ${
                            item.visibility === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {item.visibility}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          বামে: "{item.leftTabTitle || 'সাল ভিত্তিক'}" • ডানে: "{item.rightTabTitle || 'পরীক্ষা ভিত্তিক'}" • {item.questionCountBn}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMoveItem(idx, 'up')}
                        disabled={idx === 0}
                        className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
                        title="উপরে নিন"
                      >
                        <ArrowUp className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveItem(idx, 'down')}
                        disabled={idx === items.length - 1}
                        className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
                        title="নিচে নিন"
                      >
                        <ArrowDown className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenItemModal(item)}
                        className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                        title="সম্পাদনা"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(item)}
                        className="p-1.5 rounded-lg hover:bg-rose-100 text-rose-500 cursor-pointer"
                        title="মুছে ফেলুন"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: GLOBAL THEME ENGINE & AUTOMATIC COLOR SYSTEM                   */}
      {/* ===================================================================== */}
      {activeTab === 'themes' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <span>গ্লোবাল থিম ইঞ্জিন ও স্বয়ংক্রিয় কালার সিস্টেম</span>
                <span className="text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                  Auto-Palette
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                যেকোনো সেকশন বা ক্যাটাগরির জন্য একটি প্রাইমারি রঙ নির্বাচন করলে সিস্টেম স্বয়ংক্রিয়ভাবে ১৪টি হারমোনিক টোকেন তৈরি করে
              </p>
            </div>

            {/* Target Category Selector */}
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-300 shrink-0">ক্যাটাগরি:</label>
              <div className="w-60 sm:w-72">
                <AutoPositionSelect
                  value={selectedThemeSection}
                  onChange={(val) => setSelectedThemeSection(val)}
                  options={[
                    { value: 'job_teacher_recruit', label: 'শিক্ষক নিয়োগ (Teacher Recruitment)' },
                    { value: 'job_bcs_preli', label: 'বিসিএস প্রিলিমিনারি (BCS Preliminary)' },
                    { value: 'job_bank_jobs', label: 'ব্যাংক জবস (Bank Jobs)' },
                    { value: 'job_ministries', label: 'বিভিন্ন মন্ত্রণালয় (Ministries)' },
                    { value: 'job_edu_officer', label: 'শিক্ষা অফিসার (Education Officer)' },
                    { value: 'job_judicial', label: 'জুডিসিয়াল সার্ভিস (Judicial Service)' },
                    { value: 'job_admission', label: 'ভর্তি পরীক্ষা (Admission Test)' },
                    { value: 'job_solution', label: 'জব সমাধান (গ্লোবাল)' },
                    { value: 'subject_prep', label: 'বিষয়ভিত্তিক প্রস্তুতি (গ্লোবাল)' },
                    { value: 'chapter_prep', label: 'অধ্যায় ভিত্তিক প্রস্তুতি (গ্লোবাল)' },
                  ]}
                  className="w-full px-3 py-1.5 rounded-xl text-xs sm:text-sm font-bold bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white outline-none cursor-pointer"
                  ariaLabel="থিম ক্যাটাগরি"
                />
              </div>
            </div>
          </div>

          {/* Palette Preview Box */}
          <div className="p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-2xl shadow-md border border-white/50"
                  style={{ backgroundColor: activeThemeConfig.palette.primary }}
                />
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    {activeThemeConfig.nameBn} — প্যালেট প্রিভিউ
                  </h4>
                  <p className="text-xs text-slate-500 font-mono">
                    প্রাইমারি হেক্স: {activeThemeConfig.primaryHex}
                  </p>
                </div>
              </div>

              {/* Child Inheritance status */}
              <div className="flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300 font-bold bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-xl border border-emerald-200 dark:border-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>চাইল্ড কম্পোনেন্ট ইনহেরিটেন্স সক্রিয়</span>
              </div>
            </div>

            {/* Generated Swatches Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
              <div className="p-2.5 rounded-xl text-center space-y-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
                <div className="h-7 rounded-lg" style={{ backgroundColor: activeThemeConfig.palette.primary }} />
                <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 block">Primary</span>
                <span className="text-[9px] text-slate-400 font-mono block">{activeThemeConfig.palette.primary}</span>
              </div>

              <div className="p-2.5 rounded-xl text-center space-y-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
                <div className="h-7 rounded-lg" style={{ backgroundColor: activeThemeConfig.palette.primaryDark }} />
                <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 block">Dark</span>
                <span className="text-[9px] text-slate-400 font-mono block">{activeThemeConfig.palette.primaryDark}</span>
              </div>

              <div className="p-2.5 rounded-xl text-center space-y-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
                <div className="h-7 rounded-lg" style={{ backgroundColor: activeThemeConfig.palette.primaryLight }} />
                <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 block">Light</span>
                <span className="text-[9px] text-slate-400 font-mono block">{activeThemeConfig.palette.primaryLight}</span>
              </div>

              <div className="p-2.5 rounded-xl text-center space-y-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
                <div className="h-7 rounded-lg" style={{ backgroundColor: activeThemeConfig.palette.bgTint }} />
                <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 block">BG Tint</span>
                <span className="text-[9px] text-slate-400 font-mono block">{activeThemeConfig.palette.bgTint}</span>
              </div>

              <div className="p-2.5 rounded-xl text-center space-y-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
                <div className="h-7 rounded-lg" style={{ backgroundColor: activeThemeConfig.palette.surfaceTint }} />
                <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 block">Surface</span>
                <span className="text-[9px] text-slate-400 font-mono block">{activeThemeConfig.palette.surfaceTint}</span>
              </div>

              <div className="p-2.5 rounded-xl text-center space-y-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
                <div className="h-7 rounded-lg" style={{ backgroundColor: activeThemeConfig.palette.borderColor }} />
                <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 block">Border</span>
                <span className="text-[9px] text-slate-400 font-mono block">{activeThemeConfig.palette.borderColor}</span>
              </div>

              <div className="p-2.5 rounded-xl text-center space-y-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
                <div className="h-7 rounded-lg" style={{ backgroundColor: activeThemeConfig.palette.textAccent }} />
                <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 block">Text Accent</span>
                <span className="text-[9px] text-slate-400 font-mono block">{activeThemeConfig.palette.textAccent}</span>
              </div>
            </div>
          </div>

          {/* Preset Palettes Picker */}
          <div className="space-y-3">
            <h3 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
              রেডিমেড প্রিসেট থেকে নির্বাচন করুন:
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {Object.entries(PRESET_THEME_PALETTES).map(([key, p]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectPresetColor(p.hex)}
                  className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-slate-400 bg-white dark:bg-slate-800/60 flex items-center gap-2 cursor-pointer transition-all active:scale-95 text-left"
                >
                  <div className="w-5 h-5 rounded-full shrink-0 shadow-xs" style={{ backgroundColor: p.hex }} />
                  <span className="text-xs font-semibold truncate text-slate-800 dark:text-slate-200">{p.nameBn.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Hex Input */}
          <form onSubmit={handleCustomHexSubmit} className="pt-2 flex items-center gap-2 max-w-sm">
            <input
              type="text"
              value={customHex}
              onChange={(e) => setCustomHex(e.target.value)}
              placeholder="#059669"
              className="flex-1 px-3 py-2 rounded-xl text-xs sm:text-sm font-mono bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-all cursor-pointer"
            >
              কাস্টম হেক্স প্রয়োগ
            </button>
          </form>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: ANIMATION CONTROL & INTERACTIVE PLAYGROUND                     */}
      {/* ===================================================================== */}
      {activeTab === 'animations' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <span>অ্যানিমেশন কন্ট্রোল ও রিউজেবল প্রিসেট সিস্টেম</span>
                <span className="text-xs bg-cyan-100 text-cyan-800 px-2 py-0.5 rounded-full font-bold">
                  ২৬টি ক্যাটাগরি
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                জিপিইউ-ফ্রেন্ডলি, স্মুথ এবং মেমরি-সচেতন অ্যানিমেশন লাইব্রেরি
              </p>
            </div>

            {/* Reduced Motion Toggle */}
            <button
              type="button"
              onClick={() => {
                const next = !reducedMotion;
                animationSystemService.setReducedMotionManual(next);
                setReducedMotion(next);
                showToast(next ? 'রিডিউসড মোশন চালু করা হয়েছে' : 'ফুল অ্যানিমেশন চালু হয়েছে');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                reducedMotion
                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
              }`}
            >
              <span>রিডিউসড মোশন (অ্যাক্সেসিবিলিটি):</span>
              <span className="font-black">{reducedMotion ? 'চালু' : 'বন্ধ'}</span>
            </button>
          </div>

          {/* Interactive Playground Testing */}
          <div className="p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-4">
            <h3 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
              লাইভ অ্যানিমেশন প্লেগ্রাউন্ড (ক্লিক করে টেস্ট করুন):
            </h3>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setPreviewAnimTrigger('fade');
                  setTimeout(() => setPreviewAnimTrigger(null), 500);
                }}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-emerald-500 cursor-pointer transition-all active:scale-95"
              >
                Page Fade Up
              </button>

              <button
                type="button"
                onClick={() => {
                  setPreviewAnimTrigger('card');
                  setTimeout(() => setPreviewAnimTrigger(null), 500);
                }}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-emerald-500 cursor-pointer transition-all active:scale-95"
              >
                Card Stagger Reveal
              </button>

              <button
                type="button"
                onClick={() => {
                  setPreviewAnimTrigger('shake');
                  setTimeout(() => setPreviewAnimTrigger(null), 500);
                }}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-rose-600 hover:border-rose-400 cursor-pointer transition-all active:scale-95"
              >
                Error Shake
              </button>

              <button
                type="button"
                onClick={() => {
                  setPreviewAnimTrigger('pop');
                  setTimeout(() => setPreviewAnimTrigger(null), 500);
                }}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-emerald-600 hover:border-emerald-400 cursor-pointer transition-all active:scale-95"
              >
                Success Pop Badge
              </button>
            </div>

            {/* Test Target Card */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div
                className={`flex items-center gap-3 transition-transform ${
                  previewAnimTrigger === 'fade'
                    ? 'animate-fade-up'
                    : previewAnimTrigger === 'card'
                    ? 'scale-105 duration-300'
                    : previewAnimTrigger === 'shake'
                    ? 'animate-error-shake'
                    : previewAnimTrigger === 'pop'
                    ? 'animate-pop-check'
                    : ''
                }`}
              >
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    ইন্টারেক্টিভ অ্যানিমেশন ডেমো বক্স
                  </h4>
                  <p className="text-xs text-slate-500">
                    {previewAnimTrigger ? `সক্রিয় ইফেক্ট: ${previewAnimTrigger}` : 'উপরে বাটনে ক্লিক করে প্রতিক্রিয়া দেখুন'}
                  </p>
                </div>
              </div>

              <span className="text-xs text-emerald-600 font-bold bg-emerald-50 px-2.5 py-1 rounded-full">
                GPU হার্ডওয়্যার অ্যাক্সিলারেটেড
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: VERSION HISTORY & 1-CLICK ROLLBACK                             */}
      {/* ===================================================================== */}
      {activeTab === 'history' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <span>কনফিগারেশন ভার্সন ও হিস্ট্রি</span>
                <span className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-full font-bold">
                  {history.length}টি ভার্সন সংরক্ষিত
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                অসাবধানতাবশত কোনো ভুল পরিবর্তন হলে যেকোনো পূর্ববর্তী ভার্সনে ১-ক্লিকে ফিরিয়ে আনতে পারবেন
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {history.map((ver, idx) => (
              <div
                key={ver.version}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-black font-mono">
                      v{ver.version}
                    </span>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                      {ver.changeSummary}
                    </h4>
                    {idx === 0 && (
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.2 rounded-full font-bold">
                        বর্তমান সক্রিয়
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    আপডেটকারী: {ver.publishedBy} • সময়: {new Date(ver.timestamp).toLocaleString('bn-BD')}
                  </p>
                </div>

                {idx !== 0 && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      if (!window.confirm(`আপনি কি নিশ্চিতভাবে ভার্সন v${ver.version}-এ ফিরে যেতে চান?`)) return;
                      setSaving(true);
                      try {
                        await appControlService.rollbackToVersionAsync(ver.version, user);
                        showToast(`ভার্সন v${ver.version}-এ সফলভাবে রোলব্যাক করা হয়েছে`);
                        refreshData();
                      } catch (err: any) {
                        showToast(err?.message || 'রোলব্যাক ব্যর্থ হয়েছে', true);
                      } finally {
                        setSaving(false);
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 hover:border-emerald-500 text-slate-700 dark:text-slate-200 transition-all flex items-center gap-1.5 cursor-pointer self-start sm:self-auto disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-emerald-600" />
                    <span>এই ভার্সন রিস্টোর করুন</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SECTION CREATE/EDIT MODAL                                             */}
      {/* ===================================================================== */}
      <AdaptiveModalPortal
        isOpen={showSectionModal}
        onClose={() => setShowSectionModal(false)}
        baseZIndex={70}
        bottomSheetOnMobile
        backdropClassName="bg-black/60 backdrop-blur-xs"
      >
        <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl max-w-md w-full p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 max-h-full overflow-y-auto overscroll-contain">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingSection ? 'সেকশন সম্পাদনা' : 'নতুন সেকশন যোগ'}
              </h3>
              <button
                type="button"
                onClick={() => setShowSectionModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSection} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  সেকশন শিরোনাম (বাংলা) *
                </label>
                <input
                  type="text"
                  required
                  value={sectionForm.titleBn}
                  onChange={(e) => setSectionForm({ ...sectionForm, titleBn: e.target.value })}
                  placeholder="যেমন: জব সমাধান"
                  className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  উপ-শিরোনাম (Subtitle)
                </label>
                <input
                  type="text"
                  value={sectionForm.subtitleBn}
                  onChange={(e) => setSectionForm({ ...sectionForm, subtitleBn: e.target.value })}
                  placeholder="যেমন: বিসিএস, ব্যাংক, প্রাথমিক শিক্ষক ও সরকারি নিয়োগ"
                  className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    লেআউট
                  </label>
                  <AutoPositionSelect
                    value={sectionForm.layout}
                    onChange={(val) => setSectionForm({ ...sectionForm, layout: val as LayoutPreset })}
                    options={[
                      { value: 'two_col_grid', label: '২-কলাম গ্রিড' },
                      { value: 'three_col_grid', label: '৩-কলাম গ্রিড' },
                      { value: 'vertical_list', label: 'ভার্টিকাল লিস্ট' },
                      { value: 'compact_cards', label: 'কমপ্যাক্ট কার্ডস' },
                    ]}
                    className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white outline-none cursor-pointer"
                    ariaLabel="লেআউট"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    ভিজিবিলিটি
                  </label>
                  <AutoPositionSelect
                    value={sectionForm.visibility}
                    onChange={(val) => setSectionForm({ ...sectionForm, visibility: val as ComponentVisibility })}
                    options={[
                      { value: 'published', label: 'Published' },
                      { value: 'draft', label: 'Draft' },
                      { value: 'hidden', label: 'Hidden' },
                    ]}
                    className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white outline-none cursor-pointer"
                    ariaLabel="ভিজিবিলিটি"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSectionModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 shadow-xs disabled:opacity-50"
                >
                  {saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
      </AdaptiveModalPortal>

      {/* ===================================================================== */}
      {/* ITEM CREATE/EDIT MODAL                                                */}
      {/* ===================================================================== */}
      <AdaptiveModalPortal
        isOpen={showItemModal}
        onClose={() => setShowItemModal(false)}
        baseZIndex={70}
        bottomSheetOnMobile
        backdropClassName="bg-black/60 backdrop-blur-xs"
      >
        <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl max-w-md w-full p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 max-h-full overflow-y-auto overscroll-contain">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingItem ? 'ক্যাটাগরি / কার্ড সম্পাদনা' : 'নতুন ক্যাটাগরি / কার্ড যোগ'}
              </h3>
              <button
                type="button"
                onClick={() => setShowItemModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  শিরোনাম (বাংলা) *
                </label>
                <input
                  type="text"
                  required
                  value={itemForm.titleBn}
                  onChange={(e) => setItemForm({ ...itemForm, titleBn: e.target.value })}
                  placeholder="যেমন: শিক্ষক নিয়োগ"
                  className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  উপ-শিরোনাম
                </label>
                <input
                  type="text"
                  value={itemForm.subtitleBn}
                  onChange={(e) => setItemForm({ ...itemForm, subtitleBn: e.target.value })}
                  placeholder="সংক্ষিপ্ত বর্ণনা..."
                  className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    বাম ট্যাব শিরোনাম
                  </label>
                  <input
                    type="text"
                    value={itemForm.leftTabTitle}
                    onChange={(e) => setItemForm({ ...itemForm, leftTabTitle: e.target.value })}
                    placeholder="সাল ভিত্তিক"
                    className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    ডান ট্যাব শিরোনাম
                  </label>
                  <input
                    type="text"
                    value={itemForm.rightTabTitle}
                    onChange={(e) => setItemForm({ ...itemForm, rightTabTitle: e.target.value })}
                    placeholder="পরীক্ষা ভিত্তিক"
                    className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    স্ট্যাটাস
                  </label>
                  <AutoPositionSelect
                    value={itemForm.visibility}
                    onChange={(val) => setItemForm({ ...itemForm, visibility: val as ComponentVisibility })}
                    options={[
                      { value: 'published', label: 'Published' },
                      { value: 'draft', label: 'Draft' },
                      { value: 'hidden', label: 'Hidden' },
                    ]}
                    className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white outline-none cursor-pointer"
                    ariaLabel="স্ট্যাটাস"
                  />
                </div>

                <div className="flex items-center pt-5">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={itemForm.isLocked}
                      onChange={(e) => setItemForm({ ...itemForm, isLocked: e.target.checked })}
                      className="rounded text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>লকড আইটেম (Lock)</span>
                  </label>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowItemModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 shadow-xs disabled:opacity-50"
                >
                  {saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
      </AdaptiveModalPortal>

      {/* ===================================================================== */}
      {/* LIVE INTERACTIVE MOBILE PREVIEW MODAL                                 */}
      {/* ===================================================================== */}
      <AdaptiveModalPortal
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        baseZIndex={70}
        backdropClassName="bg-black/75 backdrop-blur-sm"
      >
        <div className="relative bg-slate-950 rounded-3xl max-w-sm w-full p-4 border border-slate-800 shadow-2xl flex flex-col max-h-full overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-white">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-cyan-400" />
                <h3 className="text-xs font-bold">লাইভ ড্রাফট প্রিভিউ (মোবাইল ভিউ)</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mobile Viewport Simulation */}
            <div className="flex-1 overflow-y-auto pt-3 space-y-3 pr-1 text-slate-800 dark:text-slate-100">
              {/* Header simulation */}
              <div className="rounded-2xl p-3 bg-gradient-to-b from-[#E2F5E7] to-[#F4FAF6] border border-emerald-200 text-center space-y-1">
                <div className="flex items-center justify-center gap-1.5">
                  <div className="w-5 h-5 rounded-md bg-emerald-600 text-white flex items-center justify-center font-bold text-xs">
                    <Briefcase className="w-3 h-3 text-white" />
                  </div>
                  <span className="font-extrabold text-xs text-emerald-950">Hasib Learn</span>
                </div>
                <p className="text-[10px] text-emerald-800 font-medium">লাইভ ড্রাফট মোড ভিউ</p>
              </div>

              {/* Sections & Items preview */}
              {sections.map((sec) => {
                const secItems = items.filter((i) => i.sectionId === sec.id);
                return (
                  <div key={sec.id} className="rounded-2xl p-3 bg-white border border-slate-200 space-y-2.5 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-slate-900">{sec.titleBn}</h4>
                      <span className="text-[10px] text-slate-400">{secItems.length}টি</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {secItems.map((itm) => (
                        <div
                          key={itm.id}
                          className="p-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2"
                        >
                          <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px] flex items-center justify-center shrink-0">
                            {itm.order}
                          </div>
                          <div className="min-w-0">
                            <span className="text-[11px] font-bold text-slate-800 block truncate">{itm.titleBn}</span>
                            <span className="text-[9px] text-slate-500 block truncate">{itm.questionCountBn}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-400">ড্রাফট কনফিগারেশন প্রিভিউ</span>
              <button
                type="button"
                onClick={() => {
                  setShowPreviewModal(false);
                  handlePublishAll();
                }}
                className="px-3 py-1.5 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-500 cursor-pointer"
              >
                এখনই পাবলিশ করুন
              </button>
            </div>
          </div>
      </AdaptiveModalPortal>
    </div>
  );
};
