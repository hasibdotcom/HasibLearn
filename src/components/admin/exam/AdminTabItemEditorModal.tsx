import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Save,
  Trash2,
  Copy,
  Sparkles,
  Layers,
  Lock,
  LockOpen,
  Award,
  CheckCircle2,
  Calculator,
} from 'lucide-react';
import { UniversalModal } from '../../common/UniversalModal';
import { AutoPositionSelect } from '../../common/AutoPositionSelect';
import { HubTabItem } from '../../../services/jobSolutionService';
import { UserProfile } from '../../../types';
import { universalFormatService } from '../../../services/universalFormatService';

interface AdminTabItemEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  tabItem: Partial<HubTabItem> | null;
  categoryId: string;
  tabType: 'left' | 'right';
  leftTabLabel: string;
  rightTabLabel: string;
  onSave: (item: Partial<HubTabItem>) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  onDuplicate?: (item: HubTabItem) => Promise<void>;
  currentUser?: UserProfile;
}

export const AdminTabItemEditorModal: React.FC<AdminTabItemEditorModalProps> = ({
  isOpen,
  onClose,
  tabItem,
  categoryId,
  tabType,
  leftTabLabel,
  rightTabLabel,
  onSave,
  onDelete,
  onDuplicate,
}) => {
  const [formData, setFormData] = useState<Partial<HubTabItem>>({
    titleBn: '',
    subtitleBn: '',
    year: new Date().getFullYear(),
    totalQuestions: 100,
    serialBn: '১',
    tabType: tabType,
    status: 'published',
    isLocked: false,
    accessLevel: 'free',
  });
  const [autoCountQuestions, setAutoCountQuestions] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const computeRealQuestionCount = (): number => {
    const fmt = universalFormatService.getFormatByKey(categoryId) || universalFormatService.getFormatById(categoryId);
    if (!fmt || !Array.isArray(fmt.questions)) return formData.totalQuestions || 0;
    return fmt.questions.filter((q) => !q.isDeleted && q.status === 'published').length;
  };

  useEffect(() => {
    if (tabItem) {
      setFormData({
        ...tabItem,
        tabType: tabItem.tabType || tabType,
        totalQuestions: tabItem.totalQuestions || 100,
        year: tabItem.year || new Date().getFullYear(),
        serialBn: tabItem.serialBn || '১',
        status: tabItem.status || 'published',
        isLocked: tabItem.isLocked ?? false,
      });
    } else {
      setFormData({
        categoryId,
        tabType,
        titleBn: '',
        subtitleBn: '',
        year: new Date().getFullYear(),
        totalQuestions: 100,
        serialBn: '১',
        status: 'published',
        isLocked: false,
        accessLevel: 'free',
      });
    }
    setAutoCountQuestions(false);
  }, [tabItem, tabType, categoryId, isOpen]);

  useEffect(() => {
    if (autoCountQuestions) {
      const realCount = computeRealQuestionCount();
      setFormData((prev) => ({ ...prev, totalQuestions: realCount }));
    }
  }, [autoCountQuestions, categoryId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.titleBn?.trim()) {
      alert('পরীক্ষা বা সালের শিরোনাম লিখুন');
      return;
    }

    setIsSubmitting(true);
    try {
      const qCount = autoCountQuestions ? computeRealQuestionCount() : (Number(formData.totalQuestions) || 0);
      await onSave({
        ...formData,
        categoryId,
        tabType: formData.tabType || tabType,
        totalQuestions: qCount,
        questionCountBn: `${qCount} টি প্রশ্ন`,
        year: formData.year ? Number(formData.year) : undefined,
      });
      onClose();
    } catch (err: any) {
      alert(err.message || 'সংরক্ষণ ব্যর্থ হয়েছে');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isEditing = Boolean(tabItem?.id);

  return (
    <UniversalModal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'পরীক্ষা ও সাল আইটেম সম্পাদনা' : 'নতুন পরীক্ষা / সাল যোগ করুন'}
      subtitle="সালভিত্তিক তালিকা, মোট প্রশ্ন সংখ্যা ও প্রদর্শন নিয়ন্ত্রণ"
      badge="অ্যাডমিন কন্ট্রোল"
      themeColor="emerald"
      maxWidth="md"
      icon={<Calendar className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
      footer={
        <div className="flex items-center justify-between w-full">
          {isEditing && onDelete && (
            <button
              type="button"
              onClick={() => {
                if (confirm('আপনি কি এই পরীক্ষাটি মুছে ফেলতে চান?')) {
                  onDelete(tabItem!.id!);
                  onClose();
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>মুছে ফেলুন</span>
            </button>
          )}

          <div className="flex items-center gap-2 ml-auto">
            {isEditing && onDuplicate && (
              <button
                type="button"
                onClick={() => {
                  onDuplicate(tabItem as HubTabItem);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>কপি করুন</span>
              </button>
            )}

            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmit}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer active:scale-95 transition-all"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}</span>
            </button>
          </div>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3.5 font-hind text-slate-800 dark:text-slate-100">
        {/* Tab Selection */}
        <div>
          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
            ট্যাব অবস্থান
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setFormData({ ...formData, tabType: 'left' })}
              className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all text-center ${
                formData.tabType === 'left'
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-800 dark:text-emerald-300 ring-2 ring-emerald-500/20'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600'
              }`}
            >
              বাম ট্যাব ({leftTabLabel})
            </button>
            <button
              type="button"
              onClick={() => setFormData({ ...formData, tabType: 'right' })}
              className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all text-center ${
                formData.tabType === 'right'
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-800 dark:text-emerald-300 ring-2 ring-emerald-500/20'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600'
              }`}
            >
              ডান ট্যাব ({rightTabLabel})
            </button>
          </div>
        </div>

        {/* Title */}
        <div>
          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
            পরীক্ষা / সালের শিরোনাম (Title) *
          </label>
          <input
            type="text"
            required
            value={formData.titleBn || ''}
            onChange={(e) => setFormData({ ...formData, titleBn: e.target.value })}
            placeholder="যেমন: ৪৬তম বিসিএস প্রিলিমিনারি"
            className="w-full p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 text-xs sm:text-sm font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {/* Year & Serial Number */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
              পরীক্ষার বছর (Year)
            </label>
            <input
              type="number"
              value={formData.year || ''}
              onChange={(e) => setFormData({ ...formData, year: Number(e.target.value) })}
              placeholder="2024"
              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
              সিরিয়াল নম্বর (Serial)
            </label>
            <input
              type="text"
              value={formData.serialBn || ''}
              onChange={(e) => setFormData({ ...formData, serialBn: e.target.value })}
              placeholder="১"
              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold text-center"
            />
          </div>
        </div>

        {/* Total Questions & Auto-calculation */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
              মোট প্রশ্ন সংখ্যা (Total Questions)
            </label>
            <label className="flex items-center gap-1.5 text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={autoCountQuestions}
                onChange={(e) => setAutoCountQuestions(e.target.checked)}
                className="rounded text-emerald-600"
              />
              <span>বাস্তব প্রশ্ন থেকে স্বয়ংক্রিয় গণনা</span>
            </label>
          </div>
          <div className="relative">
            <input
              type="number"
              disabled={autoCountQuestions}
              value={formData.totalQuestions ?? 100}
              onChange={(e) => setFormData({ ...formData, totalQuestions: Number(e.target.value) })}
              placeholder="যেমন: ২০০"
              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold disabled:bg-slate-100"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-slate-400 font-bold">
              টি প্রশ্ন
            </span>
          </div>
        </div>

        {/* Subtitle / Description (optional) */}
        <div>
          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
            সাবটাইটেল / বিবরণ (ঐচ্ছিক)
          </label>
          <input
            type="text"
            value={formData.subtitleBn || ''}
            onChange={(e) => setFormData({ ...formData, subtitleBn: e.target.value })}
            placeholder="যেমন: সাধারণ ক্যাডার ও বিশেষ প্রশ্নপত্র"
            className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
          />
        </div>

        {/* Visibility Status & Access Control */}
        <div className="grid grid-cols-2 gap-2.5 p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-800">
          <div>
            <label className="text-[10px] font-bold text-slate-500 block mb-1">স্ট্যাটাস</label>
            <AutoPositionSelect
              value={formData.status || 'published'}
              onChange={(val) => setFormData({ ...formData, status: val as any })}
              options={[
                { value: 'published', label: 'উন্মুক্ত (Published)' },
                { value: 'draft', label: 'ড্রাফট (Draft / গোপন)' },
                { value: 'archived', label: 'আর্কাইভ (Archived)' },
              ]}
              className="w-full p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100"
              ariaLabel="স্ট্যাটাস"
            />
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-500 block mb-1">অ্যাক্সেস টিয়ার</label>
            <AutoPositionSelect
              value={formData.isLocked ? 'locked' : 'free'}
              onChange={(val) => {
                const isLock = val === 'locked';
                setFormData({
                  ...formData,
                  isLocked: isLock,
                  accessLevel: isLock ? 'premium' : 'free',
                });
              }}
              options={[
                { value: 'free', label: 'সবার জন্য উন্মুক্ত (Free)' },
                { value: 'locked', label: 'প্রিমিয়াম লক (Locked)' },
              ]}
              className="w-full p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100"
              ariaLabel="অ্যাক্সেস টিয়ার"
            />
          </div>
        </div>
      </form>
    </UniversalModal>
  );
};
