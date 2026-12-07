import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  User,
  Mail,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Lock,
  GraduationCap,
  Sparkles,
  Copy,
  Check,
} from 'lucide-react';
import { ScreenType, UserProfile } from '../../types';
import { authService } from '../../services/authService';
import { navigationService } from '../../services/navigationService';
import { otpHeadsUpService } from '../../services/otpHeadsUpService';
import {
  cleanInvisibleChars,
  normalizeEmail,
  isValidEmail,
  getPasswordStrengthChecks,
  validateStrongPassword,
} from '../../utils/authValidation';
import { useEditablePage } from '../../hooks/useEditablePage';
import { WaterDropletsBackground } from '../auth/WaterDropletsBackground';
import { SocialLoginRow } from '../auth/SocialLoginRow';
import { GlassyOtpCard } from '../auth/GlassyOtpCard';
import { AutoPositionSelect } from '../common/AutoPositionSelect';
import { getDefaultAvatarForUser } from '../../constants/defaultAvatars';
import { HasibLearnLogo } from '../common/HasibLearnLogo';
import { PasswordInput } from '../common/PasswordInput';
import { usePersistentDraft } from '../../hooks/usePersistentDraft';
import { clearDraftsByPrefix } from '../../utils/draftStorage';

// Feature toggle: Mandatory OTP verification is active for Sign Up.
export const SIGNUP_OTP_ENABLED = true;

interface SignUpScreenProps {
  onNavigate: (screen: ScreenType) => void;
  onSignUpSuccess: (user: UserProfile) => void;
}

const CUSTOM_PREP_OPTION = 'অন্যান্য (নিজে লিখুন)';

const PREPARATION_OPTIONS = [
  'বিসিএস (BCS)',
  'ব্যাংক জব (Bank)',
  'প্রাইমারি শিক্ষক নিয়োগ (Primary)',
  'শিক্ষক নিবন্ধন (NTRCA / নিবন্ধন)',
  'সরকারি চাকরি ও নন-ক্যাডার (Govt. Job)',
  'বিশ্ববিদ্যালয় ভর্তি (University Admission)',
  'মেডিকেল ভর্তি (Medical Admission)',
  'ইঞ্জিনিয়ারিং ভর্তি (BUET / Engineering)',
  'এইচএসসি (HSC / Class 11-12)',
  'এসএসসি (SSC / Class 9-10)',
  'জুডিশিয়ারি ও বার কাউন্সিল (BJS / Law)',
  'ডিফেন্স ও পুলিশ (Defence / SI / Constable)',
  'আইইএলটিএস ও ইংলিশ (IELTS / English)',
  'সাধারণ প্রস্তুতি (General Preparation)',
  CUSTOM_PREP_OPTION,
];

export const SignUpScreen: React.FC<SignUpScreenProps> = ({ onNavigate, onSignUpSuccess }) => {
  useEditablePage(
    {
      pageKey: 'signup',
      pageTitleBn: 'Student Sign Up & Registration',
      pageType: 'auth',
    },
    {
      pageTitleBn: 'Student Sign Up & Registration',
      pageType: 'auth',
    }
  );

  // Flow steps: 'personal' (1) -> 'otp' (2) -> 'success' (3)
  const [step, setStep] = usePersistentDraft<'personal' | 'otp' | 'success'>(
    'auth_signup_step',
    'personal',
    { storage: 'session' }
  );

  // Sign Up Fields: Full Name, Email, Gender, Preparation Topic (+ custom write-in), Password & Confirm Password
  const [name, setName] = usePersistentDraft<string>('auth_signup_name', '');
  const [email, setEmail] = usePersistentDraft<string>('auth_signup_email', '');
  const [gender, setGender] = usePersistentDraft<'পুরুষ' | 'মহিলা' | ''>('auth_signup_gender', '');
  const [targetExam, setTargetExam] = usePersistentDraft<string>(
    'auth_signup_target_exam',
    PREPARATION_OPTIONS[0]
  );
  const [customTargetExam, setCustomTargetExam] = usePersistentDraft<string>(
    'auth_signup_custom_exam',
    ''
  );
  const [password, setPassword] = usePersistentDraft<string>('auth_signup_pw', '', {
    storage: 'session',
  });
  const [confirmPassword, setConfirmPassword] = usePersistentDraft<string>('auth_signup_cpw', '', {
    storage: 'session',
  });

  // Refs & defensive guards so typed text (especially Email) never disappears when focusing Password or toggling options
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const customPrepRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);
  const typedNameGuardRef = useRef<string>(name || '');
  const typedEmailGuardRef = useRef<string>(email || '');
  const typedCustomPrepGuardRef = useRef<string>(customTargetExam || '');

  const inFlightOtpRequestRef = useRef(false);
  const inFlightOtpVerifyRef = useRef(false);
  const verifySuccessTimerRef = useRef<number | null>(null);
  const hasCeremonyHoldRef = useRef(false);

  // Submission & OTP state
  const [submittedIdentifier, setSubmittedIdentifier] = usePersistentDraft<string>(
    'auth_signup_submitted_id',
    '',
    { storage: 'session' }
  );

  // Success states (Roll number allocated strictly by server)
  const [createdUser, setCreatedUser] = useState<UserProfile | null>(null);
  const [assignedRoll, setAssignedRoll] = useState('');
  const [isCopied, setIsCopied] = useState(false);

  // Feedback states
  const [isLoading, setIsLoading] = useState(false);
  const [isCompletingOtp, setIsCompletingOtp] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [hasShaked, setHasShaked] = useState(false);

  // Normalize any legacy cached 'academic' draft step or outdated targetExam preset
  useEffect(() => {
    if ((step as string) === 'academic') {
      setStep('personal');
    }
    if (targetExam && !PREPARATION_OPTIONS.includes(targetExam)) {
      setCustomTargetExam((prev) => prev || targetExam);
      setTargetExam(PREPARATION_OPTIONS[0]);
    }
  }, [step, setStep, targetExam, setTargetExam, setCustomTargetExam]);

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

  // Hardware/Edge-Swipe Back handler from OTP step
  useEffect(() => {
    if (step !== 'otp') return;
    return navigationService.registerBackHandler(() => {
      if (isLoading || isCompletingOtp) return true;
      setErrorMsg('');
      setStatusMsg('');
      setStep('personal');
      return true;
    });
  }, [step, isLoading, isCompletingOtp, setStep]);

  const handleNameChange = useCallback(
    (nextVal: string) => {
      typedNameGuardRef.current = nextVal;
      setName(nextVal);
    },
    [setName]
  );

  const handleEmailChange = useCallback(
    (nextVal: string) => {
      typedEmailGuardRef.current = nextVal;
      setEmail(nextVal);
    },
    [setEmail]
  );

  const handleCustomPrepChange = useCallback(
    (nextVal: string) => {
      typedCustomPrepGuardRef.current = nextVal;
      setCustomTargetExam(nextVal);
    },
    [setCustomTargetExam]
  );

  // Flush any pending DOM / IME / keyboard-chip values into React state before re-rendering
  const syncPendingFieldsFromDom = useCallback(() => {
    const domName = nameRef.current?.value;
    if (typeof domName === 'string' && domName.length > 0 && domName !== name) {
      typedNameGuardRef.current = domName;
      setName(domName);
    } else if (!name && typedNameGuardRef.current) {
      setName(typedNameGuardRef.current);
    }

    const domEmail = emailRef.current?.value;
    if (typeof domEmail === 'string' && domEmail.length > 0 && domEmail !== email) {
      typedEmailGuardRef.current = domEmail;
      setEmail(domEmail);
    } else if (!email && typedEmailGuardRef.current) {
      setEmail(typedEmailGuardRef.current);
    }

    const domCustom = customPrepRef.current?.value;
    if (typeof domCustom === 'string' && domCustom.length > 0 && domCustom !== customTargetExam) {
      typedCustomPrepGuardRef.current = domCustom;
      setCustomTargetExam(domCustom);
    } else if (!customTargetExam && typedCustomPrepGuardRef.current) {
      setCustomTargetExam(typedCustomPrepGuardRef.current);
    }
  }, [name, email, customTargetExam, setName, setEmail, setCustomTargetExam]);

  const triggerShake = () => {
    setHasShaked(true);
    setTimeout(() => setHasShaked(false), 500);
  };

  const resolvePreparationValue = (): string => {
    if (targetExam === CUSTOM_PREP_OPTION) {
      return cleanInvisibleChars(
        customTargetExam || customPrepRef.current?.value || typedCustomPrepGuardRef.current || ''
      ).trim();
    }
    return (targetExam || '').trim();
  };

  // Validate Sign Up form and directly send OTP (or register directly if OTP disabled)
  const handleSignUpSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLoading || inFlightOtpRequestRef.current) return;

    setErrorMsg('');
    setStatusMsg('');

    const cleanName = cleanInvisibleChars(
      name || nameRef.current?.value || typedNameGuardRef.current || ''
    ).trim();
    if (!cleanName || cleanName.length < 2) {
      setErrorMsg('অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন (কমপক্ষে ২ অক্ষর)।');
      triggerShake();
      nameRef.current?.focus();
      return;
    }

    const rawEmail = cleanInvisibleChars(
      email || emailRef.current?.value || typedEmailGuardRef.current || ''
    );
    const cleanEmail = rawEmail ? normalizeEmail(rawEmail) : '';
    if (!cleanEmail || !isValidEmail(cleanEmail)) {
      setErrorMsg('অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা দিন (যেমন: student@example.com)।');
      triggerShake();
      emailRef.current?.focus();
      return;
    }

    if (!gender) {
      setErrorMsg('অনুগ্রহ করে আপনার জেন্ডার (Male / Female) নির্বাচন করুন।');
      triggerShake();
      return;
    }

    const resolvedPreparation = resolvePreparationValue();
    if (!resolvedPreparation) {
      setErrorMsg('অনুগ্রহ করে আপনি কোন বিষয়ে প্রস্তুতি নিতে চান তা নির্বাচন করুন বা লিখুন।');
      triggerShake();
      customPrepRef.current?.focus();
      return;
    }

    const rawPw = password || passwordRef.current?.value || '';
    const pwdCheck = validateStrongPassword(rawPw);
    if (!pwdCheck.valid) {
      setErrorMsg(
        pwdCheck.error ||
          'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে এবং বড় হাতের অক্ষর, ছোট হাতের অক্ষর, সংখ্যা ও চিহ্ন থাকতে হবে।'
      );
      triggerShake();
      passwordRef.current?.focus();
      return;
    }

    const rawConfirm = confirmPassword || confirmPasswordRef.current?.value || '';
    if (rawPw !== rawConfirm) {
      setErrorMsg('পাসওয়ার্ড এবং কনফার্ম পাসওয়ার্ড মেলেনি। আবার যাচাই করুন।');
      triggerShake();
      confirmPasswordRef.current?.focus();
      return;
    }

    handleNameChange(cleanName);
    handleEmailChange(cleanEmail);
    if (targetExam === CUSTOM_PREP_OPTION) {
      handleCustomPrepChange(resolvedPreparation);
    }
    setPassword(rawPw);
    setConfirmPassword(rawConfirm);
    setSubmittedIdentifier(cleanEmail);

    inFlightOtpRequestRef.current = true;
    setIsLoading(true);

    if (!SIGNUP_OTP_ENABLED) {
      const avatar = getDefaultAvatarForUser(gender, cleanName || cleanEmail);
      try {
        const result = await authService.registerWithoutOtp({
          name: cleanName,
          password: rawPw,
          email: cleanEmail,
          gender,
          photoURL: avatar,
          avatarUrl: avatar,
          classLevel: resolvedPreparation,
          targetExam: resolvedPreparation,
        });

        typedNameGuardRef.current = '';
        typedEmailGuardRef.current = '';
        typedCustomPrepGuardRef.current = '';
        clearDraftsByPrefix('auth_signup_');
        clearDraftsByPrefix('otp_signup_', 'session');
        setCreatedUser(result.user);
        setAssignedRoll(result.rollNumber);
        setStep('success');
        setStatusMsg('Account created successfully!');
      } catch (err: any) {
        const msg = err?.message || 'অ্যাকাউন্ট তৈরি করা যায়নি। আবার চেষ্টা করুন।';
        setErrorMsg(msg);
        triggerShake();
      } finally {
        setIsLoading(false);
        inFlightOtpRequestRef.current = false;
      }
      return;
    }

    try {
      const result = await authService.requestSignupOtp('email', cleanEmail, rawPw);
      setStatusMsg(
        result.message || 'আপনার ইমেইলে ৬ সংখ্যার ভেরিফিকেশন OTP কোড পাঠানো হয়েছে।'
      );
      setStep('otp');
    } catch (err: any) {
      const msg = err?.message || 'OTP কোড পাঠানো যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';
      setErrorMsg(msg);
      triggerShake();
    } finally {
      setIsLoading(false);
      inFlightOtpRequestRef.current = false;
    }
  };

  // Verify OTP (Step 2) and finalize registration after full 10s ceremony animation
  const handleVerifyOtp = async (code: string) => {
    if (inFlightOtpVerifyRef.current || isCompletingOtp) return;
    inFlightOtpVerifyRef.current = true;
    setIsLoading(true);
    setErrorMsg('');
    setStatusMsg('');

    if (!hasCeremonyHoldRef.current) {
      hasCeremonyHoldRef.current = true;
      authService.beginOtpCeremonyHold();
    }

    const resolvedPreparation = resolvePreparationValue() || 'সাধারণ প্রস্তুতি (General Preparation)';
    const cleanEmail = normalizeEmail(submittedIdentifier || email || typedEmailGuardRef.current);
    const activeName = (name || typedNameGuardRef.current || '').trim();
    const avatar = getDefaultAvatarForUser(gender, activeName || cleanEmail);

    try {
      const result = await authService.verifySignupOtp({
        method: 'email',
        identifier: cleanEmail,
        code,
        name: activeName,
        password,
        classLevel: resolvedPreparation,
        targetExam: resolvedPreparation,
        email: cleanEmail,
        phone: '',
        dateOfBirth: '',
        gender: gender || undefined,
        photoURL: avatar,
        avatarUrl: avatar,
      });

      setIsCompletingOtp(true);
      otpHeadsUpService.dismissAll();
      typedNameGuardRef.current = '';
      typedEmailGuardRef.current = '';
      typedCustomPrepGuardRef.current = '';
      clearDraftsByPrefix('auth_signup_');
      clearDraftsByPrefix('otp_signup_', 'session');
      setCreatedUser(result.user);
      setAssignedRoll(result.rollNumber);
      setStatusMsg('Account created successfully!');
      if (verifySuccessTimerRef.current) {
        window.clearTimeout(verifySuccessTimerRef.current);
      }
      verifySuccessTimerRef.current = window.setTimeout(() => {
        setIsCompletingOtp(false);
        setStep('success');
      }, 10150);
    } catch (err: any) {
      if (hasCeremonyHoldRef.current) {
        hasCeremonyHoldRef.current = false;
        authService.endOtpCeremonyHold();
      }
      setIsCompletingOtp(false);
      const msg = err?.message || 'ভুল বা মেয়াদোত্তীর্ণ OTP কোড। আবার চেষ্টা করুন।';
      setErrorMsg(msg);
      triggerShake();
      throw err;
    } finally {
      setIsLoading(false);
      inFlightOtpVerifyRef.current = false;
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (inFlightOtpRequestRef.current || isCompletingOtp) return;
    setErrorMsg('');
    setStatusMsg('');

    const targetId = normalizeEmail(submittedIdentifier || email || typedEmailGuardRef.current);
    if (!targetId) {
      setStep('personal');
      const msg = 'সাইন আপ তথ্য পাওয়া যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';
      setErrorMsg(msg);
      triggerShake();
      throw new Error(msg);
    }

    inFlightOtpRequestRef.current = true;
    try {
      const result = await authService.requestSignupOtp('email', targetId, password);
      setStatusMsg(result.message || 'নতুন ৬ সংখ্যার OTP কোড আপনার ইমেইলে পাঠানো হয়েছে।');
    } catch (err: any) {
      const msg = err?.message || 'OTP পুনরায় পাঠানো যায়নি। আবার চেষ্টা করুন।';
      setErrorMsg(msg);
      triggerShake();
      throw err;
    } finally {
      inFlightOtpRequestRef.current = false;
    }
  };

  const handleCopyRoll = () => {
    if (!assignedRoll) return;
    navigator.clipboard.writeText(assignedRoll);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2200);
  };

  const selectOptions = PREPARATION_OPTIONS.map((opt) => ({
    value: opt,
    label: opt,
  }));

  return (
    <WaterDropletsBackground>
      {/* Main Compact Frosted Glass Container with Animated Color Aura */}
      <div className="relative w-full max-w-[460px] mx-auto animate-auth-card">
        {/* Soft Animated Color-Flow Rim Aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[2px] rounded-[26px] hl-color-flow opacity-35 dark:opacity-50 blur-[10px] hl-card-aura-ring"
        />

        <div
          className={`relative w-full rounded-3xl bg-white/96 dark:bg-[#07181E]/92 backdrop-blur-2xl border border-emerald-100/90 dark:border-emerald-400/25 shadow-[0_20px_56px_-16px_rgba(5,150,105,0.16),0_6px_20px_-8px_rgba(15,23,42,0.06)] dark:shadow-[0_24px_56px_-15px_rgba(0,0,0,0.85),0_0_40px_rgba(16,185,129,0.22)] overflow-hidden transition-all duration-300 font-english ${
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
          <div className="flex items-center justify-between gap-2 border-b border-emerald-100/80 dark:border-emerald-400/15 px-4 sm:px-5 py-2.5 bg-gradient-to-r from-[#F2FBF8] via-white to-[#ECFDF5] dark:from-[#0A252B]/80 dark:via-[#07181E]/80 dark:to-[#0A252B]/80">
            <button
              type="button"
              disabled={isCompletingOtp}
              onClick={() => {
                if (isCompletingOtp) return;
                if (hasCeremonyHoldRef.current) {
                  hasCeremonyHoldRef.current = false;
                  authService.endOtpCeremonyHold();
                }
                onNavigate('splash');
              }}
              className="flex items-center gap-2 min-w-0 group cursor-pointer text-left disabled:opacity-70 disabled:cursor-not-allowed"
              title="Back to Home"
            >
              <HasibLearnLogo variant="icon" size="sm" animated />
              <h1 className="text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-1 font-english truncate">
                Hasib <span className="hl-color-flow-text">Learn</span>
              </h1>
            </button>

            <span className="shrink-0 whitespace-nowrap text-[11px] font-bold hl-color-flow-text font-english tracking-wide">
              Student Registration
            </span>
          </div>

          {/* Compact 2-Step Indicator: 1 Personal -> 2 Verify OTP */}
          {step !== 'success' && (
            <div className="px-4 sm:px-5 py-2 bg-[#F4FBF8] dark:bg-[#05141A]/70 border-b border-emerald-100/70 dark:border-emerald-400/15">
              <div className="flex items-center justify-between text-[10.5px] font-medium">
                <div
                  className={`flex items-center gap-1.5 transition-colors duration-300 shrink-0 ${
                    step === 'personal'
                      ? 'text-emerald-700 dark:text-emerald-300 font-bold'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  <span
                    className={`w-4.5 h-4.5 rounded-full flex items-center justify-center text-[10px] shrink-0 transition-all duration-300 ${
                      step === 'personal'
                        ? 'hl-color-flow hl-step-pulse text-white font-black'
                        : 'bg-emerald-100 dark:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    1
                  </span>
                  <span className="whitespace-nowrap">Personal</span>
                </div>

                {SIGNUP_OTP_ENABLED && (
                  <>
                    <div className="h-1 flex-1 mx-3 min-w-[20px] rounded-full bg-slate-200 dark:bg-emerald-500/20 overflow-hidden relative">
                      <div
                        className="h-full hl-color-flow rounded-full transition-all duration-500 ease-out"
                        style={{
                          width: step === 'otp' ? '100%' : '0%',
                        }}
                      />
                    </div>

                    <div
                      className={`flex items-center gap-1.5 transition-colors duration-300 shrink-0 ${
                        step === 'otp'
                          ? 'text-emerald-700 dark:text-emerald-300 font-bold'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      <span
                        className={`w-4.5 h-4.5 rounded-full flex items-center justify-center text-[10px] shrink-0 transition-all duration-300 ${
                          step === 'otp'
                            ? 'hl-color-flow hl-step-pulse text-white font-black'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-500'
                        }`}
                      >
                        2
                      </span>
                      <span className="whitespace-nowrap">Verify OTP</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Compact Content Body */}
          <div className="p-3.5 sm:p-5 flex flex-col justify-center">
            {/* STEP 1: Personal Information & Preparation Selection */}
            {step === 'personal' && (
              <div className="w-full hl-auth-step-enter">
                <div className="mb-2.5 hl-stagger-enter" style={{ animationDelay: '20ms' }}>
                  <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
                    Create Account<span className="hl-color-flow-text">.</span>
                  </h2>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Enter your details to create your permanent Hasib Learn account.
                  </p>
                </div>

                {errorMsg && (
                  <div className="mb-2.5 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/35 text-rose-700 dark:text-rose-200 text-xs flex items-start gap-2 animate-in fade-in slide-in-from-top-1 duration-200">
                    <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <form noValidate onSubmit={handleSignUpSubmit} className="space-y-2.5">
                  {/* 1. Full Name */}
                  <div className="hl-stagger-enter" style={{ animationDelay: '55ms' }}>
                    <label
                      htmlFor="hl-signup-name"
                      className="block text-[11.5px] font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Full Name <span className="text-emerald-600 dark:text-emerald-400">*</span>
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-emerald-600/75 dark:text-emerald-400/80 group-focus-within:text-emerald-500 group-focus-within:scale-110 transition-all duration-200">
                        <User className="w-4 h-4" />
                      </div>
                      <input
                        ref={nameRef}
                        id="hl-signup-name"
                        name="hl_signup_name"
                        type="text"
                        value={name}
                        onChange={(e) => handleNameChange(e.target.value)}
                        onInput={(e) => {
                          const val = (e.target as HTMLInputElement).value;
                          if (val !== name) handleNameChange(val);
                        }}
                        onCompositionEnd={(e) => handleNameChange(e.currentTarget.value)}
                        onBlur={(e) => {
                          const val = e.currentTarget.value;
                          if (val.length > 0 && val !== name) handleNameChange(val);
                        }}
                        placeholder="e.g. Hasibul Hasan"
                        autoComplete="name"
                        required
                        className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#05141A]/90 border border-slate-200 dark:border-emerald-400/20 hover:border-emerald-400/70 dark:hover:border-emerald-400/50 focus:bg-white dark:focus:bg-[#092026] focus:border-emerald-600 dark:focus:border-emerald-400 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 transition-all duration-200"
                      />
                    </div>
                  </div>

                  {/* 2. Email Address */}
                  <div className="hl-stagger-enter" style={{ animationDelay: '90ms' }}>
                    <label
                      htmlFor="hl-signup-email"
                      className="block text-[11.5px] font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Email Address <span className="text-emerald-600 dark:text-emerald-400">*</span>
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-emerald-600/75 dark:text-emerald-400/80 group-focus-within:text-emerald-500 group-focus-within:scale-110 transition-all duration-200">
                        <Mail className="w-4 h-4" />
                      </div>
                      <input
                        ref={emailRef}
                        id="hl-signup-email"
                        name="hl_signup_email"
                        type="email"
                        inputMode="email"
                        value={email}
                        onChange={(e) => handleEmailChange(e.target.value)}
                        onInput={(e) => {
                          const val = (e.target as HTMLInputElement).value;
                          if (val !== email) handleEmailChange(val);
                        }}
                        onCompositionEnd={(e) => handleEmailChange(e.currentTarget.value)}
                        onBlur={(e) => {
                          const val = e.currentTarget.value;
                          if (val.length > 0 && val !== email) handleEmailChange(val);
                        }}
                        placeholder="student@example.com"
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        data-lpignore="true"
                        data-1p-ignore="true"
                        data-bwignore="true"
                        data-form-type="other"
                        required
                        className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#05141A]/90 border border-slate-200 dark:border-emerald-400/20 hover:border-emerald-400/70 dark:hover:border-emerald-400/50 focus:bg-white dark:focus:bg-[#092026] focus:border-emerald-600 dark:focus:border-emerald-400 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 transition-all duration-200"
                      />
                    </div>
                  </div>

                  {/* 3. Gender Toggle + Compact Inline Avatar Strip */}
                  <div className="hl-stagger-enter space-y-1.5" style={{ animationDelay: '125ms' }}>
                    <label className="block text-[11.5px] font-semibold text-slate-700 dark:text-slate-300">
                      Gender <span className="text-emerald-600 dark:text-emerald-400">*</span>
                    </label>
                    <div
                      role="radiogroup"
                      aria-label="Gender"
                      className={`relative h-[40px] p-1 rounded-xl border grid grid-cols-2 items-center overflow-hidden transition-all duration-300 ${
                        gender === 'পুরুষ'
                          ? 'bg-emerald-50/80 dark:bg-[#062226] border-emerald-400/70 dark:border-emerald-400/50 shadow-[0_3px_12px_-3px_rgba(16,185,129,0.28)]'
                          : gender === 'মহিলা'
                          ? 'bg-indigo-50/80 dark:bg-[#141236] border-indigo-400/70 dark:border-violet-400/50 shadow-[0_3px_12px_-3px_rgba(139,92,246,0.3)]'
                          : 'bg-[#F8FAFC] dark:bg-[#05141A]/90 border-slate-200 dark:border-emerald-400/20 hover:border-emerald-400/60'
                      }`}
                    >
                      <div
                        aria-hidden="true"
                        className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          gender === 'পুরুষ'
                            ? 'translate-x-0 opacity-100 hl-color-flow-male shadow-[0_3px_10px_rgba(16,185,129,0.4)]'
                            : gender === 'মহিলা'
                            ? 'translate-x-full opacity-100 hl-color-flow-female shadow-[0_3px_10px_rgba(139,92,246,0.4)]'
                            : 'translate-x-0 opacity-0 scale-90'
                        }`}
                      />

                      <button
                        type="button"
                        role="radio"
                        aria-checked={gender === 'পুরুষ'}
                        onClick={() => {
                          syncPendingFieldsFromDom();
                          setGender('পুরুষ');
                        }}
                        className={`relative z-10 h-full rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all duration-200 cursor-pointer ${
                          gender === 'পুরুষ'
                            ? 'text-white scale-[1.02]'
                            : 'text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-300'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full transition-all duration-200 ${
                            gender === 'পুরুষ' ? 'bg-emerald-200 scale-125' : 'bg-emerald-400/60'
                          }`}
                        />
                        <span>Male</span>
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={gender === 'মহিলা'}
                        onClick={() => {
                          syncPendingFieldsFromDom();
                          setGender('মহিলা');
                        }}
                        className={`relative z-10 h-full rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all duration-200 cursor-pointer ${
                          gender === 'মহিলা'
                            ? 'text-white scale-[1.02]'
                            : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-violet-300'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full transition-all duration-200 ${
                            gender === 'মহিলা' ? 'bg-pink-200 scale-125' : 'bg-violet-400/60'
                          }`}
                        />
                        <span>Female</span>
                      </button>
                    </div>

                    {gender && (
                      <div className="hl-auth-avatar-pop flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-50/90 via-teal-50/70 to-emerald-50/80 dark:from-[#082228]/90 dark:via-[#0B2A30]/90 dark:to-[#071D23]/90 border border-emerald-200/80 dark:border-emerald-400/25">
                        <img
                          src={getDefaultAvatarForUser(gender, name || email || gender)}
                          alt={
                            gender === 'মহিলা'
                              ? 'ছাত্রীর ডিফল্ট প্রোফাইল ছবি'
                              : 'ছাত্রের ডিফল্ট প্রোফাইল ছবি'
                          }
                          className="w-8 h-8 rounded-lg object-cover border border-emerald-500 dark:border-emerald-400 shrink-0 bg-[#04241B]"
                        />
                        <p className="text-[11px] font-medium text-slate-700 dark:text-emerald-100 leading-tight truncate">
                          {gender === 'মহিলা'
                            ? 'ছাত্রীর ডিফল্ট প্রোফাইল ছবি যুক্ত হয়েছে (পরে পরিবর্তনযোগ্য)'
                            : 'ছাত্রের ডিফল্ট প্রোফাইল ছবি যুক্ত হয়েছে (পরে পরিবর্তনযোগ্য)'}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* 4. Preparation / Target Exam Category (+ custom write-in option) */}
                  <div className="hl-stagger-enter space-y-1.5" style={{ animationDelay: '160ms' }}>
                    <label className="text-[11.5px] font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between gap-2">
                      <span>
                        কোন বিষয়ে প্রিপারেশন নিবেন{' '}
                        <span className="text-emerald-600 dark:text-emerald-400">*</span>
                      </span>
                      <span className="text-[10px] text-slate-400 font-normal">
                        বাছাই বা নিজে লিখুন
                      </span>
                    </label>
                    <AutoPositionSelect
                      value={targetExam}
                      onChange={(val) => {
                        syncPendingFieldsFromDom();
                        setTargetExam(val);
                      }}
                      options={selectOptions}
                      leftIcon={
                        <GraduationCap className="w-4 h-4 text-emerald-600/80 dark:text-emerald-400" />
                      }
                      dropdownTheme="auto"
                      className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#05141A]/90 border border-slate-200 dark:border-emerald-400/20 hover:border-emerald-400/70 focus:border-emerald-600 dark:focus:border-emerald-400 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-emerald-500/15 transition-all"
                      ariaLabel="কোন বিষয়ে প্রিপারেশন নিবেন"
                    />

                    {targetExam === CUSTOM_PREP_OPTION && (
                      <div className="hl-auth-avatar-pop p-2.5 rounded-xl bg-emerald-50/70 dark:bg-[#05141A]/75 border border-emerald-200 dark:border-emerald-400/30">
                        <input
                          ref={customPrepRef}
                          id="hl-signup-custom-prep"
                          name="hl_signup_custom_prep"
                          type="text"
                          value={customTargetExam}
                          onChange={(e) => handleCustomPrepChange(e.target.value)}
                          onInput={(e) => {
                            const val = (e.target as HTMLInputElement).value;
                            if (val !== customTargetExam) handleCustomPrepChange(val);
                          }}
                          onCompositionEnd={(e) => handleCustomPrepChange(e.currentTarget.value)}
                          placeholder="আপনার প্রস্তুতির বিষয় লিখুন (যেমন: অডিটর / প্রভাষক / অনার্স)"
                          required
                          className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#092026] border border-emerald-200 dark:border-emerald-400/30 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-400"
                        />
                      </div>
                    )}
                  </div>

                  {/* 5. Password & Confirm Password (Side-by-Side, Compact) */}
                  <div className="hl-stagger-enter space-y-1.5" style={{ animationDelay: '195ms' }}>
                    <div className="grid grid-cols-2 gap-2 items-end">
                      <div className="min-w-0">
                        <label
                          htmlFor="hl-signup-password"
                          className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1 truncate"
                        >
                          Password <span className="text-emerald-600 dark:text-emerald-400">*</span>
                        </label>
                        <PasswordInput
                          id="hl-signup-password"
                          inputRef={passwordRef}
                          name="hl_signup_password"
                          value={password}
                          onValueChange={setPassword}
                          onFocus={syncPendingFieldsFromDom}
                          placeholder="Min 8 (Aa1@...)"
                          autoComplete="off"
                          required
                          minLength={8}
                          leftIcon={
                            <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-emerald-600/75 dark:text-emerald-400/80 group-focus-within:text-emerald-500 group-focus-within:scale-110 transition-all duration-200">
                              <Lock className="w-3.5 h-3.5" />
                            </div>
                          }
                          eyeButtonClassName="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-300 cursor-pointer transition-colors"
                          eyeIconClassName="w-3.5 h-3.5"
                          className="w-full pl-8 pr-8 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#05141A]/90 border border-slate-200 dark:border-emerald-400/20 hover:border-emerald-400/70 dark:hover:border-emerald-400/50 focus:bg-white dark:focus:bg-[#092026] focus:border-emerald-600 dark:focus:border-emerald-400 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 transition-all duration-200"
                        />
                      </div>

                      <div className="min-w-0">
                        <label
                          htmlFor="hl-signup-confirm-password"
                          className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1 truncate"
                        >
                          Confirm Password <span className="text-emerald-600 dark:text-emerald-400">*</span>
                        </label>
                        <PasswordInput
                          id="hl-signup-confirm-password"
                          inputRef={confirmPasswordRef}
                          name="hl_signup_confirm_password"
                          value={confirmPassword}
                          onValueChange={setConfirmPassword}
                          onFocus={syncPendingFieldsFromDom}
                          placeholder="Re-enter"
                          autoComplete="off"
                          required
                          minLength={8}
                          showAriaLabel="Show confirm password"
                          hideAriaLabel="Hide confirm password"
                          leftIcon={
                            <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-emerald-600/75 dark:text-emerald-400/80 group-focus-within:text-emerald-500 group-focus-within:scale-110 transition-all duration-200">
                              <Lock className="w-3.5 h-3.5" />
                            </div>
                          }
                          eyeButtonClassName="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-300 cursor-pointer transition-colors"
                          eyeIconClassName="w-3.5 h-3.5"
                          className="w-full pl-8 pr-8 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#05141A]/90 border border-slate-200 dark:border-emerald-400/20 hover:border-emerald-400/70 dark:hover:border-emerald-400/50 focus:bg-white dark:focus:bg-[#092026] focus:border-emerald-600 dark:focus:border-emerald-400 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 transition-all duration-200"
                        />
                      </div>
                    </div>

                    {/* Compact Live Strong Password Checklist */}
                    {(() => {
                      const pwChecks = getPasswordStrengthChecks(password);
                      const items = [
                        { ok: pwChecks.minLength, label: '8+ chars' },
                        { ok: pwChecks.hasUpper, label: 'A-Z' },
                        { ok: pwChecks.hasLower, label: 'a-z' },
                        { ok: pwChecks.hasDigit, label: '0-9' },
                        { ok: pwChecks.hasSpecial, label: 'Symbol' },
                      ];
                      return (
                        <div className="grid grid-cols-5 gap-1 px-2 py-1.5 rounded-xl bg-[#F8FAFC] dark:bg-[#05141A]/70 border border-slate-200/80 dark:border-emerald-400/15">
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
                  </div>

                  {/* Compact 1-line Profile Note */}
                  <p
                    className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-snug hl-stagger-enter"
                    style={{ animationDelay: '225ms' }}
                  >
                    মোবাইল নম্বর, জন্ম তারিখ ও একাডেমিক তথ্য পরে প্রোফাইল থেকে যোগ করতে পারবেন।
                  </p>

                  {/* Submit Button -> Direct OTP Verification */}
                  <button
                    type="submit"
                    disabled={isLoading}
                    style={{ animationDelay: '255ms' }}
                    className="hl-stagger-enter relative overflow-hidden w-full min-h-[44px] py-2.5 px-5 rounded-xl hl-color-flow text-white font-bold text-sm tracking-wide shadow-[0_10px_24px_-6px_rgba(5,150,105,0.48)] hover:shadow-[0_14px_30px_-6px_rgba(16,185,129,0.62)] hover:scale-[1.01] active:scale-[0.985] transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer group"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-[-20deg] animate-shimmer"
                    />
                    {isLoading ? (
                      <>
                        <RotateCcw className="relative z-10 w-4 h-4 shrink-0 animate-spin text-white" />
                        <span className="relative z-10">
                          {SIGNUP_OTP_ENABLED ? 'Sending OTP...' : 'Creating Account...'}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="relative z-10">
                          {SIGNUP_OTP_ENABLED ? 'Continue & Verify OTP' : 'Create Account'}
                        </span>
                        <ArrowRight className="relative z-10 w-4 h-4 group-hover:translate-x-1 transition-transform duration-200" />
                      </>
                    )}
                  </button>
                </form>

                {/* Compact Divider */}
                <div
                  className="relative my-3 flex items-center justify-center hl-stagger-enter"
                  style={{ animationDelay: '285ms' }}
                >
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                  </div>
                  <span className="relative px-2.5 bg-white dark:bg-[#07181E] text-[10.5px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-medium">
                    Or continue with
                  </span>
                </div>

                {/* Compact Social Login Row */}
                <div className="hl-stagger-enter" style={{ animationDelay: '315ms' }}>
                  <SocialLoginRow
                    className="mb-2.5"
                    mode="signup"
                    disabled={isLoading || isCompletingOtp}
                    onSuccess={({ user, isNewUser, rollNumber }) => {
                      setErrorMsg('');
                      typedNameGuardRef.current = '';
                      typedEmailGuardRef.current = '';
                      typedCustomPrepGuardRef.current = '';
                      clearDraftsByPrefix('auth_signup_');
                      clearDraftsByPrefix('otp_signup_', 'session');
                      if (isNewUser) {
                        setCreatedUser(user);
                        setAssignedRoll(rollNumber || user.rollNumber || '');
                        setStatusMsg('Account created successfully!');
                        setStep('success');
                      } else {
                        onSignUpSuccess(user);
                      }
                    }}
                    onError={(msg) => {
                      setErrorMsg(msg);
                      triggerShake();
                    }}
                  />
                </div>

                {/* Switch to Sign In */}
                <div className="text-center hl-stagger-enter" style={{ animationDelay: '345ms' }}>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('login')}
                      className="font-bold hl-color-flow-text hover:underline transition-all cursor-pointer"
                    >
                      Sign In
                    </button>
                  </p>
                </div>
              </div>
            )}

            {/* STEP 2: OTP Verification (Embedded cleanly inside SignUp card to avoid double card) */}
            {step === 'otp' && (
              <div className="hl-auth-step-enter">
                <GlassyOtpCard
                  embedded={true}
                  draftKey={`otp_signup_${(submittedIdentifier || email || 'default').toLowerCase()}`}
                  identifier={submittedIdentifier}
                  onVerify={handleVerifyOtp}
                  onResend={handleResendOtp}
                  onBack={() => {
                    setStep('personal');
                    setErrorMsg('');
                    setStatusMsg('');
                  }}
                  isLoading={isLoading}
                  errorMessage={errorMsg}
                  successMessage={statusMsg}
                  title="Account OTP Verification"
                  subtitle="To secure your account and assign your permanent Roll Number, a 6-digit OTP code was sent to your email:"
                />
              </div>
            )}

            {/* STEP 3: Success with Permanent Roll Number */}
            {step === 'success' && (
              <div className="w-full max-w-md mx-auto text-center py-2 hl-auth-step-enter">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-500/20 border border-emerald-200 dark:border-emerald-400/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-3 shadow-[0_10px_25px_rgba(16,185,129,0.2)]">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Welcome, {createdUser?.name || name || 'Student'}!
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
                  Your Hasib Learn profile and permanent Roll Number have been created successfully.
                </p>

                {/* Permanent Student Roll Number Card */}
                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[#F2FBF8] to-[#E6F7F1] dark:from-[#08242A] dark:to-[#05181E] border border-emerald-200 dark:border-emerald-400/30 mb-4 text-left shadow-xs">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                        Permanent Student Roll Number
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyRoll}
                      className="text-xs text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 flex items-center gap-1 cursor-pointer font-semibold"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? 'Copied!' : 'Copy'}</span>
                    </button>
                  </div>

                  <div className="font-mono text-2xl sm:text-3xl font-extrabold text-emerald-700 dark:text-emerald-300 tracking-wider tabular-nums">
                    {assignedRoll || createdUser?.rollNumber || 'HL-100001'}
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                    This permanent Roll Number is used across all exams, leaderboards, and certificates and cannot be changed.
                  </p>
                </div>

                {/* Summary of Chosen Preparation */}
                <div className="p-3 rounded-2xl bg-[#F8FAFC] dark:bg-[#05141A] border border-slate-200 dark:border-emerald-400/20 mb-4 text-left text-xs space-y-1.5 text-slate-600 dark:text-slate-300">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400 shrink-0">Preparation:</span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300 text-right">
                      {createdUser?.targetExam || resolvePreparationValue()}
                    </span>
                  </div>
                  {(createdUser?.email || email) && (
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400 shrink-0">Email:</span>
                      <span className="text-slate-900 dark:text-white font-medium truncate">
                        {createdUser?.email || email}
                      </span>
                    </div>
                  )}
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/70 dark:border-emerald-400/15">
                    মোবাইল নম্বর, জন্ম তারিখ ও একাডেমিক তথ্য যেকোনো সময় আপনার প্রোফাইল থেকে আপডেট করতে পারবেন।
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (hasCeremonyHoldRef.current) {
                      hasCeremonyHoldRef.current = false;
                      authService.endOtpCeremonyHold();
                    }
                    if (createdUser) {
                      onSignUpSuccess(createdUser);
                    } else {
                      onNavigate('login');
                    }
                  }}
                  className="relative overflow-hidden w-full min-h-[44px] py-2.5 px-5 rounded-xl hl-color-flow text-white font-bold text-sm tracking-wide shadow-[0_10px_24px_-6px_rgba(5,150,105,0.45)] hover:shadow-[0_14px_30px_-6px_rgba(16,185,129,0.58)] active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer group"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-[-20deg] animate-shimmer"
                  />
                  <span className="relative z-10">Go to Dashboard</span>
                  <ArrowRight className="relative z-10 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </WaterDropletsBackground>
  );
};
