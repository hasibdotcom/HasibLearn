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
} from 'lucide-react';
import { motion } from 'motion/react';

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
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const isEmail = identifier.includes('@');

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

  const handleDigitChange = (index: number, val: string) => {
    const clean = val.replace(/\D/g, '');

    if (clean.length > 1) {
      const pastedChars = clean.slice(0, 6).split('');
      const nextDigits = ['', '', '', '', '', ''];
      pastedChars.forEach((c, i) => {
        if (i < 6) nextDigits[i] = c;
      });
      setDigits(nextDigits);
      setJustPasted(true);
      setTimeout(() => setJustPasted(false), 1600);

      const targetIdx = Math.min(pastedChars.length, 5);
      inputRefs.current[targetIdx]?.focus();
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

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pastedData) return;

    const nextDigits = [...digits];
    for (let i = 0; i < 6; i++) {
      nextDigits[i] = pastedData[i] || '';
    }
    setDigits(nextDigits);
    setJustPasted(true);
    setTimeout(() => setJustPasted(false), 1600);

    const nextFocusIndex = Math.min(pastedData.length, 5);
    inputRefs.current[nextFocusIndex]?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = digits.join('');
    if (code.length !== 6 || isLoading || inFlightVerifyRef.current) return;

    inFlightVerifyRef.current = true;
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
    if (countdown > 0 || isResending || inFlightResendRef.current) return;
    inFlightResendRef.current = true;
    setIsResending(true);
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
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      data-testid="glassy-otp-card"
      data-embedded={embedded ? 'true' : 'false'}
      className={
        embedded
          ? `relative w-full transition-all duration-300 ${hasShaked ? 'animate-shake' : ''}`
          : `relative w-full max-w-md mx-auto rounded-3xl bg-white/95 dark:bg-[#0B1530]/95 backdrop-blur-2xl border border-blue-100 dark:border-blue-400/20 shadow-[0_24px_64px_-16px_rgba(30,64,175,0.16),0_8px_24px_-8px_rgba(15,23,42,0.06)] dark:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.85),0_0_45px_rgba(37,99,235,0.22)] overflow-hidden transition-all duration-300 ${
              hasShaked ? 'animate-shake' : ''
            }`
      }
    >
      {/* Top Premier Accent Line (Standalone) */}
      {!embedded && (
        <div className="h-1 w-full bg-gradient-to-r from-[#1D4ED8] via-[#0EA5E9] to-[#3B82F6]" />
      )}

      {/* Header with Brand Identity & Back (Standalone only) */}
      {!embedded && (
        <div className="flex items-center justify-between gap-1.5 border-b border-blue-100/80 dark:border-blue-400/15 px-3.5 sm:px-6 py-3 bg-gradient-to-r from-[#F5F9FF] via-white to-[#F2F7FF] dark:from-[#0F1E42]/85 dark:via-[#0B1530]/85 dark:to-[#0F1E42]/85">
          <button
            type="button"
            onClick={onBack}
            className="shrink-0 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-sky-400 transition-colors cursor-pointer group"
            title="আগের ধাপে ফিরুন"
          >
            <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center shrink-0 group-hover:border-blue-400 group-hover:text-blue-600 dark:group-hover:text-sky-400 transition-all">
              <ArrowLeft className="w-3.5 h-3.5" />
            </div>
            <span className="whitespace-nowrap">ফিরে যান</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/assets/branding/hasiblearn-logo-icon-64.png"
              alt="HasibLearn"
              width="26"
              height="26"
              className="w-6.5 h-6.5 object-contain rounded-lg shrink-0"
            />
            <span className="text-sm font-extrabold text-slate-900 dark:text-white font-english tracking-tight truncate">
              Hasib<span className="text-blue-600 dark:text-sky-400">Learn</span>
            </span>
          </div>

          <span className="shrink-0 whitespace-nowrap text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/50 border border-blue-200/70 dark:border-blue-500/30 text-blue-700 dark:text-sky-300 tracking-wide">
            নিরাপদ OTP
          </span>
        </div>
      )}

      <div className={embedded ? 'pt-0.5 pb-1' : 'p-4 sm:p-6'}>
        {/* Sleek Header Visual */}
        <div className="relative z-10 flex flex-col items-center text-center mb-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            className="relative mb-2.5"
          >
            <div className="absolute -inset-2 bg-gradient-to-r from-blue-500/20 via-cyan-400/20 to-indigo-500/20 rounded-2xl blur-md pointer-events-none" />
            <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-[#1D4ED8] via-[#2563EB] to-[#0EA5E9] text-white flex items-center justify-center shadow-[0_10px_24px_-6px_rgba(37,99,235,0.45)] border border-white/25">
              {isEmail ? (
                <Mail className="w-6 h-6 sm:w-7 sm:h-7" />
              ) : (
                <Phone className="w-6 h-6 sm:w-7 sm:h-7" />
              )}
              <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white dark:border-[#0B1530] flex items-center justify-center shadow-xs">
                <Lock className="w-2.5 h-2.5 text-white" />
              </div>
            </div>
          </motion.div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-500/30 text-[10px] font-bold text-blue-700 dark:text-sky-300 mb-1.5">
            <ShieldCheck className="w-3 h-3" />
            <span>টু-স্টেপ ভেরিফিকেশন</span>
          </div>

          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight text-center">
            {title}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-xs leading-relaxed">
            {subtitle}
          </p>
          <div className="mt-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-gradient-to-r from-blue-50 to-sky-50 dark:from-[#0F1E42] dark:to-[#0A1633] border border-blue-200/90 dark:border-blue-400/30 shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span className="font-mono font-bold text-blue-700 dark:text-sky-300 tracking-wide text-xs break-all">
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
        {errorMessage && (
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
          <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-b from-slate-50/90 to-blue-50/40 dark:from-[#09132B] dark:to-[#0C1938] border border-slate-200/90 dark:border-blue-400/20 shadow-inner space-y-2.5">
            <div className="flex items-center justify-between px-0.5 text-[10.5px]">
              <span className="font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-blue-500" />
                <span>৬ সংখ্যার কোড লিখুন বা পেস্ট করুন</span>
              </span>
              <span
                className={`font-mono font-bold tabular-nums ${
                  isFull ? 'text-emerald-600 dark:text-emerald-400' : 'text-blue-600 dark:text-sky-400'
                }`}
              >
                {justPasted ? 'পেস্ট হয়েছে ✓' : `${filledCount}/6`}
              </span>
            </div>

            <div className="grid grid-cols-6 gap-1.5 sm:gap-2 w-full">
              {digits.map((digit, idx) => {
                const isFocused = focusedIndex === idx;
                return (
                  <motion.div
                    key={idx}
                    animate={{
                      scale: digit ? 1.03 : isFocused ? 1.02 : 1,
                    }}
                    transition={{ type: 'spring', stiffness: 450, damping: 26 }}
                    className="relative min-w-0"
                  >
                    <input
                      ref={(el) => {
                        inputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={1}
                      value={digit}
                      onFocus={() => setFocusedIndex(idx)}
                      onChange={(e) => handleDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(idx, e)}
                      onPaste={handlePaste}
                      autoComplete="one-time-code"
                      aria-label={`Digit ${idx + 1}`}
                      className={`w-full h-12 sm:h-13 min-w-0 text-center text-lg sm:text-xl font-mono font-black rounded-xl border-2 transition-all duration-150 text-slate-900 dark:text-white focus:outline-none ${
                        digit
                          ? 'border-blue-600 dark:border-sky-400 bg-white dark:bg-[#102450] shadow-[0_6px_16px_-4px_rgba(37,99,235,0.28)] text-blue-700 dark:text-sky-300'
                          : 'border-slate-200 dark:border-blue-400/20 bg-white/95 dark:bg-[#081128] hover:border-blue-300 dark:hover:border-blue-400/45'
                      } focus:border-blue-600 dark:focus:border-sky-400 focus:ring-4 focus:ring-blue-500/15`}
                    />
                  </motion.div>
                );
              })}
            </div>

            {/* Live 6-segment indicator */}
            <div className="grid grid-cols-6 gap-1.5 pt-0.5">
              {digits.map((digit, idx) => (
                <div
                  key={idx}
                  className={`h-1 rounded-full transition-all duration-200 ${
                    digit
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-500 shadow-[0_0_8px_rgba(14,165,233,0.45)]'
                      : 'bg-slate-200/80 dark:bg-slate-700/60'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Animated Countdown Progress + Resend Action */}
          <div className="space-y-1.5 text-center">
            {countdown > 0 ? (
              <div className="inline-flex flex-col items-center gap-1.5 w-full">
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1.5">
                  <span>কোড পাননি? পুনরায় পাঠাতে পারবেন</span>
                  <span className="font-mono text-blue-700 dark:text-sky-300 font-bold bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-md border border-blue-200 dark:border-blue-500/30 tabular-nums">
                    {formattedCountdown}
                  </span>
                </p>
                <div className="w-40 h-1 rounded-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-600 to-cyan-400 transition-all duration-1000 ease-linear"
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
                  disabled={isResending}
                  className="font-bold text-blue-600 dark:text-sky-400 hover:text-blue-700 dark:hover:text-sky-300 underline underline-offset-4 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isResending ? 'নতুন কোড পাঠানো হচ্ছে...' : 'পুনরায় ওটিপি পাঠান'}
                </button>
              </p>
            )}
          </div>

          {/* Primary Verify Button with Sheen */}
          <button
            type="submit"
            disabled={isLoading || !isFull}
            className="relative overflow-hidden group w-full min-h-[48px] py-3 px-4 sm:px-6 rounded-2xl bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#0284C7] hover:from-[#1E40AF] hover:via-[#1D4ED8] hover:to-[#0369A1] text-white font-bold text-xs sm:text-sm tracking-wide shadow-[0_12px_28px_-6px_rgba(37,99,235,0.48)] hover:shadow-[0_16px_34px_-6px_rgba(37,99,235,0.6)] active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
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
                <CheckCircle2 className="relative z-10 w-4 h-4 shrink-0 text-white animate-bounce" />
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
              className="text-xs text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-sky-300 transition-colors cursor-pointer inline-flex items-center justify-center gap-1"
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
