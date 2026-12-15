import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowRight,
  AlertCircle,
  BellRing,
  CheckCircle2,
  ExternalLink,
  Mail,
  Phone,
  ArrowLeft,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { HasibLearnLogo } from '../common/HasibLearnLogo';
import { normalizeLocalizedDigits } from '../../utils/otpParser';
import { usePersistentDraft } from '../../hooks/usePersistentDraft';
import { OsNotificationStatus, otpHeadsUpService } from '../../services/otpHeadsUpService';
import {
  OtpVideoLockBadge,
  OtpVideoDigitBoxes,
  OtpVideoCountdownRing,
  OtpVideoVerificationStage,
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
  language?: 'en' | 'bn';
  backLabel?: string;
  showFullIdentifier?: boolean;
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
  title = 'OTP Verification',
  subtitle = 'A 6-digit verification code was sent to:',
  embedded = false,
  draftKey,
  language = 'en',
  backLabel,
  showFullIdentifier = false,
}) => {
  const isBn = language === 'bn';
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
  const [lockedDigits, setLockedDigits] = useState<string[] | null>(null);
  const [hasShaked, setHasShaked] = useState<boolean>(false);
  const [osNotifStatus, setOsNotifStatus] = useState<OsNotificationStatus>(() =>
    otpHeadsUpService.getOsNotificationStatus()
  );
  const [enablingOsNotif, setEnablingOsNotif] = useState<boolean>(false);
  const isEmail = identifier.includes('@');

  useEffect(() => {
    return otpHeadsUpService.subscribeStatus((next) => {
      setOsNotifStatus(next);
    });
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
    const verifiedSnapshot = [...digits];
    try {
      await onVerify(code);
      setLockedDigits(verifiedSnapshot);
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
      clearDigitsDraft(['', '', '', '', '', '']);
      setCountdown(60);
      setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 100);
    } catch (err: any) {
      const msg = String(err?.message || '');
      const waitMatch = msg.match(/(\d+)\s*(?:সেকেন্ড|seconds?)/i);
      if (waitMatch) {
        const secs = Math.min(60, Math.max(1, parseInt(waitMatch[1], 10)));
        setCountdown(secs);
      }
    } finally {
      setIsResending(false);
      inFlightResendRef.current = false;
    }
  };

  const displayDigits = isSuccessAnimated && lockedDigits ? lockedDigits : digits;
  const filledCount = displayDigits.filter((d) => d.length === 1).length;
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
        <div className="flex items-center justify-between gap-1.5 border-b border-emerald-100/80 dark:border-emerald-400/15 px-3.5 sm:px-5 py-2 bg-gradient-to-r from-[#F2FBF8] via-white to-[#ECFDF5] dark:from-[#09242B]/85 dark:via-[#07181E]/85 dark:to-[#09242B]/85">
          <button
            type="button"
            onClick={onBack}
            disabled={isLoading || isSuccessAnimated}
            className="shrink-0 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer group disabled:opacity-50 disabled:cursor-not-allowed"
            title="Go back"
          >
            <div className="w-6.5 h-6.5 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center shrink-0 group-hover:border-emerald-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-all">
              <ArrowLeft className="w-3.5 h-3.5" />
            </div>
            <span className="whitespace-nowrap">{isBn ? 'ফিরে যান' : 'Back'}</span>
          </button>

          <div className="flex items-center gap-1.5 min-w-0">
            <HasibLearnLogo variant="icon" size="xs" animated />
            <span className="text-sm font-extrabold text-slate-900 dark:text-white font-english tracking-tight truncate">
              Hasib <span className="hl-color-flow-text">Learn</span>
            </span>
          </div>

          <span className="shrink-0 whitespace-nowrap text-[10px] font-bold px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-900/50 border border-emerald-200/70 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 tracking-wide">
            Secure OTP
          </span>
        </div>
      )}

      <div className={embedded ? 'pt-0.5 pb-1' : 'p-3.5 sm:p-4'}>
        <AnimatePresence mode="wait" initial={false}>
          {isLoading || isSuccessAnimated ? (
            <motion.div
              key="video-otp-verifying-stage"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.25 }}
            >
              <OtpVideoVerificationStage
                isLoading={isLoading}
                isVerified={isSuccessAnimated}
                language={language}
              />
            </motion.div>
          ) : (
            <motion.div
              key="video-otp-input-stage"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
            >
              {/* Compact Lock Badge & Header */}
              <div className="relative z-10 flex flex-col items-center text-center mb-2.5">
                <div className="mb-1.5">
                  <OtpVideoLockBadge
                    isUnlocked={false}
                    isLoading={false}
                    hasError={hasShaked}
                    size="sm"
                  />
                </div>

                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight text-center leading-tight">
                  {title}
                </h2>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 max-w-xs leading-snug">
                  {subtitle}
                </p>
                <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-[#09242B] dark:to-[#07181E] border border-emerald-200/90 dark:border-emerald-400/30 shadow-2xs">
                  {isEmail ? (
                    <Mail className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <Phone className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  )}
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 tracking-wide text-[11px] break-all">
                    {showFullIdentifier ? identifier : maskIdentifier(identifier)}
                  </span>
                </div>

                <p className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                  {isBn
                    ? isEmail
                      ? 'ইনবক্সে না পেলে Spam/Junk ফোল্ডার চেক করুন।'
                      : '৬ সংখ্যার কোডের জন্য SMS ইনবক্স চেক করুন।'
                    : isEmail
                    ? 'Not in Inbox? Please check your Spam/Junk folder.'
                    : 'Check your mobile SMS inbox for the 6-digit code.'}
                </p>

                {(osNotifStatus === 'default' || osNotifStatus === 'native_prompt') && (
                  <button
                    type="button"
                    disabled={enablingOsNotif}
                    onClick={async () => {
                      setEnablingOsNotif(true);
                      try {
                        const next = await otpHeadsUpService.requestNotificationPermissionSafely();
                        setOsNotifStatus(next);
                        if (next === 'granted' || next === 'native_granted') {
                          otpHeadsUpService.retriggerOsNotification();
                        }
                      } finally {
                        setEnablingOsNotif(false);
                      }
                    }}
                    className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/70 border border-emerald-200/80 dark:border-emerald-500/30 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <BellRing className="w-3 h-3 shrink-0" />
                    <span>
                      {isBn
                        ? enablingOsNotif
                          ? 'অ্যালার্ট চালু হচ্ছে...'
                          : 'ফোনের নোটিফিকেশনে অ্যালার্ট দেখুন'
                        : enablingOsNotif
                        ? 'Enabling alerts...'
                        : 'Show Alerts in Notification Shade'}
                    </span>
                  </button>
                )}

                {osNotifStatus === 'iframe_blocked' && (
                  <a
                    href={typeof window !== 'undefined' ? window.location.href : '/'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/70 border border-emerald-200/80 dark:border-emerald-500/30 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300 transition-colors cursor-pointer"
                  >
                    <span>
                      {isBn
                        ? 'অ্যালার্টের জন্য নতুন ট্যাবে খুলুন'
                        : 'Open Full Tab for System Alerts'}
                    </span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                )}

                {osNotifStatus === 'denied' && (
                  <p className="mt-1 text-[10px] text-slate-400 dark:text-slate-500 leading-snug">
                    {isBn
                      ? 'সিস্টেম নোটিফিকেশন বন্ধ রয়েছে — ব্রাউজার সেটিংস থেকে চালু করতে পারেন।'
                      : 'System notifications are blocked in site settings.'}
                  </p>
                )}
              </div>

              {/* Feedback Alerts */}
              {errorMessage && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="relative z-10 mb-2 p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/35 text-rose-700 dark:text-rose-200 text-[11px] flex items-start gap-1.5"
                >
                  <AlertCircle className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
                  <span className="leading-snug break-words">{errorMessage}</span>
                </motion.div>
              )}

              {successMessage && !errorMessage && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="relative z-10 mb-2 p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/35 text-emerald-700 dark:text-emerald-200 text-[11px] flex items-start gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span className="leading-snug break-words">{successMessage}</span>
                </motion.div>
              )}

              {/* 6 Rounded Glass OTP Boxes */}
              <form onSubmit={handleSubmit} className="relative z-10 space-y-2.5">
                <div className="py-1 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 text-[11px]">
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      {isBn ? '৬ সংখ্যার ভেরিফিকেশন কোড লিখুন' : 'Enter 6-digit security code'}
                    </span>
                    {filledCount > 0 && (
                      <button
                        type="button"
                        onClick={handleClearDigits}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/35 text-[10.5px] font-semibold transition-colors cursor-pointer"
                      >
                        <X className="w-3 h-3 shrink-0" />
                        <span>{isBn ? 'মুছুন' : 'Clear'}</span>
                      </button>
                    )}
                  </div>

                  <OtpVideoDigitBoxes
                    digits={displayDigits}
                    inputRefs={inputRefs}
                    onDigitChange={handleDigitChange}
                    onKeyDown={handleKeyDown}
                    isLoading={isLoading}
                    isVerified={isSuccessAnimated}
                    hasError={hasShaked}
                    compact
                    ariaLabelPrefix={isBn ? 'ডিজিট' : 'Digit'}
                  />
                </div>

                {/* Circular SVG Ring Countdown / Resend Action */}
                <div className="flex items-center justify-center text-center">
                  {countdown > 0 ? (
                    <OtpVideoCountdownRing
                      seconds={countdown}
                      totalSeconds={60}
                      label={isBn ? 'পুনরায় কোড পাঠাতে' : 'Resend code in'}
                    />
                  ) : (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-center gap-1">
                      <span>{isBn ? 'কোড পাননি?' : "Didn't receive the code?"}</span>
                      <button
                        type="button"
                        onClick={handleResendClick}
                        disabled={isResending}
                        className="inline-flex items-center min-h-[28px] px-2 py-0.5 rounded-lg font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/35 underline underline-offset-4 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {isBn
                          ? isResending
                            ? 'নতুন ওটিপি পাঠানো হচ্ছে...'
                            : 'আবার ওটিপি পাঠান'
                          : isResending
                          ? 'Sending new OTP...'
                          : 'Resend OTP'}
                      </button>
                    </p>
                  )}
                </div>

                {/* Primary Verify Button */}
                <button
                  type="submit"
                  disabled={!isFull}
                  className="relative overflow-hidden group w-full min-h-[42px] py-2.5 px-4 rounded-xl text-white font-bold text-xs sm:text-sm tracking-wide active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer bg-gradient-to-r from-[#0A5363] via-[#059669] to-[#10B981] hover:brightness-105 shadow-[0_10px_24px_-6px_rgba(5,150,105,0.45)] hover:shadow-[0_14px_28px_-6px_rgba(16,185,129,0.55)]"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-[-20deg] animate-shimmer"
                  />
                  <span className="relative z-10">
                    {isBn ? 'ওটিপি যাচাই করে এগিয়ে যান' : 'Verify OTP & Continue'}
                  </span>
                  <ArrowRight className="relative z-10 w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </button>

                {/* Back / Change Identifier Action */}
                <div className="pt-0.5 text-center">
                  <button
                    type="button"
                    disabled={isLoading || isSuccessAnimated}
                    onClick={onBack}
                    className="text-[11px] text-slate-500 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer inline-flex items-center justify-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ArrowLeft className="w-3 h-3 shrink-0" />
                    <span>
                      {backLabel ||
                        (isBn ? 'অন্য মাধ্যমে ফিরে যান' : 'Change email or mobile number')}
                    </span>
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
