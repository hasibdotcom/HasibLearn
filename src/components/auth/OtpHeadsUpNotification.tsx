import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, ChevronUp, ExternalLink, X } from 'lucide-react';
import { HasibLearnLogo } from '../common/HasibLearnLogo';
import {
  getSafeInboxHref,
  OtpHeadsUpNotificationItem,
  otpHeadsUpService,
} from '../../services/otpHeadsUpService';

const AUTO_DISMISS_MS = 45000;

interface NotificationCardProps {
  item: OtpHeadsUpNotificationItem;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onDismiss: () => void;
}

const PhoneNotificationOtpCard: React.FC<NotificationCardProps> = ({
  item,
  isExpanded,
  onToggleExpand,
  onDismiss,
}) => {
  const isEmail = item.channel === 'email';
  const inboxHref = getSafeInboxHref(item.channel, item.recipientEmail);
  const actionLabel = isEmail ? 'Open Inbox' : 'Open Messages';

  const handleOpenInbox = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (typeof window === 'undefined') return;
    const bridge = (window as unknown as {
      HasibSystemBar?: {
        openEmailApp?: () => void;
        openSmsApp?: () => void;
      };
    }).HasibSystemBar;

    if (isEmail && typeof bridge?.openEmailApp === 'function') {
      e.preventDefault();
      bridge.openEmailApp();
      onDismiss();
      return;
    }
    if (!isEmail && typeof bridge?.openSmsApp === 'function') {
      e.preventDefault();
      bridge.openSmsApp();
      onDismiss();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -36, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -28, scale: 0.96 }}
      transition={{ type: 'tween', duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      drag="y"
      dragConstraints={{ top: -90, bottom: 0 }}
      dragElastic={{ top: 0.35, bottom: 0.05 }}
      onDragEnd={(_, info) => {
        if (info.offset.y < -26 || info.velocity.y < -200) {
          onDismiss();
        }
      }}
      role="status"
      aria-live="polite"
      className="pointer-events-auto w-full rounded-[22px] bg-white/97 dark:bg-[#131D24]/97 backdrop-blur-xl border border-slate-200/85 dark:border-slate-700/75 shadow-[0_14px_36px_-8px_rgba(15,23,42,0.28),0_4px_12px_-4px_rgba(15,23,42,0.12)] overflow-hidden select-none touch-pan-x font-english"
    >
      <div className="px-4 py-3.5">
        {/* Android / ColorOS Style Header Row */}
        <div className="flex items-start gap-3">
          {/* App Icon */}
          <div className="w-8 h-8 rounded-[10px] bg-gradient-to-br from-[#F2FBF8] to-[#DCFCE7] dark:from-[#083037] dark:to-[#0A252C] border border-emerald-200/80 dark:border-emerald-400/30 p-1 flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
            <HasibLearnLogo variant="icon" size="xs" />
          </div>

          {/* Content Column */}
          <div className="min-w-0 flex-1">
            {/* App Name · Timestamp · Expand/Dismiss Controls */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-[12.5px] font-medium text-slate-600 dark:text-slate-300 truncate">
                  Hasib Learn
                </span>
                <span className="text-[11px] text-slate-400 dark:text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span className="text-[12px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  Just now
                </span>
              </div>

              <div className="flex items-center gap-0.5 shrink-0 -mr-1">
                <button
                  type="button"
                  onClick={onToggleExpand}
                  aria-label={isExpanded ? 'Collapse notification' : 'Expand notification'}
                  className="w-7 h-7 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={onDismiss}
                  aria-label="Dismiss notification"
                  className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Notification Headline */}
            <h3 className="text-[14.5px] font-bold text-slate-900 dark:text-white leading-snug mt-0.5">
              {item.headingText}
            </h3>

            {/* 1-2 Line Notification Summary */}
            <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-snug mt-0.5">
              {item.subtitleText}
            </p>

            {/* Expandable Details (Hidden until Chevron tapped) */}
            <AnimatePresence initial={false}>
              {isExpanded && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1 text-[11.5px] text-slate-500 dark:text-slate-400 tabular-nums">
                    <div>
                      Sent: <span className="font-semibold text-slate-700 dark:text-slate-200">{item.sentTimeDhaka}</span>
                      {' · '}
                      Valid for: <span className="font-semibold text-emerald-700 dark:text-emerald-400">{item.expiryText}</span>
                      {item.referenceId ? ` · #${item.referenceId}` : ''}
                    </div>
                    <p className="text-[11px] text-amber-700 dark:text-amber-300 font-medium">
                      {item.securityNoticeText}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Screenshot-Matched Pill Action Row */}
            <div className="mt-2.5 flex items-center gap-2">
              <a
                href={inboxHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleOpenInbox}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#EFEFEF] hover:bg-[#E4E6EA] active:scale-[0.98] dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-[12.5px] font-semibold transition-all cursor-pointer"
              >
                <span>{actionLabel}</span>
                <ExternalLink className="w-3 h-3 opacity-70" />
              </a>

              <button
                type="button"
                onClick={onDismiss}
                className="inline-flex items-center px-3 py-1.5 rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 text-[12px] font-medium transition-colors cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export const OtpHeadsUpNotification: React.FC = () => {
  const [items, setItems] = useState<OtpHeadsUpNotificationItem[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);

  useEffect(() => {
    return otpHeadsUpService.subscribe((nextItems) => {
      setItems(nextItems);
      if (nextItems.length === 0) {
        setExpandedId(null);
        setPinnedId(null);
      }
    });
  }, []);

  useEffect(() => {
    if (items.length === 0) return;
    const tick = window.setInterval(() => {
      const current = Date.now();
      for (const item of items) {
        if (item.id !== pinnedId && current - item.createdAt >= AUTO_DISMISS_MS) {
          otpHeadsUpService.dismiss(item.id);
        }
      }
    }, 1000);
    return () => window.clearInterval(tick);
  }, [items, pinnedId]);

  return (
    <div
      aria-label="Email OTP notifications"
      aria-hidden={items.length === 0}
      className="fixed top-[max(0.75rem,var(--hl-safe-top,env(safe-area-inset-top,0px)))] inset-x-0 z-[99999] flex flex-col items-center gap-2 px-3 pointer-events-none"
    >
      <div className="w-full max-w-[416px] max-h-[82dvh] overflow-y-auto flex flex-col gap-2">
        <AnimatePresence>
          {items.map((item) => (
            <PhoneNotificationOtpCard
              key={item.id}
              item={item}
              isExpanded={expandedId === item.id}
              onToggleExpand={() => {
                setExpandedId((prev) => {
                  const next = prev === item.id ? null : item.id;
                  setPinnedId(next);
                  return next;
                });
              }}
              onDismiss={() => {
                if (expandedId === item.id) setExpandedId(null);
                if (pinnedId === item.id) setPinnedId(null);
                otpHeadsUpService.dismiss(item.id);
              }}
            />
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};
