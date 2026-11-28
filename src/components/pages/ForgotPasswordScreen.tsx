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
import { normalizeIdentifier } from '../../utils/authValidation';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { WaterDropletsBackground } from '../auth/WaterDropletsBackground';

interface ForgotPasswordScreenProps {
  onNavigate: (screen: ScreenType, payload?: any) => void;
}

export const ForgotPasswordScreen: React.FC<ForgotPasswordScreenProps> = ({ onNavigate }) => {
  useEditablePage(
    {
      pageKey: 'forgot_password',
      pageTitleBn: 'পাসওয়ার্ড রিসেট',
      pageType: 'auth',
    },
    {
      pageTitleBn: 'পাসওয়ার্ড রিসেট',
      pageType: 'auth',
    }
  );

  // Form states: Identifier (Email or Phone number)
  const [identifier, setIdentifier] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);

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
    if (step !== 'otp') return;
    return navigationService.registerBackHandler(() => {
      setStep('input');
      setErrorMsg('');
      return true;
    });
  }, [step]);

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

    const rawId = identifier || identifierInputRef.current?.value || (formData?.get('identifier') as string) || '';
    const cleanId = normalizeIdentifier(rawId);

    if (!cleanId) {
      setErrorMsg('অনুগ্রহ করে আপনার নিবন্ধিত ইমেইল এড্রেস অথবা মোবাইল নম্বর প্রদান করুন।');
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
      setStatusMsg(res.message || 'আপনার ঠিকানায় ৬ সংখ্যার পাসওয়ার্ড রিসেট ওটিপি পাঠানো হয়েছে।');
      if (res.targetIdentifier) setTargetIdentifier(res.targetIdentifier);

      setCountdown(60);
      setStep('otp');
      setOtpDigits(['', '', '', '', '', '']);
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 150);
    } catch (err: any) {
      setErrorMsg(err?.message || 'প্রদত্ত তথ্যের বিপরীতে কোনো সক্রিয় অ্যাকাউন্ট পাওয়া যায়নি।');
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
      setErrorMsg('৬ সংখ্যার ওটিপি কোডটি সম্পূর্ণ লিখুন');
      triggerShake();
      return;
    }

    if (!newPassword || newPassword.length < 6) {
      setErrorMsg('নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে');
      triggerShake();
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setErrorMsg('নতুন পাসওয়ার্ড এবং নিশ্চিতকরণ পাসওয়ার্ড দুটি একই হতে হবে');
      triggerShake();
      return;
    }

    const effectiveId = submittedIdentifier || normalizeIdentifier(identifier || identifierInputRef.current?.value);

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
      setStatusMsg(res.message || 'পাসওয়ার্ড সফলভাবে পরিবর্তিত হয়েছে!');
      setStep('success');
    } catch (err: any) {
      setErrorMsg(err?.message || 'ভুল ওটিপি কোড প্রদান করেছেন। পুনরায় চেষ্টা করুন।');
      triggerShake();
    } finally {
      setIsLoading(false);
      inFlightRef.current = false;
    }
  };

  return (
    <WaterDropletsBackground>
      <div className="relative z-10 w-full max-w-md mx-auto my-auto animate-auth-card">
        {/* Top Header Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 sm:mb-4 px-1">
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="flex items-center gap-1.5 sm:gap-2 cursor-pointer group text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors shrink-0"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-blue-400/25 flex items-center justify-center text-slate-600 dark:text-slate-300 group-hover:border-blue-500 group-hover:text-blue-600 dark:group-hover:text-sky-400 transition-all shrink-0 shadow-2xs">
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            </div>
            <span className="text-xs font-semibold whitespace-nowrap">লগইন পেজে ফিরুন</span>
          </button>

          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-blue-700 dark:text-sky-300 font-semibold shrink-0">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0" />
            <span className="whitespace-nowrap">সুরক্ষিত পাসওয়ার্ড রিসেট</span>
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
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl overflow-hidden shadow-[0_4px_14px_rgba(37,99,235,0.28)] flex items-center justify-center shrink-0">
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
            </div>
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
                    titleBn="স্টেপ শিরোনাম ও বিবরণ"
                    type="text"
                    initialData={{
                      titleBn: 'পাসওয়ার্ড রিসেট করুন',
                      icon: 'KeyRound',
                    }}
                  >
                    <div>
                      <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#1D4ED8] to-[#0EA5E9] text-white font-black shadow-[0_8px_22px_rgba(37,99,235,0.3)] mb-2.5">
                        <KeyRound className="w-6 h-6" />
                      </div>
                      <h2 className="text-xl font-bold text-slate-900 dark:text-white">পাসওয়ার্ড রিসেট করুন</h2>
                    </div>
                  </EditableElement>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    আপনার নিবন্ধিত ইমেইল বা মোবাইল নম্বরে ৬ সংখ্যার ওটিপি পাঠিয়ে নতুন পাসওয়ার্ড সেট করুন
                  </p>
                </div>

                <form noValidate onSubmit={handleRequestOtp} className="space-y-4">
                  {/* Identifier (Email or Mobile) */}
                  <div className="space-y-1.5">
                    <label htmlFor="fp-identifier" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      নিবন্ধিত ইমেইল অথবা মোবাইল নম্বর <span className="text-rose-500">*</span>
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
                        placeholder="যেমন: student@example.com অথবা 01712345678"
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
                        <span>ওটিপি পাঠানো হচ্ছে...</span>
                      </div>
                    ) : (
                      <>
                        <span>ওটিপি পাঠান ও পরবর্তী ধাপ</span>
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
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">ওটিপি ও নতুন পাসওয়ার্ড দিন</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    <span className="text-blue-600 dark:text-sky-400 font-semibold">{identifier}</span> ঠিকানায় পাঠানো ৬ সংখ্যার কোড লিখুন
                  </p>
                </div>

                <form noValidate onSubmit={handleVerify} className="space-y-4">
                  {/* OTP Inputs */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 text-center">
                      ৬ ডিজিটের ওটিপি কোড <span className="text-rose-500">*</span>
                    </label>
                    <div className="grid grid-cols-6 gap-1.5 sm:gap-2 w-full max-w-[330px] mx-auto py-1">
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
                          className="w-full h-12 sm:h-13 min-w-0 text-center text-lg sm:text-xl font-mono font-black bg-[#F8FAFC] dark:bg-[#081128]/90 text-blue-700 dark:text-sky-300 rounded-xl border-2 border-slate-200 dark:border-blue-400/25 focus:border-blue-600 dark:focus:border-sky-400 focus:ring-4 focus:ring-blue-500/15 outline-none transition-all"
                        />
                      ))}
                    </div>
                  </div>

                  {/* Password Fields */}
                  <div className="space-y-3 pt-2">
                    {/* New Password */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                        নতুন পাসওয়ার্ড <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative group">
                        <Lock className="w-4 h-4 text-blue-600/75 dark:text-sky-400/80 group-focus-within:text-blue-600 transition-colors absolute left-3.5 top-3.5 pointer-events-none" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          disabled={isLoading}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="কমপক্ষে ৬ অক্ষর"
                          className="w-full pl-10 pr-10 py-3 bg-[#F8FAFC] dark:bg-[#081128]/90 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-medium rounded-2xl border border-slate-200 dark:border-blue-400/20 focus:bg-white dark:focus:bg-[#0D1A3B] group-focus-within:border-blue-600 dark:group-focus-within:border-sky-400 group-focus-within:ring-4 group-focus-within:ring-blue-500/12 outline-none transition-all"
                          required
                          minLength={6}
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

                    {/* Confirm New Password */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                        নতুন পাসওয়ার্ড নিশ্চিত করুন <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative group">
                        <KeyRound className="w-4 h-4 text-blue-600/75 dark:text-sky-400/80 group-focus-within:text-blue-600 transition-colors absolute left-3.5 top-3.5 pointer-events-none" />
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          disabled={isLoading}
                          value={confirmNewPassword}
                          onChange={(e) => setConfirmNewPassword(e.target.value)}
                          placeholder="একই নতুন পাসওয়ার্ড আবার দিন"
                          className="w-full pl-10 pr-10 py-3 bg-[#F8FAFC] dark:bg-[#081128]/90 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-medium rounded-2xl border border-slate-200 dark:border-blue-400/20 focus:bg-white dark:focus:bg-[#0D1A3B] group-focus-within:border-blue-600 dark:group-focus-within:border-sky-400 group-focus-within:ring-4 group-focus-within:ring-blue-500/12 outline-none transition-all"
                          required
                          minLength={6}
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
                        <span>যাচাই করা হচ্ছে...</span>
                      </div>
                    ) : (
                      <>
                        <span>পাসওয়ার্ড পরিবর্তন ও সম্পন্ন করুন</span>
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
                      <span>{countdown > 0 ? `${countdown}s পর পুনরায় পাঠান` : 'পুনরায় ওটিপি পাঠান'}</span>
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
                      তথ্য পরিবর্তন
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
                  পাসওয়ার্ড সফলভাবে পরিবর্তিত হয়েছে!
                </h3>

                <p className="text-xs text-slate-500 dark:text-slate-300 leading-relaxed mb-6">
                  আপনার অ্যাকাউন্টের নিরাপত্তা নিশ্চিত করা হয়েছে। এখন আপনার নিবন্ধিত ইমেইল বা মোবাইল নম্বর এবং নতুন পাসওয়ার্ড দিয়ে লগইন করুন।
                </p>

                <button
                  type="button"
                  onClick={() =>
                    onNavigate('login', {
                      identifier: targetIdentifier || identifier,
                      message: 'আপনার পাসওয়ার্ড সফলভাবে পরিবর্তিত হয়েছে! নতুন পাসওয়ার্ড দিয়ে লগইন করুন।',
                    })
                  }
                  className="relative w-full overflow-hidden group flex items-center justify-center gap-2 font-bold py-3.5 px-4 text-sm rounded-2xl text-white bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#0284C7] hover:from-[#1E40AF] hover:via-[#1D4ED8] hover:to-[#0369A1] shadow-[0_12px_28px_-6px_rgba(37,99,235,0.45)] hover:shadow-[0_16px_34px_-6px_rgba(37,99,235,0.58)] active:scale-[0.985] transition-all duration-200 cursor-pointer"
                >
                  <span>লগইন পেজে যান</span>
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
