import React, { useState, useEffect } from 'react';
import {
  Save,
  Trash2,
  Eye,
  EyeOff,
  Copy,
  RotateCcw,
  AlertTriangle,
} from 'lucide-react';
import { useAdminEdit } from '../../context/AdminEditContext';
import { CmsElementConfig, CmsContentType } from '../../types/cms';
import { cmsService } from '../../services/cmsService';
import { UniversalModal } from '../common/UniversalModal';
import { AutoPositionSelect } from '../common/AutoPositionSelect';
import { SAFE_CMS_ICON_NAMES, DynamicCmsIcon } from './DynamicCmsIcon';

export const UniversalAdminEditorModal: React.FC = () => {
  const {
    activeEditingElement,
    closeEditor,
    currentPageContext,
    openDeleteModal,
    triggerRefresh,
  } = useAdminEdit();

  const [formData, setFormData] = useState<Partial<CmsElementConfig>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (activeEditingElement) {
      setFormData({
        ...activeEditingElement,
        visibility: activeEditingElement.visibility ?? true,
        order: activeEditingElement.order ?? 1,
      });
      setErrorMsg(null);
    }
  }, [activeEditingElement]);

  if (!activeEditingElement) return null;

  const validateUrl = (url?: string): boolean => {
    if (!url || !url.trim()) return true;
    const clean = url.trim().toLowerCase();
    if (clean.startsWith('javascript:') || clean.startsWith('data:') || clean.startsWith('vbscript:')) {
      return false;
    }
    return clean.startsWith('http://') || clean.startsWith('https://') || clean.startsWith('/');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.titleBn?.trim()) {
      setErrorMsg('শিরোনাম (বাংলা) প্রদান করা বাধ্যতামূলক।');
      return;
    }

    if (formData.actionUrl && !validateUrl(formData.actionUrl)) {
      setErrorMsg('অনিরাপদ বা অবৈধ লিঙ্ক (URL)। লিঙ্কটি https://, http:// অথবা / দিয়ে শুরু হতে হবে।');
      return;
    }

    setIsSaving(true);
    setErrorMsg(null);

    const fullConfig: CmsElementConfig = {
      id: formData.id || `elem_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      pageKey: formData.pageKey || currentPageContext.pageKey,
      elementKey: formData.elementKey || `custom_${Date.now()}`,
      type: formData.type || 'structure',
      titleBn: formData.titleBn.trim(),
      titleEn: formData.titleEn?.trim(),
      subtitleBn: formData.subtitleBn?.trim(),
      descriptionBn: formData.descriptionBn?.trim(),
      icon: formData.icon,
      badgeText: formData.badgeText?.trim(),
      badgeVariant: formData.badgeVariant || 'primary',
      actionScreen: formData.actionScreen,
      actionUrl: formData.actionUrl?.trim(),
      visibility: formData.visibility ?? true,
      order: Number(formData.order) || 1,
      metadata: formData.metadata || {},
      status: formData.status || 'published',
      updatedAt: new Date().toISOString(),
    };

    const success = await cmsService.saveElement(fullConfig, currentPageContext);
    setIsSaving(false);

    if (success) {
      triggerRefresh();
      closeEditor();
    } else {
      setErrorMsg('সংরক্ষণ করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
    }
  };

  const handleDuplicate = async () => {
    if (!formData.titleBn) return;
    setIsSaving(true);
    const dup = await cmsService.duplicateElement(formData as CmsElementConfig, currentPageContext);
    setIsSaving(false);
    if (dup) {
      triggerRefresh();
      closeEditor();
    } else {
      setErrorMsg('ডুপ্লিকেট করতে ব্যর্থ হয়েছে।');
    }
  };

  const handleRestoreDefault = async () => {
    if (!formData.id) return;
    setIsSaving(true);
    const ok = await cmsService.restoreElementDefault(formData.id, currentPageContext.pageKey);
    setIsSaving(false);
    if (ok) {
      triggerRefresh();
      closeEditor();
    } else {
      setErrorMsg('ডিফল্ট রিস্টোর করতে ব্যর্থ হয়েছে।');
    }
  };

  return (
    <UniversalModal
      isOpen={Boolean(activeEditingElement)}
      onClose={closeEditor}
      title="উপাদান এডিটর (Universal CMS)"
      subtitle={`পেজ: ${currentPageContext.pageTitleBn}`}
      maxWidth="xl"
    >
      <form onSubmit={handleSave} className="space-y-4 text-[#1F2937] dark:text-slate-100">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Title (Bengali) */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            শিরোনাম (বাংলা) *
          </label>
          <input
            type="text"
            required
            value={formData.titleBn || ''}
            onChange={(e) => setFormData({ ...formData, titleBn: e.target.value })}
            placeholder="যেমন: বিসিএস প্রিলিমিনারি"
            className="w-full px-3.5 py-2.5 text-sm bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 focus:bg-white dark:focus:bg-[#131C31] focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-hidden transition-all"
          />
        </div>

        {/* Title (English) */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            শিরোনাম (ইংরেজি - ঐচ্ছিক)
          </label>
          <input
            type="text"
            value={formData.titleEn || ''}
            onChange={(e) => setFormData({ ...formData, titleEn: e.target.value })}
            placeholder="e.g. BCS Preliminary"
            className="w-full px-3.5 py-2.5 text-sm bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 focus:bg-white dark:focus:bg-[#131C31] focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-hidden transition-all"
          />
        </div>

        {/* Subtitle / Description */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            সাবটাইটেল / সংক্ষিপ্ত বিবরণ
          </label>
          <input
            type="text"
            value={formData.subtitleBn || ''}
            onChange={(e) => setFormData({ ...formData, subtitleBn: e.target.value })}
            placeholder="যেমন: বিগত প্রশ্ন ও প্রস্তুতি"
            className="w-full px-3.5 py-2.5 text-sm bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 focus:bg-white dark:focus:bg-[#131C31] focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-hidden transition-all"
          />
        </div>

        {/* Detailed Description */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            বিস্তারিত তথ্য (ঐচ্ছিক)
          </label>
          <textarea
            rows={2}
            value={formData.descriptionBn || ''}
            onChange={(e) => setFormData({ ...formData, descriptionBn: e.target.value })}
            placeholder="বিস্তারিত নির্দেশনা বা বিবরণ..."
            className="w-full px-3.5 py-2.5 text-sm bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 focus:bg-white dark:focus:bg-[#131C31] focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-hidden transition-all"
          />
        </div>

        {/* Content Type & Icon Selection */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              কন্টেন্ট টাইপ
            </label>
            <AutoPositionSelect
              value={formData.type || 'structure'}
              onChange={(val) => setFormData({ ...formData, type: val as CmsContentType })}
              options={[
                { value: 'structure', label: 'Structure (কার্ড / সেকশন)' },
                { value: 'text', label: 'Text (শিরোনাম / বিবরণ)' },
                { value: 'exam_content', label: 'Exam Content (পরীক্ষা / সাল)' },
                { value: 'document', label: 'Document (নোট / PDF)' },
                { value: 'ui_config', label: 'UI Config (বাটন / ব্যানার)' },
                { value: 'format', label: 'Format (ডায়নামিক ফরম্যাট)' },
              ]}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 focus:bg-white dark:focus:bg-[#131C31] focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-hidden transition-all"
              ariaLabel="কন্টেন্ট টাইপ"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center justify-between">
              <span>আইকন নির্বাচন</span>
              <span className="flex items-center gap-1 text-[11px] text-blue-600 font-semibold">
                প্রিভিউ: <DynamicCmsIcon iconName={formData.icon} className="w-3.5 h-3.5 inline" />
              </span>
            </label>
            <AutoPositionSelect
              value={formData.icon || 'BookOpen'}
              onChange={(val) => setFormData({ ...formData, icon: val })}
              options={[
                { value: 'none', label: 'আইকন ছাড়া (No Icon)' },
                ...SAFE_CMS_ICON_NAMES.map((iconName) => ({ value: iconName, label: iconName })),
              ]}
              searchable
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 focus:bg-white dark:focus:bg-[#131C31] focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-hidden transition-all"
              ariaLabel="আইকন নির্বাচন"
            />
          </div>
        </div>

        {/* Icon Size & Icon Color Styling (Global Icon Editor) */}
        <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50/80 dark:bg-slate-800/80 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
              আইকন সাইজ (Icon Size)
            </label>
            <AutoPositionSelect
              value={formData.metadata?.iconSize || 'md'}
              onChange={(val) =>
                setFormData({
                  ...formData,
                  metadata: { ...formData.metadata, iconSize: val },
                })
              }
              options={[
                { value: 'sm', label: 'ছোট (Small - 16px)' },
                { value: 'md', label: 'সাধারণ (Normal - 20px)' },
                { value: 'lg', label: 'বড় (Large - 24px)' },
                { value: 'xl', label: 'অতিরিক্ত বড় (Extra Large - 32px)' },
              ]}
              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              ariaLabel="আইকন সাইজ"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
              আইকন কালার (Icon Color)
            </label>
            <AutoPositionSelect
              value={formData.metadata?.iconColor || 'default'}
              onChange={(val) =>
                setFormData({
                  ...formData,
                  metadata: { ...formData.metadata, iconColor: val },
                })
              }
              options={[
                { value: 'default', label: 'ডিফল্ট (Theme Primary)' },
                { value: 'blue', label: 'নীল (Blue)' },
                { value: 'emerald', label: 'সবুজ (Emerald)' },
                { value: 'amber', label: 'হলুদ / অ্যাম্বার (Amber)' },
                { value: 'rose', label: 'গোলাপী / লাল (Rose)' },
                { value: 'purple', label: 'বেগুনী (Purple)' },
                { value: 'cyan', label: 'আকাশি (Cyan)' },
              ]}
              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              ariaLabel="আইকন কালার"
            />
          </div>
        </div>

        {/* Component Color Customization (Background & Text) */}
        <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50/80 dark:bg-slate-800/80 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
              কাস্টম ব্যাকগ্রাউন্ড (ঐচ্ছিক)
            </label>
            <input
              type="text"
              value={formData.metadata?.customBg || ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  metadata: { ...formData.metadata, customBg: e.target.value },
                })
              }
              placeholder="e.g. #F0F9FF বা bg-blue-50"
              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
              কাস্টম টেক্সট কালার (ঐচ্ছিক)
            </label>
            <input
              type="text"
              value={formData.metadata?.customTextColor || ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  metadata: { ...formData.metadata, customTextColor: e.target.value },
                })
              }
              placeholder="e.g. #0F172A বা text-blue-900"
              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
              ফন্ট সাইজ (Font Size)
            </label>
            <AutoPositionSelect
              value={formData.metadata?.customFontSize || 'default'}
              onChange={(val) =>
                setFormData({
                  ...formData,
                  metadata: {
                    ...formData.metadata,
                    customFontSize: val === 'default' ? undefined : val,
                  },
                })
              }
              options={[
                { value: 'default', label: 'ডিফল্ট' },
                { value: 'xs', label: 'ছোট (12px)' },
                { value: 'sm', label: 'মাঝারি-ছোট (13.5px)' },
                { value: 'md', label: 'সাধারণ (15px)' },
                { value: 'lg', label: 'বড় (17px)' },
              ]}
              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              ariaLabel="ফন্ট সাইজ"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
              ফরমেট সাইজ (Format Size)
            </label>
            <AutoPositionSelect
              value={formData.metadata?.formatSize || 'normal'}
              onChange={(val) =>
                setFormData({
                  ...formData,
                  metadata: { ...formData.metadata, formatSize: val },
                })
              }
              options={[
                { value: 'compact', label: 'ছোট (Compact)' },
                { value: 'normal', label: 'সাধারণ (Normal)' },
                { value: 'large', label: 'বড় (Large)' },
              ]}
              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              ariaLabel="ফরমেট সাইজ"
            />
          </div>
        </div>

        {/* Badge & Order */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              ব্যাজ টেক্সট (ঐচ্ছিক)
            </label>
            <input
              type="text"
              value={formData.badgeText || ''}
              onChange={(e) => setFormData({ ...formData, badgeText: e.target.value })}
              placeholder="e.g. নতুন / জনপ্রিয়"
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 focus:bg-white dark:focus:bg-[#131C31] focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-hidden transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              ডিসপ্লে ক্রম (Order)
            </label>
            <input
              type="number"
              value={formData.order || 1}
              onChange={(e) => setFormData({ ...formData, order: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 focus:bg-white dark:focus:bg-[#131C31] focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-hidden transition-all"
            />
          </div>
        </div>

        {/* Action Link / Route (Safe protocol validated) */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            ক্লিক অ্যাকশন লিঙ্ক / রুট (ঐচ্ছিক)
          </label>
          <input
            type="text"
            value={formData.actionUrl || ''}
            onChange={(e) => setFormData({ ...formData, actionUrl: e.target.value })}
            placeholder="e.g. /notes অথবা https://example.com"
            className="w-full px-3.5 py-2.5 text-sm bg-slate-50/90 dark:bg-[#0D1426] border border-slate-200/90 dark:border-[#27354F] rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 focus:bg-white dark:focus:bg-[#131C31] focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-hidden transition-all"
          />
          <p className="text-[10px] text-slate-400 mt-0.5">
            নিরাপত্তার স্বার্থে শুধুমাত্র https://, http:// অথবা / রুট অনুমোদিত।
          </p>
        </div>

        {/* Visibility Toggle */}
        <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
          <div>
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
              শিক্ষার্থীদের জন্য দৃশ্যমানতা
            </span>
            <span className="text-[11px] text-slate-500">
              {formData.visibility ? 'দৃশ্যমান (Visible)' : 'লুকানো (Hidden from students)'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setFormData({ ...formData, visibility: !formData.visibility })}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              formData.visibility
                ? 'bg-emerald-100 text-emerald-700 border border-emerald-300'
                : 'bg-slate-200 text-slate-700 border border-slate-300'
            }`}
          >
            {formData.visibility ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{formData.visibility ? 'অন (ON)' : 'অফ (OFF)'}</span>
          </button>
        </div>

        {/* Actions Footer */}
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2">
            {formData.id && (
              <button
                type="button"
                onClick={() => {
                  closeEditor();
                  openDeleteModal(formData as CmsElementConfig);
                }}
                className="px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                title="মুছে ফেলুন"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">মুছুন</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDuplicate}
              className="px-2.5 py-1.5 text-slate-700 hover:bg-slate-100 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
              title="ডুপ্লিকেট করুন"
            >
              <Copy className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">কপি</span>
            </button>

            {formData.id && (
              <button
                type="button"
                onClick={handleRestoreDefault}
                className="px-2.5 py-1.5 text-amber-700 hover:bg-amber-50 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                title="ডিফল্ট রিস্টোর"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">ডিফল্ট</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={closeEditor}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/20 flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}</span>
            </button>
          </div>
        </div>
      </form>
    </UniversalModal>
  );
};
