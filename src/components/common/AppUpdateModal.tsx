import React, { useEffect, useState } from 'react';
import { Download, RefreshCw, ShieldAlert, Sparkles, X, CheckCircle2 } from 'lucide-react';
import { liveUpdateService, AppVersionConfig } from '../../services/liveUpdateService';
import { AdaptiveModalPortal } from './AdaptiveModalPortal';

export const AppUpdateModal: React.FC = () => {
  const [versionConfig, setVersionConfig] = useState<AppVersionConfig>(() => liveUpdateService.getVersionConfig());
  const [isDismissed, setIsDismissed] = useState<boolean>(false);

  useEffect(() => {
    const unsubscribe = liveUpdateService.subscribeToVersion((updated) => {
      setVersionConfig(updated);
    });
    return () => unsubscribe();
  }, []);

  const currentVersion = versionConfig.currentNativeVersion || '1.2.0';
  const latestVersion = versionConfig.latestNativeVersion || '1.2.0';

  // Compare versions
  const compareVersions = (a: string, b: string): number => {
    const pa = a.split('.').map(Number);
    const pb = b.split('.').map(Number);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const na = pa[i] || 0;
      const nb = pb[i] || 0;
      if (na > nb) return 1;
      if (na < nb) return -1;
    }
    return 0;
  };

  const hasNativeUpdate = compareVersions(latestVersion, currentVersion) > 0;
  const isForceUpdate = Boolean(versionConfig.forceUpdate && hasNativeUpdate);

  if (!hasNativeUpdate || (isDismissed && !isForceUpdate)) {
    return null;
  }

  const handleUpdateClick = () => {
    const targetUrl = versionConfig.updateUrl || 'https://play.google.com/store/apps/details?id=com.hasiblearn.app';
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <AdaptiveModalPortal
      isOpen
      onClose={() => {
        if (!isForceUpdate) setIsDismissed(true);
      }}
      baseZIndex={100}
      preventBackdropClose={isForceUpdate}
      backdropClassName="bg-black/75 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-md max-h-full overflow-y-auto overscroll-contain p-6 bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl text-white animate-fade-in">
        {/* Ambient background glow */}
        <div className={`absolute -top-20 -right-20 w-44 h-44 rounded-full blur-3xl opacity-30 ${isForceUpdate ? 'bg-rose-500' : 'bg-emerald-500'}`} />

        {!isForceUpdate && (
          <button
            onClick={() => setIsDismissed(true)}
            aria-label="বন্ধ করুন"
            className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        <div className="flex items-center gap-3 mb-4">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
              isForceUpdate ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
            }`}
          >
            {isForceUpdate ? <ShieldAlert className="w-6 h-6 animate-pulse" /> : <Sparkles className="w-6 h-6" />}
          </div>
          <div>
            <h3 className="text-lg font-bold">
              {isForceUpdate ? 'অ্যাপ আপডেট বাধ্যতামূলক' : 'নতুন অ্যাপ আপডেট উপলব্ধ'}
            </h3>
            <p className="text-xs text-slate-400">
              বর্তমান: <span className="font-mono text-slate-300">v{currentVersion}</span> • সর্বশেষ:{' '}
              <span className="font-mono text-emerald-400 font-bold">v{latestVersion}</span>
            </p>
          </div>
        </div>

        {/* OTA Content Sync Clarification Box */}
        <div className="p-3.5 mb-4 rounded-xl bg-slate-800/70 border border-slate-700/60 text-xs space-y-2">
          <div className="flex items-start gap-2 text-emerald-300 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>লাইভ কন্টেন্ট অটো-সিঙ্ক সক্রিয়: সমস্ত কোর্স, ক্লাস ও পরীক্ষার প্রশ্ন ইতিমধ্যে ওভার-দ্য-এয়ার আপডেট রয়েছে।</span>
          </div>
          <p className="text-slate-300 text-[11px] leading-relaxed">
            {versionConfig.releaseNotesBn ||
              'নতুন নেটিভ ফিচার ও উন্নত সিকিউরিটির জন্য গুগল প্লে স্টোর থেকে অ্যাপটি আপডেট করার পরামর্শ দেওয়া হচ্ছে।'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-2.5 mt-5">
          <button
            onClick={handleUpdateClick}
            className={`w-full py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg ${
              isForceUpdate
                ? 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white shadow-rose-900/30'
                : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-900/30'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>গুগল প্লে থেকে আপডেট করুন</span>
          </button>

          {!isForceUpdate && (
            <button
              onClick={() => setIsDismissed(true)}
              className="w-full sm:w-auto py-3 px-4 rounded-xl font-medium text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              পরে করুন
            </button>
          )}
        </div>
      </div>
    </AdaptiveModalPortal>
  );
};
