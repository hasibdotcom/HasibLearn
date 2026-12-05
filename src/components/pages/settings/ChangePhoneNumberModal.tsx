import React, { useState, useEffect } from 'react';
import {
  Phone,
  ShieldCheck,
  X,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Lock,
  ClipboardPaste,
  Copy,
  Check,
} from 'lucide-react';
import { Button } from '../../common/Button';
import { authService } from '../../../services/authService';
import { extractOtpDigits, normalizeLocalizedDigits } from '../../../utils/otpParser';
import { EditableElement } from '../../cms/EditableElement';
import { AdaptiveModalPortal } from '../../common/AdaptiveModalPortal';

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
  const [step, setStep] = useState<'input_phone' | 'verify_otp'>('input_phone');
  const [newPhone, setNewPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [justPasted, setJustPasted] = useState(false);
  const [pasteAnimKey, setPasteAnimKey] = useState(0);
  const [justCopied, setJustCopied] = useState(false);
  const [isOtpVerified, setIsOtpVerified] = useState(false);
  const pasteTimerRef = React.useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (pasteTimerRef.current) {
        window.clearTimeout(pasteTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      if (pasteTimerRef.current) {
        window.clearTimeout(pasteTimerRef.current);
      }
      setStep('input_phone');
      setNewPhone('');
      setOtpCode('');
      setError(null);
      setSuccess(null);
      setResendTimer(60);
      setCanResend(false);
      setIsOtpVerified(false);
      setJustPasted(false);
      setJustCopied(false);
    }
  }, [isOpen]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (step === 'verify_otp' && resendTimer > 0) {
      timer = setTimeout(() => setResendTimer((prev) => prev - 1), 1000);
    } else if (step === 'verify_otp' && resendTimer === 0) {
      setCanResend(true);
    }
    return () => clearTimeout(timer);
  }, [step, resendTimer]);

  if (!isOpen) return null;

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
      setSuccess(res.message || 'মোবাইলে ৬ সংখ্যার ওটিপি কোড পাঠানো হয়েছে');
      setStep('verify_otp');
      setResendTimer(60);
      setCanResend(false);
    } catch (err: any) {
      setError(err?.message || 'ওটিপি পাঠাতে সমস্যা হয়েছে। পুনরায় চেষ্টা করুন।');
    } finally {
      setIsLoading(false);
    }
  };

  const triggerPasteSuccess = (cleaned: string) => {
    setOtpCode(cleaned);
    setError(null);
    if (pasteTimerRef.current) {
      window.clearTimeout(pasteTimerRef.current);
    }
    setJustPasted(true);
    setPasteAnimKey((prev) => prev + 1);
    pasteTimerRef.current = window.setTimeout(() => setJustPasted(false), 3000);
  };

  const handleOtpInputPaste = (e: React.ClipboardEvent<HTMLElement>) => {
    if (isLoading || isOtpVerified) return;
    const rawText = e.clipboardData.getData('text');
    if (!rawText) return;
    const cleaned = extractOtpDigits(rawText, 6);
    if (cleaned) {
      e.preventDefault();
      e.stopPropagation();
      triggerPasteSuccess(cleaned);
    }
  };

  const handlePasteOtp = async () => {
    setError(null);
    try {
      if (!navigator.clipboard?.readText) {
        setError('ইনপুট বক্সে চেপে ধরে Paste করুন।');
        return;
      }
      const clipText = await navigator.clipboard.readText();
      const cleaned = extractOtpDigits(clipText, 6);
      if (!cleaned) {
        setError('ক্লিপবোর্ডে ৬ সংখ্যার কোনো ওটিপি কোড পাওয়া যায়নি।');
        return;
      }
      triggerPasteSuccess(cleaned);
    } catch {
      setError('ক্লিপবোর্ড অনুমতি প্রয়োজন — ইনপুট বক্সে চেপে ধরে Paste করুন।');
    }
  };

  const handleCopyOtp = async () => {
    if (!otpCode) return;
    try {
      await navigator.clipboard.writeText(otpCode);
      setJustCopied(true);
      setTimeout(() => setJustCopied(false), 1600);
    } catch {
      setError('কোড কপি করা যায়নি।');
    }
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

    const clean = newPhone.replace(/[\s-]/g, '');
    try {
      setIsLoading(true);
      const res = await authService.verifyPhoneChangeOtp(clean, cleanCode);
      setIsOtpVerified(true);
      setSuccess(res.message || 'মোবাইল নম্বর সফলভাবে পরিবর্তন ও ভেরিফাই হয়েছে!');

      if (onPhoneUpdated) {
        onPhoneUpdated(res.cleanPhone || clean);
      }

      setTimeout(() => {
        onClose();
      }, 1300);
    } catch (err: any) {
      setError(err?.message || 'ভুল ওটিপি কোড। অনুগ্রহ করে সঠিক কোড দিন।');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AdaptiveModalPortal isOpen={isOpen} onClose={onClose} baseZIndex={110} bottomSheetOnMobile backdropClassName="bg-slate-900/60 backdrop-blur-xs">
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
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-xs flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
          {/* Current verified phone pill */}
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
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-[#182238] border border-slate-200 dark:border-[#27354F] rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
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
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    ৬ সংখ্যার ওটিপি কোড লিখুন <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setStep('input_phone')}
                    className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    নম্বর পরিবর্তন
                  </button>
                </div>
                <div
                  onPaste={handleOtpInputPaste}
                  className={`relative overflow-hidden rounded-xl transition-all duration-300 ${
                    justPasted ? 'ring-2 ring-emerald-400/40 shadow-[0_0_24px_-4px_rgba(16,185,129,0.4)]' : ''
                  }`}
                >
                  {isLoading && !isOtpVerified && (
                    <div
                      aria-hidden="true"
                      className="hl-otp-scan-beam pointer-events-none absolute inset-y-0 left-0 w-1/3 z-20"
                      style={{
                        background:
                          'linear-gradient(90deg, transparent 0%, rgba(16, 185, 129, 0.22) 50%, transparent 100%)',
                      }}
                    />
                  )}
                  {justPasted && !isOtpVerified && (
                    <div
                      key={`cp-sweep-${pasteAnimKey}`}
                      aria-hidden="true"
                      className="hl-otp-3s-sweep pointer-events-none absolute inset-y-0 left-0 w-2/5 z-20"
                      style={{
                        background:
                          'linear-gradient(90deg, transparent 0%, rgba(16, 185, 129, 0.28) 45%, rgba(45, 212, 191, 0.36) 55%, transparent 100%)',
                      }}
                    />
                  )}
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    {isOtpVerified ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 animate-pop-check" />
                    ) : (
                      <KeyRound className={`w-4 h-4 ${justPasted ? 'text-emerald-500' : ''}`} />
                    )}
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    disabled={isLoading || isOtpVerified}
                    value={otpCode}
                    onPaste={handleOtpInputPaste}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const digits = extractOtpDigits(raw, 6) || normalizeLocalizedDigits(raw).replace(/\D/g, '').slice(0, 6);
                      if (digits.length >= 4 && digits.length - otpCode.length > 1) {
                        triggerPasteSuccess(digits);
                      } else {
                        setOtpCode(digits);
                      }
                    }}
                    placeholder="______"
                    autoComplete="one-time-code"
                    className={`w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-[#182238] border rounded-xl text-center text-base tracking-[0.35em] font-mono font-bold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 transition-colors ${
                      justPasted ? 'hl-otp-paste-pop border-emerald-500' : ''
                    } ${
                      isOtpVerified
                        ? 'border-emerald-500 focus:ring-emerald-500/25 focus:border-emerald-500 text-emerald-600 dark:text-emerald-400'
                        : 'border-slate-200 dark:border-[#27354F] focus:ring-blue-500/20 focus:border-blue-500'
                    }`}
                  />
                  {justPasted && !isOtpVerified && (
                    <div
                      key={`cp-prog-${pasteAnimKey}`}
                      className="h-1 w-full bg-emerald-100 dark:bg-emerald-950/60 overflow-hidden"
                    >
                      <div className="hl-otp-3s-progress h-full w-full bg-gradient-to-r from-[#0A5363] via-[#10B981] to-[#2DD4BF]" />
                    </div>
                  )}
                </div>

                {/* One-Tap Paste & Copy Controls */}
                <div className="flex items-center justify-between gap-2 mt-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handlePasteOtp}
                      disabled={isLoading || isOtpVerified}
                      className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <ClipboardPaste className="w-3.5 h-3.5 shrink-0" />
                      <span>{justPasted ? 'পেস্ট হয়েছে ✓' : 'কোড পেস্ট করুন'}</span>
                    </button>

                    {otpCode.length > 0 && (
                      <button
                        type="button"
                        onClick={handleCopyOtp}
                        disabled={isLoading}
                        className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#182238] border border-slate-200 dark:border-[#27354F] text-slate-700 dark:text-slate-200 text-[11px] font-semibold hover:border-emerald-400 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {justCopied ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-500 shrink-0" />
                            <span>কপি হয়েছে</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 shrink-0" />
                            <span>কপি</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  <span className="text-[11px] font-mono font-semibold text-slate-400 tabular-nums">
                    {otpCode.length}/6
                  </span>
                </div>
                <div className="flex items-center justify-between mt-2 text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400">
                    প্রেরিত নম্বর: <span className="font-mono font-bold text-slate-700 dark:text-slate-300">{newPhone}</span>
                  </span>
                  {canResend ? (
                    <button
                      type="button"
                      onClick={() => handleSendOtp()}
                      className="text-blue-600 dark:text-blue-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>পুনরায় পাঠান</span>
                    </button>
                  ) : (
                    <span className="text-slate-400">
                      পুনরায় পাঠানো যাবে ({resendTimer}s)
                    </span>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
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
                  isLoading={isLoading}
                  disabled={otpCode.length < 6}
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
