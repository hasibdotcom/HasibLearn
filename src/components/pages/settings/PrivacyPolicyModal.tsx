import React, { useEffect, useState } from 'react';
import { Shield, Lock, FileCheck, CheckCircle2, X } from 'lucide-react';
import { EditableElement } from '../../cms/EditableElement';
import { AdaptiveModalPortal } from '../../common/AdaptiveModalPortal';
import { settingsService, AppGlobalConfig } from '../../../services/settingsService';

interface PrivacyPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({ isOpen, onClose }) => {
  const [globalConfig, setGlobalConfig] = useState<AppGlobalConfig>(() =>
    settingsService.getAppGlobalConfigSync()
  );

  useEffect(() => {
    const unsub = settingsService.subscribeAppGlobalConfig(setGlobalConfig);
    return () => unsub();
  }, []);

  if (!isOpen) return null;

  return (
    <AdaptiveModalPortal
      isOpen={isOpen}
      onClose={onClose}
      baseZIndex={100}
      bottomSheetOnMobile
      backdropClassName="bg-slate-900/60 backdrop-blur-xs"
    >
      <div className="bg-white dark:bg-[#131C31] w-full max-w-lg rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-[#27354F] shadow-2xl overflow-hidden max-h-full sm:max-h-[90vh] flex flex-col min-h-0 transition-colors animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-[#27354F] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">গোপনীয়তা ও নিরাপত্তা নীতি</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {globalConfig.appName} প্ল্যাটফর্মে আপনার ডাটার সর্বোচ্চ সুরক্ষা
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y space-y-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <EditableElement
            elementKey="privacy_policy_modal_content"
            titleBn="প্রাইভেসি পলিসি ও নিরাপত্তা নীতি বিবরণী"
            type="card"
            initialData={{
              elementKey: 'privacy_policy_modal_content',
              titleBn: 'গোপনীয়তা ও নিরাপত্তা নীতি',
              descriptionBn: globalConfig.privacyBadgeBn,
            }}
          >
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-900/50 flex items-start gap-2 text-emerald-800 dark:text-emerald-300 mb-3">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{globalConfig.privacyBadgeBn}</span>
            </div>

            {globalConfig.privacySummaryBn && (
              <div className="p-3 bg-slate-50 dark:bg-[#182238] rounded-xl border border-slate-200 dark:border-[#27354F] text-slate-700 dark:text-slate-200 mb-4">
                {globalConfig.privacySummaryBn}
              </div>
            )}

            <div className="space-y-1.5 mb-4">
              <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-blue-500" />
                ১. পাসওয়ার্ড ও ক্রেডেনশিয়াল নিরাপত্তা
              </h4>
              <p>
                আপনার অ্যাকাউন্ট পাসওয়ার্ড এবং সংবেদনশীল ক্রেডেনশিয়াল ফায়ারবেস অথেনটিকেশন ও ক্রিপ্টোগ্রাফিক হ্যাশিং স্ট্যান্ডার্ডে সংরক্ষিত থাকে। {globalConfig.appName} কোনো অবস্থাতেই প্লেইনটেক্সট আকারে পাসওয়ার্ড ব্রাউজার স্টোরেজ বা পাবলিক লগে সংরক্ষণ করে না।
              </p>
            </div>

            <div className="space-y-1.5 mb-4">
              <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <FileCheck className="w-3.5 h-3.5 text-purple-500" />
                ২. স্থায়ী রোল নম্বর ও অ্যাকাডেমিক প্রোফাইল
              </h4>
              <p>
                রেজিস্ট্রেশনের সময় প্রাপ্ত স্থায়ী রোল নম্বর (Permanent Roll) আপনার জাতীয় বা কেন্দ্রীয় পরীক্ষার ফলাফল, মডেল টেস্ট র‍্যাংকিং ও সার্টিফিকেট ভেরিফিকেশনের জন্য সংরক্ষিত থাকে। এই নম্বর অন্য কারো সাথে বদলযোগ্য নয়।
              </p>
            </div>

            <div className="space-y-1.5 mb-4">
              <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-amber-500" />
                ৩. ক্যাশ ও লোকাল স্টোরেজ নিয়ন্ত্রণ
              </h4>
              <p>
                ইন্টারনেট ডাটা বাঁচাতে অ্যাপে কিছু মেটিরিয়াল ক্যাশ মেমোরিতে সাময়িকভাবে জমা থাকে। সেটিংসের স্টোরেজ মেনু থেকে যেকোনো সময় ক্যাশ মেমোরি সাফ করতে পারেন; এটি আপনার মূল অ্যাকাউন্ট ও বুকমার্ক অক্ষত রাখবে।
              </p>
            </div>

            <div className="space-y-1.5">
              <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-500" />
                ৪. ওটিপি ও দ্বি-স্তর নিরাপত্তা
              </h4>
              <p>
                পাসওয়ার্ড রিসেট বা মোবাইল ভেরিফিকেশনের সময় প্রেরিত ওটিপি কোড ৫ মিনিট পর্যন্ত কার্যকর থাকে। কারো সাথে আপনার ওটিপি শেয়ার করবেন না।
              </p>
            </div>
          </EditableElement>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-[#27354F] bg-slate-50/50 dark:bg-[#182238]/50 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
          >
            বুঝেছি
          </button>
        </div>
      </div>
    </AdaptiveModalPortal>
  );
};
