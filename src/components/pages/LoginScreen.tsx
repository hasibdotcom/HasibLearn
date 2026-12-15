import React, { useState, useEffect, useRef, useCallback } from 'react';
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
import { authService, PendingSocialChallenge } from '../../services/authService';
import { navigationService } from '../../services/navigationService';
import { isNativeApiBaseUrlMissing, warmUpBackend } from '../../services/apiConfig';
import { otpHeadsUpService } from '../../services/otpHeadsUpService';
import { normalizeIdentifier, toEnglishAuthMessage } from '../../utils/authValidation';
import { useEditablePage } from '../../hooks/useEditablePage';
import { GlassyOtpCard } from '../auth/GlassyOtpCard';
import { WaterDropletsBackground } from '../auth/WaterDropletsBackground';
import { SocialLoginRow } from '../auth/SocialLoginRow';
import { SocialEmailOtpFallback } from '../auth/SocialEmailOtpFallback';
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
  const [step, setStep] = useState<'credentials' | 'otp' | 'social_email_otp'>('credentials');
  const [pendingSocialChallenge, setPendingSocialChallenge] =
    useState<PendingSocialChallenge | null>(() => authService.getPendingSocialChallenge?.() || null);
  const [submittedIdentifier, setSubmittedIdentifier, clearSubmittedIdDraft] =
    usePersistentDraft<string>('auth_login_submitted_id', '', { storage: 'session' });

  // Login inputs: Email Address or Mobile Number + Password (never persist email across logout)
  const [identifier, setIdentifier, clearIdentifierDraft] = usePersistentDraft<string>(
    'auth_login_identifier',
    initialIdentifier,
    { storage: 'session' }
  );
  const [password, setPassword] = useState<string>('');

  // Input refs & defensive DOM-sync guard so typed email never disappears when moving to password
  const identifierInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const typedIdentifierGuardRef = useRef<string>(identifier || '');
  const inFlightLoginRef = useRef(false);
  const verifySuccessTimerRef = useRef<number | null>(null);
  const hasCeremonyHoldRef = useRef(false);

  // Feedback states
  const [isLoading, setIsLoading] = useState(false);
  const [isCompletingOtp, setIsCompletingOtp] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState(
    initialMessage ? toEnglishAuthMessage(initialMessage, '') : ''
  );
  const [hasShaked, setHasShaked] = useState(false);
  const [showServerSettings, setShowServerSettings] = useState(false);
  const [showServerHint, setShowServerHint] = useState(false);

  useEffect(() => {
    if (initialMessage) {
      setSuccessMsg(toEnglishAuthMessage(initialMessage, ''));
    }
  }, [initialMessage]);

  useEffect(() => {
    warmUpBackend();
    removeDraft('auth_login_step', 'session');
    removeDraft('auth_login_identifier', 'local');
    removeDraft('auth_login_pw', 'local');
    removeDraft('auth_login_pw', 'session');
    const redirectErr = authService.consumeLastSocialRedirectError?.();
    if (redirectErr) {
      setErrorMsg(redirectErr);
    }
    const existingPending = authService.getPendingSocialChallenge?.();
    if (existingPending) {
      if (!hasCeremonyHoldRef.current) {
        hasCeremonyHoldRef.current = true;
        authService.beginOtpCeremonyHold();
      }
      setPendingSocialChallenge(existingPending);
      setStep('social_email_otp');
    }
    const unsub = authService.onAuthStateChanged(() => {
      const lateRedirectErr = authService.consumeLastSocialRedirectError?.();
      if (lateRedirectErr) {
        setErrorMsg(lateRedirectErr);
      }
      const pending = authService.getPendingSocialChallenge?.();
      if (pending) {
        if (!hasCeremonyHoldRef.current) {
          hasCeremonyHoldRef.current = true;
          authService.beginOtpCeremonyHold();
        }
        setPendingSocialChallenge(pending);
        setStep('social_email_otp');
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (initialIdentifier && !identifier && !typedIdentifierGuardRef.current) {
      const normalized = normalizeIdentifier(initialIdentifier);
      typedIdentifierGuardRef.current = normalized;
      setIdentifier(normalized);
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

  const handleIdentifierChange = useCallback(
    (nextVal: string) => {
      typedIdentifierGuardRef.current = nextVal;
      setIdentifier(nextVal);
    },
    [setIdentifier]
  );

  // Rescue any un-flushed DOM/IME/autofill value from the identifier input before Password focus/re-render
  const syncIdentifierFromDom = useCallback(() => {
    const domVal = identifierInputRef.current?.value;
    if (typeof domVal === 'string' && domVal.length > 0 && domVal !== identifier) {
      typedIdentifierGuardRef.current = domVal;
      setIdentifier(domVal);
      return;
    }
    if (!identifier && typedIdentifierGuardRef.current) {
      setIdentifier(typedIdentifierGuardRef.current);
    }
  }, [identifier, setIdentifier]);

  const triggerShake = () => {
    setHasShaked(true);
    setTimeout(() => setHasShaked(false), 500);
  };

  const handleErrorDisplay = (err: any, fallbackMsg: string) => {
    const rawMsg = typeof err?.message === 'string' ? err.message : fallbackMsg;
    if (
      isNativeApiBaseUrlMissing() ||
      rawMsg.includes('ব্যাকএন্ড') ||
      rawMsg.includes('সার্ভারে সংযোগ') ||
      rawMsg.includes('সার্ভার থেকে') ||
      rawMsg.toLowerCase().includes('server')
    ) {
      setShowServerHint(true);
    }
    const msg = toEnglishAuthMessage(rawMsg, fallbackMsg);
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

    const domId = identifierInputRef.current?.value;
    const rawId =
      (typeof domId === 'string' && domId.length > 0 ? domId : identifier) ||
      typedIdentifierGuardRef.current ||
      '';
    const cleanId = normalizeIdentifier(rawId);
    const domPassword = passwordInputRef.current?.value;
    const rawPassword =
      typeof domPassword === 'string' && domPassword.length > 0 ? domPassword : password || '';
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

    // Request OS notification permission during submit gesture so OTP alerts appear outside app in phone shade
    await otpHeadsUpService.requestNotificationPermissionSafely();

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
      typedIdentifierGuardRef.current = '';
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

    const targetId = normalizeIdentifier(
      submittedIdentifier || identifier || typedIdentifierGuardRef.current || ''
    );
    const activePassword = password || passwordInputRef.current?.value || '';

    if (!targetId || !activePassword.trim()) {
      setStep('credentials');
      const msg = 'Please re-enter your password and try again to resend OTP.';
      setErrorMsg(msg);
      triggerShake();
      throw new Error(msg);
    }

    await otpHeadsUpService.requestNotificationPermissionSafely();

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
      <div className="relative w-full max-w-[376px] sm:max-w-[384px] mx-auto animate-auth-card">
        {/* Soft Animated Color-Flow Rim Aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[2px] rounded-[26px] hl-color-flow opacity-35 dark:opacity-50 blur-[10px] hl-card-aura-ring"
        />

        <div
          className={`hl-auth-card-frame relative w-full rounded-3xl bg-white/96 dark:bg-[#07181E]/92 backdrop-blur-2xl border border-emerald-100/90 dark:border-emerald-400/25 shadow-[0_20px_56px_-16px_rgba(10,83,99,0.16),0_6px_20px_-8px_rgba(15,23,42,0.06)] dark:shadow-[0_24px_56px_-15px_rgba(0,0,0,0.85),0_0_40px_rgba(16,185,129,0.2)] overflow-hidden font-english ${
            hasShaked ? 'animate-shake' : ''
          }`}
        >
          {/* Animated Top Specular Beam */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] overflow-hidden z-20"
          >
            <div className="hl-auth-top-beam w-1/2 h-full bg-gradient-to-r from-transparent via-emerald-400 to-transparent" />
          </div>

          {/* Compact Top Brand Header */}
          <div className="flex items-center justify-between gap-2 border-b border-emerald-100/80 dark:border-emerald-400/15 px-3.5 sm:px-4 py-1.5 bg-gradient-to-r from-[#F2FBF8] via-white to-[#ECFDF5] dark:from-[#09242B]/85 dark:via-[#07181E]/85 dark:to-[#09242B]/85">
            <button
              type="button"
              disabled={isCompletingOtp}
              onClick={() => {
                if (!isCompletingOtp) onNavigate('splash');
              }}
              className="flex items-center gap-2 min-w-0 group cursor-pointer text-left disabled:opacity-70 disabled:cursor-not-allowed"
              title="Back to Home"
            >
              <HasibLearnLogo variant="icon" size="sm" animated />
              <h1 className="text-sm sm:text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-1 font-english truncate">
                Hasib <span className="hl-color-flow-text">Learn</span>
              </h1>
            </button>
            <span className="shrink-0 whitespace-nowrap text-[10.5px] font-bold hl-color-flow-text font-english tracking-wide">
              Student Portal
            </span>
          </div>

          {/* Balanced Content Body */}
          <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 flex flex-col justify-center">
            <div className="w-full">
              {step === 'social_email_otp' && pendingSocialChallenge ? (
                <SocialEmailOtpFallback
                  challenge={pendingSocialChallenge}
                  onVerified={(result) => {
                    if (hasCeremonyHoldRef.current) {
                      hasCeremonyHoldRef.current = false;
                      authService.endOtpCeremonyHold();
                    }
                    setPendingSocialChallenge(null);
                    onLoginSuccess(result.user);
                  }}
                  onCancel={() => {
                    void authService.cancelPendingSocialChallenge();
                    if (hasCeremonyHoldRef.current) {
                      hasCeremonyHoldRef.current = false;
                      authService.endOtpCeremonyHold();
                    }
                    setPendingSocialChallenge(null);
                    setErrorMsg('');
                    setSuccessMsg('');
                    setStep('credentials');
                  }}
                />
              ) : step === 'otp' ? (
                <div className="hl-auth-step-enter">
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
                </div>
              ) : (
                <div className="hl-auth-step-enter">
                  {/* Compact Heading */}
                  <div
                    className="mb-2 flex items-baseline justify-between gap-2 hl-stagger-enter"
                    style={{ animationDelay: '20ms' }}
                  >
                    <div>
                      <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
                        Welcome Back<span className="hl-color-flow-text">.</span>
                      </h2>
                      <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Sign in with your email address or mobile number and password.
                      </p>
                    </div>
                  </div>

                  {/* Feedback Alerts */}
                  {errorMsg && (
                    <div className="mb-2.5 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/35 text-rose-700 dark:text-rose-200 text-xs space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
                      <div className="flex items-start gap-2">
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
                    <div className="mb-2.5 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/35 text-emerald-700 dark:text-emerald-200 text-xs flex items-start gap-2 animate-in fade-in slide-in-from-top-1 duration-200">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span className="leading-snug break-words">{successMsg}</span>
                    </div>
                  )}

                  {/* Email or Phone + Password Form */}
                  <form noValidate onSubmit={handleCredentialsSubmit} className="space-y-2">
                    <div className="hl-stagger-enter" style={{ animationDelay: '70ms' }}>
                      <label
                        htmlFor="hl-login-identifier"
                        className="block text-[11.5px] font-semibold text-slate-700 dark:text-slate-300 mb-0.5"
                      >
                        Email Address or Mobile Number
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-emerald-600/80 dark:text-emerald-400/80 group-focus-within:text-emerald-500 group-focus-within:scale-110 transition-all duration-200">
                          {identifier.includes('@') ? (
                            <Mail className="w-4 h-4" />
                          ) : (
                            <Phone className="w-4 h-4" />
                          )}
                        </div>
                        <input
                          ref={identifierInputRef}
                          id="hl-login-identifier"
                          name="hl_login_identifier"
                          type="text"
                          value={identifier}
                          onChange={(e) => handleIdentifierChange(e.target.value)}
                          onInput={(e) => {
                            const val = (e.target as HTMLInputElement).value;
                            if (val !== identifier) handleIdentifierChange(val);
                          }}
                          onCompositionEnd={(e) => handleIdentifierChange(e.currentTarget.value)}
                          onBlur={(e) => {
                            const val = e.currentTarget.value;
                            if (val.length > 0 && val !== identifier) {
                              handleIdentifierChange(val);
                            }
                          }}
                          placeholder="e.g. student@example.com or 01XXXXXXXXX"
                          autoComplete="off"
                          autoCorrect="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          data-lpignore="true"
                          data-1p-ignore="true"
                          data-bwignore="true"
                          data-form-type="other"
                          required
                          className="w-full pl-9 pr-3.5 py-1.5 sm:py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#051419]/90 border border-slate-200 dark:border-emerald-400/20 hover:border-emerald-400/70 dark:hover:border-emerald-400/50 focus:bg-white dark:focus:bg-[#0A2229] focus:border-emerald-600 dark:focus:border-emerald-400 text-sm text-slate-900 dark:text-white placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 placeholder:font-normal focus:outline-none focus:ring-3 focus:ring-emerald-500/15 transition-all duration-200"
                        />
                      </div>
                    </div>

                    <div className="hl-stagger-enter" style={{ animationDelay: '115ms' }}>
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <label
                          htmlFor="hl-login-password"
                          className="text-[11.5px] font-semibold text-slate-700 dark:text-slate-300"
                        >
                          Password
                        </label>
                        <button
                          type="button"
                          onClick={() => onNavigate('forgot_password')}
                          className="text-[11.5px] font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 hover:underline transition-colors cursor-pointer shrink-0"
                        >
                          Forgot Password?
                        </button>
                      </div>
                      <PasswordInput
                        id="hl-login-password"
                        inputRef={passwordInputRef}
                        name="hl_login_password"
                        value={password}
                        onValueChange={setPassword}
                        onFocus={syncIdentifierFromDom}
                        placeholder="Enter your password"
                        autoComplete="off"
                        required
                        leftIcon={
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-emerald-600/80 dark:text-emerald-400/80 group-focus-within:text-emerald-500 group-focus-within:scale-110 transition-all duration-200">
                            <Lock className="w-4 h-4" />
                          </div>
                        }
                        className="w-full pl-9 pr-10 py-1.5 sm:py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#051419]/90 border border-slate-200 dark:border-emerald-400/20 hover:border-emerald-400/70 dark:hover:border-emerald-400/50 focus:bg-white dark:focus:bg-[#0A2229] focus:border-emerald-600 dark:focus:border-emerald-400 text-sm text-slate-900 dark:text-white placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 placeholder:font-normal focus:outline-none focus:ring-3 focus:ring-emerald-500/15 transition-all duration-200"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      style={{ animationDelay: '160ms' }}
                      className="hl-stagger-enter relative overflow-hidden group w-full min-h-[40px] py-2 px-5 rounded-xl hl-color-flow hover:brightness-105 text-white font-bold text-xs sm:text-sm tracking-wide shadow-[0_8px_20px_-6px_rgba(5,150,105,0.45)] hover:shadow-[0_12px_26px_-6px_rgba(16,185,129,0.58)] hover:scale-[1.01] active:scale-[0.985] transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer mt-0.5"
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
                          <ArrowRight className="relative z-10 w-4 h-4 shrink-0 group-hover:translate-x-1 transition-transform duration-200" />
                        </>
                      )}
                    </button>
                  </form>

                  {/* Compact Divider */}
                  <div
                    className="relative my-2 flex items-center justify-center hl-stagger-enter"
                    style={{ animationDelay: '205ms' }}
                  >
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                    </div>
                    <span className="relative px-2 bg-white dark:bg-[#07181E] text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-medium">
                      Or continue with
                    </span>
                  </div>

                  {/* Compact Social Login Row */}
                  <div className="hl-stagger-enter" style={{ animationDelay: '245ms' }}>
                    <SocialLoginRow
                      className="mb-2"
                      mode="login"
                      disabled={isLoading || isCompletingOtp}
                      onStart={() => {
                        setErrorMsg('');
                        setSuccessMsg('');
                        if (!hasCeremonyHoldRef.current) {
                          hasCeremonyHoldRef.current = true;
                          authService.beginOtpCeremonyHold();
                        }
                      }}
                      onSuccess={({ challenge }) => {
                        setErrorMsg('');
                        setSuccessMsg('');
                        typedIdentifierGuardRef.current = '';
                        clearDraftsByPrefix('auth_login_', 'session');
                        setPendingSocialChallenge(challenge);
                        setStep('social_email_otp');
                      }}
                      onError={(msg) => {
                        if (hasCeremonyHoldRef.current) {
                          hasCeremonyHoldRef.current = false;
                          authService.endOtpCeremonyHold();
                        }
                        setSuccessMsg('');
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
                      }}
                    />
                  </div>

                  {/* Switch to Sign Up */}
                  <div className="text-center hl-stagger-enter" style={{ animationDelay: '280ms' }}>
                    <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                      Don&apos;t have an account?{' '}
                      <button
                        type="button"
                        onClick={() => onNavigate('signup')}
                        className="font-bold hl-color-flow-text hover:underline transition-all cursor-pointer"
                      >
                        Create Account
                      </button>
                    </p>
                  </div>
                </div>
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
