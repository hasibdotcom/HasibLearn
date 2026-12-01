import React, { useEffect, useState } from 'react';
import { AlertCircle, Bell, ExternalLink, Info, X } from 'lucide-react';
import { liveUpdateService, LiveAppNotice } from '../../services/liveUpdateService';

interface LiveNoticeBannerProps {
  onNavigate?: (screen: any) => void;
}

export const LiveNoticeBanner: React.FC<LiveNoticeBannerProps> = ({ onNavigate }) => {
  const [notices, setNotices] = useState<LiveAppNotice[]>(() => liveUpdateService.getActiveNotices());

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

  const handleDismiss = () => {
    liveUpdateService.dismissNotice(currentNotice.id);
  };

  const handleActionClick = () => {
    if (currentNotice.actionUrl) {
      if (currentNotice.actionUrl.startsWith('screen:')) {
        const targetScreen = currentNotice.actionUrl.replace('screen:', '');
        if (onNavigate) onNavigate(targetScreen);
      } else if (onNavigate) {
        onNavigate(currentNotice.actionUrl);
      }
    }
  };

  return (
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
        <div className="flex items-center gap-2 sm:gap-2.5 flex-1 min-w-0">
          <div className="shrink-0 p-1 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center">
            {isUrgent ? (
              <AlertCircle className="w-4 h-4 text-white animate-pulse" />
            ) : isInfo ? (
              <Info className="w-4 h-4 text-white" />
            ) : (
              <Bell className="w-4 h-4 text-white" />
            )}
          </div>
          <div className="flex-1 truncate">
            <span className="font-bold mr-1.5">{currentNotice.titleBn}:</span>
            <span className="text-white/95 text-[11px] sm:text-xs">{currentNotice.messageBn}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {currentNotice.actionUrl && (
            currentNotice.actionUrl.startsWith('http') ? (
              <a
                href={currentNotice.actionUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded-md bg-white/25 hover:bg-white/35 active:bg-white/40 text-white font-medium text-[11px] sm:text-xs transition-colors cursor-pointer flex items-center gap-1"
              >
                <span>বিস্তারিত</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              <button
                onClick={handleActionClick}
                className="px-2.5 py-1 rounded-md bg-white/25 hover:bg-white/35 active:bg-white/40 text-white font-medium text-[11px] sm:text-xs transition-colors cursor-pointer flex items-center gap-1"
              >
                <span>বিস্তারিত</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            )
          )}

          <button
            onClick={handleDismiss}
            aria-label="নোটিশ বন্ধ করুন"
            className="p-1 rounded-md hover:bg-white/20 active:bg-white/30 text-white/90 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
