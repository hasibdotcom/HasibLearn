import React, { useState, useRef, useEffect } from 'react';
import {
  User,
  Mail,
  Phone,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Lock,
  GraduationCap,
  School,
  Languages,
  Target,
  Sparkles,
  Copy,
  Check,
  Calendar,
  ChevronDown,
} from 'lucide-react';
import { ScreenType, UserProfile } from '../../types';
import { authService } from '../../services/authService';
import { navigationService } from '../../services/navigationService';
import { otpHeadsUpService } from '../../services/otpHeadsUpService';
import {
  cleanInvisibleChars,
  normalizeEmail,
  isValidEmail,
  normalizePhoneNumber,
  isValidPhoneNumber,
  getPasswordStrengthChecks,
  validateStrongPassword,
} from '../../utils/authValidation';
import { useEditablePage } from '../../hooks/useEditablePage';
import { WaterDropletsBackground } from '../auth/WaterDropletsBackground';
import { SocialLoginRow } from '../auth/SocialLoginRow';
import { GlassyOtpCard } from '../auth/GlassyOtpCard';
import { AutoPositionSelect } from '../common/AutoPositionSelect';
import { PremierCalendarModal, formatIsoToDisplay } from '../common/PremierCalendarModal';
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

// Target exam options - explicitly no "HSC 2027" fixed option
const TARGET_EXAM_OPTIONS = [
  'HSC 2026',
  'Admission (University / Medical / BUET)',
  'SSC / Class 9-10',
  'BCS & Govt. Job Preparation',
  'General Preparation',
  'Other (Specify)',
];

const DISCIPLINE_OPTIONS = [
  { value: '', label: 'Select Discipline / Group (Optional)' },
  { value: 'Science', label: 'Science' },
  { value: 'Humanities', label: 'Humanities' },
  { value: 'Business Studies', label: 'Business Studies' },
  { value: 'Not Applicable', label: 'Not Applicable' },
];

const PREFERRED_SUBJECTS_LIST = [
  'Bangla',
  'English',
  'Mathematics',
  'General Knowledge',
  'Mental Ability',
  'Physics',
  'Chemistry',
  'Biology',
  'Other',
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

  // Flow steps: 'personal' (1) | 'academic' (2) | 'otp' (3) | 'success' (4)
  const [step, setStep] = usePersistentDraft<'personal' | 'academic' | 'otp' | 'success'>(
    'auth_signup_step',
    'personal',
    { storage: 'session' }
  );

  // STEP 1: Personal Information
  const [name, setName] = usePersistentDraft<string>('auth_signup_name', '');
  const [email, setEmail] = usePersistentDraft<string>('auth_signup_email', '');
  const [phone, setPhone] = usePersistentDraft<string>('auth_signup_phone', '');
  const [gender, setGender] = usePersistentDraft<'পুরুষ' | 'মহিলা' | ''>('auth_signup_gender', '');
  const [dateOfBirth, setDateOfBirth] = usePersistentDraft<string>('auth_signup_dob', '');
  const [password, setPassword] = usePersistentDraft<string>('auth_signup_pw', '', { storage: 'session' });
  const [confirmPassword, setConfirmPassword] = usePersistentDraft<string>('auth_signup_cpw', '', { storage: 'session' });
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const otpDeliveryChannel: 'email' | 'phone' = 'email';

  // STEP 2: Academic Information & Preferences
  const [targetExam, setTargetExam] = usePersistentDraft<string>('auth_signup_target_exam', 'HSC 2026');
  const [customTargetExam, setCustomTargetExam] = usePersistentDraft<string>('auth_signup_custom_exam', '');
  const [institution, setInstitution] = usePersistentDraft<string>('auth_signup_institution', '');
  const [department, setDepartment] = usePersistentDraft<string>('auth_signup_department', '');
  const [preferredSubjects, setPreferredSubjects] = usePersistentDraft<string[]>(
    'auth_signup_subjects',
    ['Bangla', 'English']
  );
  const [preferredLanguage, setPreferredLanguage] = usePersistentDraft<'Bangla' | 'English'>(
    'auth_signup_lang',
    'English'
  );
  const [learningGoal, setLearningGoal] = usePersistentDraft<string>('auth_signup_goal', '');

  // Refs for reliable input capturing
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const dobButtonRef = useRef<HTMLButtonElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);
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
  const [submittedMethod, setSubmittedMethod] = usePersistentDraft<'email' | 'phone'>(
    'auth_signup_submitted_method',
    'email',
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

  // Hardware/Edge-Swipe Back handler across steps 2 & 3
  useEffect(() => {
    if (step !== 'academic' && step !== 'otp') return;
    return navigationService.registerBackHandler(() => {
      if (isLoading || isCompletingOtp) return true;
      setErrorMsg('');
      setStatusMsg('');
      if (step === 'otp') {
        setStep('academic');
        return true;
      }
      if (step === 'academic') {
        setStep('personal');
        return true;
      }
      return false;
    });
  }, [step, isLoading, isCompletingOtp]);

  const triggerShake = () => {
    setHasShaked(true);
    setTimeout(() => setHasShaked(false), 500);
  };

  // Toggle preferred subject selection
  const toggleSubject = (subject: string) => {
    setPreferredSubjects((prev) =>
      prev.includes(subject) ? prev.filter((s) => s !== subject) : [...prev, subject]
    );
  };

  // Validate Step 1 and proceed to Step 2
  const handleProceedToAcademic = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg('');

    const cleanName = cleanInvisibleChars(name || nameRef.current?.value || '').trim();
    if (!cleanName || cleanName.length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      triggerShake();
      nameRef.current?.focus();
      return;
    }

    const rawEmail = cleanInvisibleChars(email || emailRef.current?.value || '');
    const rawPhone = cleanInvisibleChars(phone || phoneRef.current?.value || '');
    const cleanEmail = rawEmail ? normalizeEmail(rawEmail) : '';
    const cleanPhone = rawPhone ? normalizePhoneNumber(rawPhone) : '';

    if (!cleanEmail && !cleanPhone) {
      setErrorMsg('অনুগ্রহ করে আপনার ইমেইল ঠিকানা দিন (অথবা চাইলে মোবাইল নম্বর ব্যবহার করুন)।');
      triggerShake();
      emailRef.current?.focus();
      return;
    }

    if (cleanEmail && !isValidEmail(cleanEmail)) {
      setErrorMsg('Please enter a valid email address (e.g. student@example.com).');
      triggerShake();
      emailRef.current?.focus();
      return;
    }

    if (cleanPhone && !isValidPhoneNumber(cleanPhone)) {
      setErrorMsg('Please enter a valid 11-digit mobile number (e.g. 01XXXXXXXXX).');
      triggerShake();
      phoneRef.current?.focus();
      return;
    }

    if (!gender) {
      setErrorMsg('Please select your gender.');
      triggerShake();
      return;
    }

    const cleanDob = dateOfBirth.trim();
    if (!cleanDob) {
      setErrorMsg('Please select your date of birth.');
      triggerShake();
      dobButtonRef.current?.focus();
      return;
    }

    const rawPw = password || passwordRef.current?.value || '';
    const pwdCheck = validateStrongPassword(rawPw);
    if (!pwdCheck.valid) {
      setErrorMsg(
        pwdCheck.error ||
          'Password must be more than 6 characters (8+ chars) with uppercase, lowercase, number, and symbol.'
      );
      triggerShake();
      passwordRef.current?.focus();
      return;
    }

    const rawConfirm = confirmPassword || confirmPasswordRef.current?.value || '';
    if (rawPw !== rawConfirm) {
      setErrorMsg('Passwords do not match. Please check and try again.');
      triggerShake();
      confirmPasswordRef.current?.focus();
      return;
    }

    setName(cleanName);
    setEmail(cleanEmail);
    setPhone(cleanPhone);
    setDateOfBirth(cleanDob);
    setPassword(rawPw);
    setConfirmPassword(rawConfirm);

    setStep('academic');
  };

  // Direct Registration (when OTP is paused via SIGNUP_OTP_ENABLED = false)
  const handleCompleteDirectSignup = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLoading || inFlightOtpRequestRef.current) return;

    setErrorMsg('');
    setStatusMsg('');

    const finalExam =
      targetExam === 'Other (Specify)'
        ? customTargetExam.trim() || 'Other'
        : targetExam;

    if (!finalExam) {
      setErrorMsg('Please select or enter your target exam or class.');
      triggerShake();
      return;
    }

    inFlightOtpRequestRef.current = true;
    setIsLoading(true);
    const avatar = getDefaultAvatarForUser(gender, name || email || phone);

    try {
      const result = await authService.registerWithoutOtp({
        name: name.trim(),
        password,
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        dateOfBirth: dateOfBirth.trim(),
        gender: gender || undefined,
        photoURL: avatar,
        avatarUrl: avatar,
        classLevel: finalExam,
        targetExam: finalExam,
        institution: institution.trim(),
        department: department || undefined,
        preferredSubjects: preferredSubjects.length > 0 ? preferredSubjects : undefined,
        preferredLanguage,
        learningGoal: learningGoal.trim() || undefined,
      });

      clearDraftsByPrefix('auth_signup_');
      clearDraftsByPrefix('otp_signup_', 'session');
      setCreatedUser(result.user);
      setAssignedRoll(result.rollNumber);
      setStep('success');
      setStatusMsg('Account created successfully!');
    } catch (err: any) {
      const msg = err?.message || 'Failed to create account. Please try again.';
      setErrorMsg(msg);
      triggerShake();
    } finally {
      setIsLoading(false);
      inFlightOtpRequestRef.current = false;
    }
  };

  // Submit Step 2 and Request OTP
  const handleRequestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLoading || inFlightOtpRequestRef.current) return;

    setErrorMsg('');
    setStatusMsg('');

    // Determine final target exam value
    const finalExam =
      targetExam === 'Other (Specify)'
        ? customTargetExam.trim() || 'Other'
        : targetExam;

    if (!finalExam) {
      setErrorMsg('Please select or enter your target exam or class.');
      triggerShake();
      return;
    }

    // Target identifier and method based on available contact channel
    const resolvedChannel: 'email' | 'phone' = email ? otpDeliveryChannel : 'phone';
    const targetId = resolvedChannel === 'email' ? email : phone;
    setSubmittedMethod(resolvedChannel);
    setSubmittedIdentifier(targetId);

    inFlightOtpRequestRef.current = true;
    setIsLoading(true);

    try {
      const result = await authService.requestSignupOtp(resolvedChannel, targetId, password);
      setStatusMsg(
        result.message ||
          `A 6-digit verification code has been sent to your ${
            resolvedChannel === 'email' ? 'email address' : 'mobile number'
          }.`
      );
      setStep('otp');
    } catch (err: any) {
      const msg = err?.message || 'Failed to send OTP code. Please try again.';
      setErrorMsg(msg);
      triggerShake();
    } finally {
      setIsLoading(false);
      inFlightOtpRequestRef.current = false;
    }
  };

  // Verify OTP (Step 3) and finalize registration after full 10s ceremony animation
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

    const finalExam =
      targetExam === 'Other (Specify)'
        ? customTargetExam.trim() || 'Other'
        : targetExam;

    const avatar = getDefaultAvatarForUser(gender, name || email || phone);

    try {
      const result = await authService.verifySignupOtp({
        method: submittedMethod,
        identifier: submittedIdentifier,
        code,
        name: name.trim(),
        password,
        classLevel: finalExam,
        targetExam: finalExam,
        institution: institution.trim(),
        email: email.trim(),
        phone: phone.trim(),
        dateOfBirth: dateOfBirth.trim(),
        gender: gender || undefined,
        photoURL: avatar,
        avatarUrl: avatar,
        department: department || undefined,
        preferredSubjects: preferredSubjects.length > 0 ? preferredSubjects : undefined,
        preferredLanguage,
        learningGoal: learningGoal.trim() || undefined,
      });

      setIsCompletingOtp(true);
      otpHeadsUpService.dismissAll();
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
      const msg = err?.message || 'Invalid or expired OTP code. Please try again.';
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

    const resolvedChannel: 'email' | 'phone' = submittedMethod || (email ? 'email' : 'phone');
    const targetId = submittedIdentifier || (resolvedChannel === 'email' ? email : phone);
    if (!targetId) {
      setStep('personal');
      const msg = 'সাইন আপ তথ্য পাওয়া যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';
      setErrorMsg(msg);
      triggerShake();
      throw new Error(msg);
    }

    inFlightOtpRequestRef.current = true;
    try {
      const result = await authService.requestSignupOtp(resolvedChannel, targetId, password);
      setStatusMsg(result.message || 'A new 6-digit verification code has been sent.');
    } catch (err: any) {
      const msg = err?.message || 'Unable to resend OTP code. Please try again.';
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

  return (
    <WaterDropletsBackground>
      {/* Main Frosted Glass Container with Animated Color Aura */}
      <div className="relative w-full max-w-[500px] mx-auto animate-auth-card">
        {/* Soft Animated Color-Flow Rim Aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[2px] rounded-[26px] hl-color-flow opacity-35 dark:opacity-50 blur-[10px] hl-card-aura-ring"
        />

        <div
          className={`relative w-full rounded-3xl bg-white/96 dark:bg-[#07181E]/92 backdrop-blur-2xl border border-emerald-100/90 dark:border-emerald-400/25 shadow-[0_24px_64px_-16px_rgba(5,150,105,0.16),0_8px_24px_-8px_rgba(15,23,42,0.06)] dark:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.85),0_0_45px_rgba(16,185,129,0.22)] overflow-hidden transition-all duration-300 font-english ${
            hasShaked ? 'animate-shake' : ''
          }`}
        >
          {/* Top Brand Header */}
          <div className="flex items-center justify-between gap-2 border-b border-emerald-100/80 dark:border-emerald-400/15 px-4 sm:px-7 py-3.5 sm:py-4 bg-gradient-to-r from-[#F2FBF8] via-white to-[#ECFDF5] dark:from-[#0A252B]/80 dark:via-[#07181E]/80 dark:to-[#0A252B]/80">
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
              className="flex items-center gap-2 sm:gap-2.5 min-w-0 group cursor-pointer text-left disabled:opacity-70 disabled:cursor-not-allowed"
              title="Back to Home"
            >
              <HasibLearnLogo variant="icon" size="sm" animated />
              <h1 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-1 font-english truncate">
                Hasib <span className="hl-color-flow-text">Learn</span>
              </h1>
            </button>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className="whitespace-nowrap text-[11px] font-bold hl-color-flow-text font-english tracking-wide">
                Student Registration
              </span>
            </div>
          </div>

          {/* Step Indicator */}
          {step !== 'success' && (
            <div className="px-3.5 sm:px-8 pt-3.5 pb-2.5 bg-[#F4FBF8] dark:bg-[#05141A]/70 border-b border-emerald-100/70 dark:border-emerald-400/15">
              <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-medium">
                <div
                  className={`flex items-center gap-1 sm:gap-1.5 transition-colors duration-300 shrink-0 ${
                    step === 'personal'
                      ? 'text-emerald-700 dark:text-emerald-300 font-bold'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] shrink-0 transition-all duration-300 ${
                      step === 'personal'
                        ? 'hl-color-flow hl-step-pulse text-white font-black'
                        : 'bg-emerald-100 dark:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    1
                  </span>
                  <span className="whitespace-nowrap">Personal</span>
                </div>

                <div className="h-1 flex-1 mx-1.5 sm:mx-3 min-w-[10px] rounded-full bg-slate-200 dark:bg-emerald-500/20 overflow-hidden relative">
                  <div
                    className="h-full hl-color-flow rounded-full transition-all duration-500 ease-out"
                    style={{
                      width:
                        step === 'personal'
                          ? '0%'
                          : SIGNUP_OTP_ENABLED && step === 'academic'
                          ? '50%'
                          : '100%',
                    }}
                  />
                </div>

                <div
                  className={`flex items-center gap-1 sm:gap-1.5 transition-colors duration-300 shrink-0 ${
                    step === 'academic'
                      ? 'text-emerald-700 dark:text-emerald-300 font-bold'
                      : step === 'otp'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] shrink-0 transition-all duration-300 ${
                      step === 'academic'
                        ? 'hl-color-flow hl-step-pulse text-white font-black'
                        : step === 'otp'
                        ? 'bg-emerald-100 dark:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    2
                  </span>
                  <span className="whitespace-nowrap">Academic</span>
                </div>

                {SIGNUP_OTP_ENABLED && (
                  <>
                    <div className="h-1 flex-1 mx-1.5 sm:mx-3 min-w-[10px] rounded-full bg-slate-200 dark:bg-emerald-500/20 overflow-hidden relative">
                      <div
                        className="h-full hl-color-flow rounded-full transition-all duration-500 ease-out"
                        style={{
                          width: step === 'otp' ? '100%' : '0%',
                        }}
                      />
                    </div>

                    <div
                      className={`flex items-center gap-1 sm:gap-1.5 transition-colors duration-300 shrink-0 ${
                        step === 'otp'
                          ? 'text-emerald-700 dark:text-emerald-300 font-bold'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] shrink-0 transition-all duration-300 ${
                          step === 'otp'
                            ? 'hl-color-flow hl-step-pulse text-white font-black'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-500'
                        }`}
                      >
                        3
                      </span>
                      <span className="whitespace-nowrap">Verify OTP</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Content Body */}
          <div className="p-5 sm:p-8 flex flex-col justify-center">
            {/* STEP 1: Personal Information */}
            {step === 'personal' && (
              <div className="w-full">
                <div className="mb-5 hl-stagger-enter" style={{ animationDelay: '30ms' }}>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-1">
                    Personal Information<span className="hl-color-flow-text">.</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Enter your basic details to create your permanent Hasib Learn account.
                  </p>
                </div>

                {errorMsg && (
                  <div className="mb-4 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/35 text-rose-700 dark:text-rose-200 text-xs flex items-start gap-2.5 animate-in fade-in slide-in-from-top-1 duration-200">
                    <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <form noValidate onSubmit={handleProceedToAcademic} className="space-y-3.5">
                  {/* Full Name */}
                  <div className="hl-stagger-enter" style={{ animationDelay: '75ms' }}>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Full Name <span className="text-emerald-600 dark:text-emerald-400">*</span>
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-600/75 dark:text-emerald-400/80 group-focus-within:text-emerald-500 group-focus-within:scale-110 transition-all duration-200">
                        <User className="w-4 h-4" />
                      </div>
                      <input
                        ref={nameRef}
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Hasibul Hasan"
                        autoComplete="name"
                        required
                        className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#05141A]/90 border border-slate-200 dark:border-emerald-400/20 hover:border-emerald-400/70 dark:hover:border-emerald-400/50 focus:bg-white dark:focus:bg-[#092026] focus:border-emerald-600 dark:focus:border-emerald-400 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 transition-all duration-300"
                      />
                    </div>
                  </div>

                  {/* Email Address & Mobile Number (Side-by-Side — Either or Both) */}
                  <div className="hl-stagger-enter" style={{ animationDelay: '120ms' }}>
                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                      <div className="min-w-0">
                        <label className="block text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 truncate">
                          Email Address
                        </label>
                        <div className="relative group">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-emerald-600/75 dark:text-emerald-400/80 group-focus-within:text-emerald-500 group-focus-within:scale-110 transition-all duration-200">
                            <Mail className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          </div>
                          <input
                            ref={emailRef}
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="student@example.com"
                            autoComplete="email"
                            className="w-full pl-8 sm:pl-9 pr-2.5 sm:pr-3 py-2.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#05141A]/90 border border-slate-200 dark:border-emerald-400/20 hover:border-emerald-400/70 dark:hover:border-emerald-400/50 focus:bg-white dark:focus:bg-[#092026] focus:border-emerald-600 dark:focus:border-emerald-400 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 transition-all duration-300"
                          />
                        </div>
                      </div>

                      <div className="min-w-0">
                        <label className="block text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 truncate">
                          Mobile Number <span className="font-normal text-slate-400 dark:text-slate-500">(Optional)</span>
                        </label>
                        <div className="relative group">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-emerald-600/75 dark:text-emerald-400/80 group-focus-within:text-emerald-500 group-focus-within:scale-110 transition-all duration-200">
                            <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          </div>
                          <input
                            ref={phoneRef}
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="01XXXXXXXXX (ঐচ্ছিক)"
                            autoComplete="tel"
                            className="w-full pl-8 sm:pl-9 pr-2.5 sm:pr-3 py-2.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#05141A]/90 border border-slate-200 dark:border-emerald-400/20 hover:border-emerald-400/70 dark:hover:border-emerald-400/50 focus:bg-white dark:focus:bg-[#092026] focus:border-emerald-600 dark:focus:border-emerald-400 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 transition-all duration-300"
                          />
                        </div>
                      </div>
                    </div>
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-1">
                      শুধু ইমেইল দিয়েই অ্যাকাউন্ট তৈরি করা যাবে — বর্তমান ফোন নম্বর দিলেও হবে, না দিলেও হবে।
                    </p>
                  </div>

                  {/* Unified Gender Slider & Premier Calendar Date of Birth — Side-by-Side Above Password */}
                  <div
                    className="grid grid-cols-2 gap-2.5 sm:gap-3 items-end hl-stagger-enter"
                    style={{ animationDelay: '165ms' }}
                  >
                    {/* Gender: Single Unified Animated Sliding Switch */}
                    <div className="min-w-0">
                      <label className="block text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 truncate">
                        Gender <span className="text-emerald-600 dark:text-emerald-400">*</span>
                      </label>
                      <div
                        role="radiogroup"
                        aria-label="Gender"
                        className={`relative h-[44px] p-1 rounded-2xl border grid grid-cols-2 items-center overflow-hidden transition-all duration-300 ${
                          gender === 'পুরুষ'
                            ? 'bg-emerald-50/80 dark:bg-[#062226] border-emerald-400/70 dark:border-emerald-400/50 shadow-[0_4px_16px_-4px_rgba(16,185,129,0.28)]'
                            : gender === 'মহিলা'
                            ? 'bg-indigo-50/80 dark:bg-[#141236] border-indigo-400/70 dark:border-violet-400/50 shadow-[0_4px_16px_-4px_rgba(139,92,246,0.3)]'
                            : 'bg-[#F8FAFC] dark:bg-[#05141A]/90 border-slate-200 dark:border-emerald-400/20 hover:border-emerald-400/60'
                        }`}
                      >
                        {/* Gliding Animated Color Pill */}
                        <div
                          aria-hidden="true"
                          className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-xl transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            gender === 'পুরুষ'
                              ? 'translate-x-0 opacity-100 hl-color-flow-male shadow-[0_4px_14px_rgba(16,185,129,0.42)]'
                              : gender === 'মহিলা'
                              ? 'translate-x-full opacity-100 hl-color-flow-female shadow-[0_4px_14px_rgba(139,92,246,0.42)]'
                              : 'translate-x-0 opacity-0 scale-90'
                          }`}
                        />

                        <button
                          type="button"
                          role="radio"
                          aria-checked={gender === 'পুরুষ'}
                          onClick={() => setGender('পুরুষ')}
                          className={`relative z-10 h-full rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all duration-300 cursor-pointer ${
                            gender === 'পুরুষ'
                              ? 'text-white scale-[1.02]'
                              : 'text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-300'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                              gender === 'পুরুষ' ? 'bg-emerald-200 scale-125' : 'bg-emerald-400/60'
                            }`}
                          />
                          <span>Male</span>
                        </button>

                        <button
                          type="button"
                          role="radio"
                          aria-checked={gender === 'মহিলা'}
                          onClick={() => setGender('মহিলা')}
                          className={`relative z-10 h-full rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all duration-300 cursor-pointer ${
                            gender === 'মহিলা'
                              ? 'text-white scale-[1.02]'
                              : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-violet-300'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                              gender === 'মহিলা' ? 'bg-pink-200 scale-125' : 'bg-violet-400/60'
                            }`}
                          />
                          <span>Female</span>
                        </button>
                      </div>
                    </div>

                    {/* Date of Birth: Premier Calendar Trigger */}
                    <div className="min-w-0">
                      <label className="block text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 truncate">
                        Date of Birth <span className="text-emerald-600 dark:text-emerald-400">*</span>
                      </label>
                      <button
                        ref={dobButtonRef}
                        type="button"
                        onClick={() => setIsCalendarOpen(true)}
                        aria-label="Date of Birth"
                        className={`w-full h-[44px] px-2.5 sm:px-3 rounded-2xl border flex items-center justify-between gap-1.5 text-left transition-all duration-300 cursor-pointer group ${
                          dateOfBirth
                            ? 'bg-gradient-to-r from-emerald-50/90 via-teal-50/70 to-emerald-50/80 dark:from-[#08242A] dark:via-[#071D23] dark:to-[#0A292E] border-emerald-400/80 dark:border-emerald-400/55 shadow-[0_4px_16px_-4px_rgba(16,185,129,0.22)]'
                            : 'bg-[#F8FAFC] dark:bg-[#05141A]/90 border-slate-200 dark:border-emerald-400/20 hover:border-emerald-400/70 dark:hover:border-emerald-400/50 hover:bg-white dark:hover:bg-[#092026]'
                        } focus:outline-none focus:ring-4 focus:ring-emerald-500/15`}
                      >
                        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-all duration-300 ${
                              dateOfBirth
                                ? 'hl-color-flow text-white shadow-xs'
                                : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 group-hover:scale-110'
                            }`}
                          >
                            <Calendar className="w-3.5 h-3.5" />
                          </span>
                          <span
                            className={`text-[11px] sm:text-xs truncate tabular-nums ${
                              dateOfBirth
                                ? 'font-bold text-slate-900 dark:text-white'
                                : 'font-medium text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {dateOfBirth ? formatIsoToDisplay(dateOfBirth) : 'Select Date'}
                          </span>
                        </div>
                        <ChevronDown className="w-3.5 h-3.5 text-emerald-500/70 dark:text-emerald-400/75 shrink-0 group-hover:translate-y-0.5 transition-transform" />
                      </button>
                    </div>
                  </div>

                  {/* Immediate Default Profile Avatar Preview matched to Selected Gender */}
                  {gender && (
                    <div className="hl-stagger-enter flex items-center gap-3 px-3 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-50/90 via-teal-50/70 to-emerald-50/80 dark:from-[#082228]/90 dark:via-[#0B2A30]/90 dark:to-[#071D23]/90 border border-emerald-200/80 dark:border-emerald-400/25 shadow-2xs">
                      <img
                        src={getDefaultAvatarForUser(gender, name || email || phone || gender)}
                        alt={gender === 'মহিলা' ? 'ছাত্রীর ডিফল্ট প্রোফাইল ছবি' : 'ছাত্রের ডিফল্ট প্রোফাইল ছবি'}
                        className="w-11 h-11 rounded-xl object-cover border-2 border-emerald-500 dark:border-emerald-400 shadow-xs shrink-0 bg-[#04241B]"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11.5px] font-bold text-slate-800 dark:text-emerald-100 leading-snug">
                          {gender === 'মহিলা'
                            ? 'মেয়ের ডিফল্ট প্রোফাইল ছবি যুক্ত হয়েছে'
                            : 'ছেলের ডিফল্ট প্রোফাইল ছবি যুক্ত হয়েছে'}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-300/80 leading-snug">
                          অ্যাকাউন্ট খোলার পর প্রোফাইল এডিট থেকে যেকোনো সময় ছবি পরিবর্তন করতে পারবেন।
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Password & Confirm Password (Side-by-Side, Aligned) */}
                  <div className="hl-stagger-enter space-y-2" style={{ animationDelay: '210ms' }}>
                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3 items-end">
                      <div className="min-w-0">
                        <label className="block text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 truncate">
                          Password <span className="text-slate-400 font-normal">(8+ strong)</span>{' '}
                          <span className="text-emerald-600 dark:text-emerald-400">*</span>
                        </label>
                        <PasswordInput
                          inputRef={passwordRef}
                          name="hl_signup_password"
                          value={password}
                          onValueChange={setPassword}
                          placeholder="Min 8 (Aa1@...)"
                          autoComplete="new-password"
                          required
                          minLength={8}
                          leftIcon={
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-emerald-600/75 dark:text-emerald-400/80 group-focus-within:text-emerald-500 group-focus-within:scale-110 transition-all duration-200">
                              <Lock className="w-3.5 h-3.5" />
                            </div>
                          }
                          eyeButtonClassName="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-300 cursor-pointer transition-colors"
                          eyeIconClassName="w-3.5 h-3.5"
                          className="w-full pl-8 sm:pl-9 pr-8 py-2.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#05141A]/90 border border-slate-200 dark:border-emerald-400/20 hover:border-emerald-400/70 dark:hover:border-emerald-400/50 focus:bg-white dark:focus:bg-[#092026] focus:border-emerald-600 dark:focus:border-emerald-400 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 transition-all duration-300"
                        />
                      </div>

                      <div className="min-w-0">
                        <label className="block text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 truncate">
                          Confirm Password <span className="text-emerald-600 dark:text-emerald-400">*</span>
                        </label>
                        <PasswordInput
                          inputRef={confirmPasswordRef}
                          name="hl_signup_confirm_password"
                          value={confirmPassword}
                          onValueChange={setConfirmPassword}
                          placeholder="Re-enter"
                          autoComplete="new-password"
                          required
                          minLength={8}
                          showAriaLabel="Show confirm password"
                          hideAriaLabel="Hide confirm password"
                          leftIcon={
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-emerald-600/75 dark:text-emerald-400/80 group-focus-within:text-emerald-500 group-focus-within:scale-110 transition-all duration-200">
                              <Lock className="w-3.5 h-3.5" />
                            </div>
                          }
                          eyeButtonClassName="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-300 cursor-pointer transition-colors"
                          eyeIconClassName="w-3.5 h-3.5"
                          className="w-full pl-8 sm:pl-9 pr-8 py-2.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#05141A]/90 border border-slate-200 dark:border-emerald-400/20 hover:border-emerald-400/70 dark:hover:border-emerald-400/50 focus:bg-white dark:focus:bg-[#092026] focus:border-emerald-600 dark:focus:border-emerald-400 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 transition-all duration-300"
                        />
                      </div>
                    </div>

                    {/* Live Strong Password Checklist */}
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
                        <div className="grid grid-cols-5 gap-1.5 px-2.5 py-2 rounded-2xl bg-[#F8FAFC] dark:bg-[#05141A]/70 border border-slate-200/80 dark:border-emerald-400/15">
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

                  {/* Helper Note */}
                  <p
                    className="text-[11px] text-slate-500 dark:text-slate-400 pt-0.5 leading-relaxed hl-stagger-enter"
                    style={{ animationDelay: '250ms' }}
                  >
                    Location (Upazila, District, Division, Capital, Country) and profile photo can be added anytime from your Profile after sign up.
                  </p>

                  {/* Next Step Button with Animated Color Flow & Sheen */}
                  <button
                    type="submit"
                    style={{ animationDelay: '290ms' }}
                    className="hl-stagger-enter relative overflow-hidden w-full min-h-[48px] py-3.5 px-6 rounded-2xl hl-color-flow text-white font-bold text-sm tracking-wide shadow-[0_12px_28px_-6px_rgba(5,150,105,0.48)] hover:shadow-[0_16px_36px_-6px_rgba(16,185,129,0.62)] hover:scale-[1.01] active:scale-[0.985] transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer mt-2 group"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-[-20deg] animate-shimmer"
                    />
                    <span className="relative z-10">Next Step: Academic Info</span>
                    <ArrowRight className="relative z-10 w-4 h-4 group-hover:translate-x-1 transition-transform duration-200" />
                  </button>
                </form>

                {/* Divider */}
                <div
                  className="relative my-5 flex items-center justify-center hl-stagger-enter"
                  style={{ animationDelay: '330ms' }}
                >
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                  </div>
                  <span className="relative px-3 bg-white dark:bg-[#07181E] text-[11px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-medium">
                    Or continue with
                  </span>
                </div>

                {/* Social Login Row */}
                <div className="hl-stagger-enter" style={{ animationDelay: '360ms' }}>
                  <SocialLoginRow
                    className="mb-4"
                    mode="signup"
                    disabled={isLoading || isCompletingOtp}
                    onSuccess={({ user, isNewUser, rollNumber }) => {
                      setErrorMsg('');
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
                <div className="text-center hl-stagger-enter" style={{ animationDelay: '390ms' }}>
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

          {/* STEP 2: Academic Information & Preferences */}
          {step === 'academic' && (
            <div className="w-full hl-stagger-enter">
              <div className="mb-5">
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-1">
                  Academic Info &amp; Preferences<span className="hl-color-flow-text">.</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Your study materials and exam preparation will be tailored to your academic goals.
                </p>
              </div>

              {errorMsg && (
                <div className="mb-4 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/35 text-rose-700 dark:text-rose-200 text-xs flex items-start gap-2.5 animate-in fade-in duration-200">
                  <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={SIGNUP_OTP_ENABLED ? handleRequestOtp : handleCompleteDirectSignup} className="space-y-3.5">
                {/* Target Exam / Class (Required) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center justify-between">
                    <span>Target Exam or Class <span className="text-emerald-600 dark:text-emerald-400">*</span></span>
                    <span className="text-[11px] text-slate-400 font-normal">Select one</span>
                  </label>
                  <AutoPositionSelect
                    value={targetExam}
                    onChange={(val) => setTargetExam(val)}
                    options={TARGET_EXAM_OPTIONS.map((opt) => ({ value: opt, label: opt }))}
                    leftIcon={<GraduationCap className="w-4 h-4 text-emerald-600/80 dark:text-emerald-400" />}
                    dropdownTheme="auto"
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#05141A]/90 border border-slate-200 dark:border-emerald-400/20 focus:border-emerald-600 dark:focus:border-emerald-400 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-emerald-500/15 transition-all"
                    ariaLabel="Target Exam or Class"
                  />
                </div>

                {/* If 'Other (Specify)' selected -> Show custom text input */}
                {targetExam === 'Other (Specify)' && (
                  <div className="p-3 rounded-2xl bg-emerald-50/70 dark:bg-[#05141A]/70 border border-emerald-200 dark:border-emerald-400/30 animate-in fade-in duration-200">
                    <label className="block text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 mb-1">
                      Enter Your Class or Exam Name <span className="text-emerald-600 dark:text-emerald-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={customTargetExam}
                      onChange={(e) => setCustomTargetExam(e.target.value)}
                      placeholder="e.g. Honours 1st Year / Bank Recruitment"
                      required
                      className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#092026] border border-emerald-200 dark:border-emerald-400/30 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                )}

                {/* Institution Name & Discipline / Group */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Institution
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-600/75 dark:text-emerald-400/80 group-focus-within:text-emerald-500 transition-colors">
                        <School className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        value={institution}
                        onChange={(e) => setInstitution(e.target.value)}
                        placeholder="School / College / University (Optional)"
                        className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#05141A]/90 border border-slate-200 dark:border-emerald-400/20 hover:border-emerald-400/70 dark:hover:border-emerald-400/50 focus:bg-white dark:focus:bg-[#092026] focus:border-emerald-600 dark:focus:border-emerald-400 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Discipline / Group
                    </label>
                    <AutoPositionSelect
                      value={department}
                      onChange={(val) => setDepartment(val)}
                      options={DISCIPLINE_OPTIONS}
                      dropdownTheme="auto"
                      className="w-full px-4 py-2.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#05141A]/90 border border-slate-200 dark:border-emerald-400/20 focus:border-emerald-600 dark:focus:border-emerald-400 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-emerald-500/15 transition-all"
                      ariaLabel="Discipline / Group"
                    />
                  </div>
                </div>

                {/* Preferred Subjects (Multi-select Chips) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Preferred Subjects (Multi-select)
                    </label>
                    <span className="text-[11px] hl-color-flow-text font-mono tabular-nums font-bold">
                      {preferredSubjects.length} selected
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 p-2.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#05141A]/70 border border-slate-200 dark:border-emerald-400/20 max-h-36 overflow-y-auto">
                    {PREFERRED_SUBJECTS_LIST.map((subj) => {
                      const isSelected = preferredSubjects.includes(subj);
                      return (
                        <button
                          key={subj}
                          type="button"
                          onClick={() => toggleSubject(subj)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer flex items-center gap-1.5 ${
                            isSelected
                              ? 'hl-color-flow text-white shadow-[0_4px_12px_rgba(5,150,105,0.3)] scale-[1.02]'
                              : 'bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/60 text-slate-600 dark:text-slate-400 hover:border-emerald-400'
                          }`}
                        >
                          <span>{subj}</span>
                          {isSelected && <Check className="w-3 h-3 text-white animate-pop-check" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Language Preference (Unified Animated Slider) & Learning Goal */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                      <Languages className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Preferred Language</span>
                    </label>
                    <div className="relative h-[40px] p-1 rounded-xl bg-[#F8FAFC] dark:bg-[#05141A] border border-slate-200 dark:border-emerald-400/20 grid grid-cols-2 items-center overflow-hidden">
                      <div
                        aria-hidden="true"
                        className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg hl-color-flow shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          preferredLanguage === 'English' ? 'translate-x-full' : 'translate-x-0'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setPreferredLanguage('Bangla')}
                        className={`relative z-10 h-full text-xs font-bold transition-colors cursor-pointer ${
                          preferredLanguage === 'Bangla' ? 'text-white' : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        Bangla
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreferredLanguage('English')}
                        className={`relative z-10 h-full text-xs font-bold transition-colors cursor-pointer ${
                          preferredLanguage === 'English' ? 'text-white' : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        English
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                      <Target className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Learning Goal (Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={learningGoal}
                      onChange={(e) => setLearningGoal(e.target.value)}
                      placeholder="e.g. Top GPA / Merit List"
                      className="w-full h-[40px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#05141A] border border-slate-200 dark:border-emerald-400/20 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-400 focus:bg-white dark:focus:bg-[#092026] focus:ring-4 focus:ring-emerald-500/15 transition-all"
                    />
                  </div>
                </div>

                {/* Navigation Buttons: Previous Step & Submit */}
                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('personal');
                      setErrorMsg('');
                    }}
                    className="min-h-[44px] py-3 px-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#05141A] border border-slate-200 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-400/50 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Previous Step</span>
                  </button>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="relative overflow-hidden flex-1 min-h-[48px] py-3.5 px-4 sm:px-6 rounded-2xl hl-color-flow text-white font-bold text-xs sm:text-sm tracking-wide shadow-[0_12px_28px_-6px_rgba(5,150,105,0.48)] hover:shadow-[0_16px_34px_-6px_rgba(16,185,129,0.6)] hover:scale-[1.01] active:scale-[0.985] transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer group"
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
                          {SIGNUP_OTP_ENABLED ? 'Complete Sign Up (Send OTP)' : 'Complete Sign Up'}
                        </span>
                        <ArrowRight className="relative z-10 w-4 h-4 shrink-0 group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* STEP 3: OTP Verification (Embedded cleanly inside SignUp card to avoid double card) */}
          {step === 'otp' && (
            <GlassyOtpCard
              embedded={true}
              draftKey={`otp_signup_${(submittedIdentifier || email || phone || 'default').toLowerCase()}`}
              identifier={submittedIdentifier}
              onVerify={handleVerifyOtp}
              onResend={handleResendOtp}
              onBack={() => {
                setStep('academic');
                setErrorMsg('');
                setStatusMsg('');
              }}
              isLoading={isLoading}
              errorMessage={errorMsg}
              successMessage={statusMsg}
              title="Account OTP Verification"
              subtitle={`To secure your account and assign your permanent Roll Number, a 6-digit OTP code was sent to your ${
                submittedMethod === 'email' ? 'email' : 'mobile number'
              }:`}
            />
          )}

          {/* STEP 4: Success with Permanent Roll Number */}
          {step === 'success' && (
            <div className="w-full max-w-md mx-auto text-center py-4 animate-in zoom-in-95 duration-300">
              <div className="w-16 h-16 rounded-3xl bg-emerald-50 dark:bg-emerald-500/20 border border-emerald-200 dark:border-emerald-400/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-4 shadow-[0_10px_25px_rgba(16,185,129,0.2)]">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                Welcome, {createdUser?.name || name || 'Student'}!
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-5">
                Your Hasib Learn profile and permanent Roll Number have been created successfully.
              </p>

              {/* Permanent Student Roll Number Card */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-[#F2FBF8] to-[#E6F7F1] dark:from-[#08242A] dark:to-[#05181E] border border-emerald-200 dark:border-emerald-400/30 mb-5 text-left shadow-xs">
                <div className="flex items-center justify-between mb-1.5">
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

                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                  This permanent Roll Number is used across all exams, leaderboards, and certificates and cannot be changed.
                </p>
              </div>

              {/* Summary of Chosen Academic Preferences */}
              <div className="p-3.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#05141A] border border-slate-200 dark:border-emerald-400/20 mb-6 text-left text-xs space-y-1.5 text-slate-600 dark:text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Target Exam:</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                    {targetExam === 'Other (Specify)' ? customTargetExam : targetExam}
                  </span>
                </div>
                {institution && (
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Institution:</span>
                    <span className="text-slate-900 dark:text-white font-medium">{institution}</span>
                  </div>
                )}
                {department && (
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Discipline:</span>
                    <span className="text-slate-900 dark:text-white font-medium">{department}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Language &amp; Goal:</span>
                  <span className="text-slate-900 dark:text-white font-medium">{preferredLanguage} {learningGoal ? `• ${learningGoal}` : ''}</span>
                </div>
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
                className="relative overflow-hidden w-full min-h-[48px] py-3.5 px-6 rounded-2xl hl-color-flow text-white font-bold text-sm tracking-wide shadow-[0_12px_28px_-6px_rgba(5,150,105,0.45)] hover:shadow-[0_16px_34px_-6px_rgba(16,185,129,0.58)] active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer group"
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

      {/* Premier Date of Birth Calendar Modal */}
      <PremierCalendarModal
        isOpen={isCalendarOpen}
        value={dateOfBirth}
        onChange={(iso) => setDateOfBirth(iso)}
        onClose={() => setIsCalendarOpen(false)}
        minYear={1950}
        title="Date of Birth"
      />
    </WaterDropletsBackground>
  );
};
