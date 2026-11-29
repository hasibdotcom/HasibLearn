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
  Eye,
  EyeOff,
  GraduationCap,
  School,
  Languages,
  Target,
  Sparkles,
  Copy,
  Check,
  Calendar,
} from 'lucide-react';
import { ScreenType, UserProfile } from '../../types';
import { authService } from '../../services/authService';
import { navigationService } from '../../services/navigationService';
import {
  cleanInvisibleChars,
  normalizeEmail,
  isValidEmail,
  normalizePhoneNumber,
  isValidPhoneNumber,
} from '../../utils/authValidation';
import { useEditablePage } from '../../hooks/useEditablePage';
import { WaterDropletsBackground } from '../auth/WaterDropletsBackground';
import { SocialLoginRow } from '../auth/SocialLoginRow';
import { GlassyOtpCard } from '../auth/GlassyOtpCard';
import { AutoPositionSelect } from '../common/AutoPositionSelect';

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
  const [step, setStep] = useState<'personal' | 'academic' | 'otp' | 'success'>('personal');

  // STEP 1: Personal Information
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<'পুরুষ' | 'মহিলা' | ''>('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [otpDeliveryChannel, setOtpDeliveryChannel] = useState<'email' | 'phone'>('email');

  // STEP 2: Academic Information & Preferences
  const [targetExam, setTargetExam] = useState('HSC 2026');
  const [customTargetExam, setCustomTargetExam] = useState('');
  const [institution, setInstitution] = useState('');
  const [department, setDepartment] = useState('');
  const [preferredSubjects, setPreferredSubjects] = useState<string[]>(['Bangla', 'English']);
  const [preferredLanguage, setPreferredLanguage] = useState<'Bangla' | 'English'>('English');
  const [learningGoal, setLearningGoal] = useState('');

  // Refs for reliable input capturing
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const dobRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);
  const inFlightOtpRequestRef = useRef(false);
  const inFlightOtpVerifyRef = useRef(false);

  // Submission & OTP state
  const [submittedIdentifier, setSubmittedIdentifier] = useState('');
  const [submittedMethod, setSubmittedMethod] = useState<'email' | 'phone'>('email');

  // Success states (Roll number allocated strictly by server)
  const [createdUser, setCreatedUser] = useState<UserProfile | null>(null);
  const [assignedRoll, setAssignedRoll] = useState('');
  const [isCopied, setIsCopied] = useState(false);

  // Feedback states
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [hasShaked, setHasShaked] = useState(false);

  // Hardware/Edge-Swipe Back handler across steps 2 & 3
  useEffect(() => {
    if (step !== 'academic' && step !== 'otp') return;
    return navigationService.registerBackHandler(() => {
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
  }, [step]);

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

    const cleanEmail = normalizeEmail(cleanInvisibleChars(email || emailRef.current?.value || ''));
    if (!cleanEmail || !isValidEmail(cleanEmail)) {
      setErrorMsg('Please enter a valid email address (e.g. student@example.com).');
      triggerShake();
      emailRef.current?.focus();
      return;
    }

    const cleanPhone = normalizePhoneNumber(cleanInvisibleChars(phone || phoneRef.current?.value || ''));
    if (!cleanPhone || !isValidPhoneNumber(cleanPhone)) {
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

    const cleanDob = (dateOfBirth || dobRef.current?.value || '').trim();
    if (!cleanDob) {
      setErrorMsg('Please select your date of birth.');
      triggerShake();
      dobRef.current?.focus();
      return;
    }

    const cleanPw = (password || passwordRef.current?.value || '').trim();
    if (!cleanPw || cleanPw.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      triggerShake();
      passwordRef.current?.focus();
      return;
    }

    const cleanConfirm = (confirmPassword || confirmPasswordRef.current?.value || '').trim();
    if (cleanPw !== cleanConfirm) {
      setErrorMsg('Passwords do not match. Please check and try again.');
      triggerShake();
      confirmPasswordRef.current?.focus();
      return;
    }

    setName(cleanName);
    setEmail(cleanEmail);
    setPhone(cleanPhone);
    setDateOfBirth(cleanDob);
    setPassword(cleanPw);
    setConfirmPassword(cleanConfirm);

    setStep('academic');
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

    // Target identifier and method based on user choice
    const targetId = otpDeliveryChannel === 'email' ? email : phone;
    setSubmittedMethod(otpDeliveryChannel);
    setSubmittedIdentifier(targetId);

    inFlightOtpRequestRef.current = true;
    setIsLoading(true);

    try {
      const result = await authService.requestSignupOtp(otpDeliveryChannel, targetId, password);
      setStatusMsg(
        result.message ||
          `A 6-digit verification code has been sent to your ${
            otpDeliveryChannel === 'email' ? 'email address' : 'mobile number'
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

  // Verify OTP (Step 3) and finalize registration
  const handleVerifyOtp = async (code: string) => {
    if (inFlightOtpVerifyRef.current) return;
    inFlightOtpVerifyRef.current = true;
    setIsLoading(true);
    setErrorMsg('');
    setStatusMsg('');

    const finalExam =
      targetExam === 'Other (Specify)'
        ? customTargetExam.trim() || 'Other'
        : targetExam;

    const avatar = '🎓';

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

      setCreatedUser(result.user);
      setAssignedRoll(result.rollNumber);
      setStep('success');
      setStatusMsg('Account created successfully!');
    } catch (err: any) {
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
    const result = await authService.requestSignupOtp(submittedMethod, submittedIdentifier, password);
    setStatusMsg(result.message || 'A new 6-digit verification code has been sent.');
  };

  const handleCopyRoll = () => {
    if (!assignedRoll) return;
    navigator.clipboard.writeText(assignedRoll);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2200);
  };

  return (
    <WaterDropletsBackground>
      {/* Main Frosted Glass Container with Royal Sapphire & Porcelain-Sky Palette */}
      <div
        className={`w-full max-w-[500px] mx-auto rounded-3xl bg-white/96 dark:bg-[#0B1530]/92 backdrop-blur-2xl border border-blue-100 dark:border-blue-400/20 shadow-[0_24px_64px_-16px_rgba(30,64,175,0.14),0_8px_24px_-8px_rgba(15,23,42,0.06)] dark:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.85),0_0_45px_rgba(37,99,235,0.22)] overflow-hidden transition-all duration-300 font-english ${
          hasShaked ? 'animate-shake' : ''
        }`}
      >
        {/* Top Brand Header */}
        <div className="flex items-center justify-between gap-2 border-b border-blue-100/80 dark:border-blue-400/15 px-4 sm:px-7 py-3.5 sm:py-4 bg-gradient-to-r from-[#F5F9FF] via-white to-[#F2F7FF] dark:from-[#0F1E42]/80 dark:via-[#0B1530]/80 dark:to-[#0F1E42]/80">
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

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="whitespace-nowrap text-[11px] font-semibold text-blue-600/85 dark:text-sky-300/85 font-english tracking-wide">
              Student Registration
            </span>
          </div>
        </div>

        {/* Step Indicator (Steps 1 to 3) */}
        {step !== 'success' && (
          <div className="px-3.5 sm:px-8 pt-3.5 pb-2.5 bg-[#F8FAFF] dark:bg-[#081128]/70 border-b border-blue-100/70 dark:border-blue-400/15">
            <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-medium">
              <div
                className={`flex items-center gap-1 sm:gap-1.5 transition-colors shrink-0 ${
                  step === 'personal'
                    ? 'text-blue-700 dark:text-sky-300 font-bold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] shrink-0 ${
                    step === 'personal'
                      ? 'bg-blue-600 text-white font-black shadow-xs'
                      : 'bg-blue-100 dark:bg-blue-500/25 text-blue-700 dark:text-sky-300'
                  }`}
                >
                  1
                </span>
                <span className="whitespace-nowrap">Personal</span>
              </div>

              <div className="h-0.5 flex-1 mx-1.5 sm:mx-3 min-w-[10px] bg-slate-200 dark:bg-blue-500/20 relative">
                <div
                  className="h-full bg-gradient-to-r from-blue-600 to-sky-500 transition-all duration-300"
                  style={{
                    width:
                      step === 'personal'
                        ? '0%'
                        : step === 'academic'
                        ? '50%'
                        : '100%',
                  }}
                />
              </div>

              <div
                className={`flex items-center gap-1 sm:gap-1.5 transition-colors shrink-0 ${
                  step === 'academic'
                    ? 'text-blue-700 dark:text-sky-300 font-bold'
                    : step === 'otp'
                    ? 'text-blue-600 dark:text-sky-400'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] shrink-0 ${
                    step === 'academic'
                      ? 'bg-blue-600 text-white font-black shadow-xs'
                      : step === 'otp'
                      ? 'bg-blue-100 dark:bg-blue-500/25 text-blue-700 dark:text-sky-300'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  2
                </span>
                <span className="whitespace-nowrap">Academic</span>
              </div>

              <div className="h-0.5 flex-1 mx-1.5 sm:mx-3 min-w-[10px] bg-slate-200 dark:bg-blue-500/20 relative">
                <div
                  className="h-full bg-gradient-to-r from-blue-600 to-sky-500 transition-all duration-300"
                  style={{
                    width: step === 'otp' ? '100%' : '0%',
                  }}
                />
              </div>

              <div
                className={`flex items-center gap-1 sm:gap-1.5 transition-colors shrink-0 ${
                  step === 'otp'
                    ? 'text-blue-700 dark:text-sky-300 font-bold'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] shrink-0 ${
                    step === 'otp'
                      ? 'bg-blue-600 text-white font-black shadow-xs'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-500'
                  }`}
                >
                  3
                </span>
                <span className="whitespace-nowrap">Verify OTP</span>
              </div>
            </div>
          </div>
        )}

        {/* Content Body */}
        <div className="p-5 sm:p-8 flex flex-col justify-center">
          {/* STEP 1: Personal Information */}
          {step === 'personal' && (
            <div className="w-full">
              <div className="mb-5">
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                  Personal Information<span className="text-blue-600 dark:text-sky-400">.</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Enter your basic details to create your permanent HasibLearn account.
                </p>
              </div>

              {errorMsg && (
                <div className="mb-4 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/35 text-rose-700 dark:text-rose-200 text-xs flex items-start gap-2.5 animate-in fade-in duration-200">
                  <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form noValidate onSubmit={handleProceedToAcademic} className="space-y-3.5">
                {/* Full Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Full Name <span className="text-blue-600 dark:text-sky-400">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-blue-600/75 dark:text-sky-400/80">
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
                      className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#081128]/90 border border-slate-200 dark:border-blue-400/20 hover:border-blue-300 dark:hover:border-blue-400/40 focus:bg-white dark:focus:bg-[#0D1A3B] focus:border-blue-600 dark:focus:border-sky-400 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-500/12 transition-all"
                    />
                  </div>
                </div>

                {/* Email Address & Mobile Number (Side-by-Side as in Reference 3) */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <div className="min-w-0">
                    <label className="block text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 truncate">
                      Email Address <span className="text-blue-600 dark:text-sky-400">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-blue-600/75 dark:text-sky-400/80">
                        <Mail className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </div>
                      <input
                        ref={emailRef}
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="student@example.com"
                        autoComplete="email"
                        required
                        className="w-full pl-8 sm:pl-9 pr-2.5 sm:pr-3 py-2.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#081128]/90 border border-slate-200 dark:border-blue-400/20 hover:border-blue-300 dark:hover:border-blue-400/40 focus:bg-white dark:focus:bg-[#0D1A3B] focus:border-blue-600 dark:focus:border-sky-400 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-500/12 transition-all"
                      />
                    </div>
                  </div>

                  <div className="min-w-0">
                    <label className="block text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 truncate">
                      Mobile Number <span className="text-blue-600 dark:text-sky-400">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-blue-600/75 dark:text-sky-400/80">
                        <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </div>
                      <input
                        ref={phoneRef}
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="01XXXXXXXXX"
                        autoComplete="tel"
                        required
                        className="w-full pl-8 sm:pl-9 pr-2.5 sm:pr-3 py-2.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#081128]/90 border border-slate-200 dark:border-blue-400/20 hover:border-blue-300 dark:hover:border-blue-400/40 focus:bg-white dark:focus:bg-[#0D1A3B] focus:border-blue-600 dark:focus:border-sky-400 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-500/12 transition-all"
                      />
                    </div>
                  </div>
                </div>

                {/* Gender (Male / Female) & Date of Birth — Directly Above Password, Side-by-Side */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3 items-end">
                  <div className="min-w-0">
                    <label className="block text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 truncate">
                      Gender <span className="text-blue-600 dark:text-sky-400">*</span>
                    </label>
                    <div
                      role="radiogroup"
                      aria-label="Gender"
                      className="grid grid-cols-2 gap-1.5"
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={gender === 'পুরুষ'}
                        onClick={() => setGender('পুরুষ')}
                        className={`min-h-[42px] px-2 py-2 rounded-2xl border text-xs font-semibold transition-all cursor-pointer flex items-center justify-center whitespace-nowrap ${
                          gender === 'পুরুষ'
                            ? 'bg-blue-50 dark:bg-blue-500/25 border-blue-500 dark:border-sky-400 text-blue-700 dark:text-white shadow-2xs'
                            : 'bg-[#F8FAFC] dark:bg-[#081128]/90 border-slate-200 dark:border-blue-400/20 text-slate-600 dark:text-slate-300 hover:border-blue-300'
                        }`}
                      >
                        Male
                      </button>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={gender === 'মহিলা'}
                        onClick={() => setGender('মহিলা')}
                        className={`min-h-[42px] px-2 py-2 rounded-2xl border text-xs font-semibold transition-all cursor-pointer flex items-center justify-center whitespace-nowrap ${
                          gender === 'মহিলা'
                            ? 'bg-blue-50 dark:bg-blue-500/25 border-blue-500 dark:border-sky-400 text-blue-700 dark:text-white shadow-2xs'
                            : 'bg-[#F8FAFC] dark:bg-[#081128]/90 border-slate-200 dark:border-blue-400/20 text-slate-600 dark:text-slate-300 hover:border-blue-300'
                        }`}
                      >
                        Female
                      </button>
                    </div>
                  </div>

                  <div className="min-w-0">
                    <label className="block text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 truncate">
                      Date of Birth <span className="text-blue-600 dark:text-sky-400">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-2.5 sm:pl-3 flex items-center pointer-events-none text-blue-600/75 dark:text-sky-400/80">
                        <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </div>
                      <input
                        ref={dobRef}
                        type="date"
                        value={dateOfBirth}
                        min="1950-01-01"
                        max={new Date().toISOString().split('T')[0]}
                        onChange={(e) => setDateOfBirth(e.target.value)}
                        required
                        aria-label="Date of Birth"
                        className="w-full min-h-[42px] pl-7 sm:pl-9 pr-1.5 sm:pr-2.5 py-2 rounded-2xl bg-[#F8FAFC] dark:bg-[#081128]/90 border border-slate-200 dark:border-blue-400/20 hover:border-blue-300 dark:hover:border-blue-400/40 focus:bg-white dark:focus:bg-[#0D1A3B] focus:border-blue-600 dark:focus:border-sky-400 text-[11px] sm:text-sm text-slate-900 dark:text-white [color-scheme:light] dark:[color-scheme:dark] focus:outline-none focus:ring-4 focus:ring-blue-500/12 transition-all"
                      />
                    </div>
                  </div>
                </div>

                {/* Password & Confirm Password (Side-by-Side, Aligned) */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3 items-end">
                  <div className="min-w-0">
                    <label className="block text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 truncate">
                      Password <span className="text-slate-400 font-normal">(6+ chars)</span> <span className="text-blue-600 dark:text-sky-400">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-blue-600/75 dark:text-sky-400/80">
                        <Lock className="w-3.5 h-3.5" />
                      </div>
                      <input
                        ref={passwordRef}
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 6 chars"
                        autoComplete="new-password"
                        required
                        className="w-full pl-8 sm:pl-9 pr-8 py-2.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#081128]/90 border border-slate-200 dark:border-blue-400/20 hover:border-blue-300 dark:hover:border-blue-400/40 focus:bg-white dark:focus:bg-[#0D1A3B] focus:border-blue-600 dark:focus:border-sky-400 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-500/12 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  <div className="min-w-0">
                    <label className="block text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 truncate">
                      Confirm Password <span className="text-blue-600 dark:text-sky-400">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-blue-600/75 dark:text-sky-400/80">
                        <Lock className="w-3.5 h-3.5" />
                      </div>
                      <input
                        ref={confirmPasswordRef}
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter"
                        autoComplete="new-password"
                        required
                        className="w-full pl-8 sm:pl-9 pr-8 py-2.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#081128]/90 border border-slate-200 dark:border-blue-400/20 hover:border-blue-300 dark:hover:border-blue-400/40 focus:bg-white dark:focus:bg-[#0D1A3B] focus:border-blue-600 dark:focus:border-sky-400 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-500/12 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                        className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-blue-600 dark:hover:text-sky-300 cursor-pointer"
                      >
                        {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* OTP Delivery Preference Selector */}
                <div className="pt-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Choose OTP Delivery Method:
                  </label>
                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => setOtpDeliveryChannel('email')}
                      className={`min-h-[44px] p-2.5 rounded-2xl border text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        otpDeliveryChannel === 'email'
                          ? 'bg-blue-50 dark:bg-blue-500/20 border-blue-500 dark:border-sky-400 text-blue-700 dark:text-white font-semibold shadow-xs'
                          : 'bg-[#F8FAFC] dark:bg-[#081128]/80 border-slate-200 dark:border-slate-700/70 text-slate-600 dark:text-slate-400 hover:border-blue-300'
                      }`}
                    >
                      <Mail className={`w-3.5 h-3.5 ${otpDeliveryChannel === 'email' ? 'text-blue-600 dark:text-sky-400' : 'text-slate-400'}`} />
                      <span>Email OTP</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setOtpDeliveryChannel('phone')}
                      className={`min-h-[44px] p-2.5 rounded-2xl border text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        otpDeliveryChannel === 'phone'
                          ? 'bg-blue-50 dark:bg-blue-500/20 border-blue-500 dark:border-sky-400 text-blue-700 dark:text-white font-semibold shadow-xs'
                          : 'bg-[#F8FAFC] dark:bg-[#081128]/80 border-slate-200 dark:border-slate-700/70 text-slate-600 dark:text-slate-400 hover:border-blue-300'
                      }`}
                    >
                      <Phone className={`w-3.5 h-3.5 ${otpDeliveryChannel === 'phone' ? 'text-blue-600 dark:text-sky-400' : 'text-slate-400'}`} />
                      <span>SMS OTP</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                    Location (Upazila, District, Division, Capital, Country) and profile photo can be added anytime from your Profile after sign up.
                  </p>
                </div>

                {/* Next Step Button */}
                <button
                  type="submit"
                  className="w-full min-h-[48px] py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#0284C7] hover:from-[#1E40AF] hover:via-[#1D4ED8] hover:to-[#0369A1] text-white font-bold text-sm tracking-wide shadow-[0_12px_28px_-6px_rgba(37,99,235,0.45)] hover:shadow-[0_16px_34px_-6px_rgba(37,99,235,0.58)] active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer mt-4"
                >
                  <span>Next Step: Academic Info</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Divider */}
              <div className="relative my-5 flex items-center justify-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                </div>
                <span className="relative px-3 bg-white dark:bg-[#0B1530] text-[11px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-medium">
                  Or continue with
                </span>
              </div>

              {/* Social Login Row */}
              <SocialLoginRow className="mb-4" />

              {/* Switch to Sign In */}
              <div className="text-center">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="font-bold text-blue-600 dark:text-sky-400 hover:text-blue-700 dark:hover:text-sky-300 hover:underline transition-colors cursor-pointer"
                  >
                    Sign In
                  </button>
                </p>
              </div>
            </div>
          )}

          {/* STEP 2: Academic Information & Preferences */}
          {step === 'academic' && (
            <div className="w-full animate-in fade-in duration-200">
              <div className="mb-5">
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                  Academic Info &amp; Preferences<span className="text-blue-600 dark:text-sky-400">.</span>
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

              <form onSubmit={handleRequestOtp} className="space-y-3.5">
                {/* Target Exam / Class (Required) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center justify-between">
                    <span>Target Exam or Class <span className="text-blue-600 dark:text-sky-400">*</span></span>
                    <span className="text-[11px] text-slate-400 font-normal">Select one</span>
                  </label>
                  <AutoPositionSelect
                    value={targetExam}
                    onChange={(val) => setTargetExam(val)}
                    options={TARGET_EXAM_OPTIONS.map((opt) => ({ value: opt, label: opt }))}
                    leftIcon={<GraduationCap className="w-4 h-4 text-blue-600/80 dark:text-sky-400" />}
                    dropdownTheme="auto"
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#081128]/90 border border-slate-200 dark:border-blue-400/20 focus:border-blue-600 dark:focus:border-sky-400 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-blue-500/12 transition-all"
                    ariaLabel="Target Exam or Class"
                  />
                </div>

                {/* If 'Other (Specify)' selected -> Show custom text input */}
                {targetExam === 'Other (Specify)' && (
                  <div className="p-3 rounded-2xl bg-blue-50/70 dark:bg-[#081128]/70 border border-blue-200 dark:border-blue-400/30 animate-in fade-in duration-200">
                    <label className="block text-[11px] font-semibold text-blue-700 dark:text-sky-300 mb-1">
                      Enter Your Class or Exam Name <span className="text-blue-600 dark:text-sky-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={customTargetExam}
                      onChange={(e) => setCustomTargetExam(e.target.value)}
                      placeholder="e.g. Honours 1st Year / Bank Recruitment"
                      required
                      className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#0D1A3B] border border-blue-200 dark:border-blue-400/30 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                )}

                {/* Institution Name & Discipline / Group */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Institution
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-blue-600/75 dark:text-sky-400/80">
                        <School className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        value={institution}
                        onChange={(e) => setInstitution(e.target.value)}
                        placeholder="School / College / University (Optional)"
                        className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#081128]/90 border border-slate-200 dark:border-blue-400/20 hover:border-blue-300 dark:hover:border-blue-400/40 focus:bg-white dark:focus:bg-[#0D1A3B] focus:border-blue-600 dark:focus:border-sky-400 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-500/12 transition-all"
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
                      className="w-full px-4 py-2.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#081128]/90 border border-slate-200 dark:border-blue-400/20 focus:border-blue-600 dark:focus:border-sky-400 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-blue-500/12 transition-all"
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
                    <span className="text-[11px] text-blue-600 dark:text-sky-400 font-mono tabular-nums font-semibold">
                      {preferredSubjects.length} selected
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 p-2.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#081128]/70 border border-slate-200 dark:border-blue-400/20 max-h-36 overflow-y-auto">
                    {PREFERRED_SUBJECTS_LIST.map((subj) => {
                      const isSelected = preferredSubjects.includes(subj);
                      return (
                        <button
                          key={subj}
                          type="button"
                          onClick={() => toggleSubject(subj)}
                          className={`px-3 py-1 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                            isSelected
                              ? 'bg-blue-50 dark:bg-blue-500/25 border border-blue-500 dark:border-sky-400 text-blue-700 dark:text-sky-200 shadow-2xs font-semibold'
                              : 'bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/60 text-slate-600 dark:text-slate-400 hover:border-blue-300'
                          }`}
                        >
                          <span>{subj}</span>
                          {isSelected && <Check className="w-3 h-3 text-blue-600 dark:text-sky-400" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Language Preference & Learning Goal */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                      <Languages className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                      <span>Preferred Language</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPreferredLanguage('Bangla')}
                        className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                          preferredLanguage === 'Bangla'
                            ? 'bg-blue-50 dark:bg-blue-500/20 border-blue-500 dark:border-sky-400 text-blue-700 dark:text-white'
                            : 'bg-[#F8FAFC] dark:bg-[#081128] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-blue-300'
                        }`}
                      >
                        Bangla
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreferredLanguage('English')}
                        className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                          preferredLanguage === 'English'
                            ? 'bg-blue-50 dark:bg-blue-500/20 border-blue-500 dark:border-sky-400 text-blue-700 dark:text-white'
                            : 'bg-[#F8FAFC] dark:bg-[#081128] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-blue-300'
                        }`}
                      >
                        English
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                      <Target className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                      <span>Learning Goal (Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={learningGoal}
                      onChange={(e) => setLearningGoal(e.target.value)}
                      placeholder="e.g. Top GPA / Merit List"
                      className="w-full px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#081128] border border-slate-200 dark:border-blue-400/20 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-blue-600 dark:focus:border-sky-400 focus:bg-white dark:focus:bg-[#0D1A3B]"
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
                    className="min-h-[44px] py-3 px-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#081128] border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-500 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Previous Step</span>
                  </button>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="flex-1 min-h-[48px] py-3.5 px-4 sm:px-6 rounded-2xl bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#0284C7] hover:from-[#1E40AF] hover:via-[#1D4ED8] hover:to-[#0369A1] text-white font-bold text-xs sm:text-sm tracking-wide shadow-[0_12px_28px_-6px_rgba(37,99,235,0.45)] hover:shadow-[0_16px_34px_-6px_rgba(37,99,235,0.58)] active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <RotateCcw className="w-4 h-4 shrink-0 animate-spin text-white" />
                        <span>Sending OTP...</span>
                      </>
                    ) : (
                      <>
                        <span>Complete Sign Up (Send OTP)</span>
                        <ArrowRight className="w-4 h-4 shrink-0" />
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
              <div className="w-16 h-16 rounded-3xl bg-blue-50 dark:bg-blue-500/20 border border-blue-200 dark:border-sky-400/40 text-blue-600 dark:text-sky-400 flex items-center justify-center mx-auto mb-4 shadow-[0_10px_25px_rgba(37,99,235,0.2)]">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                Welcome, {name || 'Student'}!
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-5">
                Your HasibLearn profile and permanent Roll Number have been created successfully.
              </p>

              {/* Permanent Student Roll Number Card */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-[#F4F8FF] to-[#EBF3FF] dark:from-[#0E1E44] dark:to-[#091533] border border-blue-200 dark:border-blue-400/30 mb-5 text-left shadow-xs">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                      Permanent Student Roll Number
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyRoll}
                    className="text-xs text-blue-600 dark:text-sky-400 hover:text-blue-700 flex items-center gap-1 cursor-pointer font-semibold"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{isCopied ? 'Copied!' : 'Copy'}</span>
                  </button>
                </div>

                <div className="font-mono text-2xl sm:text-3xl font-extrabold text-blue-700 dark:text-sky-300 tracking-wider tabular-nums">
                  {assignedRoll || createdUser?.rollNumber || 'HL-100001'}
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                  This permanent Roll Number is used across all exams, leaderboards, and certificates and cannot be changed.
                </p>
              </div>

              {/* Summary of Chosen Academic Preferences */}
              <div className="p-3.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#081128] border border-slate-200 dark:border-blue-400/20 mb-6 text-left text-xs space-y-1.5 text-slate-600 dark:text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Target Exam:</span>
                  <span className="font-semibold text-blue-700 dark:text-sky-300">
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
                  if (createdUser) {
                    onSignUpSuccess(createdUser);
                  } else {
                    onNavigate('login');
                  }
                }}
                className="w-full min-h-[48px] py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#0284C7] hover:from-[#1E40AF] hover:via-[#1D4ED8] hover:to-[#0369A1] text-white font-bold text-sm tracking-wide shadow-[0_12px_28px_-6px_rgba(37,99,235,0.45)] hover:shadow-[0_16px_34px_-6px_rgba(37,99,235,0.58)] active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </WaterDropletsBackground>
  );
};
