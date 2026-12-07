import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { HasibLearnLogo } from '../common/HasibLearnLogo';
import {
  getSafeInboxHref,
  OtpHeadsUpNotificationItem,
  otpHeadsUpService,
} from '../../services/otpHeadsUpService';

const AUTO_DISMISS_MS = 45000;
const OTP_SLOT_INDICES = [0, 1, 2, 3, 4, 5] as const;

interface NotificationCardProps {
  item: OtpHeadsUpNotificationItem;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onDismiss: () => void;
}

const EmailFormatOtpCard: React.FC<NotificationCardProps> = ({
  item,
  isExpanded,
  onToggleExpand,
  onDismiss,
}) => {
  const isEmail = item.channel === 'email';
  const inboxHref = getSafeInboxHref(item.channel, item.recipientEmail);
  const headerBadgeText = item.referenceId
    ? `${item.sentTimeDhaka} · #${item.referenceId}`
    : item.sentTimeDhaka;

  const handleOpenInbox = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (typeof window === 'undefined') return;
    const bridge = (window as unknown as {
      HasibSystemBar?: {
        openEmailApp?: () => void;
        openSmsApp?: () => void;
        openInBrowser?: (url: string) => void;
      };
    }).HasibSystemBar;

    if (isEmail && typeof bridge?.openEmailApp === 'function') {
      e.preventDefault();
      bridge.openEmailApp();
      return;
    }
    if (!isEmail && typeof bridge?.openSmsApp === 'function') {
      e.preventDefault();
      bridge.openSmsApp();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -32, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -24, scale: 0.96 }}
      transition={{ type: 'tween', duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
      drag="y"
      dragConstraints={{ top: -80, bottom: 0 }}
      dragElastic={{ top: 0.35, bottom: 0.05 }}
      onDragEnd={(_, info) => {
        if (info.offset.y < -28 || info.velocity.y < -220) {
          onDismiss();
        }
      }}
      role="status"
      aria-live="polite"
      className="pointer-events-auto w-full rounded-[20px] bg-white dark:bg-[#0D2127] border border-[#d1fae5] dark:border-emerald-400/25 shadow-[0_14px_34px_-8px_rgba(5,150,105,0.22)] overflow-hidden select-none touch-pan-x"
    >
      {/* Top Premier Gradient Bar (Matches Email Template) */}
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-[#0A5363] via-[#059669] to-[#10B981]"
      />

      {/* Header Row (Exact Email Template Header + Controls) */}
      <div className="px-3.5 py-2.5 bg-gradient-to-r from-[#f2fbf8] to-[#ecfdf5] dark:from-[#0A252C] dark:to-[#082B26] border-b border-slate-200/80 dark:border-emerald-400/15 flex items-center justify-between gap-2">
        <a
          href={inboxHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleOpenInbox}
          className="flex items-center gap-2 min-w-0 flex-1 focus-visible:outline-none"
        >
          <div className="w-8 h-8 rounded-[8px] bg-white dark:bg-[#083037] border border-[#d1fae5] dark:border-emerald-400/30 p-1 flex items-center justify-center shrink-0">
            <HasibLearnLogo variant="icon" size="xs" />
          </div>
          <div className="min-w-0">
            <div className="text-[14.5px] font-extrabold text-slate-900 dark:text-white tracking-tight leading-none truncate">
              Hasib <span className="text-[#059669] dark:text-emerald-400">Learn</span>
            </div>
            <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              নিরাপদ ভেরিফিকেশন পোর্টাল
            </div>
          </div>
        </a>

        <div className="flex items-center gap-1 shrink-0">
          {headerBadgeText && (
            <span className="inline-block px-2 py-0.5 rounded-[8px] bg-[#d1fae5] dark:bg-emerald-950/70 border border-[#a7f3d0] dark:border-emerald-400/30 text-[#065f46] dark:text-emerald-300 text-[10px] font-extrabold tabular-nums whitespace-nowrap">
              {headerBadgeText}
            </span>
          )}
          <button
            type="button"
            onClick={onToggleExpand}
            aria-label={isExpanded ? 'সংক্ষিপ্ত করুন' : 'সম্পূর্ণ দেখুন'}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-emerald-100/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="বন্ধ করুন"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-emerald-100/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Tappable Email OTP Body — Tapping Anywhere Opens Email/Inbox */}
      <a
        href={inboxHref}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleOpenInbox}
        className="block px-4 py-3 text-center focus-visible:outline-none active:opacity-90 transition-opacity"
      >
        <h3 className="text-[14.5px] font-extrabold text-slate-900 dark:text-white leading-snug">
          {item.headingText}
        </h3>
        <p className="mt-1 text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-300">
          {item.subtitleText}
        </p>

        {/* Compact Time · Expiry · Ref Line Always Visible */}
        {!isExpanded && (
          <p className="mt-1.5 text-[10.5px] text-slate-600 dark:text-slate-300 tabular-nums">
            সময়: <strong className="text-slate-900 dark:text-white">{item.sentTimeDhaka}</strong>
            {' · '}
            মেয়াদ: <strong className="text-[#059669] dark:text-emerald-400">{item.expiryText}</strong>
            {item.referenceId && (
              <>
                {' · '}
                রেফ: <strong className="text-slate-900 dark:text-white">#{item.referenceId}</strong>
              </>
            )}
          </p>
        )}

        {/* Expanded Full Email OTP Format Card (Zero Copy/Paste, Zero Extra Text) */}
        <AnimatePresence initial={false}>
          {isExpanded && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ type: 'tween', duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="mt-2.5 space-y-2.5"
            >
              <div className="bg-gradient-to-br from-[#f2fbf8] to-[#ecfdf5] dark:from-[#09282D] dark:to-[#0A2F28] border border-[#a7f3d0] dark:border-emerald-400/25 rounded-[16px] px-2.5 py-3">
                <div className="flex items-center justify-center gap-1.5">
                  {OTP_SLOT_INDICES.map((idx) => (
                    <div
                      key={idx}
                      aria-hidden="true"
                      className={`w-9 h-10 bg-white dark:bg-[#0D2127] border-[1.5px] border-[#6ee7b7] dark:border-emerald-400/45 rounded-[10px] flex items-center justify-center font-mono text-[18px] font-black text-[#0A5363] dark:text-emerald-300 shadow-[0_2px_6px_rgba(5,150,105,0.1)] ${
                        idx === 2 ? 'mr-1' : ''
                      }`}
                    >
                      •
                    </div>
                  ))}
                </div>

                <div className="mt-2 text-[10.5px] text-slate-600 dark:text-slate-300 tabular-nums">
                  সময়: <strong className="text-slate-900 dark:text-white">{item.sentTimeDhaka}</strong>
                  {' · '}
                  মেয়াদ: <strong className="text-[#059669] dark:text-emerald-400">{item.expiryText}</strong>
                  {item.referenceId && (
                    <>
                      {' · '}
                      রেফ: <strong className="text-slate-900 dark:text-white">#{item.referenceId}</strong>
                    </>
                  )}
                </div>
              </div>

              <div className="bg-[#fffbeb] dark:bg-amber-950/35 border border-[#fde68a] dark:border-amber-500/30 rounded-[10px] px-2.5 py-2 text-left">
                <p className="text-[10.5px] text-[#78350f] dark:text-amber-200 leading-relaxed">
                  <strong>নিরাপত্তা বার্তা:</strong> এই ওটিপি কোডটি কাউকে জানাবেন না। আপনি অনুরোধ না করলে দ্রুত পাসওয়ার্ড পরিবর্তন করুন।
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </a>

      {/* Exact Footer when Expanded */}
      {isExpanded && (
        <div className="px-4 py-2 bg-[#f8fafc] dark:bg-[#08191F] border-t border-slate-200/80 dark:border-emerald-400/15 text-center">
          <p className="text-[10px] text-slate-500 dark:text-slate-400">{item.footerText}</p>
        </div>
      )}
    </motion.div>
  );
};

export const OtpHeadsUpNotification: React.FC = () => {
  const [items, setItems] = useState<OtpHeadsUpNotificationItem[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const lastSeenTopIdRef = React.useRef<string | null>(null);

  useEffect(() => {
    return otpHeadsUpService.subscribe((nextItems) => {
      setItems(nextItems);
      const topId = nextItems[0]?.id || null;
      if (topId && topId !== lastSeenTopIdRef.current) {
        lastSeenTopIdRef.current = topId;
        setExpandedId(topId);
        setPinnedId(null);
      } else if (!topId) {
        lastSeenTopIdRef.current = null;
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
            <EmailFormatOtpCard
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

        {items.length > 1 && (
          <div className="flex justify-center pt-0.5">
            <button
              type="button"
              onClick={() => {
                setExpandedId(null);
                setPinnedId(null);
                otpHeadsUpService.dismissAll();
              }}
              aria-label="বন্ধ করুন"
              className="pointer-events-auto w-9 h-9 rounded-full bg-white/95 dark:bg-[#0D2127]/95 border border-slate-200/80 dark:border-emerald-400/25 shadow-md flex items-center justify-center text-slate-600 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#132E36] active:scale-95 transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
