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
  X,
} from 'lucide-react';
import { ScreenType } from '../../types';
import { authService } from '../../services/authService';
import { navigationService } from '../../services/navigationService';
import { otpHeadsUpService } from '../../services/otpHeadsUpService';
import {
  normalizeIdentifier,
  getPasswordStrengthChecks,
  validateStrongPassword,
} from '../../utils/authValidation';
import { normalizeLocalizedDigits } from '../../utils/otpParser';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { WaterDropletsBackground } from '../auth/WaterDropletsBackground';
import { HasibLearnLogo } from '../common/HasibLearnLogo';
import { PasswordInput } from '../common/PasswordInput';
import { usePersistentDraft } from '../../hooks/usePersistentDraft';
import { clearDraftsByPrefix } from '../../utils/draftStorage';
import {
  OtpVideoLockBadge,
  OtpVideoDigitBoxes,
  OtpVideoCountdownRing,
  OtpVideoVerificationStage,
} from '../auth/OtpSecurityVisuals';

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
  const [identifier, setIdentifier] = usePersistentDraft<string>(
    'forgot_identifier',
    initialIdentifier,
    { storage: 'local' }
  );
  const [otpDigits, setOtpDigits, clearOtpDigitsDraft] = usePersistentDraft<string[]>(
    'forgot_otp_digits',
    ['', '', '', '', '', ''],
    { storage: 'session' }
  );

  useEffect(() => {
    if (initialIdentifier && !identifier) {
      setIdentifier(initialIdentifier);
    }
  }, [initialIdentifier, identifier, setIdentifier]);

  // Refs for Autofill resilience
  const identifierInputRef = useRef<HTMLInputElement>(null);
  const [submittedIdentifier, setSubmittedIdentifier] = usePersistentDraft<string>(
    'forgot_submitted_id',
    '',
    { storage: 'local' }
  );

  // New Password fields
  const [newPassword, setNewPassword] = usePersistentDraft<string>('forgot_new_pw', '', {
    storage: 'session',
  });
  const [confirmNewPassword, setConfirmNewPassword] = usePersistentDraft<string>(
    'forgot_confirm_pw',
    '',
    { storage: 'session' }
  );

  // Flow step: 'input' | 'otp' | 'success'
  const [step, setStep] = usePersistentDraft<'input' | 'otp' | 'success'>(
    'forgot_step',
    'input',
    { storage: 'session' }
  );
  const [targetIdentifier, setTargetIdentifier] = usePersistentDraft<string>(
    'forgot_target_id',
    '',
    { storage: 'local' }
  );

  // Status & Feedback
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [hasShaked, setHasShaked] = useState(false);
  const [isOtpVerified, setIsOtpVerified] = useState(false);
  const [lockedOtpDigits, setLockedOtpDigits] = useState<string[] | null>(null);

  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const inFlightRef = useRef(false);
  const verifySuccessTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (verifySuccessTimerRef.current) {
        window.clearTimeout(verifySuccessTimerRef.current);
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
        if (isVerifyingOtp || isOtpVerified) return true;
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
  }, [step, isLoggedIn, onBack, isVerifyingOtp, isOtpVerified]);

  const triggerShake = () => {
    setHasShaked(true);
    setTimeout(() => setHasShaked(false), 500);
  };

  // STEP 1: Request Password Reset OTP
  const handleRequestOtp = async (e?: React.FormEvent<HTMLFormElement>) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    if (isLoading || isResending || inFlightRef.current) return;

    setErrorMsg('');
    setStatusMsg('');

    const formElement = e?.currentTarget instanceof HTMLFormElement ? e.currentTarget : null;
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
    await otpHeadsUpService.requestNotificationPermissionSafely();
    inFlightRef.current = true;
    setIsLoading(true);

    try {
      const res = await authService.requestPasswordResetOtp(cleanId);
      setStatusMsg(res.message || 'A 6-digit password reset OTP has been sent to your address.');
      if (res.targetIdentifier) setTargetIdentifier(res.targetIdentifier);

      clearOtpDigitsDraft(['', '', '', '', '', '']);
      setCountdown(60);
      setStep('otp');
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 150);
    } catch (err: any) {
      const msg = err?.message || 'No active account found matching the provided details.';
      const waitMatch = msg.match(/(\d+)\s*(?:সেকেন্ড|seconds?)/i);
      if (waitMatch && step === 'otp') {
        const secs = Math.min(60, Math.max(1, parseInt(waitMatch[1], 10)));
        setCountdown(secs);
      }
      setErrorMsg(msg);
      triggerShake();
    } finally {
      setIsLoading(false);
      inFlightRef.current = false;
    }
  };

  // Dedicated Resend OTP handler for Step 2 (avoids <button> FormData TypeError)
  const handleResendOtp = async () => {
    if (countdown > 0 || isLoading || isResending || isOtpVerified || inFlightRef.current) return;

    const effectiveId =
      targetIdentifier ||
      submittedIdentifier ||
      normalizeIdentifier(identifier || identifierInputRef.current?.value || '');

    if (!effectiveId) {
      setStep('input');
      setErrorMsg('Please enter your registered email address or mobile number.');
      return;
    }

    setErrorMsg('');
    setStatusMsg('');
    await otpHeadsUpService.requestNotificationPermissionSafely();
    inFlightRef.current = true;
    setIsResending(true);

    try {
      const res = await authService.requestPasswordResetOtp(effectiveId);
      if (res.targetIdentifier) setTargetIdentifier(res.targetIdentifier);
      clearOtpDigitsDraft(['', '', '', '', '', '']);
      setStatusMsg(
        res.message || 'A new 6-digit password reset OTP has been sent to your address.'
      );
      setCountdown(60);
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 100);
    } catch (err: any) {
      const msg = err?.message || 'Unable to resend OTP. Please try again.';
      const waitMatch = msg.match(/(\d+)\s*(?:সেকেন্ড|seconds?)/i);
      if (waitMatch) {
        const secs = Math.min(60, Math.max(1, parseInt(waitMatch[1], 10)));
        setCountdown(secs);
      }
      setErrorMsg(msg);
      triggerShake();
    } finally {
      setIsResending(false);
      inFlightRef.current = false;
    }
  };

  const handleOtpDigitChange = (index: number, val: string) => {
    const cleaned = normalizeLocalizedDigits(val).replace(/\D/g, '').slice(-1);
    const newDigits = [...otpDigits];
    newDigits[index] = cleaned;
    setOtpDigits(newDigits);

    if (cleaned && index < 5) {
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

  const handleClearOtp = () => {
    if (isLoading || isOtpVerified) return;
    clearOtpDigitsDraft(['', '', '', '', '', '']);
    otpInputRefs.current[0]?.focus();
  };

  // STEP 2: Verify OTP & Save New Password
  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || isOtpVerified || inFlightRef.current) return;

    setErrorMsg('');
    setStatusMsg('');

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
    setIsVerifyingOtp(true);
    try {
      const res = await authService.verifyPasswordResetOtp(
        effectiveId,
        code,
        newPassword.trim(),
        undefined,
        targetIdentifier || undefined
      );
      const verifiedSnapshot = [...otpDigits];
      setLockedOtpDigits(verifiedSnapshot);
      clearDraftsByPrefix('forgot_');
      otpHeadsUpService.dismissAll();
      setIsOtpVerified(true);
      setStatusMsg(res.message || 'Password updated successfully!');
      if (verifySuccessTimerRef.current) {
        window.clearTimeout(verifySuccessTimerRef.current);
      }
      verifySuccessTimerRef.current = window.setTimeout(() => {
        setIsOtpVerified(false);
        setLockedOtpDigits(null);
        setStep('success');
      }, 10150);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Invalid OTP code. Please try again.');
      triggerShake();
    } finally {
      setIsLoading(false);
      setIsVerifyingOtp(false);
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
            disabled={isVerifyingOtp || isOtpVerified}
            onClick={() => {
              if (isVerifyingOtp || isOtpVerified) return;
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
            className="flex items-center gap-1.5 sm:gap-2 cursor-pointer group text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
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
                Hasib <span className="hl-color-flow-text">Learn</span>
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
            {step === 'otp' && (() => {
              const displayOtpDigits =
                isOtpVerified && lockedOtpDigits ? lockedOtpDigits : otpDigits;
              const filledOtpCount = displayOtpDigits.filter((d) => d.length === 1).length;

              if (isVerifyingOtp || isOtpVerified) {
                return (
                  <OtpVideoVerificationStage
                    isLoading={isVerifyingOtp}
                    isVerified={isOtpVerified}
                    language="en"
                    verifyingSubtitle="Validating OTP & updating your password"
                    verifiedSubtitle="Password updated — securing your account"
                    redirectingLabel="Continuing to confirmation..."
                  />
                );
              }

              return (
              <div>
                <div className="text-center mb-5">
                  <div className="mb-3">
                    <OtpVideoLockBadge
                      isUnlocked={false}
                      isLoading={false}
                      hasError={hasShaked}
                      size="md"
                    />
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Enter OTP &amp; New Password
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Enter the 6-digit code sent to{' '}
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                      {identifier}
                    </span>
                  </p>
                </div>

                <form noValidate onSubmit={handleVerify} className="space-y-4">
                  {/* 6 Rounded Glass OTP Boxes (Video Style) */}
                  <div className="py-2 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 px-0.5 text-[11px]">
                      <span className="font-bold text-slate-700 dark:text-slate-200">
                        6-Digit OTP Code <span className="text-rose-500">*</span>
                      </span>
                      {filledOtpCount > 0 && (
                        <button
                          type="button"
                          onClick={handleClearOtp}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/35 text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          <X className="w-3 h-3 shrink-0" />
                          <span>Clear</span>
                        </button>
                      )}
                    </div>

                    <OtpVideoDigitBoxes
                      digits={displayOtpDigits}
                      inputRefs={otpInputRefs}
                      onDigitChange={handleOtpDigitChange}
                      onKeyDown={handleOtpKeyDown}
                      isLoading={isLoading}
                      isVerified={isOtpVerified}
                      hasError={hasShaked}
                      ariaLabelPrefix="Reset OTP Digit"
                    />
                  </div>

                  {/* Password Fields */}
                  <div className="space-y-3 pt-1">
                    {/* New Password */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                        New Password <span className="text-slate-400 font-normal">(8+ strong)</span> <span className="text-rose-500">*</span>
                      </label>
                      <PasswordInput
                        name="hl_forgot_new_password"
                        disabled={isLoading}
                        value={newPassword}
                        onValueChange={setNewPassword}
                        placeholder="Min 8 chars (Aa1@...)"
                        autoComplete="new-password"
                        required
                        minLength={8}
                        leftIcon={
                          <Lock className="w-4 h-4 text-emerald-600/80 dark:text-emerald-400/80 group-focus-within:text-emerald-600 transition-colors absolute left-3.5 top-3.5 pointer-events-none" />
                        }
                        eyeButtonClassName="absolute right-3 top-3 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-300 cursor-pointer transition-colors"
                        className="w-full pl-10 pr-10 py-3 bg-[#F8FAFC] dark:bg-[#051419]/90 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-medium rounded-2xl border border-slate-200 dark:border-emerald-400/20 focus:bg-white dark:focus:bg-[#0A2229] group-focus-within:border-emerald-600 dark:group-focus-within:border-emerald-400 group-focus-within:ring-4 group-focus-within:ring-emerald-500/12 outline-none transition-all"
                      />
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
                      <PasswordInput
                        name="hl_forgot_confirm_password"
                        disabled={isLoading}
                        value={confirmNewPassword}
                        onValueChange={setConfirmNewPassword}
                        placeholder="Re-enter your new password"
                        autoComplete="new-password"
                        required
                        minLength={8}
                        showAriaLabel="Show confirm password"
                        hideAriaLabel="Hide confirm password"
                        leftIcon={
                          <KeyRound className="w-4 h-4 text-emerald-600/80 dark:text-emerald-400/80 group-focus-within:text-emerald-600 transition-colors absolute left-3.5 top-3.5 pointer-events-none" />
                        }
                        eyeButtonClassName="absolute right-3 top-3 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-300 cursor-pointer transition-colors"
                        className="w-full pl-10 pr-10 py-3 bg-[#F8FAFC] dark:bg-[#051419]/90 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-medium rounded-2xl border border-slate-200 dark:border-emerald-400/20 focus:bg-white dark:focus:bg-[#0A2229] group-focus-within:border-emerald-600 dark:group-focus-within:border-emerald-400 group-focus-within:ring-4 group-focus-within:ring-emerald-500/12 outline-none transition-all"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={displayOtpDigits.join('').length !== 6}
                    className="relative w-full overflow-hidden group flex items-center justify-center gap-2 font-bold py-3.5 px-4 text-sm rounded-2xl text-white bg-gradient-to-r from-[#0A5363] via-[#059669] to-[#10B981] hover:brightness-105 shadow-[0_12px_28px_-6px_rgba(5,150,105,0.45)] hover:shadow-[0_16px_34px_-6px_rgba(16,185,129,0.55)] active:scale-[0.985] disabled:opacity-55 disabled:pointer-events-none transition-all duration-200 cursor-pointer"
                  >
                    <span>Verify &amp; Update Password</span>
                    <CheckCircle2 className="w-4 h-4" />
                  </button>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    {countdown > 0 ? (
                      <OtpVideoCountdownRing
                        seconds={countdown}
                        totalSeconds={60}
                        label="Resend in"
                      />
                    ) : (
                      <button
                        type="button"
                        disabled={isResending || isLoading}
                        onClick={handleResendOtp}
                        className="text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 font-semibold cursor-pointer inline-flex items-center gap-1.5 min-h-[36px] px-2 py-1 rounded-xl transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        <RotateCcw className={`w-3.5 h-3.5 ${isResending ? 'animate-spin' : ''}`} />
                        <span>{isResending ? 'Sending new OTP...' : 'Resend OTP'}</span>
                      </button>
                    )}

                    <button
                      type="button"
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
              );
            })()}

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
