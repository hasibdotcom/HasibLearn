import React, { useState, useEffect } from 'react';
import { Mail, ArrowRight, ArrowLeft, AlertCircle, CheckCircle2, Lock } from 'lucide-react';
import {
  authService,
  PendingSocialChallenge,
  SocialAuthProvider,
  SocialLoginResult,
} from '../../services/authService';
import { normalizeEmail, isValidEmail } from '../../utils/authValidation';
import { GlassyOtpCard } from './GlassyOtpCard';

interface SocialEmailOtpFallbackProps {
  challenge: PendingSocialChallenge;
  onVerified: (result: SocialLoginResult) => void;
  onCancel: () => void;
}

function getSocialProviderName(provider: SocialAuthProvider): string {
  if (provider === 'facebook') return 'Facebook';
  if (provider === 'github') return 'GitHub';
  return 'Google';
}

/**
 * Mandatory Bengali Email OTP verification gate for Google, Facebook, and GitHub sign-in/sign-up.
 * - If the provider returned no email (e.g. Facebook/GitHub with private email), prompts inline in Bengali.
 * - Otherwise transitions directly to the 6-digit OTP verification step showing the target email.
 */
export const SocialEmailOtpFallback: React.FC<SocialEmailOtpFallbackProps> = ({
  challenge,
  onVerified,
  onCancel,
}) => {
  const [subStep, setSubStep] = useState<'email' | 'otp'>(
    challenge.otpSent && challenge.email ? 'otp' : 'email'
  );
  const [emailInput, setEmailInput] = useState(challenge.email || '');
  const [submittedEmail, setSubmittedEmail] = useState(challenge.email || '');
  const [challengeToken, setChallengeToken] = useState(challenge.challengeToken || '');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState(challenge.otpStatusMessage || '');

  useEffect(() => {
    setSubStep(challenge.otpSent && challenge.email ? 'otp' : 'email');
    setEmailInput(challenge.email || '');
    setSubmittedEmail(challenge.email || '');
    setChallengeToken(challenge.challengeToken || '');
    setStatusMsg(challenge.otpStatusMessage || '');
    setErrorMsg('');
  }, [challenge]);

  const providerLabel = getSocialProviderName(challenge.provider);
  const isProviderEmailLocked = Boolean(
    challenge.email &&
      (challenge.emailSource ? challenge.emailSource === 'provider' : true)
  );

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

    setIsLoading(true);
    try {
      const res = await authService.requestSocialOtp(cleanEmail, {
        ...challenge,
        email: cleanEmail,
        challengeToken,
      });
      setSubmittedEmail(res.email);
      setChallengeToken(res.challengeToken);
      setStatusMsg(res.message);
      setSubStep('otp');
    } catch (err: any) {
      setErrorMsg(err?.message || 'ইমেইল ভেরিফিকেশন ওটিপি পাঠানো যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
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
      const result = await authService.verifySocialOtp(submittedEmail, code, challengeToken);
      onVerified(result);
    } catch (err: any) {
      setErrorMsg(err?.message || 'ভুল ওটিপি কোড প্রদান করেছেন। অনুগ্রহ করে আবার চেষ্টা করুন।');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!submittedEmail || isLoading) return;
    setErrorMsg('');
    setStatusMsg('');
    setIsLoading(true);
    try {
      const res = await authService.requestSocialOtp(submittedEmail, {
        ...challenge,
        email: submittedEmail,
        challengeToken,
      });
      setChallengeToken(res.challengeToken);
      setStatusMsg(res.message);
    } catch (err: any) {
      setErrorMsg(err?.message || 'পুনরায় ওটিপি পাঠানো যায়নি। অনুগ্রহ করে একটু পর চেষ্টা করুন।');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  if (subStep === 'otp') {
    return (
      <div className="hl-auth-step-enter">
        {isProviderEmailLocked && (
          <div className="mb-2.5 px-3 py-2 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/45 border border-emerald-200/80 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-[11px] font-medium flex items-center gap-2 leading-snug">
            <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>
              {providerLabel} অ্যাকাউন্টের মূল ইমেইল যাচাই বাধ্যতামূলক (ইমেইল পরিবর্তনযোগ্য নয়)
            </span>
          </div>
        )}
        <GlassyOtpCard
          embedded={true}
          language="bn"
          showFullIdentifier={true}
          draftKey={`otp_social_${challenge.provider}_${(submittedEmail || 'default').toLowerCase()}`}
          identifier={submittedEmail}
          title="ইমেইল ওটিপি যাচাইকরণ"
          subtitle={`${providerLabel} দিয়ে অ্যাকাউন্ট যাচাই করতে নিচের ইমেইলে পাঠানো ৬ সংখ্যার ওটিপি কোডটি লিখুন:`}
          backLabel={
            !isProviderEmailLocked
              ? 'ইমেইল ঠিকানা পরিবর্তন করুন'
              : 'অন্য মাধ্যমে লগইন করুন / ফিরে যান'
          }
          onVerify={handleVerifyOtp}
          onResend={handleResendOtp}
          onBack={() => {
            if (!isProviderEmailLocked) {
              setSubStep('email');
              setErrorMsg('');
              setStatusMsg('');
            } else {
              onCancel();
            }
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
          ইমেইল যাচাইকরণ<span className="hl-color-flow-text">.</span>
        </h2>
        <p className="text-[11.5px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
          স্বাগতম, <span className="font-semibold text-slate-800 dark:text-white">{challenge.name || 'শিক্ষার্থী'}</span>!{' '}
          {providerLabel} থেকে আপনার ইমেইল ঠিকানা স্বয়ংক্রিয়ভাবে পাওয়া যায়নি। আপনার {providerLabel} অ্যাকাউন্টটি যে ইমেইল দিয়ে খোলা, ঠিক সেই ইমেইল ঠিকানাটি লিখুন—৬ সংখ্যার ওটিপি যাচাই শেষে অ্যাকাউন্টটি সংযুক্ত হয়ে যাবে।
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
            আপনার ইমেইল ঠিকানা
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
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-white dark:bg-[#05141A] border border-slate-200 dark:border-emerald-400/25 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 outline-none transition-all"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full h-10 rounded-xl bg-gradient-to-r from-[#0A5363] via-[#0F766E] to-[#10B981] hover:brightness-105 text-white font-bold text-xs sm:text-sm shadow-[0_10px_22px_-8px_rgba(16,185,129,0.55)] flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
        >
          <span>{isLoading ? 'ওটিপি পাঠানো হচ্ছে...' : 'ওটিপি কোড পাঠান'}</span>
          {!isLoading && <ArrowRight className="w-4 h-4" />}
        </button>
      </form>

      <div className="mt-3 text-center">
        <button
          type="button"
          onClick={onCancel}
          disabled={isLoading}
          className="text-[11.5px] font-semibold text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 inline-flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
        >
          <ArrowLeft className="w-3 h-3 shrink-0" />
          <span>অন্য মাধ্যমে লগইন করুন / ফিরে যান</span>
        </button>
      </div>
    </div>
  );
};
