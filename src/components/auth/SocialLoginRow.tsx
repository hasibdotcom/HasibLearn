import React, { useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import {
  authService,
  SocialAuthProvider,
  SocialLoginResult,
} from '../../services/authService';
import { toEnglishAuthMessage } from '../../utils/authValidation';

interface SocialLoginRowProps {
  className?: string;
  mode?: 'login' | 'signup';
  disabled?: boolean;
  onSuccess?: (result: SocialLoginResult) => void;
  onError?: (message: string) => void;
}

/**
 * 5 Social buttons in one compact row (Google, GitHub, Facebook, Twitter/X, Apple)
 * Styled in clean Porcelain-Mint / Deep Teal glass with high contrast and crisp micro-motion.
 */
export const SocialLoginRow: React.FC<SocialLoginRowProps> = ({
  className = '',
  mode = 'login',
  disabled = false,
  onSuccess,
  onError,
}) => {
  const [loadingProvider, setLoadingProvider] = useState<SocialAuthProvider | null>(null);
  const [inlineError, setInlineError] = useState<string | null>(null);

  const handleSocialClick = async (provider: SocialAuthProvider) => {
    if (disabled || loadingProvider) return;
    setInlineError(null);
    setLoadingProvider(provider);

    try {
      const result = await authService.loginWithSocialProvider(provider);
      onSuccess?.(result);
    } catch (err: any) {
      const fallback =
        mode === 'signup'
          ? 'Unable to complete registration with your social account. Please try again.'
          : 'Unable to sign in with your social account. Please try again.';
      const message = toEnglishAuthMessage(err?.message, fallback);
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
    'h-9 sm:h-10 rounded-xl bg-[#F8FAFC] dark:bg-[#092026]/85 hover:bg-emerald-50/90 dark:hover:bg-emerald-900/35 hover:-translate-y-0.5 active:scale-95 border border-slate-200/90 dark:border-emerald-400/20 hover:border-emerald-400/70 dark:hover:border-emerald-400/50 shadow-[0_2px_8px_rgba(15,23,42,0.04)] hover:shadow-[0_6px_16px_rgba(16,185,129,0.16)] transition-all duration-200 flex items-center justify-center group focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed';

  return (
    <div className={`w-full flex flex-col items-center ${className}`}>
      <div className="grid grid-cols-5 gap-2 w-full">
        {/* 1. Google */}
        <button
          type="button"
          disabled={isBusy}
          onClick={() => handleSocialClick('google')}
          aria-label="Continue with Google"
          title="Google"
          className={buttonClass}
        >
          {loadingProvider === 'google' ? (
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600 dark:text-emerald-400" />
          ) : (
            <svg
              className="w-5 h-5 group-hover:scale-110 transition-transform duration-200"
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
          )}
        </button>

        {/* 2. GitHub */}
        <button
          type="button"
          disabled={isBusy}
          onClick={() => handleSocialClick('github')}
          aria-label="Continue with GitHub"
          title="GitHub"
          className={buttonClass}
        >
          {loadingProvider === 'github' ? (
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600 dark:text-emerald-400" />
          ) : (
            <svg
              className="w-5 h-5 fill-slate-900 dark:fill-white group-hover:scale-110 transition-transform duration-200"
              viewBox="0 0 24 24"
            >
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
              />
            </svg>
          )}
        </button>

        {/* 3. Facebook */}
        <button
          type="button"
          disabled={isBusy}
          onClick={() => handleSocialClick('facebook')}
          aria-label="Continue with Facebook"
          title="Facebook"
          className={buttonClass}
        >
          {loadingProvider === 'facebook' ? (
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600 dark:text-emerald-400" />
          ) : (
            <svg
              className="w-5 h-5 fill-[#1877F2] group-hover:scale-110 transition-transform duration-200"
              viewBox="0 0 24 24"
            >
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
          )}
        </button>

        {/* 4. Twitter / X */}
        <button
          type="button"
          disabled={isBusy}
          onClick={() => handleSocialClick('twitter')}
          aria-label="Continue with Twitter"
          title="Twitter (X)"
          className={buttonClass}
        >
          {loadingProvider === 'twitter' ? (
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600 dark:text-emerald-400" />
          ) : (
            <svg
              className="w-[18px] h-[18px] fill-[#1DA1F2] dark:fill-sky-400 group-hover:scale-110 transition-transform duration-200"
              viewBox="0 0 24 24"
            >
              <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" />
            </svg>
          )}
        </button>

        {/* 5. Apple */}
        <button
          type="button"
          disabled={isBusy}
          onClick={() => handleSocialClick('apple')}
          aria-label="Continue with Apple"
          title="Apple"
          className={buttonClass}
        >
          {loadingProvider === 'apple' ? (
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600 dark:text-emerald-400" />
          ) : (
            <svg
              className="w-5 h-5 fill-slate-900 dark:fill-white group-hover:scale-110 transition-transform duration-200"
              viewBox="0 0 24 24"
            >
              <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.62-.75 1.04-1.8 1.01-2.87-.96.04-2.13.64-2.79 1.43-.58.68-1.1 1.76-1.04 2.81 1.07.08 2.2-.62 2.82-1.37z" />
            </svg>
          )}
        </button>
      </div>

      {inlineError && (
        <div
          role="alert"
          className="mt-2.5 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-500/35 shadow-sm flex items-start gap-2 text-xs font-medium text-rose-700 dark:text-rose-200 animate-in fade-in slide-in-from-top-1 duration-200 w-full"
        >
          <AlertCircle className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
          <span>{inlineError}</span>
        </div>
      )}
    </div>
  );
};
