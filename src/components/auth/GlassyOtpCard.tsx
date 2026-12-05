import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  ArrowRight,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Lock,
  Mail,
  Phone,
  ArrowLeft,
  Sparkles,
  ClipboardPaste,
  Copy,
  Check,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { HasibLearnLogo } from '../common/HasibLearnLogo';
import { extractOtpDigits, normalizeLocalizedDigits } from '../../utils/otpParser';

interface GlassyOtpCardProps {
  identifier: string;
  onVerify: (otpCode: string) => Promise<void>;
  onResend: () => Promise<void>;
  onBack: () => void;
  isLoading?: boolean;
  errorMessage?: string;
  successMessage?: string;
  title?: string;
  subtitle?: string;
  embedded?: boolean;
}

/**
 * Mask an email or phone number for privacy display
 * e.g. user@example.com -> u***@example.com
 * e.g. 01712345678 -> 017****5678
 */
export const maskIdentifier = (id: string): string => {
  if (!id) return '';
  if (id.includes('@')) {
    const [local, domain] = id.split('@');
    if (local.length <= 2) return `${local[0]}***@${domain}`;
    return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`;
  }
  if (id.length >= 8) {
    return `${id.slice(0, 3)}****${id.slice(-4)}`;
  }
  return id;
};

export const GlassyOtpCard: React.FC<GlassyOtpCardProps> = ({
  identifier,
  onVerify,
  onResend,
  onBack,
  isLoading = false,
  errorMessage = '',
  successMessage = '',
  title = 'OTP ভেরিফিকেশন',
  subtitle = 'আপনার নিবন্ধিত ঠিকানায় ৬ সংখ্যার গোপন কোড পাঠানো হয়েছে:',
  embedded = false,
}) => {
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const inFlightVerifyRef = useRef<boolean>(false);
  const inFlightResendRef = useRef<boolean>(false);
  const [countdown, setCountdown] = useState<number>(60);
  const [isResending, setIsResending] = useState<boolean>(false);
  const [isSuccessAnimated, setIsSuccessAnimated] = useState<boolean>(false);
  const [hasShaked, setHasShaked] = useState<boolean>(false);
  const [justPasted, setJustPasted] = useState<boolean>(false);
  const [pasteAnimKey, setPasteAnimKey] = useState<number>(0);
  const [justCopied, setJustCopied] = useState<boolean>(false);
  const [clipboardFeedback, setClipboardFeedback] = useState<string>('');
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const pasteTimerRef = useRef<number | null>(null);
  const isEmail = identifier.includes('@');

  useEffect(() => {
    return () => {
      if (pasteTimerRef.current) {
        window.clearTimeout(pasteTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (errorMessage) {
      setHasShaked(true);
      const timer = setTimeout(() => setHasShaked(false), 500);
      return () => clearTimeout(timer);
    }
  }, [errorMessage]);

  useEffect(() => {
    const focusTimer = setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, 150);
    return () => clearTimeout(focusTimer);
  }, []);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const applyPastedCode = (rawText: string): boolean => {
    const cleaned = extractOtpDigits(rawText, 6);
    if (!cleaned) return false;
    const nextDigits = ['', '', '', '', '', ''];
    for (let i = 0; i < 6; i++) {
      nextDigits[i] = cleaned[i] || '';
    }
    setDigits(nextDigits);
    setClipboardFeedback('');
    if (pasteTimerRef.current) {
      window.clearTimeout(pasteTimerRef.current);
    }
    setJustPasted(true);
    setPasteAnimKey((prev) => prev + 1);
    pasteTimerRef.current = window.setTimeout(() => {
      setJustPasted(false);
    }, 3000);

    const targetIdx = Math.min(Math.max(cleaned.length - 1, 0), 5);
    inputRefs.current[targetIdx]?.focus();
    return true;
  };

  // Allow pasting from Email/SMS anywhere on the OTP screen (Ctrl+V / Cmd+V)
  useEffect(() => {
    const handleWindowPaste = (e: ClipboardEvent) => {
      if (isLoading || isSuccessAnimated) return;
      const activeEl = document.activeElement as HTMLElement | null;
      const isOurOtpInput = inputRefs.current.some((el) => el === activeEl);
      const isOtherEditable =
        activeEl &&
        !isOurOtpInput &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.isContentEditable);
      if (isOtherEditable) return;

      const rawText = e.clipboardData?.getData('text') || '';
      if (!rawText) return;
      const extracted = extractOtpDigits(rawText, 6);
      if (extracted) {
        e.preventDefault();
        applyPastedCode(rawText);
      }
    };

    window.addEventListener('paste', handleWindowPaste);
    return () => window.removeEventListener('paste', handleWindowPaste);
  }, [isLoading, isSuccessAnimated]);

  const handleDigitChange = (index: number, val: string) => {
    const clean = normalizeLocalizedDigits(val).replace(/\D/g, '');
    setClipboardFeedback('');

    if (clean.length > 1) {
      applyPastedCode(clean);
      return;
    }

    const nextDigits = [...digits];
    nextDigits[index] = clean;
    setDigits(nextDigits);

    if (clean && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLElement>) => {
    if (isLoading || isSuccessAnimated) return;
    const rawText = e.clipboardData.getData('text');
    if (!rawText) return;
    e.preventDefault();
    e.stopPropagation();
    if (!applyPastedCode(rawText)) {
      setClipboardFeedback('পেস্ট করা লেখায় কোনো ৬ সংখ্যার ওটিপি কোড পাওয়া যায়নি।');
    }
  };

  const handlePasteButtonClick = async () => {
    if (isLoading || isSuccessAnimated) return;
    setClipboardFeedback('');
    try {
      if (!navigator.clipboard?.readText) {
        setClipboardFeedback('অনুগ্রহ করে যেকোনো বক্সে চেপে ধরে Paste চাপুন অথবা Ctrl+V দিন।');
        inputRefs.current[0]?.focus();
        return;
      }
      const clipText = await navigator.clipboard.readText();
      if (!applyPastedCode(clipText)) {
        setClipboardFeedback('ক্লিপবোর্ডে কোনো ৬ সংখ্যার ওটিপি কোড পাওয়া যায়নি।');
      }
    } catch {
      setClipboardFeedback('ক্লিপবোর্ড অনুমতি প্রয়োজন — বক্সে চেপে ধরে Paste বা Ctrl+V করুন।');
      inputRefs.current[0]?.focus();
    }
  };

  const handleCopyOtpClick = async () => {
    const currentCode = digits.join('');
    if (!currentCode) return;
    try {
      await navigator.clipboard.writeText(currentCode);
      setJustCopied(true);
      setClipboardFeedback('');
      setTimeout(() => setJustCopied(false), 1800);
    } catch {
      setClipboardFeedback('কোড কপি করা যায়নি।');
    }
  };

  const handleClearDigits = () => {
    if (isLoading || isSuccessAnimated) return;
    if (pasteTimerRef.current) {
      window.clearTimeout(pasteTimerRef.current);
    }
    setJustPasted(false);
    setDigits(['', '', '', '', '', '']);
    setClipboardFeedback('');
    inputRefs.current[0]?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = digits.join('');
    if (code.length !== 6 || isLoading || isSuccessAnimated || inFlightVerifyRef.current) return;

    inFlightVerifyRef.current = true;
    setClipboardFeedback('');
    try {
      await onVerify(code);
      setIsSuccessAnimated(true);
    } catch {
      // surfaced via props
    } finally {
      inFlightVerifyRef.current = false;
    }
  };

  const handleResendClick = async () => {
    if (countdown > 0 || isResending || isSuccessAnimated || inFlightResendRef.current) return;
    inFlightResendRef.current = true;
    setIsResending(true);
    setClipboardFeedback('');
    try {
      await onResend();
      setCountdown(60);
      setDigits(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setIsResending(false);
      inFlightResendRef.current = false;
    }
  };

  const filledCount = digits.filter((d) => d.length === 1).length;
  const isFull = filledCount === 6;
  const formattedCountdown = `00:${countdown.toString().padStart(2, '0')}`;
  const countdownProgress = Math.max(0, Math.min(100, (countdown / 60) * 100));

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
      onPaste={handlePaste}
      data-testid="glassy-otp-card"
      data-embedded={embedded ? 'true' : 'false'}
      className={
        embedded
          ? `relative w-full transition-all duration-300 ${hasShaked ? 'animate-shake' : ''}`
          : `relative w-full max-w-md mx-auto rounded-3xl bg-white/95 dark:bg-[#07181E]/95 backdrop-blur-2xl border border-emerald-100 dark:border-emerald-400/20 shadow-[0_24px_64px_-16px_rgba(10,83,99,0.16),0_8px_24px_-8px_rgba(15,23,42,0.06)] dark:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.85),0_0_45px_rgba(16,185,129,0.22)] overflow-hidden transition-all duration-300 ${
              hasShaked ? 'animate-shake' : ''
            }`
      }
    >
      {/* Top Premier Accent Line (Standalone) */}
      {!embedded && (
        <div className="h-1 w-full bg-gradient-to-r from-[#0A5363] via-[#059669] to-[#10B981]" />
      )}

      {/* Header with Brand Identity & Back (Standalone only) */}
      {!embedded && (
        <div className="flex items-center justify-between gap-1.5 border-b border-emerald-100/80 dark:border-emerald-400/15 px-3.5 sm:px-6 py-3 bg-gradient-to-r from-[#F2FBF8] via-white to-[#ECFDF5] dark:from-[#09242B]/85 dark:via-[#07181E]/85 dark:to-[#09242B]/85">
          <button
            type="button"
            onClick={onBack}
            disabled={isSuccessAnimated}
            className="shrink-0 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer group disabled:opacity-50"
            title="আগের ধাপে ফিরুন"
          >
            <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center shrink-0 group-hover:border-emerald-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-all">
              <ArrowLeft className="w-3.5 h-3.5" />
            </div>
            <span className="whitespace-nowrap">ফিরে যান</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <HasibLearnLogo variant="icon" size="xs" animated />
            <span className="text-sm font-extrabold text-slate-900 dark:text-white font-english tracking-tight truncate">
              Hasib<span className="hl-color-flow-text">Learn</span>
            </span>
          </div>

          <span className="shrink-0 whitespace-nowrap text-[10px] font-bold px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-900/50 border border-emerald-200/70 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 tracking-wide">
            নিরাপদ OTP
          </span>
        </div>
      )}

      <div className={embedded ? 'pt-0.5 pb-1' : 'p-4 sm:p-6'}>
        {/* Sleek Header Visual with Live Verifying & Verified Celebration States */}
        <div className="relative z-10 flex flex-col items-center text-center mb-4">
          <motion.div
            initial={{ scale: 0.88, opacity: 0 }}
            animate={{ scale: isSuccessAnimated ? 1.08 : justPasted ? 1.05 : 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            className="relative mb-2.5 hl-otp-format-float"
          >
            {/* Ambient Orbital Vault Halo */}
            <span
              aria-hidden="true"
              className="hl-otp-vault-orbit pointer-events-none -inset-2 rounded-[20px] border border-dashed border-emerald-400/40 dark:border-emerald-300/35 absolute"
            />

            {/* 3-Second SVG Ring Completion & Sparkles on Paste */}
            {justPasted && !isSuccessAnimated && (
              <div key={`otp-ring-${pasteAnimKey}`} aria-hidden="true" className="pointer-events-none absolute -inset-2.5">
                <svg viewBox="0 0 64 64" className="w-full h-full -rotate-90">
                  <rect
                    x="3"
                    y="3"
                    width="58"
                    height="58"
                    rx="18"
                    fill="none"
                    stroke="rgba(16, 185, 129, 0.2)"
                    strokeWidth="2.5"
                  />
                  <rect
                    x="3"
                    y="3"
                    width="58"
                    height="58"
                    rx="18"
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    className="hl-otp-3s-ring"
                  />
                </svg>
                <span className="hl-otp-3s-spark absolute -top-1.5 -right-1 w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.9)]" />
                <span
                  className="hl-otp-3s-spark absolute -bottom-1 -left-1.5 w-1.5 h-1.5 rounded-full bg-teal-300 shadow-[0_0_8px_rgba(45,212,191,0.9)]"
                  style={{ animationDelay: '0.35s' }}
                />
                <span
                  className="hl-otp-3s-spark absolute top-1/2 -right-2.5 w-1.5 h-1.5 rounded-full bg-emerald-300"
                  style={{ animationDelay: '0.65s' }}
                />
              </div>
            )}

            {isSuccessAnimated && (
              <>
                <span
                  aria-hidden="true"
                  className="hl-otp-success-ripple pointer-events-none absolute -inset-1.5 rounded-2xl border-2 border-emerald-400/70"
                />
                <span
                  aria-hidden="true"
                  className="hl-otp-success-ripple pointer-events-none absolute -inset-1.5 rounded-2xl border border-teal-300/60"
                  style={{ animationDelay: '0.45s' }}
                />
              </>
            )}

            <div
              className={`absolute -inset-2 rounded-2xl blur-md pointer-events-none transition-all duration-300 ${
                isSuccessAnimated
                  ? 'bg-gradient-to-r from-emerald-500/45 via-teal-400/45 to-emerald-300/45 opacity-95'
                  : justPasted
                  ? 'hl-otp-3s-aura bg-gradient-to-r from-emerald-500/50 via-teal-400/50 to-cyan-400/45'
                  : isLoading
                  ? 'bg-gradient-to-r from-emerald-500/35 via-teal-400/35 to-cyan-500/35 opacity-90 animate-pulse'
                  : 'bg-gradient-to-r from-emerald-500/20 via-teal-400/20 to-cyan-500/20'
              }`}
            />

            <div
              className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-2xl text-white flex items-center justify-center border border-white/25 transition-all duration-300 ${
                isSuccessAnimated || justPasted
                  ? 'bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-500 shadow-[0_14px_30px_-4px_rgba(16,185,129,0.6)]'
                  : 'bg-gradient-to-br from-[#0A5363] via-[#059669] to-[#10B981] shadow-[0_10px_24px_-6px_rgba(5,150,105,0.45)]'
              }`}
            >
              {isSuccessAnimated ? (
                <svg
                  viewBox="0 0 24 24"
                  className="w-7 h-7 sm:w-8 sm:h-8 text-white"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 13l4 4L19 7" className="hl-otp-check-path" />
                </svg>
              ) : isLoading ? (
                <ShieldCheck className="w-6 h-6 sm:w-7 sm:h-7 animate-pulse" />
              ) : justPasted ? (
                <Sparkles className="w-6 h-6 sm:w-7 sm:h-7 animate-pulse" />
              ) : isEmail ? (
                <Mail className="w-6 h-6 sm:w-7 sm:h-7" />
              ) : (
                <Phone className="w-6 h-6 sm:w-7 sm:h-7" />
              )}

              {!isSuccessAnimated && (
                <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white dark:border-[#07181E] flex items-center justify-center shadow-xs">
                  <Lock className="w-2.5 h-2.5 text-white" />
                </div>
              )}
            </div>
          </motion.div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-500/30 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 mb-1.5">
            <ShieldCheck className="w-3 h-3" />
            <span>
              {isSuccessAnimated
                ? 'ভেরিফিকেশন সম্পন্ন!'
                : isLoading
                ? 'নিরাপত্তা কোড যাচাই চলছে...'
                : 'টু-স্টেপ ভেরিফিকেশন'}
            </span>
          </div>

          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight text-center">
            {isSuccessAnimated ? 'ওটিপি সফলভাবে যাচাই হয়েছে!' : title}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-xs leading-relaxed">
            {isSuccessAnimated
              ? 'আপনাকে নিরাপদে পরবর্তী ধাপে নিয়ে যাওয়া হচ্ছে...'
              : subtitle}
          </p>
          <div className="mt-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-[#09242B] dark:to-[#07181E] border border-emerald-200/90 dark:border-emerald-400/30 shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 tracking-wide text-xs break-all">
              {maskIdentifier(identifier)}
            </span>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 leading-snug">
            {isEmail
              ? 'ইনবক্সে না পেলে অনুগ্রহ করে Spam/Junk ফোল্ডার চেক করুন।'
              : 'আপনার মোবাইলের SMS ইনবক্সে ৬ সংখ্যার কোডটি দেখুন।'}
          </p>
        </div>

        {/* Feedback Alerts */}
        {errorMessage && !isSuccessAnimated && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative z-10 mb-3 p-2.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/35 text-rose-700 dark:text-rose-200 text-xs flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
            <span className="leading-snug break-words">{errorMessage}</span>
          </motion.div>
        )}

        {successMessage && !errorMessage && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative z-10 mb-3 p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/35 text-emerald-700 dark:text-emerald-200 text-xs flex items-start gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <span className="leading-snug break-words">{successMessage}</span>
          </motion.div>
        )}

        {/* Premier 6-Digit Input Card */}
        <form onSubmit={handleSubmit} className="relative z-10 space-y-4">
          <div
            onPaste={handlePaste}
            className={`relative overflow-hidden p-3 sm:p-3.5 rounded-2xl bg-gradient-to-b from-slate-50/90 to-emerald-50/40 dark:from-[#051419] dark:to-[#081F26] border shadow-inner space-y-2.5 transition-all duration-300 ${
              isSuccessAnimated
                ? 'border-emerald-500 dark:border-emerald-400 ring-2 ring-emerald-500/20'
                : justPasted
                ? 'border-emerald-500 dark:border-emerald-400 ring-2 ring-emerald-400/30 shadow-[0_0_28px_-4px_rgba(16,185,129,0.38)]'
                : isLoading
                ? 'border-emerald-400/70 dark:border-emerald-400/50'
                : 'border-slate-200/90 dark:border-emerald-400/20'
            }`}
          >
            {/* Verifying Scanning Beam */}
            {isLoading && !isSuccessAnimated && (
              <div
                aria-hidden="true"
                className="hl-otp-scan-beam pointer-events-none absolute inset-y-0 left-0 w-1/3 z-20"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(16, 185, 129, 0.24) 50%, transparent 100%)',
                }}
              />
            )}

            {/* 3-Second Luminous Double-Pass Paste Sweep */}
            {justPasted && !isSuccessAnimated && (
              <div
                key={`sweep-${pasteAnimKey}`}
                aria-hidden="true"
                className="hl-otp-3s-sweep pointer-events-none absolute inset-y-0 left-0 w-2/5 z-20"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(16, 185, 129, 0.28) 45%, rgba(45, 212, 191, 0.36) 55%, transparent 100%)',
                }}
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 text-[10.5px]">
              <span className="font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1">
                <Sparkles className={`w-3 h-3 text-emerald-500 shrink-0 ${justPasted ? 'animate-spin' : ''}`} />
                <span>
                  {justPasted
                    ? 'সবগুলো কোড পেস্ট হয়েছে!'
                    : '৬ সংখ্যার কোড লিখুন বা পেস্ট করুন'}
                </span>
              </span>
              <span
                className={`font-mono font-bold tabular-nums ${
                  isSuccessAnimated || isFull
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-teal-700 dark:text-emerald-300'
                }`}
              >
                {isSuccessAnimated
                  ? 'যাচাই হয়েছে ✓'
                  : justPasted
                  ? 'পেস্ট সম্পন্ন ✓'
                  : `${filledCount}/6`}
              </span>
            </div>

            <div className="grid grid-cols-6 gap-1.5 sm:gap-2 w-full">
              {digits.map((digit, idx) => {
                const isFocused = focusedIndex === idx;
                return (
                  <motion.div
                    key={`${idx}-${justPasted ? pasteAnimKey : 0}`}
                    animate={{
                      scale: isSuccessAnimated
                        ? 1.05
                        : justPasted && digit
                        ? [0.9, 1.08, 1]
                        : digit
                        ? 1.03
                        : isFocused
                        ? 1.02
                        : 1,
                    }}
                    transition={{
                      type: 'spring',
                      stiffness: 420,
                      damping: 22,
                      delay: justPasted ? idx * 0.09 : isSuccessAnimated ? idx * 0.04 : 0,
                    }}
                    className="relative min-w-0"
                  >
                    <input
                      ref={(el) => {
                        inputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      disabled={isLoading || isSuccessAnimated}
                      value={digit}
                      onFocus={() => setFocusedIndex(idx)}
                      onChange={(e) => handleDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(idx, e)}
                      onPaste={handlePaste}
                      autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                      aria-label={`Digit ${idx + 1}`}
                      style={
                        justPasted && digit
                          ? { animationDelay: `${idx * 85}ms` }
                          : undefined
                      }
                      className={`w-full h-12 sm:h-13 min-w-0 text-center text-lg sm:text-xl font-mono font-black rounded-xl border-2 transition-all duration-150 text-slate-900 dark:text-white focus:outline-none ${
                        justPasted && digit ? 'hl-otp-paste-pop' : ''
                      } ${
                        isFocused && !digit && !isLoading && !isSuccessAnimated
                          ? 'hl-otp-focus-pulse'
                          : ''
                      } ${
                        isSuccessAnimated
                          ? 'border-emerald-500 dark:border-emerald-400 bg-emerald-50/90 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 shadow-[0_8px_20px_-4px_rgba(16,185,129,0.45)]'
                          : digit
                          ? 'border-emerald-600 dark:border-emerald-400 bg-white dark:bg-[#0D2A33] shadow-[0_6px_16px_-4px_rgba(16,185,129,0.28)] text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-200 dark:border-emerald-400/20 bg-white/95 dark:bg-[#051419] hover:border-emerald-300 dark:hover:border-emerald-400/45'
                      } focus:border-emerald-600 dark:focus:border-emerald-400 focus:ring-4 focus:ring-emerald-500/15`}
                    />
                  </motion.div>
                );
              })}
            </div>

            {/* 3-Second Luminous Ribbon Progress Bar when Pasted */}
            {justPasted && !isSuccessAnimated && (
              <div
                key={`progress-${pasteAnimKey}`}
                className="relative h-1.5 w-full rounded-full bg-emerald-100/80 dark:bg-emerald-950/80 overflow-hidden"
              >
                <div className="hl-otp-3s-progress h-full w-full rounded-full bg-gradient-to-r from-[#0A5363] via-[#10B981] to-[#2DD4BF] shadow-[0_0_12px_rgba(16,185,129,0.75)]" />
              </div>
            )}

            {/* Live 6-segment indicator */}
            <div className="grid grid-cols-6 gap-1.5 pt-0.5">
              {digits.map((digit, idx) => (
                <div
                  key={idx}
                  style={
                    justPasted
                      ? { transitionDelay: `${idx * 85}ms` }
                      : isSuccessAnimated
                      ? { transitionDelay: `${idx * 40}ms` }
                      : undefined
                  }
                  className={`h-1 rounded-full transition-all duration-200 ${
                    isSuccessAnimated || digit
                      ? 'bg-gradient-to-r from-[#0A5363] to-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.45)]'
                      : 'bg-slate-200/80 dark:bg-slate-700/60'
                  }`}
                />
              ))}
            </div>

            {/* Fast One-Tap Paste, Copy & Clear Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-emerald-400/15">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePasteButtonClick}
                  disabled={isLoading || isSuccessAnimated}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  <ClipboardPaste className="w-3.5 h-3.5 shrink-0" />
                  <span>কোড পেস্ট করুন</span>
                </button>

                {filledCount > 0 && (
                  <button
                    type="button"
                    onClick={handleCopyOtpClick}
                    disabled={isLoading}
                    className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#0D2A33] border border-emerald-200 dark:border-emerald-400/30 hover:border-emerald-400 text-emerald-700 dark:text-emerald-300 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
                  >
                    {justCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>কপি হয়েছে</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                        <span>কপি</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {filledCount > 0 && !isLoading && !isSuccessAnimated && (
                <button
                  type="button"
                  onClick={handleClearDigits}
                  className="min-h-[36px] inline-flex items-center gap-1 px-2 py-1 rounded-xl text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  <X className="w-3 h-3 shrink-0" />
                  <span>মুছুন</span>
                </button>
              )}
            </div>

            {clipboardFeedback && (
              <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-500/30 rounded-xl px-2.5 py-1.5 leading-snug">
                {clipboardFeedback}
              </p>
            )}
          </div>

          {/* Animated Countdown Progress + Resend Action */}
          <div className="space-y-1.5 text-center">
            {countdown > 0 ? (
              <div className="inline-flex flex-col items-center gap-1.5 w-full">
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1.5">
                  <span>কোড পাননি? পুনরায় পাঠাতে পারবেন</span>
                  <span className="font-mono text-emerald-700 dark:text-emerald-300 font-bold bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-500/30 tabular-nums">
                    {formattedCountdown}
                  </span>
                </p>
                <div className="w-40 h-1 rounded-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#0A5363] to-[#10B981] transition-all duration-1000 ease-linear"
                    style={{ width: `${countdownProgress}%` }}
                  />
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                কোড না পেলে{' '}
                <button
                  type="button"
                  onClick={handleResendClick}
                  disabled={isResending || isSuccessAnimated}
                  className="font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 underline underline-offset-4 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isResending ? 'নতুন কোড পাঠানো হচ্ছে...' : 'পুনরায় ওটিপি পাঠান'}
                </button>
              </p>
            )}
          </div>

          {/* Primary Verify Button with Sheen */}
          <button
            type="submit"
            disabled={isLoading || isSuccessAnimated || !isFull}
            className={`relative overflow-hidden group w-full min-h-[48px] py-3 px-4 sm:px-6 rounded-2xl text-white font-bold text-xs sm:text-sm tracking-wide active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-75 disabled:cursor-not-allowed cursor-pointer ${
              isSuccessAnimated
                ? 'bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-500 shadow-[0_14px_30px_-6px_rgba(16,185,129,0.6)]'
                : 'bg-gradient-to-r from-[#0A5363] via-[#059669] to-[#10B981] hover:brightness-105 shadow-[0_12px_28px_-6px_rgba(5,150,105,0.48)] hover:shadow-[0_16px_34px_-6px_rgba(16,185,129,0.58)]'
            }`}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-[-20deg] animate-shimmer"
            />
            {isLoading ? (
              <>
                <RotateCcw className="relative z-10 w-4 h-4 shrink-0 animate-spin text-white" />
                <span className="relative z-10">যাচাই করা হচ্ছে...</span>
              </>
            ) : isSuccessAnimated ? (
              <>
                <CheckCircle2 className="relative z-10 w-4 h-4 shrink-0 text-white animate-pop-check" />
                <span className="relative z-10">সফলভাবে যাচাই হয়েছে!</span>
              </>
            ) : (
              <>
                <span className="relative z-10">OTP ভেরিফাই ও এগিয়ে যান</span>
                <ArrowRight className="relative z-10 w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </>
            )}
          </button>

          {/* Back / Change Identifier Action */}
          <div className="pt-0.5 text-center">
            <button
              type="button"
              onClick={onBack}
              disabled={isLoading || isSuccessAnimated}
              className="text-xs text-slate-500 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer inline-flex items-center justify-center gap-1 disabled:opacity-50"
            >
              <ArrowLeft className="w-3 h-3 shrink-0" />
              <span>ইমেইল বা ফোন নম্বর পরিবর্তন করুন</span>
            </button>
          </div>
        </form>
      </div>
    </motion.div>
  );
};

