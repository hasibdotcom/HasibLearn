import React, { useState, useEffect, useRef } from 'react';
import {
  Phone,
  ShieldCheck,
  X,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { Button } from '../../common/Button';
import { authService } from '../../../services/authService';
import { otpHeadsUpService } from '../../../services/otpHeadsUpService';
import { normalizeLocalizedDigits } from '../../../utils/otpParser';
import { EditableElement } from '../../cms/EditableElement';
import { AdaptiveModalPortal } from '../../common/AdaptiveModalPortal';
import { usePersistentDraft } from '../../../hooks/usePersistentDraft';
import {
  OtpVideoLockBadge,
  OtpVideoDigitBoxes,
  OtpVideoCountdownRing,
  OtpVideoVerificationStage,
} from '../../auth/OtpSecurityVisuals';

interface ChangePhoneNumberModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPhone?: string;
  onPhoneUpdated?: (newPhone: string) => void;
}

export const ChangePhoneNumberModal: React.FC<ChangePhoneNumberModalProps> = ({
  isOpen,
  onClose,
  currentPhone,
  onPhoneUpdated,
}) => {
  const [step, setStep, clearStepDraft] = usePersistentDraft<'input_phone' | 'verify_otp'>(
    'change_phone_step',
    'input_phone',
    { storage: 'session' }
  );
  const [newPhone, setNewPhone, clearNewPhoneDraft] = usePersistentDraft<string>(
    'change_phone_new_phone',
    '',
    { storage: 'local' }
  );
  const [otpCode, setOtpCode, clearOtpCodeDraft] = usePersistentDraft<string>(
    'change_phone_otp',
    '',
    { storage: 'session' }
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [isOtpVerified, setIsOtpVerified] = useState(false);
  const [lockedOtpDigits, setLockedOtpDigits] = useState<string[] | null>(null);
  const [hasShaked, setHasShaked] = useState(false);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const verifyCloseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) {
      if (verifyCloseTimerRef.current) {
        window.clearTimeout(verifyCloseTimerRef.current);
        verifyCloseTimerRef.current = null;
      }
      setError(null);
      setSuccess(null);
      setIsVerifyingOtp(false);
      setIsOtpVerified(false);
      setLockedOtpDigits(null);
      setHasShaked(false);
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (verifyCloseTimerRef.current) {
        window.clearTimeout(verifyCloseTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (step === 'verify_otp' && resendTimer > 0) {
      timer = setTimeout(() => setResendTimer((prev) => prev - 1), 1000);
    } else if (step === 'verify_otp' && resendTimer === 0) {
      setCanResend(true);
    }
    return () => clearTimeout(timer);
  }, [step, resendTimer]);

  useEffect(() => {
    if (isOpen && step === 'verify_otp') {
      const t = setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 160);
      return () => clearTimeout(t);
    }
  }, [isOpen, step]);

  useEffect(() => {
    if (error && step === 'verify_otp') {
      setHasShaked(true);
      const t = setTimeout(() => setHasShaked(false), 500);
      return () => clearTimeout(t);
    }
  }, [error, step]);

  if (!isOpen) return null;

  const otpDigits = Array.from({ length: 6 }, (_, i) => otpCode[i] || '');
  const displayOtpDigits = isOtpVerified && lockedOtpDigits ? lockedOtpDigits : otpDigits;
  const filledCount = displayOtpDigits.filter((d) => d.length === 1).length;

  const validatePhone = (phone: string): boolean => {
    const clean = phone.replace(/[\s-]/g, '');
    return /^(?:\+88|88)?(01[3-9]\d{8})$/.test(clean);
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setSuccess(null);

    const clean = newPhone.replace(/[\s-]/g, '');
    if (!validatePhone(clean)) {
      setError('অনুগ্রহ করে সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর লিখুন (যেমন: 01712345678)');
      return;
    }

    if (currentPhone && (currentPhone.includes(clean) || clean.includes(currentPhone))) {
      setError('এটি আপনার বর্তমান নিবন্ধিত নম্বর। অনুগ্রহ করে ভিন্ন একটি নতুন নম্বর লিখুন।');
      return;
    }

    try {
      setIsLoading(true);
      const res = await authService.requestPhoneChangeOtp(clean);
      clearOtpCodeDraft('');
      setSuccess(res.message || 'মোবাইলে ৬ সংখ্যার ওটিপি কোড পাঠানো হয়েছে');
      setStep('verify_otp');
      setResendTimer(60);
      setCanResend(false);
    } catch (err: any) {
      const msg = err?.message || 'ওটিপি পাঠাতে সমস্যা হয়েছে। পুনরায় চেষ্টা করুন।';
      const waitMatch = msg.match(/(\d+)\s*(?:সেকেন্ড|seconds?)/i);
      if (waitMatch) {
        const secs = Math.min(60, Math.max(1, parseInt(waitMatch[1], 10)));
        setResendTimer(secs);
        setCanResend(false);
      }
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpDigitChange = (index: number, val: string) => {
    const clean = normalizeLocalizedDigits(val).replace(/\D/g, '').slice(-1);
    const nextDigits = [...otpDigits];
    nextDigits[index] = clean;
    setOtpCode(nextDigits.join('').slice(0, 6));

    if (clean && index < 5) {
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
    clearOtpCodeDraft('');
    otpInputRefs.current[0]?.focus();
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const cleanCode = otpCode.trim();
    if (!cleanCode || cleanCode.length < 6) {
      setError('৬ সংখ্যার সঠিক ওটিপি কোড প্রদান করুন');
      return;
    }

    const verifiedSnapshot = [...otpDigits];
    const clean = newPhone.replace(/[\s-]/g, '');
    try {
      setIsLoading(true);
      setIsVerifyingOtp(true);
      const res = await authService.verifyPhoneChangeOtp(clean, cleanCode);
      setLockedOtpDigits(verifiedSnapshot);
      otpHeadsUpService.dismissAll();
      clearStepDraft();
      clearNewPhoneDraft();
      clearOtpCodeDraft();
      setIsOtpVerified(true);
      setSuccess(res.message || 'মোবাইল নম্বর সফলভাবে পরিবর্তন ও ভেরিফাই হয়েছে!');

      if (onPhoneUpdated) {
        onPhoneUpdated(res.cleanPhone || clean);
      }

      if (verifyCloseTimerRef.current) {
        window.clearTimeout(verifyCloseTimerRef.current);
      }
      verifyCloseTimerRef.current = window.setTimeout(() => {
        clearStepDraft('input_phone');
        clearNewPhoneDraft('');
        clearOtpCodeDraft('');
        onClose();
      }, 10150);
    } catch (err: any) {
      setError(err?.message || 'ভুল ওটিপি কোড। অনুগ্রহ করে সঠিক কোড দিন।');
    } finally {
      setIsLoading(false);
      setIsVerifyingOtp(false);
    }
  };

  return (
    <AdaptiveModalPortal
      isOpen={isOpen}
      onClose={() => {
        if (!isOtpVerified) onClose();
      }}
      baseZIndex={110}
      bottomSheetOnMobile
      backdropClassName="bg-slate-900/60 backdrop-blur-xs"
    >
      <div className="bg-white dark:bg-[#131C31] w-full max-w-md max-h-full rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#27354F] shadow-2xl overflow-hidden flex flex-col min-h-0 transition-colors animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-[#27354F] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
              <Phone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                নিবন্ধিত ফোন নম্বর পরিবর্তন
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ওটিপি ভেরিফিকেশনের মাধ্যমে মোবাইল নম্বর পরিবর্তন
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isOtpVerified}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-xs flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
          {/* Current verified phone */}
          <EditableElement
            elementKey="change_phone_modal_current_phone"
            titleBn="বর্তমান ভেরিফাইড ফোন নম্বর বক্স"
            type="card"
          >
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#182238] border border-slate-200 dark:border-[#27354F]">
              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                বর্তমান নিবন্ধিত নম্বর:
              </span>
              <span className="font-mono font-bold text-slate-800 dark:text-slate-200 text-xs">
                {currentPhone || 'যুক্ত করা নেই'}
              </span>
            </div>
          </EditableElement>

          {error && (
            <div className="flex items-start gap-2 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-xl text-rose-700 dark:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2 p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 rounded-xl text-emerald-700 dark:text-emerald-300 text-xs">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          {step === 'input_phone' ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  নতুন মোবাইল নম্বর লিখুন <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Phone className="w-4 h-4" />
                  </div>
                  <input
                    type="tel"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    maxLength={14}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-[#182238] border border-slate-200 dark:border-[#27354F] rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                  আমরা এই নম্বরে ৬ সংখ্যার একটি ওটিপি ভেরিফিকেশন কোড পাঠাব।
                </p>
              </div>

              <div className="p-3 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-900/40 flex items-start gap-2 text-[11px] text-blue-800 dark:text-blue-300">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
                <span>
                  ওটিপি যাচাইকরণের পরই শুধুমাত্র আপনার নতুন ফোন নম্বরটি অ্যাকাউন্টে স্থায়ীভাবে যুক্ত হবে।
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onClose}
                  className="text-xs"
                >
                  বাতিল
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isLoading}
                  disabled={!newPhone.trim()}
                  icon={ArrowRight}
                  className="text-xs"
                >
                  ওটিপি কোড পাঠান
                </Button>
              </div>
            </form>
          ) : isVerifyingOtp || isOtpVerified ? (
            <OtpVideoVerificationStage
              isLoading={isVerifyingOtp}
              isVerified={isOtpVerified}
              language="bn"
              compact
              verifyingSubtitle="নতুন ফোন নম্বর ও ওটিপি যাচাই করা হচ্ছে"
              verifiedSubtitle="ফোন নম্বর সফলভাবে পরিবর্তন ও ভেরিফাই হয়েছে"
              redirectingLabel="প্রোফাইল আপডেট সম্পন্ন হচ্ছে..."
            />
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              {/* Video-Matched Circular Lock Badge */}
              <div className="flex flex-col items-center text-center pt-1">
                <OtpVideoLockBadge
                  isUnlocked={false}
                  isLoading={false}
                  hasError={hasShaked}
                  size="sm"
                />
                <p className="mt-2.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                  ৬ সংখ্যার ওটিপি কোড লিখুন
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  প্রেরিত নম্বর:{' '}
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                    {newPhone}
                  </span>
                </p>
              </div>

              {/* 6 Rounded Glass OTP Boxes (Video Style) */}
              <div className="py-2 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setStep('input_phone')}
                    className="text-emerald-700 dark:text-emerald-400 hover:underline font-semibold cursor-pointer"
                  >
                    নম্বর পরিবর্তন
                  </button>

                  {filledCount > 0 && (
                    <button
                      type="button"
                      onClick={handleClearOtp}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/35 font-semibold transition-colors cursor-pointer"
                    >
                      <X className="w-3 h-3 shrink-0" />
                      <span>মুছুন</span>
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
                  ariaLabelPrefix="Phone OTP Digit"
                  compact
                />
              </div>

              <div className="flex items-center justify-center text-[11px]">
                {canResend ? (
                  <button
                    type="button"
                    onClick={() => handleSendOtp()}
                    className="text-emerald-700 dark:text-emerald-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>পুনরায় কোড পাঠান</span>
                  </button>
                ) : (
                  <OtpVideoCountdownRing
                    seconds={resendTimer}
                    totalSeconds={60}
                    label="পুনরায় পাঠানো যাবে"
                  />
                )}
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setStep('input_phone')}
                  className="text-xs"
                >
                  পিছনে
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={filledCount < 6}
                  icon={ShieldCheck}
                  className="text-xs"
                >
                  যাচাই ও আপডেট করুন
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </AdaptiveModalPortal>
  );
};
