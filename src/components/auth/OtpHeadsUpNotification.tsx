import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { HasibLearnLogo } from '../common/HasibLearnLogo';
import {
  getNativeInboxLaunchHref,
  OtpHeadsUpNotificationItem,
  otpHeadsUpService,
} from '../../services/otpHeadsUpService';

const AUTO_DISMISS_MS = 45000;

interface NotificationCardProps {
  item: OtpHeadsUpNotificationItem;
  onDismiss: () => void;
}

const PhoneNotificationOtpCard: React.FC<NotificationCardProps> = ({
  item,
  onDismiss,
}) => {
  const isEmail = item.channel === 'email';
  const inboxHref = getNativeInboxLaunchHref(item.channel, item.recipientEmail);
  const isHttpHref = inboxHref.startsWith('http://') || inboxHref.startsWith('https://');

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
      return;
    }
    if (!isEmail && typeof bridge?.openSmsApp === 'function') {
      e.preventDefault();
      bridge.openSmsApp();
    }
  };

  const titlePrefix = item.otpCode
    ? item.headingText.replace(item.otpCode, '').trim()
    : item.headingText;

  return (
    <motion.div
      initial={{ opacity: 0, y: -28, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -22, scale: 0.96 }}
      transition={{ type: 'tween', duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      drag="y"
      dragConstraints={{ top: -80, bottom: 0 }}
      dragElastic={{ top: 0.35, bottom: 0.05 }}
      onDragEnd={(_, info) => {
        if (info.offset.y < -24 || info.velocity.y < -180) {
          onDismiss();
        }
      }}
      role="status"
      aria-live="polite"
      className="pointer-events-auto relative w-full rounded-[18px] bg-white/97 dark:bg-[#131D24]/97 backdrop-blur-xl border border-slate-200/85 dark:border-slate-700/75 shadow-[0_10px_28px_-6px_rgba(15,23,42,0.22),0_2px_8px_-2px_rgba(15,23,42,0.1)] overflow-hidden select-none touch-pan-x font-english transition-transform active:scale-[0.99]"
    >
      <a
        href={inboxHref}
        target={isHttpHref ? '_blank' : undefined}
        rel={isHttpHref ? 'noopener noreferrer' : undefined}
        onClick={handleOpenInbox}
        aria-label={`${item.headingText}. ${item.subtitleText}`}
        className="block px-3 py-2.5 pr-11 hover:bg-slate-50/75 dark:hover:bg-white/[0.03] transition-colors cursor-pointer"
      >
        <div className="flex items-start gap-2.5">
          {/* App Icon */}
          <div className="w-7 h-7 rounded-[9px] bg-gradient-to-br from-[#F2FBF8] to-[#DCFCE7] dark:from-[#083037] dark:to-[#0A252C] border border-emerald-200/80 dark:border-emerald-400/30 p-0.5 flex items-center justify-center shrink-0 mt-0.5">
            <HasibLearnLogo variant="icon" size="xs" />
          </div>

          {/* Compact Android-Matched Message Body */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 leading-none">
              <span className="font-medium text-slate-600 dark:text-slate-300 truncate">
                Hasib Learn
              </span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">Just now</span>
            </div>

            <h3 className="text-[13.5px] font-bold text-slate-900 dark:text-white leading-snug mt-0.5 truncate">
              {item.otpCode ? (
                <>
                  <span>{titlePrefix} </span>
                  <span className="font-mono tabular-nums tracking-wider text-emerald-700 dark:text-emerald-300">
                    {item.otpCode}
                  </span>
                </>
              ) : (
                item.headingText
              )}
            </h3>

            <p className="text-[11.5px] text-slate-600 dark:text-slate-300 leading-snug mt-0.5 line-clamp-2">
              {item.subtitleText}
            </p>
          </div>
        </div>
      </a>

      {/* Sibling Dismiss Control (Not nested inside <a>) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDismiss();
        }}
        aria-label="Dismiss notification"
        className="absolute top-1 right-1 min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-slate-400 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100/90 dark:hover:bg-white/10 transition-colors cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </motion.div>
  );
};

export const OtpHeadsUpNotification: React.FC = () => {
  const [items, setItems] = useState<OtpHeadsUpNotificationItem[]>([]);

  useEffect(() => {
    const unsubItems = otpHeadsUpService.subscribe((nextItems) => {
      setItems(nextItems);
    });
    return () => {
      unsubItems();
    };
  }, []);

  useEffect(() => {
    if (items.length === 0) return;
    const tick = window.setInterval(() => {
      const current = Date.now();
      for (const item of items) {
        if (current - item.createdAt >= AUTO_DISMISS_MS) {
          otpHeadsUpService.dismiss(item.id);
        }
      }
    }, 1000);
    return () => window.clearInterval(tick);
  }, [items]);

  return (
    <div
      aria-label="Email OTP notifications"
      aria-hidden={items.length === 0}
      className="fixed top-[max(0.75rem,var(--hl-safe-top,env(safe-area-inset-top,0px)))] inset-x-0 z-[99999] flex flex-col items-center gap-2 px-4 pointer-events-none"
    >
      <div className="w-full max-w-[328px] max-h-[82dvh] overflow-y-auto flex flex-col gap-2">
        <AnimatePresence>
          {items.map((item) => (
            <PhoneNotificationOtpCard
              key={item.id}
              item={item}
              onDismiss={() => {
                otpHeadsUpService.dismiss(item.id);
              }}
            />
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};
