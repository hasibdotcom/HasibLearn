import React, { useState, useEffect, useRef } from 'react';
import {
  Mail,
  Phone,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Lock,
  RotateCcw,
  Settings,
} from 'lucide-react';
import { ScreenType, UserProfile } from '../../types';
import { authService } from '../../services/authService';
import { navigationService } from '../../services/navigationService';
import { isNativeApiBaseUrlMissing } from '../../services/apiConfig';
import { otpHeadsUpService } from '../../services/otpHeadsUpService';
import { normalizeIdentifier } from '../../utils/authValidation';
import { useEditablePage } from '../../hooks/useEditablePage';
import { GlassyOtpCard } from '../auth/GlassyOtpCard';
import { WaterDropletsBackground } from '../auth/WaterDropletsBackground';
import { SocialLoginRow } from '../auth/SocialLoginRow';
import { ApiServerSettingsModal } from '../common/ApiServerSettingsModal';
import { HasibLearnLogo } from '../common/HasibLearnLogo';
import { PasswordInput } from '../common/PasswordInput';
import { usePersistentDraft } from '../../hooks/usePersistentDraft';
import { clearDraftsByPrefix, removeDraft } from '../../utils/draftStorage';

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
      pageTitleBn: 'Student Sign In',
      pageType: 'auth',
    },
    {
      pageTitleBn: 'Student Sign In',
      pageType: 'auth',
    }
  );

  // Two-step mandatory OTP flow: Step 1 (Credentials) -> Step 2 (6-digit OTP)
  // Kept in React state so OTP step always has matching in-memory password for Resend OTP
  const [step, setStep] = useState<'credentials' | 'otp'>('credentials');
  const [submittedIdentifier, setSubmittedIdentifier, clearSubmittedIdDraft] =
    usePersistentDraft<string>('auth_login_submitted_id', '', { storage: 'session' });

  // Login inputs: Email Address or Mobile Number + Password (never persist email across logout)
  const [identifier, setIdentifier, clearIdentifierDraft] = usePersistentDraft<string>(
    'auth_login_identifier',
    initialIdentifier,
    { storage: 'session' }
  );
  const [password, setPassword] = useState<string>('');

  // Input refs for resilient autofill and IME composition
  const identifierInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const inFlightLoginRef = useRef(false);
  const verifySuccessTimerRef = useRef<number | null>(null);
  const hasCeremonyHoldRef = useRef(false);

  // Feedback states
  const [isLoading, setIsLoading] = useState(false);
  const [isCompletingOtp, setIsCompletingOtp] = useState(false);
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
    removeDraft('auth_login_step', 'session');
    removeDraft('auth_login_identifier', 'local');
    removeDraft('auth_login_pw', 'local');
    removeDraft('auth_login_pw', 'session');
  }, []);

  useEffect(() => {
    if (initialIdentifier && !identifier) {
      setIdentifier(normalizeIdentifier(initialIdentifier));
    }
  }, [initialIdentifier, identifier, setIdentifier]);

  useEffect(() => {
    return () => {
      if (verifySuccessTimerRef.current) {
        window.clearTimeout(verifySuccessTimerRef.current);
      }
      if (hasCeremonyHoldRef.current) {
        hasCeremonyHoldRef.current = false;
        authService.endOtpCeremonyHold();
      }
    };
  }, []);

  useEffect(() => {
    if (step !== 'otp') return;
    return navigationService.registerBackHandler(() => {
      if (isLoading || isCompletingOtp) return true;
      setStep('credentials');
      setErrorMsg('');
      setSuccessMsg('');
      return true;
    });
  }, [step, isLoading, isCompletingOtp]);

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

  // Step 1: Verify email/mobile + password and request 6-digit login OTP
  const handleCredentialsSubmit = async (e?: React.FormEvent) => {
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

    try {
      await authService.requestLoginOtp(cleanId, rawPassword);
      setSubmittedIdentifier(cleanId);
      const isEmail = cleanId.includes('@');
      setSuccessMsg(
        `A 6-digit verification code has been sent to your ${isEmail ? 'email address' : 'mobile number'}.`
      );
      setStep('otp');
    } catch (err: any) {
      handleErrorDisplay(err, 'Invalid email/mobile number or password.');
    } finally {
      setIsLoading(false);
      inFlightLoginRef.current = false;
    }
  };

  // Step 2: Verify 6-digit OTP and complete login after full 10s ceremony animation
  const handleVerifyOtp = async (otpCode: string) => {
    if (isLoading || isCompletingOtp || inFlightLoginRef.current) return;
    inFlightLoginRef.current = true;
    setIsLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    if (!hasCeremonyHoldRef.current) {
      hasCeremonyHoldRef.current = true;
      authService.beginOtpCeremonyHold();
    }

    try {
      const user = await authService.verifyLoginOtp(submittedIdentifier, otpCode);
      setIsCompletingOtp(true);
      otpHeadsUpService.dismissAll();
      clearSubmittedIdDraft();
      clearIdentifierDraft('');
      setPassword('');
      clearDraftsByPrefix('otp_login_', 'session');
      setSuccessMsg('Login successful! Welcome back.');
      if (verifySuccessTimerRef.current) {
        window.clearTimeout(verifySuccessTimerRef.current);
      }
      verifySuccessTimerRef.current = window.setTimeout(() => {
        if (hasCeremonyHoldRef.current) {
          hasCeremonyHoldRef.current = false;
          authService.endOtpCeremonyHold();
        }
        onLoginSuccess(user);
      }, 10150);
    } catch (err: any) {
      if (hasCeremonyHoldRef.current) {
        hasCeremonyHoldRef.current = false;
        authService.endOtpCeremonyHold();
      }
      setIsCompletingOtp(false);
      handleErrorDisplay(err, 'Invalid or expired OTP code. Please try again.');
      throw err;
    } finally {
      setIsLoading(false);
      inFlightLoginRef.current = false;
    }
  };

  const handleResendOtp = async () => {
    if (isLoading || isCompletingOtp || inFlightLoginRef.current) return;
    setErrorMsg('');
    setSuccessMsg('');

    const targetId = normalizeIdentifier(submittedIdentifier || identifier || '');
    const activePassword = password || passwordInputRef.current?.value || '';

    if (!targetId || !activePassword.trim()) {
      setStep('credentials');
      const msg = 'নতুন ওটিপি পাঠাতে অনুগ্রহ করে পাসওয়ার্ড দিয়ে পুনরায় চেষ্টা করুন।';
      setErrorMsg(msg);
      triggerShake();
      throw new Error(msg);
    }

    inFlightLoginRef.current = true;
    try {
      await authService.requestLoginOtp(targetId, activePassword);
      const isEmail = targetId.includes('@');
      setSuccessMsg(
        `A new 6-digit verification code has been sent to your ${isEmail ? 'email address' : 'mobile number'}.`
      );
    } catch (err: any) {
      handleErrorDisplay(err, 'Unable to resend verification code. Please try again.');
      throw err;
    } finally {
      inFlightLoginRef.current = false;
    }
  };

  return (
    <WaterDropletsBackground>
      <div className="relative w-full max-w-lg mx-auto animate-auth-card">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[2px] rounded-[26px] hl-color-flow opacity-30 dark:opacity-45 blur-[10px] hl-card-aura-ring"
        />
        <div
          className={`relative w-full rounded-3xl bg-white/95 dark:bg-[#07181E]/92 backdrop-blur-2xl border border-emerald-100 dark:border-emerald-400/20 shadow-[0_24px_64px_-16px_rgba(10,83,99,0.14),0_8px_24px_-8px_rgba(15,23,42,0.06)] dark:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.85),0_0_45px_rgba(16,185,129,0.2)] overflow-hidden transition-all duration-300 font-english ${
            hasShaked ? 'animate-shake' : ''
          }`}
        >
        {/* Top Brand Header */}
        <div className="flex items-center justify-between gap-2 border-b border-emerald-100/80 dark:border-emerald-400/15 px-4 sm:px-8 py-4 sm:py-5 bg-gradient-to-r from-[#F2FBF8] via-white to-[#ECFDF5] dark:from-[#09242B]/85 dark:via-[#07181E]/85 dark:to-[#09242B]/85">
          <button
            type="button"
            disabled={isCompletingOtp}
            onClick={() => {
              if (!isCompletingOtp) onNavigate('splash');
            }}
            className="flex items-center gap-2.5 min-w-0 group cursor-pointer text-left disabled:opacity-70 disabled:cursor-not-allowed"
            title="Back to Home"
          >
            <HasibLearnLogo variant="icon" size="sm" animated />
            <h1 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-1 font-english truncate">
              Hasib <span className="hl-color-flow-text">Learn</span>
            </h1>
          </button>
          <span className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-teal-700/85 dark:text-emerald-300/85 font-english tracking-wide">
            Student Portal
          </span>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-8 flex flex-col justify-center">
          <div className="w-full">
            {step === 'otp' ? (
              <GlassyOtpCard
                embedded={true}
                draftKey={`otp_login_${(submittedIdentifier || identifier || 'default').toLowerCase()}`}
                identifier={submittedIdentifier || identifier}
                title="OTP Verification"
                subtitle="Enter the 6-digit code sent to:"
                onVerify={handleVerifyOtp}
                onResend={handleResendOtp}
                onBack={() => {
                  setStep('credentials');
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                isLoading={isLoading}
                errorMessage={errorMsg}
                successMessage={successMsg}
              />
            ) : (
              <>
                {/* Header */}
                <div className="mb-6">
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                    Welcome Back<span className="text-emerald-600 dark:text-emerald-400">.</span>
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
                        className="inline-flex items-center gap-1.5 text-[11px] font-bold text-teal-700 dark:text-emerald-300 hover:underline underline-offset-2 cursor-pointer"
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
                <form noValidate onSubmit={handleCredentialsSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Email Address or Mobile Number
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-600/80 dark:text-emerald-400/80">
                        {identifier.includes('@') ? (
                          <Mail className="w-4 h-4" />
                        ) : (
                          <Phone className="w-4 h-4" />
                        )}
                      </div>
                      <input
                        ref={identifierInputRef}
                        name="hl_login_identifier"
                        type="text"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="e.g. student@example.com or 01XXXXXXXXX"
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        required
                        className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#F8FAFC] dark:bg-[#051419]/90 border border-slate-200 dark:border-emerald-400/20 hover:border-emerald-300 dark:hover:border-emerald-400/40 focus:bg-white dark:focus:bg-[#0A2229] focus:border-emerald-600 dark:focus:border-emerald-400 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/12 transition-all duration-200"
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
                        className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 hover:underline transition-colors cursor-pointer shrink-0"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <PasswordInput
                      inputRef={passwordInputRef}
                      name="hl_login_password"
                      value={password}
                      onValueChange={setPassword}
                      placeholder="Enter your password"
                      autoComplete="off"
                      required
                      leftIcon={
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-600/80 dark:text-emerald-400/80">
                          <Lock className="w-4 h-4" />
                        </div>
                      }
                      className="w-full pl-10 pr-11 py-3 rounded-2xl bg-[#F8FAFC] dark:bg-[#051419]/90 border border-slate-200 dark:border-emerald-400/20 hover:border-emerald-300 dark:hover:border-emerald-400/40 focus:bg-white dark:focus:bg-[#0A2229] focus:border-emerald-600 dark:focus:border-emerald-400 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/12 transition-all duration-200"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="relative overflow-hidden group w-full min-h-[48px] py-3.5 px-4 sm:px-6 rounded-2xl bg-gradient-to-r from-[#0A5363] via-[#059669] to-[#10B981] hover:brightness-105 text-white font-bold text-xs sm:text-sm tracking-wide shadow-[0_12px_28px_-6px_rgba(5,150,105,0.45)] hover:shadow-[0_16px_34px_-6px_rgba(16,185,129,0.55)] active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer mt-2"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-[-20deg] animate-shimmer"
                    />
                    {isLoading ? (
                      <>
                        <RotateCcw className="relative z-10 w-4 h-4 shrink-0 animate-spin text-white" />
                        <span className="relative z-10">Sending OTP...</span>
                      </>
                    ) : (
                      <>
                        <span className="relative z-10">Continue & Send OTP</span>
                        <ArrowRight className="relative z-10 w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                      </>
                    )}
                  </button>
                </form>

                {/* Divider */}
                <div className="relative my-6 flex items-center justify-center">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                  </div>
                  <span className="relative px-3 bg-white dark:bg-[#07181E] text-[11px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-medium">
                    Or continue with
                  </span>
                </div>

                {/* Social Login Row */}
                <SocialLoginRow
                  className="mb-6"
                  mode="login"
                  disabled={isLoading || isCompletingOtp}
                  onSuccess={({ user }) => {
                    setErrorMsg('');
                    setSuccessMsg('');
                    clearDraftsByPrefix('auth_login_', 'session');
                    onLoginSuccess(user);
                  }}
                  onError={(msg) => {
                    setSuccessMsg('');
                    setErrorMsg(msg);
                    triggerShake();
                  }}
                />

                {/* Switch to Sign Up */}
                <div className="text-center">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Don&apos;t have an account?{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('signup')}
                      className="font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 hover:underline transition-colors cursor-pointer"
                    >
                      Create Account
                    </button>
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      </div>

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
