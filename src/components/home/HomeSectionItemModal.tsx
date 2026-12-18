import React, { useState, useEffect } from 'react';
import { X, Save, Eye, EyeOff, Sparkles, Loader2 } from 'lucide-react';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { DynamicCmsIcon } from '../cms/DynamicCmsIcon';
import { cmsService } from '../../services/cmsService';
import { CmsElementConfig } from '../../types/cms';

export interface HomeSectionCardTarget {
  sectionPageKey: string;
  sectionTitleBn: string;
  item?: {
    id: string;
    titleBn: string;
    subtitleBn?: string;
    iconName?: string;
    badgeText?: string;
    isHidden?: boolean;
    order?: number;
  } | null;
}

interface HomeSectionItemModalProps {
  target: HomeSectionCardTarget | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

const QUICK_ICONS = [
  'Briefcase',
  'BookOpen',
  'Bookmark',
  'Sparkles',
  'Users',
  'GraduationCap',
  'Award',
  'FileText',
  'Layers',
  'Lightbulb',
  'Target',
  'Compass',
  'Calculator',
  'Globe',
  'Scale',
  'Building2',
  'ShieldCheck',
  'HelpCircle',
  'Flame',
  'CreditCard',
];

export const HomeSectionItemModal: React.FC<HomeSectionItemModalProps> = ({
  target,
  onClose,
  onSaved,
}) => {
  const [titleBn, setTitleBn] = useState('');
  const [subtitleBn, setSubtitleBn] = useState('');
  const [badgeText, setBadgeText] = useState('');
  const [iconName, setIconName] = useState('Sparkles');
  const [visibility, setVisibility] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!target) return;
    if (target.item) {
      setTitleBn(target.item.titleBn || '');
      setSubtitleBn(target.item.subtitleBn || '');
      setBadgeText(target.item.badgeText || '');
      setIconName(target.item.iconName || 'Sparkles');
      setVisibility(!target.item.isHidden);
    } else {
      setTitleBn('');
      setSubtitleBn('');
      setBadgeText('');
      setIconName(
        target.sectionPageKey === 'home_job_solution'
          ? 'Briefcase'
          : target.sectionPageKey === 'home_subject_prep'
          ? 'BookOpen'
          : target.sectionPageKey === 'home_chapter_prep'
          ? 'Bookmark'
          : target.sectionPageKey === 'home_study_room'
          ? 'Users'
          : 'Sparkles'
      );
      setVisibility(true);
    }
    setErrorMsg(null);
  }, [target]);

  if (!target) return null;

  const isEditing = Boolean(target.item);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = titleBn.trim();
    if (!cleanTitle) {
      setErrorMsg('কার্ডের শিরোনাম লিখুন।');
      return;
    }

    setIsSaving(true);
    setErrorMsg(null);
    try {
      const generatedId = isEditing
        ? target.item!.id
        : `${target.sectionPageKey.replace('home_', '')}_${Date.now()}`;

      const element: CmsElementConfig = {
        id: generatedId,
        pageKey: target.sectionPageKey,
        elementKey: generatedId,
        type: 'structure',
        titleBn: cleanTitle,
        subtitleBn: subtitleBn.trim(),
        badgeText: badgeText.trim() || undefined,
        icon: iconName.trim() || 'Sparkles',
        visibility,
        order: target.item?.order ?? 99,
      };

      const ok = await cmsService.saveElement(element, {
        pageKey: target.sectionPageKey,
        pageTitleBn: target.sectionTitleBn,
        pageType: 'home',
      });

      if (!ok) {
        setErrorMsg('সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।');
        return;
      }

      onSaved(isEditing ? `"${cleanTitle}" আপডেট হয়েছে।` : `"${cleanTitle}" যুক্ত হয়েছে।`);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'সংরক্ষণে ত্রুটি হয়েছে।');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AdaptiveModalPortal
      isOpen={Boolean(target)}
      onClose={onClose}
      baseZIndex={105}
      backdropClassName="bg-slate-950/75 backdrop-blur-sm"
      containerClassName="p-3 sm:p-4"
    >
      <div className="bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#27354F] rounded-3xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col max-h-full">
        <div className="px-4 py-3.5 bg-gradient-to-r from-[#0A5363] via-[#059669] to-[#0D9488] text-white flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-bold text-emerald-100 truncate">
              {target.sectionTitleBn}
            </p>
            <h3 className="text-sm sm:text-base font-extrabold leading-tight truncate">
              {isEditing ? 'আইটেম এডিট করুন' : 'নতুন আইটেম যোগ করুন'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            aria-label="বন্ধ করুন"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3.5 overflow-y-auto overscroll-contain text-xs">
          {errorMsg && (
            <div className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 font-bold">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
              শিরোনাম (বাংলা) *
            </label>
            <input
              type="text"
              required
              value={titleBn}
              onChange={(e) => setTitleBn(e.target.value)}
              placeholder="যেমন: নতুন বিষয় বা বিভাগ"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-[#27354F] text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
              সাবটাইটেল / সংক্ষিপ্ত বিবরণ
            </label>
            <input
              type="text"
              value={subtitleBn}
              onChange={(e) => setSubtitleBn(e.target.value)}
              placeholder="যেমন: নতুন আপডেট ও অনুশীলন"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-[#27354F] text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
              ব্যাজ টেক্সট (ঐচ্ছিক)
            </label>
            <input
              type="text"
              value={badgeText}
              onChange={(e) => setBadgeText(e.target.value)}
              placeholder="যেমন: নতুন / জনপ্রিয়"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-[#27354F] text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-bold text-slate-700 dark:text-slate-200">
                আইকন নির্বাচন
              </label>
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                <DynamicCmsIcon iconName={iconName} defaultIcon={Sparkles} className="w-3.5 h-3.5" />
                {iconName}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {QUICK_ICONS.map((ic) => {
                const active = iconName === ic;
                return (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setIconName(ic)}
                    title={ic}
                    className={`h-9 rounded-xl border flex items-center justify-center cursor-pointer transition-all ${
                      active
                        ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                        : 'bg-slate-50 dark:bg-[#0B1220] border-slate-200 dark:border-[#27354F] text-slate-600 dark:text-slate-300 hover:border-emerald-400'
                    }`}
                  >
                    <DynamicCmsIcon iconName={ic} defaultIcon={Sparkles} className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setVisibility((v) => !v)}
            className={`w-full px-3 py-2.5 rounded-xl border flex items-center justify-between font-bold cursor-pointer transition-colors ${
              visibility
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300'
                : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              {visibility ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              {visibility ? 'শিক্ষার্থীদের জন্য দৃশ্যমান' : 'শিক্ষার্থীদের কাছ থেকে লুকানো'}
            </span>
            <span className="text-[10px] underline">{visibility ? 'লুকান' : 'দেখান'}</span>
          </button>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-[#27354F]">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold cursor-pointer transition-colors"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[38px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-60 transition-colors"
            >
              {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{isSaving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}</span>
            </button>
          </div>
        </form>
      </div>
    </AdaptiveModalPortal>
  );
};
