import React, { useState } from 'react';
import { Mail, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import { UserProfile } from '../../types';
import { authService } from '../../services/authService';
import { otpHeadsUpService } from '../../services/otpHeadsUpService';
import { normalizeEmail, isValidEmail } from '../../utils/authValidation';
import { GlassyOtpCard } from './GlassyOtpCard';

interface SocialEmailOtpFallbackProps {
  user: UserProfile;
  onVerified: (updatedUser: UserProfile) => void;
  onSkip: () => void;
}

/**
 * Fallback email verification step shown ONLY when Facebook (or another OAuth provider)
 * completes authentication without providing an email address.
 */
export const SocialEmailOtpFallback: React.FC<SocialEmailOtpFallbackProps> = ({
  user,
  onVerified,
  onSkip,
}) => {
  const [subStep, setSubStep] = useState<'email' | 'otp'>('email');
  const [emailInput, setEmailInput] = useState('');
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setErrorMsg('');
    setStatusMsg('');

    const cleanEmail = normalizeEmail(emailInput);
    if (!cleanEmail || !isValidEmail(cleanEmail)) {
      setErrorMsg('অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।');
      return;
    }

    await otpHeadsUpService.requestNotificationPermissionSafely();

    setIsLoading(true);
    try {
      const res = await authService.requestSocialEmailOtp(cleanEmail);
      setSubmittedEmail(cleanEmail);
      setStatusMsg(res.message);
      setSubStep('otp');
    } catch (err: any) {
      setErrorMsg(err?.message || 'ইমেইল ভেরিফিকেশন ওটিপি পাঠানো যায়নি।');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (code: string) => {
    if (isLoading) return;
    setErrorMsg('');
    setStatusMsg('');
    setIsLoading(true);
    try {
      const updatedUser = await authService.verifySocialEmailOtp(submittedEmail, code);
      otpHeadsUpService.dismissAll();
      onVerified(updatedUser);
    } catch (err: any) {
      setErrorMsg(err?.message || 'ভুল ওটিপি কোড প্রদান করেছেন।');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!submittedEmail || isLoading) return;
    setErrorMsg('');
    setStatusMsg('');
    await otpHeadsUpService.requestNotificationPermissionSafely();
    setIsLoading(true);
    try {
      const res = await authService.requestSocialEmailOtp(submittedEmail);
      setStatusMsg(res.message);
    } catch (err: any) {
      setErrorMsg(err?.message || 'পুনরায় ওটিপি পাঠানো যায়নি।');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  if (subStep === 'otp') {
    return (
      <div className="hl-auth-step-enter">
        <GlassyOtpCard
          embedded={true}
          draftKey={`otp_social_email_${(user.uid || user.id || 'default').toLowerCase()}`}
          identifier={submittedEmail}
          title="Verify Email Address"
          subtitle="Enter the 6-digit verification code sent to:"
          onVerify={handleVerifyOtp}
          onResend={handleResendOtp}
          onBack={() => {
            setSubStep('email');
            setErrorMsg('');
            setStatusMsg('');
          }}
          isLoading={isLoading}
          errorMessage={errorMsg}
          successMessage={statusMsg}
        />
      </div>
    );
  }

  return (
    <div className="hl-auth-step-enter">
      <div className="mb-3">
        <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
          Verify Your Email<span className="hl-color-flow-text">.</span>
        </h2>
        <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
          Welcome, <span className="font-semibold text-slate-700 dark:text-slate-200">{user.name || 'Student'}</span>!
          Facebook did not provide an email address. Verify your email via 6-digit OTP to link it securely to your profile.
        </p>
      </div>

      {errorMsg && (
        <div className="mb-2.5 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/35 text-rose-700 dark:text-rose-200 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
          <span className="leading-snug break-words">{errorMsg}</span>
        </div>
      )}

      {statusMsg && !errorMsg && (
        <div className="mb-2.5 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/35 text-emerald-700 dark:text-emerald-200 text-xs flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <span className="leading-snug break-words">{statusMsg}</span>
        </div>
      )}

      <form onSubmit={handleSendOtp} className="space-y-3">
        <div>
          <label className="block text-[11.5px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Email Address
          </label>
          <div className="relative flex items-center">
            <Mail className="w-4 h-4 text-emerald-600 dark:text-emerald-400 absolute left-3 pointer-events-none" />
            <input
              type="email"
              required
              autoFocus
              value={emailInput}
              onChange={(e) => {
                setEmailInput(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="student@example.com"
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-white dark:bg-[#05141A] border border-slate-200 dark:border-emerald-400/25 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 outline-none transition-all"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full h-10 rounded-xl bg-gradient-to-r from-[#0A5363] via-[#0F766E] to-[#10B981] hover:brightness-105 text-white font-bold text-xs sm:text-sm shadow-[0_10px_22px_-8px_rgba(16,185,129,0.55)] flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
        >
          <span>{isLoading ? 'Sending OTP...' : 'Send Verification OTP'}</span>
          {!isLoading && <ArrowRight className="w-4 h-4" />}
        </button>
      </form>

      <div className="mt-3 text-center">
        <button
          type="button"
          onClick={onSkip}
          disabled={isLoading}
          className="text-[11.5px] font-semibold text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 underline underline-offset-2 transition-colors cursor-pointer"
        >
          Skip for now &amp; continue
        </button>
      </div>
    </div>
  );
};
