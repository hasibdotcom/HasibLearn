import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  ArrowRight,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Mail,
  Phone,
  ArrowLeft,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { HasibLearnLogo } from '../common/HasibLearnLogo';
import { normalizeLocalizedDigits } from '../../utils/otpParser';
import { usePersistentDraft } from '../../hooks/usePersistentDraft';
import {
  OtpVaultEmblem,
  OtpDigitChambers,
  OtpCircularCountdown,
} from './OtpSecurityVisuals';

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
  draftKey?: string;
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
  draftKey,
}) => {
  const resolvedOtpDraftKey =
    draftKey ||
    `otp_digits_${(identifier || 'default').trim().toLowerCase().replace(/[^a-z0-9@._-]/g, '_')}`;
  const [digits, setDigits, clearDigitsDraft] = usePersistentDraft<string[]>(
    resolvedOtpDraftKey,
    ['', '', '', '', '', ''],
    { storage: 'session' }
  );
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const inFlightVerifyRef = useRef<boolean>(false);
  const inFlightResendRef = useRef<boolean>(false);
  const [countdown, setCountdown] = useState<number>(60);
  const [isResending, setIsResending] = useState<boolean>(false);
  const [isSuccessAnimated, setIsSuccessAnimated] = useState<boolean>(false);
  const [hasShaked, setHasShaked] = useState<boolean>(false);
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
    const clean = normalizeLocalizedDigits(val).replace(/\D/g, '').slice(-1);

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

  const handleClearDigits = () => {
    if (isLoading || isSuccessAnimated) return;
    clearDigitsDraft(['', '', '', '', '', '']);
    inputRefs.current[0]?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = digits.join('');
    if (code.length !== 6 || isLoading || isSuccessAnimated || inFlightVerifyRef.current) return;

    inFlightVerifyRef.current = true;
    try {
      await onVerify(code);
      clearDigitsDraft();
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
    try {
      await onResend();
      setCountdown(60);
      inputRefs.current[0]?.focus();
    } finally {
      setIsResending(false);
      inFlightResendRef.current = false;
    }
  };

  const filledCount = digits.filter((d) => d.length === 1).length;
  const isFull = filledCount === 6;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.975 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      data-testid="glassy-otp-card"
      data-embedded={embedded ? 'true' : 'false'}
      className={
        embedded
          ? 'relative w-full transition-all duration-300'
          : 'relative w-full max-w-md mx-auto rounded-3xl bg-white/95 dark:bg-[#07181E]/95 backdrop-blur-2xl border border-emerald-100 dark:border-emerald-400/20 shadow-[0_24px_64px_-16px_rgba(10,83,99,0.16),0_8px_24px_-8px_rgba(15,23,42,0.06)] dark:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.85),0_0_45px_rgba(16,185,129,0.22)] overflow-hidden transition-all duration-300'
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
        {/* Premier Gyroscopic Vault Header Visual */}
        <div className="relative z-10 flex flex-col items-center text-center mb-4">
          <div className="mb-2.5">
            <OtpVaultEmblem
              filledCount={filledCount}
              isLoading={isLoading}
              isVerified={isSuccessAnimated}
              hasError={hasShaked}
              channel={isEmail ? 'email' : 'phone'}
              size="md"
            />
          </div>

          <motion.div
            layout
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-500/30 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 mb-1.5"
          >
            <ShieldCheck className="w-3 h-3 shrink-0" />
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={
                  isSuccessAnimated
                    ? 'done'
                    : isLoading
                    ? 'loading'
                    : isFull
                    ? 'ready'
                    : 'idle'
                }
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
              >
                {isSuccessAnimated
                  ? 'ভেরিফিকেশন সম্পন্ন!'
                  : isLoading
                  ? 'নিরাপত্তা কোড যাচাই চলছে...'
                  : isFull
                  ? '৬ সংখ্যা প্রস্তুত — যাচাই করুন'
                  : 'টু-স্টেপ ভেরিফিকেশন'}
              </motion.span>
            </AnimatePresence>
          </motion.div>

          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight text-center">
            {isSuccessAnimated ? 'ওটিপি সফলভাবে যাচাই হয়েছে!' : title}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-xs leading-relaxed">
            {isSuccessAnimated
              ? 'আপনাকে নিরাপদে পরবর্তী ধাপে নিয়ে যাওয়া হচ্ছে...'
              : subtitle}
          </p>
          <div className="mt-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-[#09242B] dark:to-[#07181E] border border-emerald-200/90 dark:border-emerald-400/30 shadow-2xs">
            {isEmail ? (
              <Mail className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            )}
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

        {/* Premier Choreographed 6-Chamber Verification Form */}
        <form onSubmit={handleSubmit} className="relative z-10 space-y-4">
          <div
            className={`relative overflow-hidden p-3.5 sm:p-4 rounded-2xl bg-gradient-to-b from-slate-50/95 via-white to-emerald-50/50 dark:from-[#051419] dark:via-[#071B22] dark:to-[#09242C] border shadow-inner space-y-3 transition-all duration-300 ${
              hasShaked
                ? 'border-rose-400 dark:border-rose-500 ring-2 ring-rose-500/20'
                : isSuccessAnimated
                ? 'border-emerald-500 dark:border-emerald-400 ring-2 ring-emerald-500/25 shadow-[0_0_28px_-4px_rgba(16,185,129,0.4)]'
                : isFull
                ? 'border-emerald-500/80 dark:border-emerald-400/70 shadow-[0_0_24px_-6px_rgba(16,185,129,0.3)]'
                : isLoading
                ? 'border-emerald-400/70 dark:border-emerald-400/50'
                : 'border-slate-200/90 dark:border-emerald-400/20'
            }`}
          >
            {/* Verifying Holographic Scanning Beam */}
            {isLoading && !isSuccessAnimated && (
              <div
                aria-hidden="true"
                className="hl-otp-scan-beam pointer-events-none absolute inset-y-0 left-0 w-1/3 z-20"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(16, 185, 129, 0.28) 50%, transparent 100%)',
                }}
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 text-[11px]">
              <span className="font-bold text-slate-700 dark:text-slate-200">
                ৬ সংখ্যার নিরাপত্তা কোড লিখুন
              </span>
              <div className="flex items-center gap-2">
                {filledCount > 0 && !isLoading && !isSuccessAnimated && (
                  <button
                    type="button"
                    onClick={handleClearDigits}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/35 text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    <X className="w-3 h-3 shrink-0" />
                    <span>মুছুন</span>
                  </button>
                )}
                <span
                  className={`font-mono font-bold tabular-nums px-2 py-0.5 rounded-md border ${
                    isSuccessAnimated || isFull
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-100/80 dark:bg-slate-800/70 border-slate-200/70 dark:border-slate-700 text-teal-700 dark:text-emerald-300'
                  }`}
                >
                  {isSuccessAnimated ? 'যাচাই হয়েছে ✓' : `${filledCount}/6`}
                </span>
              </div>
            </div>

            <OtpDigitChambers
              digits={digits}
              inputRefs={inputRefs}
              onDigitChange={handleDigitChange}
              onKeyDown={handleKeyDown}
              isLoading={isLoading}
              isVerified={isSuccessAnimated}
              hasError={hasShaked}
              layoutIdPrefix={`otp-card-${resolvedOtpDraftKey}`}
              ariaLabelPrefix="Digit"
            />
          </div>

          {/* Animated Circular Countdown + Resend Action */}
          <div className="flex items-center justify-center text-center">
            {countdown > 0 ? (
              <div className="inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>পুনরায় কোড পাঠাতে পারবেন</span>
                <OtpCircularCountdown seconds={countdown} totalSeconds={60} />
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
            className={`relative overflow-hidden group w-full min-h-[48px] py-3 px-4 sm:px-6 rounded-2xl text-white font-bold text-xs sm:text-sm tracking-wide active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer ${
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
