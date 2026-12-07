import React, { useEffect, useState } from 'react';
import { Info, Sparkles, X, Code2, Globe } from 'lucide-react';
import { EditableElement } from '../../cms/EditableElement';
import { AdaptiveModalPortal } from '../../common/AdaptiveModalPortal';
import { HasibLearnLogo } from '../../common/HasibLearnLogo';
import { settingsService, AppGlobalConfig } from '../../../services/settingsService';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
  appVersion: string;
}

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose, appVersion }) => {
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
      <div className="bg-white dark:bg-[#131C31] w-full max-w-md max-h-full rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#27354F] shadow-2xl overflow-hidden flex flex-col min-h-0 transition-colors animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-[#27354F] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
              <Info className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {globalConfig.appName === 'HasibLearn' ? 'Hasib Learn' : globalConfig.appName} সম্পর্কে
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">আধুনিক এডটেক লার্নিং প্ল্যাটফর্ম</p>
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
        <div className="p-5 space-y-4 text-xs text-slate-600 dark:text-slate-300 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
          {/* Logo & Tagline */}
          <div className="text-center py-2 space-y-1.5">
            <div className="flex justify-center pb-1">
              <HasibLearnLogo variant="icon" size="lg" animated glow />
            </div>
            <h4 className="text-base font-extrabold text-slate-900 dark:text-white font-english">
              {globalConfig.appName === 'HasibLearn' || globalConfig.appName === 'Hasib Learn' ? (
                <>
                  Hasib <span className="text-emerald-600 dark:text-emerald-400">Learn</span>
                </>
              ) : (
                globalConfig.appName
              )}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {globalConfig.appTaglineBn}
            </p>
            <span className="inline-block font-mono text-[11px] font-bold bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-full text-slate-700 dark:text-slate-300">
              v{globalConfig.appVersion || appVersion}
            </span>
          </div>

          <EditableElement
            elementKey="about_modal_vision_content"
            titleBn="অ্যাপ সম্পর্কিত তথ্য ও ভিশন"
            type="card"
            initialData={{
              elementKey: 'about_modal_vision_content',
              titleBn: globalConfig.aboutVisionTitleBn,
              descriptionBn: globalConfig.aboutVisionBn,
            }}
          >
            <div className="space-y-2 p-3 bg-slate-50 dark:bg-[#182238] rounded-xl border border-slate-200 dark:border-[#27354F]">
              <h5 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                {globalConfig.aboutVisionTitleBn}
              </h5>
              <p className="leading-relaxed">{globalConfig.aboutVisionBn}</p>
            </div>

            <div className="space-y-1 text-slate-500 dark:text-slate-400 text-[11px] mt-3">
              <p className="flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                ইন্টারফেস: আধুনিক রিঅ্যাক্ট, টাইপস্ক্রিপ্ট ও টেইলউইন্ড সিএসএস
              </p>
              <p className="flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-emerald-500" />
                ডাটাবেস: ফায়ারবেস ক্লাউড আর্কিটেকচার ও লোকাল পারসিস্টেন্স
              </p>
            </div>

            <div className="pt-2 text-center text-[11px] text-slate-400 dark:text-slate-500 border-t border-slate-100 dark:border-[#27354F] mt-3">
              {globalConfig.aboutFooterBn}
            </div>
          </EditableElement>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-[#27354F] bg-slate-50/50 dark:bg-[#182238]/50 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-[#0A5363] to-[#059669] hover:brightness-105 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
          >
            বন্ধ করুন
          </button>
        </div>
      </div>
    </AdaptiveModalPortal>
  );
};
