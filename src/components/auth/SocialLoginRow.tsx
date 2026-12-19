import React, { useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import {
  authService,
  SocialAuthProvider,
  SocialInitiationResult,
} from '../../services/authService';

interface SocialLoginRowProps {
  className?: string;
  mode?: 'login' | 'signup';
  disabled?: boolean;
  onStart?: (provider: SocialAuthProvider) => void;
  onSuccess?: (result: SocialInitiationResult) => void;
  onError?: (message: string) => void;
}

const BENGALI_CHAR_REGEX = /[\u0980-\u09FF]/;

function normalizeSocialErrorToBangla(rawMessage: unknown, mode: 'login' | 'signup'): string {
  const fallback =
    mode === 'signup'
      ? 'Google, Facebook বা GitHub দিয়ে নিবন্ধন সম্পন্ন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
      : 'Google, Facebook বা GitHub দিয়ে সাইন-ইন সম্পন্ন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';

  const msg = typeof rawMessage === 'string' ? rawMessage.trim() : '';
  if (!msg) return fallback;
  if (BENGALI_CHAR_REGEX.test(msg)) return msg;

  const lower = msg.toLowerCase();
  if (lower.includes('network') || lower.includes('fetch') || lower.includes('internet')) {
    return 'ইন্টারনেট বা সার্ভার সংযোগে সমস্যা হয়েছে। অনুগ্রহ করে আপনার সংযোগ যাচাই করে আবার চেষ্টা করুন।';
  }
  if (lower.includes('popup')) {
    return 'লগইন পপ-আপ উইন্ডো সম্পন্ন করা যায়নি। পপ-আপ অনুমতি দিয়ে আবার চেষ্টা করুন।';
  }
  if (lower.includes('cancel') || lower.includes('closed')) {
    return 'লগইন প্রক্রিয়া সম্পন্ন হওয়ার আগেই বাতিল করা হয়েছে।';
  }
  return fallback;
}

/**
 * Compact Equal-Size 3-Button Social Login Row: Google, Facebook, GitHub.
 * Styled with HasibLearn dark glassmorphism & Porcelain-Mint high-contrast surface.
 */
export const SocialLoginRow: React.FC<SocialLoginRowProps> = ({
  className = '',
  mode = 'login',
  disabled = false,
  onStart,
  onSuccess,
  onError,
}) => {
  const [loadingProvider, setLoadingProvider] = useState<SocialAuthProvider | null>(null);
  const [inlineError, setInlineError] = useState<string | null>(null);

  const handleSocialClick = async (provider: SocialAuthProvider) => {
    if (disabled || loadingProvider) return;
    setInlineError(null);
    setLoadingProvider(provider);
    onStart?.(provider);

    try {
      const result = await authService.loginWithSocialProvider(provider);
      onSuccess?.(result);
    } catch (err: any) {
      const message = normalizeSocialErrorToBangla(err?.message, mode);
      if (onError) {
        onError(message);
      } else {
        setInlineError(message);
      }
    } finally {
      setLoadingProvider(null);
    }
  };

  const isBusy = disabled || loadingProvider !== null;

  const buttonClass =
    'w-full min-w-0 h-9 sm:h-10 px-1.5 sm:px-2.5 rounded-xl bg-[#F8FAFC]/95 dark:bg-[#092026]/85 backdrop-blur-md hover:bg-emerald-50/90 dark:hover:bg-emerald-900/35 hover:-translate-y-0.5 active:scale-[0.98] border border-slate-200/90 dark:border-emerald-400/20 hover:border-emerald-400/70 dark:hover:border-emerald-400/50 shadow-[0_2px_10px_rgba(15,23,42,0.05)] dark:shadow-[0_6px_16px_rgba(0,0,0,0.35)] hover:shadow-[0_6px_14px_rgba(16,185,129,0.16)] transition-all duration-200 flex items-center justify-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-semibold text-slate-800 dark:text-slate-100 group focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/45 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0';

  return (
    <div className={`w-full flex flex-col items-center ${className}`}>
      <div className="grid grid-cols-3 gap-1.5 sm:gap-2 w-full">
        {/* 1. Google */}
        <button
          type="button"
          disabled={isBusy}
          aria-busy={loadingProvider === 'google'}
          onClick={() => handleSocialClick('google')}
          aria-label="Continue with Google"
          title="Continue with Google"
          className={buttonClass}
        >
          {loadingProvider === 'google' ? (
            <>
              <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 animate-spin text-emerald-600 dark:text-emerald-400" />
              <span className="truncate">Google</span>
            </>
          ) : (
            <>
              <svg
                aria-hidden="true"
                className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 group-hover:scale-105 transition-transform duration-200"
                viewBox="0 0 24 24"
              >
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span className="truncate">Google</span>
            </>
          )}
        </button>

        {/* 2. Facebook */}
        <button
          type="button"
          disabled={isBusy}
          aria-busy={loadingProvider === 'facebook'}
          onClick={() => handleSocialClick('facebook')}
          aria-label="Continue with Facebook"
          title="Continue with Facebook"
          className={buttonClass}
        >
          {loadingProvider === 'facebook' ? (
            <>
              <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 animate-spin text-[#1877F2] dark:text-sky-400" />
              <span className="truncate">Facebook</span>
            </>
          ) : (
            <>
              <svg
                aria-hidden="true"
                className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 group-hover:scale-105 transition-transform duration-200"
                viewBox="0 0 24 24"
              >
                <circle cx="12" cy="12" r="12" fill="#1877F2" />
                <path
                  fill="#FFFFFF"
                  d="M16.671 15.469l.532-3.469h-3.328V9.749c0-.949.465-1.874 1.956-1.874h1.513V4.922s-1.374-.235-2.686-.235c-2.741 0-4.533 1.662-4.533 4.669V12H7.078v3.469h3.047v8.385a12.14 12.14 0 003.75 0v-8.385h2.796z"
                />
              </svg>
              <span className="truncate">Facebook</span>
            </>
          )}
        </button>

        {/* 3. GitHub */}
        <button
          type="button"
          disabled={isBusy}
          aria-busy={loadingProvider === 'github'}
          onClick={() => handleSocialClick('github')}
          aria-label="Continue with GitHub"
          title="Continue with GitHub"
          className={buttonClass}
        >
          {loadingProvider === 'github' ? (
            <>
              <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 animate-spin text-slate-700 dark:text-slate-200" />
              <span className="truncate">GitHub</span>
            </>
          ) : (
            <>
              <svg
                aria-hidden="true"
                className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-slate-900 dark:text-slate-100 group-hover:scale-105 transition-transform duration-200"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M12 1.27a11 11 0 00-3.48 21.46c.55.09.73-.24.73-.53v-1.85c-3.03.66-3.67-1.45-3.67-1.45-.5-1.26-1.21-1.6-1.21-1.6-.99-.68.07-.66.07-.66 1.09.08 1.67 1.12 1.67 1.12.97 1.66 2.54 1.18 3.16.9.1-.7.38-1.18.69-1.45-2.42-.27-4.96-1.21-4.96-5.38 0-1.19.42-2.16 1.12-2.92-.11-.28-.49-1.39.11-2.89 0 0 .92-.29 3 1.12a10.4 10.4 0 015.46 0c2.08-1.41 3-1.12 3-1.12.6 1.5.22 2.61.11 2.89.7.76 1.12 1.73 1.12 2.92 0 4.18-2.54 5.1-4.97 5.37.39.34.74 1.01.74 2.04v3.02c0 .29.18.63.74.52A11 11 0 0012 1.27z"
                />
              </svg>
              <span className="truncate">GitHub</span>
            </>
          )}
        </button>
      </div>

      <p className="mt-1.5 text-[10px] sm:text-[10.5px] leading-snug text-center text-slate-500 dark:text-slate-400">
        প্রথমবার Google, Facebook বা GitHub দিয়ে অ্যাকাউন্ট খুললেও ইমেইল OTP যাচাই লাগবে
      </p>

      {inlineError && (
        <div
          role="alert"
          className="mt-2 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-500/35 shadow-sm flex items-start gap-2 text-xs font-medium text-rose-700 dark:text-rose-200 animate-in fade-in slide-in-from-top-1 duration-200 w-full"
        >
          <AlertCircle className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
          <span className="leading-snug">{inlineError}</span>
        </div>
      )}
    </div>
  );
};
