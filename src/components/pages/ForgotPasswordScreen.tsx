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
} from 'lucide-react';
import { ScreenType } from '../../types';
import { authService } from '../../services/authService';
import { navigationService } from '../../services/navigationService';
import {
  normalizeIdentifier,
  getPasswordStrengthChecks,
  validateStrongPassword,
} from '../../utils/authValidation';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { WaterDropletsBackground } from '../auth/WaterDropletsBackground';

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

  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const inFlightRef = useRef(false);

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

  const handleOtpDigitChange = (index: number, val: string) => {
    const cleaned = val.replace(/\D/g, '');
    if (!cleaned) {
      const newDigits = [...otpDigits];
      newDigits[index] = '';
      setOtpDigits(newDigits);
      return;
    }

    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6).split('');
      const newDigits = [...otpDigits];
      chars.forEach((c, i) => {
        if (i < 6) newDigits[i] = c;
      });
      setOtpDigits(newDigits);
      const nextIndex = Math.min(chars.length, 5);
      otpInputRefs.current[nextIndex]?.focus();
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

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = [...otpDigits];
    for (let i = 0; i < 6; i++) next[i] = pasted[i] || '';
    setOtpDigits(next);
    otpInputRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  // STEP 2: Verify OTP & Save New Password
  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || inFlightRef.current) return;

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
    try {
      const res = await authService.verifyPasswordResetOtp(
        effectiveId,
        code,
        newPassword.trim(),
        undefined,
        targetIdentifier || undefined
      );
      setStatusMsg(res.message || 'Password updated successfully!');
      setStep('success');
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
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-blue-400/25 flex items-center justify-center text-slate-600 dark:text-slate-300 group-hover:border-blue-500 group-hover:text-blue-600 dark:group-hover:text-sky-400 transition-all shrink-0 shadow-2xs">
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            </div>
            <span className="text-xs font-semibold whitespace-nowrap">
              {step === 'otp' ? 'Back' : isLoggedIn ? 'Back to Settings' : 'Back to Sign In'}
            </span>
          </button>

          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-blue-700 dark:text-sky-300 font-semibold shrink-0">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0" />
            <span className="whitespace-nowrap">Secure Password Reset</span>
          </div>
        </div>

        {/* Main Card */}
        <div
          className={`relative rounded-3xl bg-white/95 dark:bg-[#0B1530]/92 backdrop-blur-2xl border border-blue-100 dark:border-blue-400/20 shadow-[0_24px_64px_-16px_rgba(30,64,175,0.14),0_8px_24px_-8px_rgba(15,23,42,0.06)] dark:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.85),0_0_45px_rgba(37,99,235,0.22)] overflow-hidden transition-all duration-300 ${
            hasShaked ? 'animate-error-shake ring-2 ring-rose-500/50' : ''
          }`}
        >
          {/* Top Brand Header matching Login & Signup */}
          <div className="flex items-center justify-between gap-2 border-b border-blue-100/80 dark:border-blue-400/15 px-4 sm:px-8 py-3.5 sm:py-4 bg-gradient-to-r from-[#F5F9FF] via-white to-[#F2F7FF] dark:from-[#0F1E42]/80 dark:via-[#0B1530]/80 dark:to-[#0F1E42]/80">
            <button
              type="button"
              onClick={() => onNavigate('splash')}
              className="flex items-center gap-2 sm:gap-2.5 min-w-0 group cursor-pointer text-left"
              title="Back to Home"
            >
              <div className="w-8 h-8 rounded-xl overflow-hidden shadow-[0_4px_14px_rgba(37,99,235,0.28)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <img
                  src="/assets/branding/hasiblearn-logo-icon.png"
                  alt="HasibLearn"
                  width="32"
                  height="32"
                  className="w-full h-full object-contain rounded-xl"
                />
              </div>
              <h1 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-1 font-english truncate">
                Hasib<span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-sky-500 dark:from-sky-400 dark:to-blue-400">Learn</span>
              </h1>
            </button>
            <span className="shrink-0 whitespace-nowrap text-[10px] font-semibold text-blue-600/85 dark:text-sky-300/85 font-english tracking-wide uppercase">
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
                      <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#1D4ED8] to-[#0EA5E9] text-white font-black shadow-[0_8px_22px_rgba(37,99,235,0.3)] mb-2.5">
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
                      <Mail className="w-4 h-4 text-blue-600/75 dark:text-sky-400/80 group-focus-within:text-blue-600 dark:group-focus-within:text-sky-400 transition-all duration-200 absolute left-3.5 top-3.5 pointer-events-none" />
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
                        className="w-full pl-10 pr-3.5 py-3 bg-[#F8FAFC] dark:bg-[#081128]/90 hover:bg-white dark:hover:bg-[#0D1A3B] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-medium rounded-2xl border border-slate-200 dark:border-blue-400/20 hover:border-blue-300 focus:bg-white dark:focus:bg-[#0D1A3B] focus:border-blue-600 dark:focus:border-sky-400 focus:ring-4 focus:ring-blue-500/12 outline-none transition-all"
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="relative w-full overflow-hidden group flex items-center justify-center gap-2 font-bold py-3.5 px-4 text-sm rounded-2xl text-white bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#0284C7] hover:from-[#1E40AF] hover:via-[#1D4ED8] hover:to-[#0369A1] shadow-[0_12px_28px_-6px_rgba(37,99,235,0.45)] hover:shadow-[0_16px_34px_-6px_rgba(37,99,235,0.58)] active:scale-[0.985] disabled:opacity-60 disabled:pointer-events-none transition-all duration-200 cursor-pointer"
                  >
                    <div className="absolute inset-0 w-1/2 h-full bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12 -translate-x-full group-hover:animate-shimmer pointer-events-none" />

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
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#1D4ED8] to-[#0EA5E9] text-white shadow-[0_8px_22px_rgba(37,99,235,0.3)] mb-2.5">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">Enter OTP &amp; New Password</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Enter the 6-digit code sent to <span className="text-blue-600 dark:text-sky-400 font-semibold">{identifier}</span>
                  </p>
                </div>

                <form noValidate onSubmit={handleVerify} className="space-y-4">
                  {/* Premier OTP Inputs Box */}
                  <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-b from-slate-50/90 to-blue-50/40 dark:from-[#09132B] dark:to-[#0C1938] border border-slate-200/90 dark:border-blue-400/20 shadow-inner space-y-2">
                    <div className="flex items-center justify-between px-0.5 text-[11px]">
                      <span className="font-bold text-slate-700 dark:text-slate-300">
                        6-Digit OTP Code <span className="text-rose-500">*</span>
                      </span>
                      <span
                        className={`font-mono font-bold tabular-nums ${
                          otpDigits.every((d) => d.length === 1)
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-blue-600 dark:text-sky-400'
                        }`}
                      >
                        {otpDigits.filter((d) => d.length === 1).length}/6
                      </span>
                    </div>
                    <div className="grid grid-cols-6 gap-1.5 sm:gap-2 w-full">
                      {otpDigits.map((digit, idx) => (
                        <input
                          key={idx}
                          ref={(el) => {
                            otpInputRefs.current[idx] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={1}
                          disabled={isLoading}
                          value={digit}
                          onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                          onPaste={handleOtpPaste}
                          autoComplete="one-time-code"
                          aria-label={`Reset OTP Digit ${idx + 1}`}
                          className={`w-full h-12 sm:h-13 min-w-0 text-center text-lg sm:text-xl font-mono font-black rounded-xl border-2 outline-none transition-all ${
                            digit
                              ? 'border-blue-600 dark:border-sky-400 bg-white dark:bg-[#102450] text-blue-700 dark:text-sky-300 shadow-[0_6px_16px_-4px_rgba(37,99,235,0.28)] scale-[1.02]'
                              : 'bg-white/95 dark:bg-[#081128] text-slate-800 dark:text-white border-slate-200 dark:border-blue-400/25 hover:border-blue-300'
                          } focus:border-blue-600 dark:focus:border-sky-400 focus:ring-4 focus:ring-blue-500/15`}
                        />
                      ))}
                    </div>
                    <div className="grid grid-cols-6 gap-1.5 pt-0.5">
                      {otpDigits.map((digit, idx) => (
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

                  {/* Password Fields */}
                  <div className="space-y-3 pt-2">
                    {/* New Password */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                        New Password <span className="text-slate-400 font-normal">(8+ strong)</span> <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative group">
                        <Lock className="w-4 h-4 text-blue-600/75 dark:text-sky-400/80 group-focus-within:text-blue-600 transition-colors absolute left-3.5 top-3.5 pointer-events-none" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          disabled={isLoading}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Min 8 chars (Aa1@...)"
                          className="w-full pl-10 pr-10 py-3 bg-[#F8FAFC] dark:bg-[#081128]/90 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-medium rounded-2xl border border-slate-200 dark:border-blue-400/20 focus:bg-white dark:focus:bg-[#0D1A3B] group-focus-within:border-blue-600 dark:group-focus-within:border-sky-400 group-focus-within:ring-4 group-focus-within:ring-blue-500/12 outline-none transition-all"
                          required
                          minLength={8}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-3 text-slate-400 hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer transition-colors"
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
                        <div className="grid grid-cols-5 gap-1.5 px-2.5 py-2 rounded-2xl bg-[#F8FAFC] dark:bg-[#081128]/70 border border-slate-200/80 dark:border-blue-400/15">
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
                        <KeyRound className="w-4 h-4 text-blue-600/75 dark:text-sky-400/80 group-focus-within:text-blue-600 transition-colors absolute left-3.5 top-3.5 pointer-events-none" />
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          disabled={isLoading}
                          value={confirmNewPassword}
                          onChange={(e) => setConfirmNewPassword(e.target.value)}
                          placeholder="Re-enter your new password"
                          className="w-full pl-10 pr-10 py-3 bg-[#F8FAFC] dark:bg-[#081128]/90 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-medium rounded-2xl border border-slate-200 dark:border-blue-400/20 focus:bg-white dark:focus:bg-[#0D1A3B] group-focus-within:border-blue-600 dark:group-focus-within:border-sky-400 group-focus-within:ring-4 group-focus-within:ring-blue-500/12 outline-none transition-all"
                          required
                          minLength={8}
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute right-3 top-3 text-slate-400 hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer transition-colors"
                        >
                          {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || otpDigits.join('').length !== 6}
                    className="relative w-full overflow-hidden group flex items-center justify-center gap-2 font-bold py-3.5 px-4 text-sm rounded-2xl text-white bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#0284C7] hover:from-[#1E40AF] hover:via-[#1D4ED8] hover:to-[#0369A1] shadow-[0_12px_28px_-6px_rgba(37,99,235,0.45)] hover:shadow-[0_16px_34px_-6px_rgba(37,99,235,0.58)] active:scale-[0.985] disabled:opacity-60 disabled:pointer-events-none transition-all duration-200 cursor-pointer"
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
                      className="text-blue-600 dark:text-sky-400 hover:text-blue-700 font-semibold disabled:text-slate-400 cursor-pointer flex items-center gap-1 transition-colors"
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
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-500/20 text-blue-600 dark:text-sky-400 border border-blue-200 dark:border-sky-400/40 mb-3 shadow-[0_8px_22px_rgba(37,99,235,0.18)]">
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
                  className="relative w-full overflow-hidden group flex items-center justify-center gap-2 font-bold py-3.5 px-4 text-sm rounded-2xl text-white bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#0284C7] hover:from-[#1E40AF] hover:via-[#1D4ED8] hover:to-[#0369A1] shadow-[0_12px_28px_-6px_rgba(37,99,235,0.45)] hover:shadow-[0_16px_34px_-6px_rgba(37,99,235,0.58)] active:scale-[0.985] transition-all duration-200 cursor-pointer"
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
