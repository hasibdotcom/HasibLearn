import React, { useState, useEffect, useRef } from 'react';
import {
  Mail,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  RotateCcw,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  ClipboardPaste,
  Copy,
  Check,
  X,
  Sparkles,
} from 'lucide-react';
import { ScreenType } from '../../types';
import { authService } from '../../services/authService';
import { navigationService } from '../../services/navigationService';
import {
  normalizeIdentifier,
  getPasswordStrengthChecks,
  validateStrongPassword,
} from '../../utils/authValidation';
import { extractOtpDigits, normalizeLocalizedDigits } from '../../utils/otpParser';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { WaterDropletsBackground } from '../auth/WaterDropletsBackground';
import { HasibLearnLogo } from '../common/HasibLearnLogo';

interface ForgotPasswordScreenProps {
  onNavigate: (screen: ScreenType, payload?: any) => void;
  initialIdentifier?: string;
  isLoggedIn?: boolean;
  onBack?: () => void;
}

export const ForgotPasswordScreen: React.FC<ForgotPasswordScreenProps> = ({
  onNavigate,
  initialIdentifier = '',
  isLoggedIn = false,
  onBack,
}) => {
  useEditablePage(
    {
      pageKey: 'forgot_password',
      pageTitleBn: 'Password Reset',
      pageType: 'auth',
    },
    {
      pageTitleBn: 'Password Reset',
      pageType: 'auth',
    }
  );

  // Form states: Identifier (Email or Mobile Number)
  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);

  useEffect(() => {
    if (initialIdentifier && !identifier) {
      setIdentifier(initialIdentifier);
    }
  }, [initialIdentifier]);

  // Refs for Autofill resilience
  const identifierInputRef = useRef<HTMLInputElement>(null);
  const [submittedIdentifier, setSubmittedIdentifier] = useState('');

  // New Password fields
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Flow step: 'input' | 'otp' | 'success'
  const [step, setStep] = useState<'input' | 'otp' | 'success'>('input');
  const [targetIdentifier, setTargetIdentifier] = useState('');

  // Status & Feedback
  const [isLoading, setIsLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [hasShaked, setHasShaked] = useState(false);
  const [justPasted, setJustPasted] = useState(false);
  const [pasteAnimKey, setPasteAnimKey] = useState(0);
  const [justCopied, setJustCopied] = useState(false);
  const [isOtpVerified, setIsOtpVerified] = useState(false);
  const [clipboardHint, setClipboardHint] = useState('');

  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const pasteTimerRef = useRef<number | null>(null);
  const inFlightRef = useRef(false);

  useEffect(() => {
    return () => {
      if (pasteTimerRef.current) {
        window.clearTimeout(pasteTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let timer: any;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  useEffect(() => {
    if (step === 'otp') {
      return navigationService.registerBackHandler(() => {
        setStep('input');
        setErrorMsg('');
        return true;
      });
    }
    if (step === 'input' && isLoggedIn && onBack) {
      return navigationService.registerBackHandler(() => {
        onBack();
        return true;
      });
    }
    return undefined;
  }, [step, isLoggedIn, onBack]);

  const triggerShake = () => {
    setHasShaked(true);
    setTimeout(() => setHasShaked(false), 500);
  };

  // STEP 1: Request Password Reset OTP
  const handleRequestOtp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isLoading || inFlightRef.current) return;

    setErrorMsg('');
    setStatusMsg('');

    const formElement = e.currentTarget;
    const formData = formElement ? new FormData(formElement) : null;

    const rawId =
      identifier || identifierInputRef.current?.value || (formData?.get('identifier') as string) || '';
    const cleanId = normalizeIdentifier(rawId);

    if (!cleanId) {
      setErrorMsg('Please enter your registered email address or mobile number.');
      triggerShake();
      identifierInputRef.current?.focus();
      return;
    }

    if (identifier !== cleanId) setIdentifier(cleanId);
    setSubmittedIdentifier(cleanId);
    inFlightRef.current = true;
    setIsLoading(true);

    try {
      const res = await authService.requestPasswordResetOtp(cleanId);
      setStatusMsg(res.message || 'A 6-digit password reset OTP has been sent to your address.');
      if (res.targetIdentifier) setTargetIdentifier(res.targetIdentifier);

      setCountdown(60);
      setStep('otp');
      setOtpDigits(['', '', '', '', '', '']);
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 150);
    } catch (err: any) {
      setErrorMsg(err?.message || 'No active account found matching the provided details.');
      triggerShake();
    } finally {
      setIsLoading(false);
      inFlightRef.current = false;
    }
  };

  const applyPastedOtp = (rawText: string): boolean => {
    const cleaned = extractOtpDigits(rawText, 6);
    if (!cleaned) return false;
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < 6; i++) next[i] = cleaned[i] || '';
    setOtpDigits(next);
    setClipboardHint('');
    if (pasteTimerRef.current) {
      window.clearTimeout(pasteTimerRef.current);
    }
    setJustPasted(true);
    setPasteAnimKey((prev) => prev + 1);
    pasteTimerRef.current = window.setTimeout(() => {
      setJustPasted(false);
    }, 3000);
    otpInputRefs.current[Math.min(Math.max(cleaned.length - 1, 0), 5)]?.focus();
    return true;
  };

  useEffect(() => {
    if (step !== 'otp') return;
    const handleWindowPaste = (e: ClipboardEvent) => {
      if (isLoading || isOtpVerified) return;
      const activeEl = document.activeElement as HTMLElement | null;
      const isOurOtpInput = otpInputRefs.current.some((el) => el === activeEl);
      const isOtherEditable =
        activeEl &&
        !isOurOtpInput &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.isContentEditable);
      if (isOtherEditable) return;

      const rawText = e.clipboardData?.getData('text') || '';
      if (!rawText) return;
      if (extractOtpDigits(rawText, 6)) {
        e.preventDefault();
        applyPastedOtp(rawText);
      }
    };
    window.addEventListener('paste', handleWindowPaste);
    return () => window.removeEventListener('paste', handleWindowPaste);
  }, [step, isLoading, isOtpVerified]);

  const handleOtpDigitChange = (index: number, val: string) => {
    const cleaned = normalizeLocalizedDigits(val).replace(/\D/g, '');
    setClipboardHint('');
    if (!cleaned) {
      const newDigits = [...otpDigits];
      newDigits[index] = '';
      setOtpDigits(newDigits);
      return;
    }

    if (cleaned.length > 1) {
      applyPastedOtp(cleaned);
      return;
    }

    const newDigits = [...otpDigits];
    newDigits[index] = cleaned;
    setOtpDigits(newDigits);

    if (index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLElement>) => {
    if (isLoading || isOtpVerified) return;
    const pasted = e.clipboardData.getData('text');
    if (!pasted) return;
    e.preventDefault();
    e.stopPropagation();
    if (!applyPastedOtp(pasted)) {
      setClipboardHint('No 6-digit OTP code found in pasted text.');
    }
  };

  const handlePasteOtpButton = async () => {
    if (isLoading || isOtpVerified) return;
    setClipboardHint('');
    try {
      if (!navigator.clipboard?.readText) {
        setClipboardHint('Tap & hold the first OTP box or press Ctrl+V to paste your code.');
        otpInputRefs.current[0]?.focus();
        return;
      }
      const text = await navigator.clipboard.readText();
      if (!applyPastedOtp(text)) {
        setClipboardHint('No 6-digit OTP code found in your clipboard.');
      }
    } catch {
      setClipboardHint('Clipboard permission blocked — tap & hold an OTP box or press Ctrl+V.');
      otpInputRefs.current[0]?.focus();
    }
  };

  const handleCopyOtpButton = async () => {
    const code = otpDigits.join('');
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setJustCopied(true);
      setClipboardHint('');
      setTimeout(() => setJustCopied(false), 1800);
    } catch {
      setClipboardHint('Unable to copy OTP code.');
    }
  };

  const handleClearOtp = () => {
    if (isLoading || isOtpVerified) return;
    if (pasteTimerRef.current) {
      window.clearTimeout(pasteTimerRef.current);
    }
    setJustPasted(false);
    setOtpDigits(['', '', '', '', '', '']);
    setClipboardHint('');
    otpInputRefs.current[0]?.focus();
  };

  // STEP 2: Verify OTP & Save New Password
  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || isOtpVerified || inFlightRef.current) return;

    setErrorMsg('');
    setStatusMsg('');
    setClipboardHint('');

    const code = otpDigits.join('');
    if (code.length !== 6) {
      setErrorMsg('Please enter the complete 6-digit OTP code.');
      triggerShake();
      return;
    }

    const pwdCheck = validateStrongPassword(newPassword);
    if (!pwdCheck.valid) {
      setErrorMsg(
        pwdCheck.error ||
          'New password must be more than 6 characters (8+ chars) with uppercase, lowercase, number, and symbol.'
      );
      triggerShake();
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setErrorMsg('New password and confirm password do not match.');
      triggerShake();
      return;
    }

    const effectiveId =
      submittedIdentifier || normalizeIdentifier(identifier || identifierInputRef.current?.value);

    inFlightRef.current = true;
    setIsLoading(true);
    try {
      const res = await authService.verifyPasswordResetOtp(
        effectiveId,
        code,
        newPassword.trim(),
        undefined,
        targetIdentifier || undefined
      );
      setIsOtpVerified(true);
      setStatusMsg(res.message || 'Password updated successfully!');
      setTimeout(() => {
        setIsOtpVerified(false);
        setStep('success');
      }, 850);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Invalid OTP code. Please try again.');
      triggerShake();
    } finally {
      setIsLoading(false);
      inFlightRef.current = false;
    }
  };

  return (
    <WaterDropletsBackground>
      <div className="relative z-10 w-full max-w-md mx-auto my-auto animate-auth-card font-english">
        {/* Top Header Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 sm:mb-4 px-1">
          <button
            type="button"
            onClick={() => {
              if (step === 'otp') {
                setStep('input');
                setErrorMsg('');
                return;
              }
              if (isLoggedIn && onBack) {
                onBack();
              } else {
                onNavigate('login');
              }
            }}
            className="flex items-center gap-1.5 sm:gap-2 cursor-pointer group text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors shrink-0"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-emerald-400/25 flex items-center justify-center text-slate-600 dark:text-slate-300 group-hover:border-emerald-500 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-all shrink-0 shadow-2xs">
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            </div>
            <span className="text-xs font-semibold whitespace-nowrap">
              {step === 'otp' ? 'Back' : isLoggedIn ? 'Back to Settings' : 'Back to Sign In'}
            </span>
          </button>

          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-emerald-700 dark:text-emerald-300 font-semibold shrink-0">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="whitespace-nowrap">Secure Password Reset</span>
          </div>
        </div>

        {/* Main Card */}
        <div
          className={`relative rounded-3xl bg-white/95 dark:bg-[#07181E]/92 backdrop-blur-2xl border border-emerald-100 dark:border-emerald-400/20 shadow-[0_24px_64px_-16px_rgba(10,83,99,0.14),0_8px_24px_-8px_rgba(15,23,42,0.06)] dark:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.85),0_0_45px_rgba(16,185,129,0.2)] overflow-hidden transition-all duration-300 ${
            hasShaked ? 'animate-error-shake ring-2 ring-rose-500/50' : ''
          }`}
        >
          {/* Top Brand Header matching Login & Signup */}
          <div className="flex items-center justify-between gap-2 border-b border-emerald-100/80 dark:border-emerald-400/15 px-4 sm:px-8 py-3.5 sm:py-4 bg-gradient-to-r from-[#F2FBF8] via-white to-[#ECFDF5] dark:from-[#09242B]/85 dark:via-[#07181E]/85 dark:to-[#09242B]/85">
            <button
              type="button"
              onClick={() => onNavigate('splash')}
              className="flex items-center gap-2 sm:gap-2.5 min-w-0 group cursor-pointer text-left"
              title="Back to Home"
            >
              <HasibLearnLogo variant="icon" size="sm" animated />
              <h1 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-1 font-english truncate">
                Hasib<span className="hl-color-flow-text">Learn</span>
              </h1>
            </button>
            <span className="shrink-0 whitespace-nowrap text-[10px] font-semibold text-teal-700/85 dark:text-emerald-300/85 font-english tracking-wide uppercase">
              Security Portal
            </span>
          </div>

          <div className="p-5 sm:p-8">
            {/* Error Message */}
            {errorMsg && (
              <div className="mb-4 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/35 text-rose-700 dark:text-rose-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Status Message */}
            {statusMsg && (
              <div className="mb-4 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/35 text-emerald-700 dark:text-emerald-200 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{statusMsg}</span>
              </div>
            )}

            {/* STEP 1: REQUEST OTP */}
            {step === 'input' && (
              <div>
                <div className="text-center mb-5">
                  <EditableElement
                    elementKey="forgot_step_title"
                    titleBn="Reset Password Header"
                    type="text"
                    initialData={{
                      titleBn: 'Reset Your Password',
                      icon: 'KeyRound',
                    }}
                  >
                    <div>
                      <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#0A5363] to-[#10B981] text-white font-black shadow-[0_8px_22px_rgba(16,185,129,0.3)] mb-2.5">
                        <KeyRound className="w-6 h-6" />
                      </div>
                      <h2 className="text-xl font-bold text-slate-900 dark:text-white">Reset Your Password</h2>
                    </div>
                  </EditableElement>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Receive a 6-digit OTP code on your registered email or mobile number to set a new password.
                  </p>
                </div>

                <form noValidate onSubmit={handleRequestOtp} className="space-y-4">
                  {/* Identifier (Email or Mobile) */}
                  <div className="space-y-1.5">
                    <label htmlFor="fp-identifier" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      Registered Email or Mobile Number <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative group">
                      <Mail className="w-4 h-4 text-emerald-600/80 dark:text-emerald-400/80 group-focus-within:text-emerald-600 dark:group-focus-within:text-emerald-400 transition-all duration-200 absolute left-3.5 top-3.5 pointer-events-none" />
                      <input
                        ref={identifierInputRef}
                        id="fp-identifier"
                        name="identifier"
                        type="text"
                        autoComplete="username email tel"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        disabled={isLoading}
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        onInput={(e) => {
                          const val = (e.target as HTMLInputElement).value;
                          if (val !== identifier) setIdentifier(val);
                        }}
                        onBlur={(e) => {
                          const norm = normalizeIdentifier(e.target.value);
                          if (norm && norm !== identifier) setIdentifier(norm);
                        }}
                        placeholder="e.g. student@example.com or 01712345678"
                        className="w-full pl-10 pr-3.5 py-3 bg-[#F8FAFC] dark:bg-[#051419]/90 hover:bg-white dark:hover:bg-[#0A2229] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-medium rounded-2xl border border-slate-200 dark:border-emerald-400/20 hover:border-emerald-300 focus:bg-white dark:focus:bg-[#0A2229] focus:border-emerald-600 dark:focus:border-emerald-400 focus:ring-4 focus:ring-emerald-500/12 outline-none transition-all"
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="relative w-full overflow-hidden group flex items-center justify-center gap-2 font-bold py-3.5 px-4 text-sm rounded-2xl text-white bg-gradient-to-r from-[#0A5363] via-[#059669] to-[#10B981] hover:brightness-105 shadow-[0_12px_28px_-6px_rgba(5,150,105,0.45)] hover:shadow-[0_16px_34px_-6px_rgba(16,185,129,0.55)] active:scale-[0.985] disabled:opacity-60 disabled:pointer-events-none transition-all duration-200 cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-[-20deg] animate-shimmer"
                    />

                    {isLoading ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                        <span>Sending OTP...</span>
                      </div>
                    ) : (
                      <>
                        <span>Send OTP &amp; Continue</span>
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}

            {/* STEP 2: VERIFY OTP + NEW PASSWORD */}
            {step === 'otp' && (
              <div>
                <div className="text-center mb-5">
                  <div className="relative inline-flex items-center justify-center mb-2.5 hl-otp-format-float">
                    <span
                      aria-hidden="true"
                      className="hl-otp-vault-orbit pointer-events-none -inset-2 rounded-[20px] border border-dashed border-emerald-400/40 dark:border-emerald-300/35 absolute"
                    />
                    {justPasted && !isOtpVerified && (
                      <div key={`fp-ring-${pasteAnimKey}`} aria-hidden="true" className="pointer-events-none absolute -inset-2.5">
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
                      </div>
                    )}
                    {isOtpVerified && (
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
                      className={`relative inline-flex items-center justify-center w-12 h-12 rounded-2xl text-white transition-all duration-300 ${
                        isOtpVerified || justPasted
                          ? 'bg-gradient-to-tr from-emerald-500 to-teal-500 shadow-[0_10px_28px_rgba(16,185,129,0.55)] scale-105'
                          : 'bg-gradient-to-tr from-[#0A5363] to-[#10B981] shadow-[0_8px_22px_rgba(16,185,129,0.3)]'
                      }`}
                    >
                      {isOtpVerified ? (
                        <svg
                          viewBox="0 0 24 24"
                          className="w-6 h-6 text-white"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M5 13l4 4L19 7" className="hl-otp-check-path" />
                        </svg>
                      ) : justPasted ? (
                        <Sparkles className="w-6 h-6 animate-pulse" />
                      ) : (
                        <ShieldCheck className={`w-6 h-6 ${isLoading ? 'animate-pulse' : ''}`} />
                      )}
                    </div>
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    {isOtpVerified ? 'OTP Verified!' : 'Enter OTP & New Password'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {isOtpVerified
                      ? 'Saving your new password securely...'
                      : <>Enter the 6-digit code sent to <span className="text-emerald-700 dark:text-emerald-400 font-semibold">{identifier}</span></>}
                  </p>
                </div>

                <form noValidate onSubmit={handleVerify} className="space-y-4">
                  {/* Premier OTP Inputs Box */}
                  <div
                    onPaste={handleOtpPaste}
                    className={`relative overflow-hidden p-3 sm:p-3.5 rounded-2xl bg-gradient-to-b from-slate-50/90 to-emerald-50/40 dark:from-[#051419] dark:to-[#081F26] border shadow-inner space-y-2.5 transition-all duration-300 ${
                      isOtpVerified
                        ? 'border-emerald-500 dark:border-emerald-400 ring-2 ring-emerald-500/20'
                        : justPasted
                        ? 'border-emerald-500 dark:border-emerald-400 ring-2 ring-emerald-400/30 shadow-[0_0_28px_-4px_rgba(16,185,129,0.38)]'
                        : isLoading
                        ? 'border-emerald-400/70 dark:border-emerald-400/50'
                        : 'border-slate-200/90 dark:border-emerald-400/20'
                    }`}
                  >
                    {isLoading && !isOtpVerified && (
                      <div
                        aria-hidden="true"
                        className="hl-otp-scan-beam pointer-events-none absolute inset-y-0 left-0 w-1/3 z-20"
                        style={{
                          background:
                            'linear-gradient(90deg, transparent 0%, rgba(16, 185, 129, 0.24) 50%, transparent 100%)',
                        }}
                      />
                    )}

                    {justPasted && !isOtpVerified && (
                      <div
                        key={`fp-sweep-${pasteAnimKey}`}
                        aria-hidden="true"
                        className="hl-otp-3s-sweep pointer-events-none absolute inset-y-0 left-0 w-2/5 z-20"
                        style={{
                          background:
                            'linear-gradient(90deg, transparent 0%, rgba(16, 185, 129, 0.28) 45%, rgba(45, 212, 191, 0.36) 55%, transparent 100%)',
                        }}
                      />
                    )}

                    <div className="flex items-center justify-between px-0.5 text-[11px]">
                      <span className="font-bold text-slate-700 dark:text-slate-300">
                        {justPasted ? 'All 6 digits pasted!' : <>6-Digit OTP Code <span className="text-rose-500">*</span></>}
                      </span>
                      <span
                        className={`font-mono font-bold tabular-nums ${
                          isOtpVerified || otpDigits.every((d) => d.length === 1)
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-teal-700 dark:text-emerald-300'
                        }`}
                      >
                        {isOtpVerified
                          ? 'Verified ✓'
                          : justPasted
                          ? 'Pasted ✓'
                          : `${otpDigits.filter((d) => d.length === 1).length}/6`}
                      </span>
                    </div>

                    <div className="grid grid-cols-6 gap-1.5 sm:gap-2 w-full">
                      {otpDigits.map((digit, idx) => (
                        <input
                          key={`${idx}-${justPasted ? pasteAnimKey : 0}`}
                          ref={(el) => {
                            otpInputRefs.current[idx] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={6}
                          disabled={isLoading || isOtpVerified}
                          value={digit}
                          onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                          onPaste={handleOtpPaste}
                          autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                          aria-label={`Reset OTP Digit ${idx + 1}`}
                          style={
                            justPasted && digit
                              ? { animationDelay: `${idx * 85}ms` }
                              : undefined
                          }
                          className={`w-full h-12 sm:h-13 min-w-0 text-center text-lg sm:text-xl font-mono font-black rounded-xl border-2 outline-none transition-all ${
                            justPasted && digit ? 'hl-otp-paste-pop' : ''
                          } ${
                            isOtpVerified
                              ? 'border-emerald-500 dark:border-emerald-400 bg-emerald-50/90 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 shadow-[0_8px_20px_-4px_rgba(16,185,129,0.45)] scale-[1.03]'
                              : digit
                              ? 'border-emerald-600 dark:border-emerald-400 bg-white dark:bg-[#0D2A33] text-emerald-700 dark:text-emerald-300 shadow-[0_6px_16px_-4px_rgba(16,185,129,0.28)] scale-[1.02]'
                              : 'bg-white/95 dark:bg-[#051419] text-slate-800 dark:text-white border-slate-200 dark:border-emerald-400/25 hover:border-emerald-300'
                          } focus:border-emerald-600 dark:focus:border-emerald-400 focus:ring-4 focus:ring-emerald-500/15`}
                        />
                      ))}
                    </div>

                    {justPasted && !isOtpVerified && (
                      <div
                        key={`fp-progress-${pasteAnimKey}`}
                        className="relative h-1.5 w-full rounded-full bg-emerald-100/80 dark:bg-emerald-950/80 overflow-hidden"
                      >
                        <div className="hl-otp-3s-progress h-full w-full rounded-full bg-gradient-to-r from-[#0A5363] via-[#10B981] to-[#2DD4BF] shadow-[0_0_12px_rgba(16,185,129,0.75)]" />
                      </div>
                    )}

                    <div className="grid grid-cols-6 gap-1.5 pt-0.5">
                      {otpDigits.map((digit, idx) => (
                        <div
                          key={idx}
                          style={
                            justPasted
                              ? { transitionDelay: `${idx * 85}ms` }
                              : undefined
                          }
                          className={`h-1 rounded-full transition-all duration-200 ${
                            isOtpVerified || digit
                              ? 'bg-gradient-to-r from-[#0A5363] to-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.45)]'
                              : 'bg-slate-200/80 dark:bg-slate-700/60'
                          }`}
                        />
                      ))}
                    </div>

                    {/* Fast Paste, Copy & Clear Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-200/70 dark:border-emerald-400/15">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handlePasteOtpButton}
                          disabled={isLoading || isOtpVerified}
                          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-50"
                        >
                          <ClipboardPaste className="w-3.5 h-3.5 shrink-0" />
                          <span>Paste OTP</span>
                        </button>

                        {otpDigits.some((d) => d.length === 1) && (
                          <button
                            type="button"
                            onClick={handleCopyOtpButton}
                            disabled={isLoading}
                            className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#0D2A33] border border-emerald-200 dark:border-emerald-400/30 hover:border-emerald-400 text-emerald-700 dark:text-emerald-300 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
                          >
                            {justCopied ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5 shrink-0" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      {otpDigits.some((d) => d.length === 1) && !isLoading && !isOtpVerified && (
                        <button
                          type="button"
                          onClick={handleClearOtp}
                          className="min-h-[36px] inline-flex items-center gap-1 px-2 py-1 rounded-xl text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          <X className="w-3 h-3 shrink-0" />
                          <span>Clear</span>
                        </button>
                      )}
                    </div>

                    {clipboardHint && (
                      <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-500/30 rounded-xl px-2.5 py-1.5 leading-snug">
                        {clipboardHint}
                      </p>
                    )}
                  </div>

                  {/* Password Fields */}
                  <div className="space-y-3 pt-2">
                    {/* New Password */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                        New Password <span className="text-slate-400 font-normal">(8+ strong)</span> <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative group">
                        <Lock className="w-4 h-4 text-emerald-600/80 dark:text-emerald-400/80 group-focus-within:text-emerald-600 transition-colors absolute left-3.5 top-3.5 pointer-events-none" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          disabled={isLoading}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Min 8 chars (Aa1@...)"
                          className="w-full pl-10 pr-10 py-3 bg-[#F8FAFC] dark:bg-[#051419]/90 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-medium rounded-2xl border border-slate-200 dark:border-emerald-400/20 focus:bg-white dark:focus:bg-[#0A2229] group-focus-within:border-emerald-600 dark:group-focus-within:border-emerald-400 group-focus-within:ring-4 group-focus-within:ring-emerald-500/12 outline-none transition-all"
                          required
                          minLength={8}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-3 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-300 cursor-pointer transition-colors"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Live Strong Password Checklist */}
                    {(() => {
                      const pwChecks = getPasswordStrengthChecks(newPassword);
                      const items = [
                        { ok: pwChecks.minLength, label: '8+ chars' },
                        { ok: pwChecks.hasUpper, label: 'A-Z' },
                        { ok: pwChecks.hasLower, label: 'a-z' },
                        { ok: pwChecks.hasDigit, label: '0-9' },
                        { ok: pwChecks.hasSpecial, label: 'Symbol' },
                      ];
                      return (
                        <div className="grid grid-cols-5 gap-1.5 px-2.5 py-2 rounded-2xl bg-[#F8FAFC] dark:bg-[#051419]/70 border border-slate-200/80 dark:border-emerald-400/15">
                          {items.map((item) => (
                            <div
                              key={item.label}
                              className={`flex items-center justify-center gap-1 text-[10px] font-semibold transition-colors duration-200 ${
                                item.ok
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-slate-400 dark:text-slate-500'
                              }`}
                            >
                              <CheckCircle2
                                className={`w-3 h-3 shrink-0 transition-transform duration-200 ${
                                  item.ok ? 'scale-110' : 'opacity-50'
                                }`}
                              />
                              <span className="truncate">{item.label}</span>
                            </div>
                          ))}
                        </div>
                      );
                    })()}

                    {/* Confirm New Password */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                        Confirm New Password <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative group">
                        <KeyRound className="w-4 h-4 text-emerald-600/80 dark:text-emerald-400/80 group-focus-within:text-emerald-600 transition-colors absolute left-3.5 top-3.5 pointer-events-none" />
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          disabled={isLoading}
                          value={confirmNewPassword}
                          onChange={(e) => setConfirmNewPassword(e.target.value)}
                          placeholder="Re-enter your new password"
                          className="w-full pl-10 pr-10 py-3 bg-[#F8FAFC] dark:bg-[#051419]/90 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-medium rounded-2xl border border-slate-200 dark:border-emerald-400/20 focus:bg-white dark:focus:bg-[#0A2229] group-focus-within:border-emerald-600 dark:group-focus-within:border-emerald-400 group-focus-within:ring-4 group-focus-within:ring-emerald-500/12 outline-none transition-all"
                          required
                          minLength={8}
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute right-3 top-3 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-300 cursor-pointer transition-colors"
                        >
                          {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || otpDigits.join('').length !== 6}
                    className="relative w-full overflow-hidden group flex items-center justify-center gap-2 font-bold py-3.5 px-4 text-sm rounded-2xl text-white bg-gradient-to-r from-[#0A5363] via-[#059669] to-[#10B981] hover:brightness-105 shadow-[0_12px_28px_-6px_rgba(5,150,105,0.45)] hover:shadow-[0_16px_34px_-6px_rgba(16,185,129,0.55)] active:scale-[0.985] disabled:opacity-60 disabled:pointer-events-none transition-all duration-200 cursor-pointer"
                  >
                    {isLoading ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                        <span>Verifying...</span>
                      </div>
                    ) : (
                      <>
                        <span>Verify &amp; Update Password</span>
                        <CheckCircle2 className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <button
                      type="button"
                      disabled={countdown > 0 || isLoading}
                      onClick={(e) => handleRequestOtp(e as any)}
                      className="text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 font-semibold disabled:text-slate-400 cursor-pointer flex items-center gap-1 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{countdown > 0 ? `Resend in ${countdown}s` : 'Resend OTP'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => {
                        setStep('input');
                        setErrorMsg('');
                      }}
                      className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 underline cursor-pointer"
                    >
                      Change Details
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* STEP 3: SUCCESS */}
            {step === 'success' && (
              <div className="text-center py-2 animate-fadeIn">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-400/40 mb-3 shadow-[0_8px_22px_rgba(16,185,129,0.18)]">
                  <CheckCircle2 className="w-8 h-8" />
                </div>

                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                  Password Reset Successful!
                </h3>

                <p className="text-xs text-slate-500 dark:text-slate-300 leading-relaxed mb-6">
                  Your account security has been updated. Please sign in using your registered email or mobile number and your new password.
                </p>

                <button
                  type="button"
                  onClick={() =>
                    onNavigate('login', {
                      identifier: targetIdentifier || identifier,
                      message: 'Your password has been updated successfully! Please sign in with your new password.',
                    })
                  }
                  className="relative w-full overflow-hidden group flex items-center justify-center gap-2 font-bold py-3.5 px-4 text-sm rounded-2xl text-white bg-gradient-to-r from-[#0A5363] via-[#059669] to-[#10B981] hover:brightness-105 shadow-[0_12px_28px_-6px_rgba(5,150,105,0.45)] hover:shadow-[0_16px_34px_-6px_rgba(16,185,129,0.55)] active:scale-[0.985] transition-all duration-200 cursor-pointer"
                >
                  <span>Go to Sign In</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </WaterDropletsBackground>
  );
};
