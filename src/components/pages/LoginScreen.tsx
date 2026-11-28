import React, { useState, useEffect, useRef } from 'react';
import {
  Mail,
  Phone,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Lock,
  Eye,
  EyeOff,
  RotateCcw,
  Settings,
} from 'lucide-react';
import { ScreenType, UserProfile } from '../../types';
import { authService } from '../../services/authService';
import { navigationService } from '../../services/navigationService';
import { isNativeApiBaseUrlMissing } from '../../services/apiConfig';
import { normalizeIdentifier } from '../../utils/authValidation';
import { useEditablePage } from '../../hooks/useEditablePage';
import { WaterDropletsBackground } from '../auth/WaterDropletsBackground';
import { SocialLoginRow } from '../auth/SocialLoginRow';
import { GlassyOtpCard } from '../auth/GlassyOtpCard';
import { ApiServerSettingsModal } from '../common/ApiServerSettingsModal';

interface LoginScreenProps {
  onNavigate: (screen: ScreenType) => void;
  onLoginSuccess: (user: UserProfile) => void;
  initialMessage?: string;
  initialRollNumber?: string;
  initialIdentifier?: string;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onNavigate,
  onLoginSuccess,
  initialMessage = '',
  initialIdentifier = '',
}) => {
  useEditablePage(
    {
      pageKey: 'login',
      pageTitleBn: 'শিক্ষার্থী লগইন',
      pageType: 'auth',
    },
    {
      pageTitleBn: 'শিক্ষার্থী লগইন',
      pageType: 'auth',
    }
  );

  // Login inputs: Unified Identifier (Email or Phone) and Password
  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Input refs for resilient autofill and IME composition
  const identifierInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const inFlightLoginRef = useRef(false);
  const inFlightVerifyRef = useRef(false);

  // Confirmed identifier during optional OTP flow
  const [submittedIdentifier, setSubmittedIdentifier] = useState('');

  // Flow step: 'credentials' | 'otp'
  const [step, setStep] = useState<'credentials' | 'otp'>('credentials');

  // Feedback states
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState(initialMessage || '');
  const [hasShaked, setHasShaked] = useState(false);
  const [showServerSettings, setShowServerSettings] = useState(false);
  const [showServerHint, setShowServerHint] = useState(false);

  useEffect(() => {
    if (initialMessage) {
      setSuccessMsg(initialMessage);
    }
  }, [initialMessage]);

  useEffect(() => {
    if (initialIdentifier) {
      setIdentifier(normalizeIdentifier(initialIdentifier));
    }
  }, [initialIdentifier]);

  // Register hardware/gesture Back handler while in OTP step
  useEffect(() => {
    if (step !== 'otp') return;
    return navigationService.registerBackHandler(() => {
      setStep('credentials');
      setErrorMsg('');
      setSuccessMsg('');
      return true;
    });
  }, [step]);

  const triggerShake = () => {
    setHasShaked(true);
    setTimeout(() => setHasShaked(false), 500);
  };

  const handleErrorDisplay = (err: any, fallbackMsg: string) => {
    let msg = err?.message || fallbackMsg;
    if (msg.includes('<!DOCTYPE') || msg.includes('<html')) {
      msg = 'Unable to reach the application server. Please try again shortly.';
    }
    if (
      isNativeApiBaseUrlMissing() ||
      msg.includes('ব্যাকএন্ড') ||
      msg.includes('সার্ভারে সংযোগ') ||
      msg.includes('সার্ভার থেকে') ||
      msg.toLowerCase().includes('server')
    ) {
      setShowServerHint(true);
    }
    setErrorMsg(msg);
    triggerShake();
  };

  // Direct Email or Phone + Password Login
  const handlePasswordLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLoading || inFlightLoginRef.current) return;

    setErrorMsg('');
    setSuccessMsg('');
    setShowServerHint(false);

    const rawId = identifier || identifierInputRef.current?.value || '';
    const cleanId = normalizeIdentifier(rawId);
    const rawPassword = password || passwordInputRef.current?.value || '';
    const cleanPassword = rawPassword.trim();

    if (!cleanId) {
      setErrorMsg('Please enter your registered email address or mobile number.');
      triggerShake();
      identifierInputRef.current?.focus();
      return;
    }

    if (!cleanPassword) {
      setErrorMsg('Please enter your password.');
      triggerShake();
      passwordInputRef.current?.focus();
      return;
    }

    inFlightLoginRef.current = true;
    setIsLoading(true);
    setSubmittedIdentifier(cleanId);

    try {
      const user = await authService.loginWithPassword(cleanId, rawPassword);
      setSuccessMsg('Login successful! Welcome back.');
      setTimeout(() => {
        onLoginSuccess(user);
      }, 280);
    } catch (err: any) {
      handleErrorDisplay(err, 'Invalid email/mobile number or password.');
    } finally {
      setIsLoading(false);
      inFlightLoginRef.current = false;
    }
  };

  // Optional Two-Factor OTP fallback
  const handleOtpFallbackLogin = async () => {
    if (isLoading || inFlightLoginRef.current) return;

    setErrorMsg('');
    setSuccessMsg('');
    setShowServerHint(false);

    const rawId = identifier || identifierInputRef.current?.value || '';
    const cleanId = normalizeIdentifier(rawId);
    const rawPassword = password || passwordInputRef.current?.value || '';
    const cleanPassword = rawPassword.trim();

    if (!cleanId || !cleanPassword) {
      setErrorMsg('Please enter your email/mobile number and password for OTP verification.');
      triggerShake();
      return;
    }

    inFlightLoginRef.current = true;
    setIsLoading(true);
    setSubmittedIdentifier(cleanId);

    try {
      const res = await authService.requestLoginOtp(cleanId, cleanPassword);
      setSuccessMsg(res.message || 'A 6-digit OTP verification code has been sent.');
      setStep('otp');
    } catch (err: any) {
      handleErrorDisplay(err, 'Could not send OTP code. Please verify your details.');
    } finally {
      setIsLoading(false);
      inFlightLoginRef.current = false;
    }
  };

  // Verify OTP Login with GlassyOtpCard
  const handleVerifyOtpLogin = async (otpCode: string) => {
    if (inFlightVerifyRef.current) return;
    inFlightVerifyRef.current = true;
    setIsLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    const targetId = submittedIdentifier || normalizeIdentifier(identifier || identifierInputRef.current?.value);

    try {
      const user = await authService.verifyLoginOtp(targetId, otpCode);
      setSuccessMsg('OTP verified successfully! Welcome back.');
      setTimeout(() => {
        onLoginSuccess(user);
      }, 350);
    } catch (err: any) {
      const msg = err?.message || 'Incorrect OTP code. Please try again.';
      setErrorMsg(msg);
      triggerShake();
      throw err;
    } finally {
      setIsLoading(false);
      inFlightVerifyRef.current = false;
    }
  };

  const handleResendOtp = async () => {
    const targetId = submittedIdentifier || normalizeIdentifier(identifier || identifierInputRef.current?.value);
    const cleanPassword = (password || passwordInputRef.current?.value || '').trim();
    const res = await authService.requestLoginOtp(targetId, cleanPassword);
    setSuccessMsg(res.message || 'A new 6-digit OTP code has been sent.');
  };

  return (
    <WaterDropletsBackground>
      {step === 'otp' ? (
        <GlassyOtpCard
          identifier={submittedIdentifier || identifier}
          onVerify={handleVerifyOtpLogin}
          onResend={handleResendOtp}
          onBack={() => {
            setStep('credentials');
            setErrorMsg('');
            setSuccessMsg('');
          }}
          isLoading={isLoading}
          errorMessage={errorMsg}
          successMessage={successMsg}
          title="Login OTP Verification"
          subtitle="For your account security, we sent a 6-digit OTP code to:"
        />
      ) : (
        <div
          className={`w-full max-w-lg mx-auto rounded-3xl bg-white/95 dark:bg-[#0B1530]/92 backdrop-blur-2xl border border-blue-100 dark:border-blue-400/20 shadow-[0_24px_64px_-16px_rgba(30,64,175,0.14),0_8px_24px_-8px_rgba(15,23,42,0.06)] dark:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.85),0_0_45px_rgba(37,99,235,0.22)] overflow-hidden transition-all duration-300 font-english ${
            hasShaked ? 'animate-shake' : ''
          }`}
        >
          {/* Top Brand Header */}
          <div className="flex items-center justify-between gap-2 border-b border-blue-100/80 dark:border-blue-400/15 px-4 sm:px-8 py-4 sm:py-5 bg-gradient-to-r from-[#F5F9FF] via-white to-[#F2F7FF] dark:from-[#0F1E42]/80 dark:via-[#0B1530]/80 dark:to-[#0F1E42]/80">
            <div className="flex items-center gap-2.5 min-w-0">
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
            <span className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-blue-600/85 dark:text-sky-300/85 font-english tracking-wide">
              Student Portal
            </span>
          </div>

          {/* Content Body */}
          <div className="p-5 sm:p-8 flex flex-col justify-center">
            <div className="w-full">
              {/* Header */}
              <div className="mb-6">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  Welcome Back<span className="text-blue-600 dark:text-sky-400">.</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5">
                  Sign in with your email address or mobile number and password.
                </p>
              </div>

              {/* Feedback Alerts */}
              {errorMsg && (
                <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/35 text-rose-700 dark:text-rose-200 text-xs space-y-2 animate-in fade-in duration-200">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
                    <span className="leading-snug break-words">{errorMsg}</span>
                  </div>
                  {(showServerHint || isNativeApiBaseUrlMissing()) && (
                    <button
                      type="button"
                      onClick={() => setShowServerSettings(true)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-600 dark:text-sky-300 hover:underline underline-offset-2 cursor-pointer"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      <span>Check Server Connection Settings (API URL)</span>
                    </button>
                  )}
                </div>
              )}

              {successMsg && !errorMsg && (
                <div className="mb-5 p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/35 text-emerald-700 dark:text-emerald-200 text-xs flex items-start gap-2.5 animate-in fade-in duration-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span className="leading-snug break-words">{successMsg}</span>
                </div>
              )}

              {/* Email or Phone + Password Form */}
              <form onSubmit={handlePasswordLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Email Address or Mobile Number
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-blue-600/75 dark:text-sky-400/80">
                      {identifier.includes('@') ? (
                        <Mail className="w-4 h-4" />
                      ) : (
                        <Phone className="w-4 h-4" />
                      )}
                    </div>
                    <input
                      ref={identifierInputRef}
                      type="text"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="e.g. student@example.com or 01XXXXXXXXX"
                      autoComplete="username"
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#F8FAFC] dark:bg-[#081128]/90 border border-slate-200 dark:border-blue-400/20 hover:border-blue-300 dark:hover:border-blue-400/40 focus:bg-white dark:focus:bg-[#0D1A3B] focus:border-blue-600 dark:focus:border-sky-400 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-500/12 transition-all duration-200"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => onNavigate('forgot_password')}
                      className="text-xs font-semibold text-blue-600 dark:text-sky-400 hover:text-blue-700 dark:hover:text-sky-300 hover:underline transition-colors cursor-pointer shrink-0"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-blue-600/75 dark:text-sky-400/80">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      ref={passwordInputRef}
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      required
                      className="w-full pl-10 pr-11 py-3 rounded-2xl bg-[#F8FAFC] dark:bg-[#081128]/90 border border-slate-200 dark:border-blue-400/20 hover:border-blue-300 dark:hover:border-blue-400/40 focus:bg-white dark:focus:bg-[#0D1A3B] focus:border-blue-600 dark:focus:border-sky-400 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-500/12 transition-all duration-200"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-blue-600 dark:hover:text-sky-300 transition-colors cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full min-h-[48px] py-3.5 px-4 sm:px-6 rounded-2xl bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#0284C7] hover:from-[#1E40AF] hover:via-[#1D4ED8] hover:to-[#0369A1] text-white font-bold text-xs sm:text-sm tracking-wide shadow-[0_12px_28px_-6px_rgba(37,99,235,0.45)] hover:shadow-[0_16px_34px_-6px_rgba(37,99,235,0.58)] active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer mt-2"
                >
                  {isLoading ? (
                    <>
                      <RotateCcw className="w-4 h-4 shrink-0 animate-spin text-white" />
                      <span>Signing In...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </>
                  )}
                </button>

                <div className="flex items-center justify-center pt-1">
                  <button
                    type="button"
                    onClick={handleOtpFallbackLogin}
                    disabled={isLoading}
                    className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-sky-300 transition-colors cursor-pointer"
                  >
                    Sign in with OTP Verification Code
                  </button>
                </div>
              </form>

              {/* Divider */}
              <div className="relative my-6 flex items-center justify-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                </div>
                <span className="relative px-3 bg-white dark:bg-[#0B1530] text-[11px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-medium">
                  Or continue with
                </span>
              </div>

              {/* Social Login Row */}
              <SocialLoginRow className="mb-6" />

              {/* Switch to Sign Up */}
              <div className="text-center">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Don&apos;t have an account?{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('signup')}
                    className="font-bold text-blue-600 dark:text-sky-400 hover:text-blue-700 dark:hover:text-sky-300 hover:underline transition-colors cursor-pointer"
                  >
                    Create Account
                  </button>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Optional Native/Error API Server Settings Modal */}
      <ApiServerSettingsModal
        isOpen={showServerSettings}
        onClose={() => setShowServerSettings(false)}
        onSaved={() => {
          setErrorMsg('');
          setShowServerHint(false);
        }}
      />
    </WaterDropletsBackground>
  );
};
