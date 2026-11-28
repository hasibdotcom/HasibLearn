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
} from 'lucide-react';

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
  // Phone number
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
  subtitle = 'A 6-digit verification code has been sent to:',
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
  const isEmail = identifier.includes('@');

  // Trigger shake animation when an error occurs
  useEffect(() => {
    if (errorMessage) {
      setHasShaked(true);
      const timer = setTimeout(() => setHasShaked(false), 500);
      return () => clearTimeout(timer);
    }
  }, [errorMessage]);

  // Initial auto-focus on first input box
  useEffect(() => {
    const focusTimer = setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, 150);
    return () => clearTimeout(focusTimer);
  }, []);

  // 60-second Countdown Timer
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const handleDigitChange = (index: number, val: string) => {
    // Strip non-digits
    const clean = val.replace(/\D/g, '');

    // Handle full paste (e.g. user pasted multi-digit code)
    if (clean.length > 1) {
      const pastedChars = clean.slice(0, 6).split('');
      const nextDigits = [...digits];
      pastedChars.forEach((c, i) => {
        if (i < 6) nextDigits[i] = c;
      });
      setDigits(nextDigits);

      const targetIdx = Math.min(pastedChars.length, 5);
      inputRefs.current[targetIdx]?.focus();
      return;
    }

    const nextDigits = [...digits];
    nextDigits[index] = clean;
    setDigits(nextDigits);

    // Auto-advance to next input box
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
      // error is surfaced via props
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

  // Format countdown into 00:XX
  const formattedCountdown = `00:${countdown.toString().padStart(2, '0')}`;
  const isFull = digits.every((d) => d.length === 1);

  return (
    <div
      data-testid="glassy-otp-card"
      data-embedded={embedded ? 'true' : 'false'}
      className={
        embedded
          ? `relative w-full transition-all duration-300 ${hasShaked ? 'animate-shake' : ''}`
          : `relative w-full max-w-md mx-auto rounded-3xl bg-white/95 dark:bg-[#0B1530]/92 backdrop-blur-2xl border border-blue-100 dark:border-blue-400/20 shadow-[0_24px_64px_-16px_rgba(30,64,175,0.14),0_8px_24px_-8px_rgba(15,23,42,0.06)] dark:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.85),0_0_45px_rgba(37,99,235,0.22)] overflow-hidden transition-all duration-300 ${
              hasShaked ? 'animate-shake' : ''
            }`
      }
    >
      {/* 1. Header with Official Brand Identity & Navigation (Standalone only) */}
      {!embedded && (
        <div className="flex items-center justify-between gap-1.5 border-b border-blue-100/80 dark:border-blue-400/15 px-3.5 sm:px-7 py-3.5 sm:py-4 bg-gradient-to-r from-[#F5F9FF] via-white to-[#F2F7FF] dark:from-[#0F1E42]/80 dark:via-[#0B1530]/80 dark:to-[#0F1E42]/80">
          <button
            type="button"
            onClick={onBack}
            className="shrink-0 flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer group"
            title="Back to previous step"
          >
            <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center shrink-0 group-hover:border-blue-400 group-hover:text-blue-600 dark:group-hover:text-sky-400 transition-all">
              <ArrowLeft className="w-3.5 h-3.5" />
            </div>
            <span className="whitespace-nowrap">Back</span>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg overflow-hidden shadow-xs flex items-center justify-center shrink-0">
              <img
                src="/assets/branding/hasiblearn-logo-icon.png"
                alt="HasibLearn"
                width="28"
                height="28"
                className="w-full h-full object-contain rounded-lg"
              />
            </div>
            <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white font-english tracking-tight truncate">
              Hasib<span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-sky-500 dark:from-sky-400 dark:to-blue-400">Learn</span>
            </span>
          </div>

          <span className="shrink-0 whitespace-nowrap text-[10px] font-bold text-blue-600 dark:text-sky-300 font-english tracking-wider uppercase">
            OTP Verify
          </span>
        </div>
      )}

      <div className={embedded ? 'pt-1 pb-2' : 'p-4 sm:p-8'}>
        {/* 2. Security Shield / Key Header Icon */}
        <div className="relative z-10 flex flex-col items-center text-center mb-5 sm:mb-6">
          <div className="relative mb-3">
            <div className="absolute -inset-2 bg-gradient-to-r from-blue-500/20 via-sky-400/20 to-indigo-500/20 rounded-2xl blur-lg pointer-events-none" />
            <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-blue-50 to-sky-100/80 dark:from-[#11244D] dark:to-[#0A1633] border border-blue-200 dark:border-blue-400/35 flex items-center justify-center shadow-[0_8px_22px_rgba(37,99,235,0.15)]">
              {isEmail ? (
                <Mail className="w-7 h-7 sm:w-8 sm:h-8 text-blue-600 dark:text-sky-400" />
              ) : (
                <Phone className="w-7 h-7 sm:w-8 sm:h-8 text-blue-600 dark:text-sky-400" />
              )}
              <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-blue-600 border-2 border-white dark:border-[#0B1530] flex items-center justify-center">
                <Lock className="w-2.5 h-2.5 text-white" />
              </div>
            </div>
          </div>

          <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center justify-center gap-1.5 font-english text-center">
            {title}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 max-w-xs leading-relaxed font-english">
            {subtitle} <br />
            <span className="font-mono font-bold text-blue-700 dark:text-sky-300 tracking-wide text-xs sm:text-sm bg-blue-50 dark:bg-blue-950/60 px-2.5 py-0.5 rounded-md border border-blue-200 dark:border-blue-500/30 inline-block max-w-full break-all mt-1.5">
              {maskIdentifier(identifier)}
            </span>
          </p>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 font-english leading-relaxed">
            {isEmail
              ? 'Please check your inbox as well as your Spam/Junk folder.'
              : 'Please check your mobile SMS inbox for the verification code.'}
          </p>
        </div>

        {/* 3. Feedback Messages */}
        {errorMessage && (
          <div className="relative z-10 mb-4 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/35 text-rose-700 dark:text-rose-200 text-xs flex items-start gap-2.5 animate-in fade-in duration-200 font-english">
            <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
            <span className="leading-snug break-words">{errorMessage}</span>
          </div>
        )}

        {successMessage && !errorMessage && (
          <div className="relative z-10 mb-4 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/35 text-emerald-700 dark:text-emerald-200 text-xs flex items-start gap-2.5 animate-in fade-in duration-200 font-english">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <span className="leading-snug break-words">{successMessage}</span>
          </div>
        )}

        {/* 4. 6-Digit Input Boxes */}
        <form onSubmit={handleSubmit} className="relative z-10 space-y-5 sm:space-y-6">
          <div className="grid grid-cols-6 gap-1.5 sm:gap-2.5 w-full max-w-[330px] mx-auto">
            {digits.map((digit, idx) => (
              <div key={idx} className="relative group min-w-0">
                <input
                  ref={(el) => {
                    inputRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  onPaste={handlePaste}
                  autoComplete="one-time-code"
                  aria-label={`Digit ${idx + 1}`}
                  className={`w-full h-12 sm:h-14 min-w-0 text-center text-lg sm:text-2xl font-mono font-black rounded-xl sm:rounded-2xl border transition-all duration-200 text-slate-900 dark:text-white focus:outline-none ${
                    digit
                      ? 'border-blue-600 dark:border-sky-400 bg-blue-50/70 dark:bg-[#10224A] shadow-[0_4px_14px_rgba(37,99,235,0.18)] scale-[1.02]'
                      : 'border-slate-200 dark:border-blue-400/20 bg-[#F8FAFC] dark:bg-[#081128]/90 hover:border-blue-300 dark:hover:border-blue-400/45'
                  } focus:border-blue-600 dark:focus:border-sky-400 focus:ring-4 focus:ring-blue-500/15 focus:scale-[1.04]`}
                />
              </div>
            ))}
          </div>

          {/* 5. Countdown Timer and Resend Action */}
          <div className="text-center font-english">
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Didn&apos;t receive the code?{' '}
              {countdown > 0 ? (
                <span className="font-semibold text-blue-700 dark:text-sky-300 inline-flex flex-wrap items-center justify-center gap-1">
                  <span>Resend available in</span>
                  <span className="font-mono text-blue-600 dark:text-sky-300 font-bold bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-500/30 tabular-nums">
                    {formattedCountdown}
                  </span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResendClick}
                  disabled={isResending}
                  className="font-bold text-blue-600 dark:text-sky-400 hover:text-blue-700 dark:hover:text-sky-300 underline underline-offset-4 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isResending ? 'Sending code...' : 'Resend OTP'}
                </button>
              )}
            </p>
          </div>

          {/* 6. Verify & Proceed Action Button */}
          <button
            type="submit"
            disabled={isLoading || !isFull}
            className="w-full min-h-[48px] py-3.5 px-4 sm:px-6 rounded-2xl bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#0284C7] hover:from-[#1E40AF] hover:via-[#1D4ED8] hover:to-[#0369A1] text-white font-bold text-xs sm:text-sm tracking-wide shadow-[0_12px_28px_-6px_rgba(37,99,235,0.45)] hover:shadow-[0_16px_34px_-6px_rgba(37,99,235,0.58)] active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer font-english"
          >
            {isLoading ? (
              <>
                <RotateCcw className="w-4 h-4 shrink-0 animate-spin text-white" />
                <span>Verifying Code...</span>
              </>
            ) : isSuccessAnimated ? (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0 text-white animate-bounce" />
                <span>Verified Successfully!</span>
              </>
            ) : (
              <>
                <span>Verify OTP &amp; Continue</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </>
            )}
          </button>

          {/* 7. Change Email / Phone Action */}
          <div className="pt-1 text-center">
            <button
              type="button"
              onClick={onBack}
              className="text-xs text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-sky-300 transition-colors cursor-pointer font-english inline-flex items-center justify-center gap-1"
            >
              <ArrowLeft className="w-3 h-3 shrink-0" />
              <span>Change Email or Phone Number</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
