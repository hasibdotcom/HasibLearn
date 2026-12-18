import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Mail, X, ExternalLink } from 'lucide-react';
import {
  OTP_EMAIL_DISPATCH_EVENT,
  OtpEmailDispatchDetail,
  openDeviceEmailApp,
} from '../../utils/otpDeviceNotifier';

export const OtpScreenFloatingBanner: React.FC = () => {
  const [activeAlert, setActiveAlert] = useState<OtpEmailDispatchDetail | null>(null);

  useEffect(() => {
    let dismissTimer: number | null = null;

    const handleDispatched = (ev: Event) => {
      const customEv = ev as CustomEvent<OtpEmailDispatchDetail>;
      if (!customEv.detail) return;
      setActiveAlert(customEv.detail);

      if (dismissTimer) window.clearTimeout(dismissTimer);
      dismissTimer = window.setTimeout(() => {
        setActiveAlert(null);
      }, 12000);
    };

    const handleSwMessage = (ev: MessageEvent) => {
      if (ev.data?.type === 'hasib_open_email_app') {
        if (ev.data?.inboxUrl) {
          const a = document.createElement('a');
          a.href = String(ev.data.inboxUrl);
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        } else {
          openDeviceEmailApp();
        }
      }
    };

    window.addEventListener(OTP_EMAIL_DISPATCH_EVENT, handleDispatched as EventListener);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }

    return () => {
      if (dismissTimer) window.clearTimeout(dismissTimer);
      window.removeEventListener(OTP_EMAIL_DISPATCH_EVENT, handleDispatched as EventListener);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
    };
  }, []);

  return (
    <AnimatePresence>
      {activeAlert && (
        <motion.div
          key={activeAlert.dispatchedAt}
          initial={{ opacity: 0, y: -32, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -28, scale: 0.96 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="fixed top-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+0.65rem)] left-1/2 -translate-x-1/2 z-[120] w-[calc(100%-1.5rem)] max-w-md pointer-events-auto"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-white/95 dark:bg-[#0D1A2D]/95 backdrop-blur-xl border border-emerald-200 dark:border-emerald-500/40 shadow-[0_18px_40px_-10px_rgba(5,150,105,0.28)]">
            <a
              href={activeAlert.inboxUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                setActiveAlert(null);
              }}
              className="flex items-center gap-3 min-w-0 flex-1 rounded-xl p-1 -m-1 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/30 transition-colors cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0A5363] to-[#059669] text-white flex items-center justify-center shrink-0 shadow-xs">
                <Mail className="w-4.5 h-4.5" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                    ওটিপি ইমেইল পাঠানো হয়েছে
                  </span>
                  <ExternalLink className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug mt-0.5">
                  {activeAlert.maskedEmail ? `${activeAlert.maskedEmail} · ` : ''}
                  ফোনের ইমেইল নোটিফিকেশনে কোডটি সরাসরি দেখা যাবে। {activeAlert.inboxLabel} খুলতে ট্যাপ করুন।
                </p>
              </div>
            </a>

            <button
              type="button"
              onClick={() => setActiveAlert(null)}
              aria-label="নোটিফিকেশন বন্ধ করুন"
              className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
