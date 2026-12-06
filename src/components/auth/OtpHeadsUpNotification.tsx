import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, ChevronUp, Mail, MessageSquare, X } from 'lucide-react';
import { HasibLearnLogo } from '../common/HasibLearnLogo';
import {
  OtpHeadsUpNotificationItem,
  otpHeadsUpService,
} from '../../services/otpHeadsUpService';

const AUTO_DISMISS_MS = 16000;

const formatRelativeLabel = (createdAt: number, nowMs: number): string => {
  const diffSec = Math.max(0, Math.floor((nowMs - createdAt) / 1000));
  if (diffSec < 15) return 'এখনই';
  if (diffSec < 60) return `${diffSec} সে. আগে`;
  const mins = Math.floor(diffSec / 60);
  return `${mins} মিনিট আগে`;
};

interface NotificationCardProps {
  item: OtpHeadsUpNotificationItem;
  isExpanded: boolean;
  nowMs: number;
  onToggleExpand: () => void;
  onDismiss: () => void;
}

const AndroidStyleOtpCard: React.FC<NotificationCardProps> = ({
  item,
  isExpanded,
  nowMs,
  onToggleExpand,
  onDismiss,
}) => {
  const isEmail = item.channel === 'email';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -36, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -28, scale: 0.95 }}
      transition={{ type: 'tween', duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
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
      className="pointer-events-auto w-full rounded-[22px] bg-white/96 dark:bg-[#0D2127]/96 backdrop-blur-xl border border-slate-200/80 dark:border-emerald-400/25 shadow-[0_14px_38px_-10px_rgba(15,23,42,0.24),0_4px_14px_-4px_rgba(10,83,99,0.12)] overflow-hidden select-none touch-pan-x"
    >
      <div className="px-3.5 py-3 flex items-start gap-3">
        {/* Left App Icon Tile with Corner Count Badge (Matching Android Notification Style) */}
        <div className="relative shrink-0 mt-0.5">
          <div className="w-11 h-11 rounded-[13px] bg-gradient-to-br from-[#0A5363] via-[#059669] to-[#10B981] p-1.5 flex items-center justify-center shadow-[0_6px_14px_-4px_rgba(5,150,105,0.45)]">
            <HasibLearnLogo variant="icon" size="xs" />
          </div>
          <span
            aria-hidden="true"
            className="absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full bg-slate-100 dark:bg-[#083037] border border-white dark:border-emerald-400/40 text-[#0A5363] dark:text-[#6EE7B7] text-[10px] font-extrabold flex items-center justify-center shadow-xs tabular-nums"
          >
            {item.count > 1 ? item.count : isEmail ? <Mail className="w-2.5 h-2.5" /> : <MessageSquare className="w-2.5 h-2.5" />}
          </span>
        </div>

        {/* Center Notification Text Block */}
        <button
          type="button"
          onClick={onToggleExpand}
          className="flex-1 min-w-0 text-left cursor-pointer focus-visible:outline-none"
        >
          {/* Top Line: Bold Title + Muted Sub-Snippet + Right Time */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span className="text-[13.5px] font-extrabold text-slate-900 dark:text-white truncate shrink-0">
                {item.title}
              </span>
              <span className="text-[12px] font-medium text-slate-500 dark:text-slate-400 truncate">
                {item.recipientMasked}
              </span>
            </div>

            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
              {formatRelativeLabel(item.createdAt, nowMs)}
            </span>
          </div>

          {/* 1-2 Line Body Preview (Matching Screenshot Typography) */}
          <p
            className={`mt-0.5 text-[12.5px] leading-snug text-slate-600 dark:text-slate-300 ${
              isExpanded ? '' : 'line-clamp-2'
            }`}
          >
            {item.previewText}
          </p>
        </button>

        {/* Right Controls: Expand Chevron & Dismiss X */}
        <div className="flex items-center gap-0.5 shrink-0 -mr-1 -mt-0.5">
          <button
            type="button"
            onClick={onToggleExpand}
            aria-label={isExpanded ? 'বিস্তারিত বন্ধ করুন' : 'বিস্তারিত দেখুন'}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="নোটিফিকেশন সরান"
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Expandable Email Details Drawer (Clean Unboxed Metadata, No Copy/Paste Buttons) */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ type: 'tween', duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-t border-slate-100 dark:border-emerald-400/15 bg-slate-50/80 dark:bg-[#08191F]/85"
          >
            <div className="px-4 py-2.5 space-y-1 text-[11.5px] text-slate-600 dark:text-slate-300">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">প্রেরক:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                  {item.senderName} ({item.senderAddress})
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">প্রাপক:</span>
                <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-300 truncate">
                  {item.recipient}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">বিষয়:</span>
                <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                  {item.subject}
                </span>
              </div>
              <div className="pt-1 text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
                <span>{item.providerLabel}</span>
                {item.sentTimeLabel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{item.sentTimeLabel}</span>
                  </>
                )}
                {item.referenceId && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                      #{item.referenceId}
                    </span>
                  </>
                )}
              </div>
              <p className="pt-1 text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
                {isEmail
                  ? 'ইমেইল ইনবক্সে না পেলে অনুগ্রহ করে Spam বা Promotions ফোল্ডার চেক করুন।'
                  : 'আপনার মোবাইলের SMS ইনবক্স চেক করে ৬ সংখ্যার কোডটি লিখুন।'}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export const OtpHeadsUpNotification: React.FC = () => {
  const [items, setItems] = useState<OtpHeadsUpNotificationItem[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    return otpHeadsUpService.subscribe((nextItems) => {
      setItems(nextItems);
    });
  }, []);

  useEffect(() => {
    if (items.length === 0) return;
    const tick = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      // Auto-dismiss expired notifications unless user currently has that card expanded
      for (const item of items) {
        if (item.id !== expandedId && current - item.createdAt >= AUTO_DISMISS_MS) {
          otpHeadsUpService.dismiss(item.id);
        }
      }
    }, 1000);
    return () => window.clearInterval(tick);
  }, [items, expandedId]);

  if (items.length === 0) return null;

  return (
    <div
      aria-label="Email OTP notifications"
      className="fixed top-[max(0.75rem,var(--hl-safe-top,env(safe-area-inset-top,0px)))] inset-x-0 z-[9999] flex flex-col items-center gap-2 px-3 pointer-events-none"
    >
      <div className="w-full max-w-[430px] flex flex-col gap-2">
        <AnimatePresence initial={false}>
          {items.map((item) => (
            <AndroidStyleOtpCard
              key={item.id}
              item={item}
              isExpanded={expandedId === item.id}
              nowMs={nowMs}
              onToggleExpand={() =>
                setExpandedId((prev) => (prev === item.id ? null : item.id))
              }
              onDismiss={() => {
                if (expandedId === item.id) setExpandedId(null);
                otpHeadsUpService.dismiss(item.id);
              }}
            />
          ))}
        </AnimatePresence>

        {/* Circular Clear-All Button when multiple cards are visible (matches screenshot bottom X button) */}
        {items.length > 1 && (
          <div className="flex justify-center pt-0.5">
            <button
              type="button"
              onClick={() => {
                setExpandedId(null);
                otpHeadsUpService.dismissAll();
              }}
              aria-label="সব নোটিফিকেশন বন্ধ করুন"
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
