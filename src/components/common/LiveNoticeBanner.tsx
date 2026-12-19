import React, { useEffect, useState } from 'react';
import { AlertCircle, Bell, ExternalLink, Info, X } from 'lucide-react';
import { liveUpdateService, LiveAppNotice } from '../../services/liveUpdateService';
import { UniversalModal } from './UniversalModal';

interface LiveNoticeBannerProps {
  onNavigate?: (screen: any) => void;
}

export const LiveNoticeBanner: React.FC<LiveNoticeBannerProps> = ({ onNavigate }) => {
  const [notices, setNotices] = useState<LiveAppNotice[]>(() => liveUpdateService.getActiveNotices());
  const [expandedNotice, setExpandedNotice] = useState<LiveAppNotice | null>(null);

  useEffect(() => {
    const unsubscribe = liveUpdateService.subscribeToNotices((updated) => {
      setNotices(updated);
    });
    return () => unsubscribe();
  }, []);

  if (!notices || notices.length === 0) return null;

  // Show top priority notice first
  const currentNotice = notices[0];
  const isUrgent = currentNotice.priority === 'urgent';
  const isInfo = currentNotice.priority === 'info';

  const handleDismiss = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setExpandedNotice(null);
    liveUpdateService.dismissNotice(currentNotice.id);
  };

  const handleActionClick = (notice: LiveAppNotice, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const rawUrl = String(notice.actionUrl || '').trim();
    if (!rawUrl) return;
    if (/^https?:\/\//i.test(rawUrl)) {
      window.open(rawUrl, '_blank', 'noopener,noreferrer');
    } else if (rawUrl.startsWith('screen:')) {
      const targetScreen = rawUrl.replace(/^screen:/i, '').trim();
      setExpandedNotice(null);
      if (targetScreen && onNavigate) onNavigate(targetScreen);
    } else if (onNavigate) {
      setExpandedNotice(null);
      onNavigate(rawUrl);
    }
  };

  return (
    <>
      <div
        className={`relative z-40 transition-all duration-300 ${
          isUrgent
            ? 'bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 text-white shadow-md border-b border-rose-500/30'
            : isInfo
            ? 'bg-gradient-to-r from-sky-600 via-indigo-600 to-sky-700 text-white shadow-sm border-b border-sky-400/30'
            : 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white shadow-sm border-b border-emerald-500/30'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between gap-2 sm:gap-3 text-xs sm:text-sm">
          <button
            type="button"
            onClick={() => setExpandedNotice(currentNotice)}
            className="flex items-center gap-2 sm:gap-2.5 flex-1 min-w-0 text-left cursor-pointer group"
            title="সম্পূর্ণ নোটিশ পড়তে ট্যাপ করুন"
          >
            <div className="shrink-0 p-1 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center">
              {isUrgent ? (
                <AlertCircle className="w-4 h-4 text-white" />
              ) : isInfo ? (
                <Info className="w-4 h-4 text-white" />
              ) : (
                <Bell className="w-4 h-4 text-white" />
              )}
            </div>
            <div className="flex-1 min-w-0 truncate group-hover:underline">
              <span className="font-bold mr-1.5">{currentNotice.titleBn}:</span>
              <span className="text-white/95 text-[11px] sm:text-xs">{currentNotice.messageBn}</span>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setExpandedNotice(currentNotice)}
              className="px-2.5 py-1 rounded-md bg-white/25 hover:bg-white/35 active:bg-white/40 text-white font-semibold text-[11px] sm:text-xs transition-colors cursor-pointer flex items-center gap-1"
            >
              <span>পুরো দেখুন</span>
              {currentNotice.actionUrl && <ExternalLink className="w-3 h-3" />}
            </button>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="নোটিশ বন্ধ করুন"
              className="p-1.5 rounded-md hover:bg-white/20 active:bg-white/30 text-white/90 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>
      </div>

      {expandedNotice && (
        <UniversalModal
          isOpen={Boolean(expandedNotice)}
          onClose={() => setExpandedNotice(null)}
          title={expandedNotice.titleBn}
          badge={
            expandedNotice.priority === 'urgent'
              ? 'জরুরি ঘোষণা'
              : expandedNotice.priority === 'info'
              ? 'তথ্য ও আপডেট'
              : 'লাইভ নোটিশ'
          }
          themeColor={
            expandedNotice.priority === 'urgent'
              ? 'rose'
              : expandedNotice.priority === 'info'
              ? 'blue'
              : 'emerald'
          }
          maxWidth="md"
          icon={
            expandedNotice.priority === 'urgent' ? (
              <AlertCircle className="w-5 h-5" />
            ) : expandedNotice.priority === 'info' ? (
              <Info className="w-5 h-5" />
            ) : (
              <Bell className="w-5 h-5" />
            )
          }
          footer={
            <div className="flex items-center justify-end gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setExpandedNotice(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                বন্ধ করুন
              </button>
              {expandedNotice.actionUrl && (
                <button
                  type="button"
                  onClick={() => handleActionClick(expandedNotice)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>সংশ্লিষ্ট পেজে যান</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          }
        >
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/75 border border-slate-200 dark:border-slate-700 select-text">
            <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-line break-words">
              {expandedNotice.messageBn}
            </p>
          </div>
        </UniversalModal>
      )}
    </>
  );
};
