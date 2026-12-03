import React, { useState } from 'react';
import { RotateCcw, AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { settingsService } from '../../../services/settingsService';
import { Button } from '../../common/Button';
import { EditableElement } from '../../cms/EditableElement';
import { AdaptiveModalPortal } from '../../common/AdaptiveModalPortal';

interface ResetSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onResetComplete?: () => void;
}

export const ResetSettingsModal: React.FC<ResetSettingsModalProps> = ({
  isOpen,
  onClose,
  onResetComplete,
}) => {
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleReset = () => {
    settingsService.resetPreferences();
    setSuccess(true);
    setTimeout(() => {
      setSuccess(false);
      if (onResetComplete) onResetComplete();
      onClose();
    }, 1000);
  };

  return (
    <AdaptiveModalPortal isOpen={isOpen} onClose={onClose} baseZIndex={100} bottomSheetOnMobile backdropClassName="bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-[#131C31] w-full max-w-md max-h-full rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-[#27354F] shadow-2xl overflow-hidden flex flex-col min-h-0 transition-colors animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-[#27354F] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                ডিফল্ট সেটিংসে রিসেট
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ইন্টারফেস ও ডিসপ্লে পছন্দসমূহ রিসেট করুন
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 text-xs flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
          {success ? (
            <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-800 dark:text-emerald-200 flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span className="font-semibold">সকল সেটিংস সফলভাবে ডিফল্ট অবস্থায় ফিরিয়ে নেওয়া হয়েছে!</span>
            </div>
          ) : (
            <>
              <EditableElement
                elementKey="reset_settings_modal_guidance"
                titleBn="রিসেট সেটিংস সতর্কতা ও বিবরণ"
                type="card"
              >
                <div className="p-3.5 bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl flex items-start gap-3 mb-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="font-bold text-amber-900 dark:text-amber-200">
                      আপনি কি সব সেটিংস রিসেট করতে চান?
                    </h4>
                    <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80 leading-relaxed">
                      এটি আপনার ডার্ক মোড, লেখার সাইজ, ভাষা ও নোটিফিকেশন অপশনগুলোকে মূল ডিফল্ট মানে রিসেট করবে।
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#182238] border border-slate-200 dark:border-[#27354F] space-y-1.5 text-slate-600 dark:text-slate-300">
                  <span className="font-bold text-slate-800 dark:text-slate-200 block">নিরাপদ থাকার নিশ্চয়তা:</span>
                  <ul className="list-disc list-inside space-y-1 text-[11px]">
                    <li>আপনার স্থায়ী রোল নম্বর ও অ্যাকাউন্ট অপরিবর্তিত থাকবে</li>
                    <li>পরীক্ষার ফলাফল, মেরিট লিস্ট ও বুকমার্ক নিরাপদ থাকবে</li>
                    <li>ডাউনলোডকৃত ফাইল ও নোট সংরক্ষিত থাকবে</li>
                  </ul>
                </div>
              </EditableElement>
            </>
          )}
        </div>

        {/* Footer */}
        {!success && (
          <div className="p-4 bg-slate-50 dark:bg-[#182238] border-t border-slate-100 dark:border-[#27354F] flex gap-2 justify-end shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              className="text-xs"
            >
              বাতিল
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleReset}
              className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-4"
            >
              রিসেট নিশ্চিত করুন
            </Button>
          </div>
        )}
      </div>
    </AdaptiveModalPortal>
  );
};
