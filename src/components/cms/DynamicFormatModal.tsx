import React, { useState, useEffect } from 'react';
import {
  Layers,
  Plus,
  Save,
  Trash2,
  Sliders,
  CheckCircle,
  Eye,
  EyeOff,
  Sparkles,
  BookOpen,
  Award,
  Video,
  FileText,
  Clock,
} from 'lucide-react';
import { useAdminEdit } from '../../context/AdminEditContext';
import { cmsService } from '../../services/cmsService';
import { CmsDynamicFormat } from '../../types/cms';
import { UniversalModal } from '../common/UniversalModal';
import { AutoPositionSelect } from '../common/AutoPositionSelect';

const PRESET_FORMAT_TYPES = [
  { id: 'mcq', name: 'MCQ পরীক্ষা (Multiple Choice)', icon: 'CheckCircle' },
  { id: 'written_exam', name: 'লিখিত পরীক্ষা (Written Exam)', icon: 'FileText' },
  { id: 'true_false', name: 'সত্য / মিথ্যা (True / False)', icon: 'CheckCircle' },
  { id: 'multiple_select', name: 'একাধিক সঠিক উত্তর (Multiple Select)', icon: 'Sliders' },
  { id: 'short_answer', name: 'সংক্ষিপ্ত উত্তর (Short Answer)', icon: 'FileText' },
  { id: 'fill_in_the_blank', name: 'শূন্যস্থান পূরণ (Fill in the Blank)', icon: 'FileText' },
  { id: 'matching', name: 'মিলকরণ (Matching Pairs)', icon: 'Layers' },
  { id: 'daily_quiz', name: 'দৈনিক কুইজ (Daily Quiz)', icon: 'Clock' },
  { id: 'model_test', name: 'মডেল টেস্ট (Model Test)', icon: 'Award' },
  { id: 'practice_test', name: 'অনুশীলন টেস্ট (Practice Test)', icon: 'Sliders' },
  { id: 'live_exam', name: 'লাইভ পরীক্ষা (Live Exam)', icon: 'Sparkles' },
  { id: 'flash_card', name: 'ফ্ল্যাশ কার্ড (Flash Card)', icon: 'Layers' },
  { id: 'short_note', name: 'নোট ও শিট (Notes & Summary)', icon: 'FileText' },
  { id: 'pdf', name: 'পিডিএফ বুক (PDF Lecture Sheet)', icon: 'FileText' },
  { id: 'video_lesson', name: 'ভিডিও ক্লাস (Video Lesson)', icon: 'Video' },
  { id: 'course_format', name: 'কোর্স ও লেসন স্ট্রাকচার (Course & Lesson)', icon: 'BookOpen' },
];

export const DynamicFormatModal: React.FC = () => {
  const {
    isFormatModalOpen,
    closeFormatModal,
    activeEditingFormat,
    triggerRefresh,
  } = useAdminEdit();

  const [formatsList, setFormatsList] = useState<CmsDynamicFormat[]>([]);
  const [selectedFormat, setSelectedFormat] = useState<Partial<CmsDynamicFormat> | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (isFormatModalOpen) {
      loadFormats();
      if (activeEditingFormat) {
        setSelectedFormat(activeEditingFormat);
      } else {
        setSelectedFormat(null);
      }
    }
  }, [isFormatModalOpen, activeEditingFormat]);

  const loadFormats = async () => {
    const list = await cmsService.getDynamicFormats();
    setFormatsList(list);
  };

  if (!isFormatModalOpen) return null;

  const handleCreateNew = () => {
    setSelectedFormat({
      id: `fmt_${Date.now()}`,
      nameBn: '',
      type: 'model_test',
      icon: 'Award',
      descriptionBn: '',
      order: formatsList.length + 1,
      visibility: true,
      metadata: {},
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFormat || !selectedFormat.nameBn?.trim()) return;

    setIsSaving(true);
    const formatToSave: CmsDynamicFormat = {
      id: selectedFormat.id || `fmt_${Date.now()}`,
      nameBn: selectedFormat.nameBn.trim(),
      nameEn: selectedFormat.nameEn?.trim(),
      type: selectedFormat.type || 'custom',
      icon: selectedFormat.icon || 'Layers',
      descriptionBn: selectedFormat.descriptionBn?.trim(),
      order: Number(selectedFormat.order) || 1,
      visibility: selectedFormat.visibility ?? true,
      metadata: selectedFormat.metadata || {},
      createdAt: selectedFormat.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const success = await cmsService.saveDynamicFormat(formatToSave);
    setIsSaving(false);
    if (success) {
      await loadFormats();
      setSelectedFormat(null);
      triggerRefresh();
    }
  };

  const handleDelete = async (formatId: string) => {
    if (!confirm('আপনি কি নিশ্চিত এই ফরম্যাটটি মুছে ফেলতে চান?')) return;
    setIsDeleting(true);
    const success = await cmsService.deleteDynamicFormat(formatId);
    setIsDeleting(false);
    if (success) {
      await loadFormats();
      if (selectedFormat?.id === formatId) {
        setSelectedFormat(null);
      }
      triggerRefresh();
    }
  };

  return (
    <UniversalModal
      isOpen={isFormatModalOpen}
      onClose={closeFormatModal}
      title="ডায়নামিক কনটেন্ট ফরম্যাট সিস্টেম"
      subtitle="নতুন পরীক্ষার প্যাটার্ন বা স্টাডি ফরম্যাট তৈরি করুন"
      maxWidth="2xl"
    >
      <div className="space-y-4 text-[#1F2937] dark:text-slate-100">
        {!selectedFormat ? (
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                বিদ্যমান ফরম্যাট তালিকা ({formatsList.length})
              </span>
              <button
                type="button"
                onClick={handleCreateNew}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer shadow-xs active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ নতুন ফরম্যাট</span>
              </button>
            </div>

            {formatsList.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500 bg-slate-50 dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-700">
                <Layers className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p>এখনও কোনো কাস্টম ডায়নামিক ফরম্যাট তৈরি করা হয়নি।</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  দৈনিক কুইজ, মডেল টেস্ট, ফ্ল্যাশ কার্ড, ইত্যাদির মতো নতুন ফরম্যাট তৈরি করতে উপরের বাটনে ক্লিক করুন।
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[360px] overflow-y-auto pr-1">
                {formatsList.map((fmt) => (
                  <div
                    key={fmt.id}
                    className="p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-400 rounded-xl flex items-center justify-between gap-2 shadow-2xs group"
                  >
                    <div
                      className="min-w-0 flex-1 cursor-pointer"
                      onClick={() => setSelectedFormat(fmt)}
                    >
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 group-hover:text-blue-600 truncate">
                        {fmt.nameBn}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        টাইপ: {fmt.type}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSelectedFormat(fmt)}
                        className="p-1 text-slate-500 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                        title="এডিট"
                      >
                        <Sliders className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(fmt.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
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
        ) : (
          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-700">
              <h4 className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                {selectedFormat.id ? 'ফরম্যাট সম্পাদনা' : 'নতুন ফরম্যাট তৈরি'}
              </h4>
              <button
                type="button"
                onClick={() => setSelectedFormat(null)}
                className="text-xs text-slate-500 hover:text-slate-700 font-semibold"
              >
                ← তালিকায় ফিরুন
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                ফরম্যাটের নাম (বাংলা) *
              </label>
              <input
                type="text"
                required
                value={selectedFormat.nameBn || ''}
                onChange={(e) => setSelectedFormat({ ...selectedFormat, nameBn: e.target.value })}
                placeholder="যেমন: ডেইলি লাইভ কুইজ"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  ফরম্যাট ক্যাটাগরি / টাইপ
                </label>
                <AutoPositionSelect
                  value={selectedFormat.type || 'model_test'}
                  onChange={(val) => setSelectedFormat({ ...selectedFormat, type: val })}
                  options={PRESET_FORMAT_TYPES.map((t) => ({ value: t.id, label: t.name }))}
                  searchable
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  ariaLabel="ফরম্যাট ক্যাটাগরি / টাইপ"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  ডিসপ্লে ক্রম (Order)
                </label>
                <input
                  type="number"
                  value={selectedFormat.order || 1}
                  onChange={(e) =>
                    setSelectedFormat({ ...selectedFormat, order: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                বিবরণ বা নির্দেশনা
              </label>
              <textarea
                rows={2}
                value={selectedFormat.descriptionBn || ''}
                onChange={(e) =>
                  setSelectedFormat({ ...selectedFormat, descriptionBn: e.target.value })
                }
                placeholder="ফরম্যাটের নিয়মাবলী বা বিবরণ..."
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                দৃশ্যমানতা (Visibility)
              </span>
              <button
                type="button"
                onClick={() =>
                  setSelectedFormat({
                    ...selectedFormat,
                    visibility: !selectedFormat.visibility,
                  })
                }
                className={`px-3 py-1 rounded-lg text-xs font-bold ${
                  selectedFormat.visibility
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {selectedFormat.visibility ? 'দৃশ্যমান (ON)' : 'লুকানো (OFF)'}
              </button>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setSelectedFormat(null)}
                className="px-3.5 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSaving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </UniversalModal>
  );
};
