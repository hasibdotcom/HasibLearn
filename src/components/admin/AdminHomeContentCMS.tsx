import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  BookOpen,
  Bookmark,
  Layers,
  Calendar,
  Award,
  Plus,
  Trash2,
  Edit2,
  Lock,
  LockOpen,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  AlertCircle,
  X,
  Sparkles,
  Shield,
  Search,
  Filter,
  Save,
  Check,
  School,
  GraduationCap,
  Building2,
  Landmark,
  Scale,
  Globe,
  Calculator,
  Cpu,
  ShieldCheck,
  Compass,
  Brain,
  Flame,
  FileText,
  RotateCcw,
} from 'lucide-react';
import { UserProfile } from '../../types';
import {
  homeContentService,
  HomeCategory,
  HubTabItem,
  SectionType,
  ContentStatus,
  AccessLevel,
} from '../../services/jobSolutionService';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { AutoPositionSelect } from '../common/AutoPositionSelect';

interface AdminHomeContentCMSProps {
  user: UserProfile | null;
}

export const AdminHomeContentCMS: React.FC<AdminHomeContentCMSProps> = ({ user }) => {
  const [selectedSection, setSelectedSection] = useState<SectionType>('job_solution');
  const [categories, setCategories] = useState<HomeCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<HomeCategory | null>(null);
  const [leftTabItems, setLeftTabItems] = useState<HubTabItem[]>([]);
  const [rightTabItems, setRightTabItems] = useState<HubTabItem[]>([]);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(null);
  const [saving, setSaving] = useState(false);

  // Modal States
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<HomeCategory | null>(null);
  const [categoryForm, setCategoryForm] = useState({
    titleBn: '',
    titleEn: '',
    subtitleBn: '',
    iconName: 'Award',
    leftTabTitle: 'সাল ভিত্তিক',
    rightTabTitle: 'পরীক্ষা ভিত্তিক',
    accessLevel: 'free' as AccessLevel,
    status: 'published' as ContentStatus,
    isLocked: false,
    descriptionBn: '',
  });

  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState<HubTabItem | null>(null);
  const [itemForm, setItemForm] = useState({
    tabType: 'left' as 'left' | 'right',
    titleBn: '',
    subtitleBn: '',
    year: new Date().getFullYear(),
    accessLevel: 'free' as AccessLevel,
    status: 'published' as ContentStatus,
    isLocked: false,
  });

  const showToast = (msg: string, isError = false) => {
    setToast({ msg, isError });
    setTimeout(() => setToast(null), isError ? 4200 : 2800);
  };

  const loadData = () => {
    const cats = homeContentService.getCategoriesBySection(selectedSection, true);
    setCategories(cats);
    if (!selectedCategory || !cats.some((c) => c.id === selectedCategory.id)) {
      const first = cats[0] || null;
      setSelectedCategory(first);
      if (first) {
        setLeftTabItems(homeContentService.getTabItems(first.id, 'left', true));
        setRightTabItems(homeContentService.getTabItems(first.id, 'right', true));
      } else {
        setLeftTabItems([]);
        setRightTabItems([]);
      }
    } else {
      setLeftTabItems(homeContentService.getTabItems(selectedCategory.id, 'left', true));
      setRightTabItems(homeContentService.getTabItems(selectedCategory.id, 'right', true));
    }
  };

  useEffect(() => {
    loadData();
    const unsub = homeContentService.subscribe(loadData);
    return () => unsub();
  }, [selectedSection]);

  useEffect(() => {
    if (selectedCategory) {
      setLeftTabItems(homeContentService.getTabItems(selectedCategory.id, 'left', true));
      setRightTabItems(homeContentService.getTabItems(selectedCategory.id, 'right', true));
    }
  }, [selectedCategory?.id]);

  const isAdmin = homeContentService.isAdmin(user);

  if (!isAdmin) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-rose-200 dark:border-rose-900 text-center space-y-3">
        <Shield className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
          অননুমোদিত অ্যাক্সেস
        </h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          এই সেকশনটি শুধুমাত্র প্ল্যাটফর্ম অ্যাডমিনদের জন্য সংরক্ষিত।
        </p>
      </div>
    );
  }

  // Handle Category Actions
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryForm.titleBn.trim()) {
      showToast('ক্যাটাগরির নাম দিন', true);
      return;
    }
    setSaving(true);
    try {
      if (editingCategory) {
        await homeContentService.updateCategoryAsync(editingCategory.id, categoryForm, user);
        showToast('ক্যাটাগরি আপডেট ও সার্ভারে সংরক্ষণ হয়েছে');
      } else {
        await homeContentService.createCategoryAsync(
          {
            ...categoryForm,
            sectionType: selectedSection,
          },
          user
        );
        showToast('নতুন ক্যাটাগরি তৈরি ও সার্ভারে সংরক্ষণ হয়েছে');
      }
      setShowCategoryModal(false);
      setEditingCategory(null);
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'সার্ভারে সংরক্ষণ ব্যর্থ হয়েছে', true);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async (id: string, name: string) => {
    if (!window.confirm(`আপনি কি নিশ্চিতভাবে "${name}" ক্যাটাগরি মুছে ফেলতে চান? এর সকল সাব-আইটেম মুছে যাবে।`)) return;
    setSaving(true);
    try {
      await homeContentService.deleteCategoryAsync(id, user);
      showToast('ক্যাটাগরি মুছে ফেলা হয়েছে');
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'ক্যাটাগরি মুছতে ব্যর্থ হয়েছে', true);
    } finally {
      setSaving(false);
    }
  };

  const handleMoveCategory = async (index: number, direction: 'up' | 'down') => {
    const newIdx = direction === 'up' ? index - 1 : index + 1;
    if (newIdx < 0 || newIdx >= categories.length) return;
    const reordered = [...categories];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(newIdx, 0, moved);
    try {
      await homeContentService.reorderCategoriesAsync(reordered.map((c) => c.id), user);
      showToast('ক্রম পরিবর্তন ও সংরক্ষণ করা হয়েছে');
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'ক্রম পরিবর্তন ব্যর্থ হয়েছে', true);
    }
  };

  // Handle Tab Item Actions
  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategory) return;
    if (!itemForm.titleBn.trim()) {
      showToast('আইটেমের নাম দিন', true);
      return;
    }
    setSaving(true);
    try {
      if (editingItem) {
        await homeContentService.updateTabItemAsync(editingItem.id, itemForm, user);
        showToast('আইটেম আপডেট ও সংরক্ষণ হয়েছে');
      } else {
        await homeContentService.createTabItemAsync(
          {
            ...itemForm,
            categoryId: selectedCategory.id,
          },
          user
        );
        showToast('নতুন আইটেম যোগ ও সংরক্ষণ হয়েছে');
      }
      setShowItemModal(false);
      setEditingItem(null);
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'আইটেম সংরক্ষণ ব্যর্থ হয়েছে', true);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteItem = async (id: string, name: string) => {
    if (!window.confirm(`আপনি কি "${name}" মুছে ফেলতে চান?`)) return;
    setSaving(true);
    try {
      await homeContentService.deleteTabItemAsync(id, user);
      showToast('আইটেম মুছে ফেলা হয়েছে');
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'আইটেম মুছতে ব্যর্থ হয়েছে', true);
    } finally {
      setSaving(false);
    }
  };

  const handleMoveItem = async (items: HubTabItem[], index: number, direction: 'up' | 'down') => {
    const newIdx = direction === 'up' ? index - 1 : index + 1;
    if (newIdx < 0 || newIdx >= items.length) return;
    const reordered = [...items];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(newIdx, 0, moved);
    try {
      await homeContentService.reorderTabItemsAsync(reordered.map((i) => i.id), user);
      showToast('আইটেমের ক্রম পরিবর্তন হয়েছে');
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'আইটেমের ক্রম পরিবর্তন ব্যর্থ হয়েছে', true);
    }
  };

  // Handle Reset to Authoritative Defaults
  const handleResetDefaults = async () => {
    if (!window.confirm('সকল হোম সেকশন ডেটা ও ক্যাটাগরি ডিফল্ট অবস্থায় ফিরিয়ে নিতে চান?')) return;
    setSaving(true);
    try {
      await homeContentService.resetToDefaultsAsync(user);
      showToast('ডিফল্ট ডেটা সফলভাবে পুনরুদ্ধার হয়েছে');
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'ডিফল্ট রিস্টোর ব্যর্থ হয়েছে', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Banner with Section Selector */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-sm border border-emerald-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center font-bold">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold">Hasib Learn — হোম কনটেন্ট ও ফরম্যাট কন্ট্রোল</h2>
                <span className="text-[10px] bg-emerald-500/30 text-emerald-200 border border-emerald-400/40 px-2 py-0.5 rounded-full font-bold">
                  Admin CMS
                </span>
              </div>
              <p className="text-xs text-emerald-200/80">
                জব সমাধান (৭টি), বিষয়ভিত্তিক প্রস্তুতি (১১টি) ও অধ্যায় ভিত্তিক প্রস্তুতি (১১টি) পরিচালনা করুন
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-800 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95 shrink-0 border border-emerald-600"
            title="ডিফল্ট ডেটা পুনরুদ্ধার করুন"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>ডিফল্ট রিস্টোর</span>
          </button>
        </div>

        {/* 3 Main Sections Selector */}
        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-emerald-800/80">
          {[
            {
              type: 'job_solution' as SectionType,
              label: '💼 জব সমাধান (৭টি)',
              sub: 'সাল ভিত্তিক | পরীক্ষা ভিত্তিক',
            },
            {
              type: 'subject_prep' as SectionType,
              label: '📚 বিষয়ভিত্তিক (১১টি)',
              sub: 'অধ্যায় ভিত্তিক | পরীক্ষা ভিত্তিক',
            },
            {
              type: 'chapter_prep' as SectionType,
              label: '🔖 অধ্যায় ভিত্তিক (১১টি)',
              sub: 'অধ্যায় ভিত্তিক | আপডেট প্রশ্ন',
            },
          ].map((sec) => {
            const isActive = selectedSection === sec.type;
            return (
              <button
                key={sec.type}
                type="button"
                onClick={() => setSelectedSection(sec.type)}
                className={`p-2.5 rounded-xl text-left transition-all cursor-pointer border ${
                  isActive
                    ? 'bg-white text-emerald-950 font-bold shadow-xs border-white'
                    : 'bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-200 border-emerald-700/60'
                }`}
              >
                <div className="text-xs sm:text-sm font-bold truncate">{sec.label}</div>
                <div className={`text-[10px] truncate mt-0.5 ${isActive ? 'text-emerald-800' : 'text-emerald-300/70'}`}>
                  {sec.sub}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Left Column Categories, Right Column Tab Items */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* =========================================================================
            LEFT COLUMN: CATEGORIES LIST
           ========================================================================= */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                ক্যাটাগরি সমূহ ({categories.length}টি)
              </h3>
              <p className="text-[11px] text-slate-500">
                নাম, আইকন ও অর্ডার পরিবর্তন করুন
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingCategory(null);
                setCategoryForm({
                  titleBn: '',
                  titleEn: '',
                  subtitleBn: '',
                  iconName: 'Award',
                  leftTabTitle: selectedSection === 'job_solution' ? 'সাল ভিত্তিক' : 'অধ্যায় ভিত্তিক',
                  rightTabTitle: selectedSection === 'chapter_prep' ? 'আপডেট প্রশ্ন' : 'পরীক্ষা ভিত্তিক',
                  accessLevel: 'free',
                  status: 'published',
                  isLocked: false,
                  descriptionBn: '',
                });
                setShowCategoryModal(true);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ ক্যাটাগরি যোগ</span>
            </button>
          </div>

          <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
            {categories.map((cat, idx) => {
              const isSelected = selectedCategory?.id === cat.id;
              return (
                <div
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/60 shadow-2xs'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 bg-slate-50/60 dark:bg-slate-950/40'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold flex items-center justify-center shrink-0 text-xs">
                      {(idx + 1).toLocaleString('bn-BD')}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {cat.titleBn}
                      </h4>
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mt-0.5">
                        <span>{cat.leftTabTitle}</span>
                        <span>•</span>
                        <span>{cat.rightTabTitle}</span>
                        <span>•</span>
                        <span className={cat.status === 'published' ? 'text-emerald-600 font-semibold' : 'text-amber-600'}>
                          {cat.status === 'published' ? 'পাবলিশড' : 'ড্রাফট'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => handleMoveCategory(idx, 'up')}
                      disabled={idx === 0}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20 cursor-pointer"
                      title="উপরে নিন"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveCategory(idx, 'down')}
                      disabled={idx === categories.length - 1}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20 cursor-pointer"
                      title="নিচে নিন"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCategory(cat);
                        setCategoryForm({
                          titleBn: cat.titleBn,
                          titleEn: cat.titleEn || '',
                          subtitleBn: cat.subtitleBn || '',
                          iconName: cat.iconName || 'Award',
                          leftTabTitle: cat.leftTabTitle,
                          rightTabTitle: cat.rightTabTitle,
                          accessLevel: cat.accessLevel,
                          status: cat.status,
                          isLocked: cat.isLocked,
                          descriptionBn: cat.descriptionBn || '',
                        });
                        setShowCategoryModal(true);
                      }}
                      className="p-1 text-blue-600 hover:bg-blue-50 rounded cursor-pointer"
                      title="এডিট"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat.id, cat.titleBn)}
                      className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                      title="মুছুন"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* =========================================================================
            RIGHT COLUMN: TAB ITEMS (LEFT TAB & RIGHT TAB OF SELECTED CATEGORY)
           ========================================================================= */}
        <div className="lg:col-span-7 space-y-4">
          {selectedCategory ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-4 shadow-2xs">
              {/* Category Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <span className="text-[10px] uppercase font-bold text-emerald-600">
                    নির্বাচিত ক্যাটাগরি কনটেন্ট
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {selectedCategory.titleBn}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setItemForm({
                        tabType: 'left',
                        titleBn: '',
                        subtitleBn: '',
                        year: new Date().getFullYear(),
                        accessLevel: 'free',
                        status: 'published',
                        isLocked: false,
                      });
                      setShowItemModal(true);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ {selectedCategory.leftTabTitle}-এ যোগ</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setItemForm({
                        tabType: 'right',
                        titleBn: '',
                        subtitleBn: '',
                        year: new Date().getFullYear(),
                        accessLevel: 'free',
                        status: 'published',
                        isLocked: false,
                      });
                      setShowItemModal(true);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ {selectedCategory.rightTabTitle}-এ যোগ</span>
                  </button>
                </div>
              </div>

              {/* Two Column Tab Items Display */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 1. LEFT TAB ITEMS (সাল ভিত্তিক / অধ্যায় ভিত্তিক) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                      বামে: {selectedCategory.leftTabTitle} ({leftTabItems.length})
                    </span>
                  </div>

                  <div className="space-y-2 max-h-[450px] overflow-y-auto pr-1">
                    {leftTabItems.map((item, idx) => (
                      <div
                        key={item.id}
                        className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <h5 className="font-bold text-slate-800 dark:text-slate-200 truncate">
                            {item.titleBn}
                          </h5>
                          <span className="text-[10px] text-slate-400 block">
                            মোট প্রশ্ন : ০ টি
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleMoveItem(leftTabItems, idx, 'up')}
                            disabled={idx === 0}
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveItem(leftTabItems, idx, 'down')}
                            disabled={idx === leftTabItems.length - 1}
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(item.id, item.titleBn)}
                            className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. RIGHT TAB ITEMS (পরীক্ষা ভিত্তিক / আপডেট প্রশ্ন) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-bold text-teal-800 dark:text-teal-300">
                      ডানে: {selectedCategory.rightTabTitle} ({rightTabItems.length})
                    </span>
                  </div>

                  <div className="space-y-2 max-h-[450px] overflow-y-auto pr-1">
                    {rightTabItems.map((item, idx) => (
                      <div
                        key={item.id}
                        className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <h5 className="font-bold text-slate-800 dark:text-slate-200 truncate">
                            {item.titleBn}
                          </h5>
                          <span className="text-[10px] text-slate-400 block">
                            মোট প্রশ্ন : ০ টি
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleMoveItem(rightTabItems, idx, 'up')}
                            disabled={idx === 0}
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveItem(rightTabItems, idx, 'down')}
                            disabled={idx === rightTabItems.length - 1}
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(item.id, item.titleBn)}
                            className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-400">
              বাম পাশ থেকে একটি ক্যাটাগরি নির্বাচন করুন
            </div>
          )}
        </div>
      </div>

      {/* =========================================================================
          MODALS
         ========================================================================= */}
      {/* Category Modal (Create / Edit) */}
      <AdaptiveModalPortal
        isOpen={showCategoryModal}
        onClose={() => setShowCategoryModal(false)}
        baseZIndex={70}
        bottomSheetOnMobile
        backdropClassName="bg-black/60 backdrop-blur-xs"
      >
        <form
          onSubmit={handleSaveCategory}
          className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl max-w-md w-full p-5 space-y-3.5 border border-slate-200 dark:border-slate-800 shadow-xl max-h-full overflow-y-auto overscroll-contain"
        >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingCategory ? 'ক্যাটাগরি সম্পাদনা' : 'নতুন ক্যাটাগরি তৈরি'}
              </h3>
              <button
                type="button"
                onClick={() => setShowCategoryModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  ক্যাটাগরির বাংলা নাম *
                </label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: বিসিএস প্রিলিমিনারি"
                  value={categoryForm.titleBn}
                  onChange={(e) => setCategoryForm({ ...categoryForm, titleBn: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  ইংরেজি নাম
                </label>
                <input
                  type="text"
                  placeholder="e.g. BCS Preliminary"
                  value={categoryForm.titleEn}
                  onChange={(e) => setCategoryForm({ ...categoryForm, titleEn: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    বামের ট্যাবের নাম *
                  </label>
                  <input
                    type="text"
                    required
                    value={categoryForm.leftTabTitle}
                    onChange={(e) => setCategoryForm({ ...categoryForm, leftTabTitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    ডানের ট্যাবের নাম *
                  </label>
                  <input
                    type="text"
                    required
                    value={categoryForm.rightTabTitle}
                    onChange={(e) => setCategoryForm({ ...categoryForm, rightTabTitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    আইকন
                  </label>
                  <AutoPositionSelect
                    value={categoryForm.iconName}
                    onChange={(val) => setCategoryForm({ ...categoryForm, iconName: val })}
                    searchable
                    options={[
                      { value: 'Award', label: 'Award (মেডেল/বিসিএস)' },
                      { value: 'School', label: 'School (বিদ্যালয়/শিক্ষক)' },
                      { value: 'Landmark', label: 'Landmark (ব্যাংক)' },
                      { value: 'Building2', label: 'Building2 (মন্ত্রণালয়)' },
                      { value: 'GraduationCap', label: 'GraduationCap (শিক্ষা অফিসার)' },
                      { value: 'Scale', label: 'Scale (আইন/জুডিসিয়াল)' },
                      { value: 'BookOpen', label: 'BookOpen (বই/ভর্তি)' },
                      { value: 'Globe', label: 'Globe (ভাষা/আন্তর্জাতিক)' },
                      { value: 'Calculator', label: 'Calculator (গণিত)' },
                      { value: 'Cpu', label: 'Cpu (আইসিটি)' },
                      { value: 'ShieldCheck', label: 'ShieldCheck (নৈতিকতা)' },
                      { value: 'Compass', label: 'Compass (ভূগোল)' },
                      { value: 'Brain', label: 'Brain (মানসিক দক্ষতা)' },
                      { value: 'Flame', label: 'Flame (সাম্প্রতিক)' },
                    ]}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 outline-none"
                    ariaLabel="আইকন"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    পাবলিশ অবস্থা
                  </label>
                  <AutoPositionSelect
                    value={categoryForm.status}
                    onChange={(val) => setCategoryForm({ ...categoryForm, status: val as ContentStatus })}
                    options={[
                      { value: 'published', label: 'পাবলিশড (Published)' },
                      { value: 'draft', label: 'ড্রাফট (Draft)' },
                      { value: 'hidden', label: 'লুকায়িত (Hidden)' },
                      { value: 'archived', label: 'আর্কাইভ (Archived)' },
                    ]}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 outline-none"
                    ariaLabel="পাবলিশ অবস্থা"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCategoryModal(false)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
              >
                {saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
              </button>
            </div>
          </form>
      </AdaptiveModalPortal>

      {/* Item Modal (Left or Right Tab Item) */}
      <AdaptiveModalPortal
        isOpen={showItemModal}
        onClose={() => setShowItemModal(false)}
        baseZIndex={70}
        bottomSheetOnMobile
        backdropClassName="bg-black/60 backdrop-blur-xs"
      >
        <form
          onSubmit={handleSaveItem}
          className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl max-w-sm w-full p-5 space-y-3.5 border border-slate-200 dark:border-slate-800 shadow-xl max-h-full overflow-y-auto overscroll-contain"
        >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingItem ? 'আইটেম সম্পাদনা' : 'নতুন আইটেম যোগ করুন'}
              </h3>
              <button
                type="button"
                onClick={() => setShowItemModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  টার্গেট ট্যাব
                </label>
                <AutoPositionSelect
                  value={itemForm.tabType}
                  onChange={(val) => setItemForm({ ...itemForm, tabType: val as 'left' | 'right' })}
                  options={[
                    { value: 'left', label: `বামের ট্যাব: ${selectedCategory?.leftTabTitle || ''}` },
                    { value: 'right', label: `ডানের ট্যাব: ${selectedCategory?.rightTabTitle || ''}` },
                  ]}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 outline-none"
                  ariaLabel="টার্গেট ট্যাব"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  আইটেমের শিরোনাম *
                </label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: ২০২৪ সালের পরীক্ষা অথবা অধ্যায় ১: সূচনা"
                  value={itemForm.titleBn}
                  onChange={(e) => setItemForm({ ...itemForm, titleBn: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    স্ট্যাটাস
                  </label>
                  <AutoPositionSelect
                    value={itemForm.status}
                    onChange={(val) => setItemForm({ ...itemForm, status: val as ContentStatus })}
                    options={[
                      { value: 'published', label: 'পাবলিশড' },
                      { value: 'draft', label: 'ড্রাফট' },
                    ]}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 outline-none"
                    ariaLabel="স্ট্যাটাস"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    লক অবস্থা
                  </label>
                  <AutoPositionSelect
                    value={itemForm.isLocked ? 'locked' : 'unlocked'}
                    onChange={(val) => setItemForm({ ...itemForm, isLocked: val === 'locked' })}
                    options={[
                      { value: 'unlocked', label: 'উন্মুক্ত (Free)' },
                      { value: 'locked', label: 'লকড (Locked)' },
                    ]}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 outline-none"
                    ariaLabel="লক অবস্থা"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowItemModal(false)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
              >
                {saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
              </button>
            </div>
          </form>
      </AdaptiveModalPortal>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-16 right-5 z-50 px-4 py-2.5 rounded-xl text-xs font-semibold shadow-lg flex items-center gap-2 animate-in fade-in text-white ${
            toast.isError ? 'bg-rose-600 border border-rose-500' : 'bg-slate-900 border border-slate-700'
          }`}
        >
          {toast.isError ? (
            <AlertCircle className="w-4 h-4 text-white shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  );
};
