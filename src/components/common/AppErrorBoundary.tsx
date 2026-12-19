import React from 'react';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';

interface AppErrorBoundaryProps {
  children: React.ReactNode;
  resetKey?: string | number;
  scope?: 'root' | 'screen';
  onGoHome?: () => void;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Catches unexpected runtime errors across screens/components so the user
 * never gets stuck on a completely blank white screen.
 */
export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  public state: AppErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    const msg =
      error instanceof Error && error.message
        ? error.message
        : 'অপ্রত্যাশিত ত্রুটি ঘটেছে।';
    return {
      hasError: true,
      errorMessage: msg,
    };
  }

  public componentDidCatch(error: unknown, info: React.ErrorInfo): void {
    try {
      console.error('[HasibLearn UI ErrorBoundary]', error, info?.componentStack);
    } catch {}
  }

  public componentDidUpdate(prevProps: AppErrorBoundaryProps): void {
    if (
      this.state.hasError &&
      this.props.resetKey !== undefined &&
      prevProps.resetKey !== this.props.resetKey
    ) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  private handleReload = (): void => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  private handleGoHome = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
    if (this.props.onGoHome) {
      this.props.onGoHome();
    } else if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
  };

  public render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isRoot = this.props.scope === 'root';

    return (
      <div
        className={`w-full flex flex-col items-center justify-center p-6 text-center ${
          isRoot
            ? 'min-h-screen min-h-[100dvh] bg-[#F1F4F8] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100'
            : 'flex-1 min-h-[360px] bg-transparent text-slate-900 dark:text-slate-100'
        }`}
        role="alert"
      >
        <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#131D33] border border-rose-200/80 dark:border-rose-900/50 shadow-lg p-6 space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/70 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7 stroke-[2.2]" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug">
              পেজটি লোড করতে সমস্যা হয়েছে
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              সাময়িক সমস্যার কারণে এই অংশটি দেখানো যায়নি। নিচের বাটনে চাপ দিয়ে আবার চেষ্টা করুন অথবা হোমপেজে ফিরে যান।
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={isRoot ? this.handleReload : this.handleRetry}
              className="w-full sm:flex-1 min-h-[42px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isRoot ? 'অ্যাপ রিলোড করুন' : 'আবার চেষ্টা করুন'}</span>
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              className="w-full sm:flex-1 min-h-[42px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>হোমপেজে যান</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
