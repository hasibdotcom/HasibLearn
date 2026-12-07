import React from 'react';
import { ChevronRight } from 'lucide-react';
import { ScreenType } from '../../types';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { HasibLearnLogo } from '../common/HasibLearnLogo';

interface SplashScreenProps {
  onNavigate: (screen: ScreenType) => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onNavigate }) => {
  useEditablePage(
    {
      pageKey: 'splash',
      pageTitleBn: 'Hasib Learn হোম পেজ',
      pageType: 'onboarding',
    },
    {
      pageTitleBn: 'Hasib Learn হোম পেজ',
      pageType: 'onboarding',
    }
  );

  return (
    <div className="min-h-[100dvh] w-full flex flex-col justify-between bg-[#030711] text-white relative overflow-x-clip">
      {/* Ambient Deep Obsidian & Emerald-Teal Silk Backdrop */}
      <div
        aria-hidden="true"
        className="hl-landing-aurora pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 76% 58% at 50% 38%, rgba(16, 185, 129, 0.20) 0%, rgba(10, 83, 99, 0.13) 46%, transparent 76%)',
        }}
      />

      {/* Subtle Secondary Diagonal Silk Glow for Laptop & Desktop Depth */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="hl-intro-silk-1 absolute -top-20 right-[12%] w-[520px] h-[360px] rounded-full blur-[110px]"
          style={{
            background: 'radial-gradient(circle, rgba(20, 184, 166, 0.16) 0%, transparent 72%)',
          }}
        />
        <div
          className="hl-intro-silk-2 absolute -bottom-24 left-[12%] w-[520px] h-[360px] rounded-full blur-[110px]"
          style={{
            background: 'radial-gradient(circle, rgba(16, 185, 129, 0.14) 0%, transparent 72%)',
          }}
        />
      </div>

      {/* Top Navigation Bar (Brand Left — সাইন ইন & সাইন আপ Right) */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-10 pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+1rem)] pb-4 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('splash')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded-xl"
        >
          <HasibLearnLogo variant="horizontal" size="sm" textColor="light" animated />
        </button>

        {/* Sign In & Sign Up Actions */}
        <nav className="flex items-center gap-3 sm:gap-4 shrink-0 font-hind">
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="px-3.5 py-2 text-sm font-semibold text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            সাইন ইন
          </button>

          <button
            type="button"
            onClick={() => onNavigate('signup')}
            className="relative overflow-hidden px-4 sm:px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#10B981] to-[#22C58B] hover:brightness-110 active:scale-[0.98] text-[#031A14] text-sm font-bold shadow-[0_0_24px_rgba(16,185,129,0.38)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent skew-x-[-20deg] animate-shimmer"
            />
            <span className="relative z-10">সাইন আপ</span>
          </button>
        </nav>
      </header>

      {/* Center Hero Focal Stage */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 sm:px-8 py-8 sm:py-12 text-center max-w-4xl mx-auto w-full font-hind">
        {/* Clean Focal Brain-Leaf Emblem with Calm Aura */}
        <div className="hl-hero-stagger-1 relative flex items-center justify-center mb-6">
          <HasibLearnLogo variant="icon" size="lg" animated glow />
        </div>

        <EditableElement
          elementKey="splash_header_badge"
          titleBn="হিরো কিকার"
          type="text"
          initialData={{ titleBn: 'বাংলাদেশের শিক্ষার্থীদের পূর্ণাঙ্গ ডিজিটাল একাডেমি' }}
        >
          <p className="hl-hero-stagger-1 text-xs sm:text-[13px] font-medium text-[#34D399] tracking-wide mb-5 px-4 py-1.5 rounded-full border border-emerald-400/25 bg-[#062026]/80">
            বাংলাদেশের শিক্ষার্থীদের পূর্ণাঙ্গ ডিজিটাল একাডেমি
          </p>
        </EditableElement>

        <EditableElement
          elementKey="splash_brand_title"
          titleBn="হিরো শিরোনাম ও বিবরণ"
          type="text"
          initialData={{
            titleBn: 'নিয়মিত অনুশীলনে স্বপ্নের সেরা প্রস্তুতি।',
            subtitleBn:
              'এসএসসি, এইচএসসি, বিশ্ববিদ্যালয় ভর্তি ও বিসিএস—সকল পরীক্ষার জন্য অধ্যায়ভিত্তিক হ্যান্ডনোট, প্রশ্নব্যাংক, লাইভ মডেল টেস্ট এবং স্টাডি গাইড এখন এক প্ল্যাটফর্মে।',
          }}
        >
          <div className="flex flex-col items-center">
            <h1
              className="hl-hero-stagger-2 font-hind font-bold tracking-tight leading-[1.16] text-white max-w-3xl"
              style={{
                fontSize: 'clamp(2.25rem, 5.1vw, 4.1rem)',
                textWrap: 'balance',
              }}
            >
              নিয়মিত অনুশীলনে
              <br />
              <span className="text-[#22C58B]">স্বপ্নের সেরা প্রস্তুতি।</span>
            </h1>

            <p className="hl-hero-stagger-3 mt-6 text-sm sm:text-base text-slate-300/90 max-w-2xl leading-relaxed">
              এসএসসি, এইচএসসি, বিশ্ববিদ্যালয় ভর্তি ও বিসিএস—সকল পরীক্ষার জন্য অধ্যায়ভিত্তিক হ্যান্ডনোট,
              অধ্যায়ভিত্তিক প্রশ্নব্যাংক, লাইভ মডেল টেস্ট এবং স্টাডি গাইড এখন এক প্ল্যাটফর্মে।
            </p>
          </div>
        </EditableElement>

        {/* Primary & Secondary Hero CTAs */}
        <div className="hl-hero-stagger-4 mt-9 flex flex-wrap items-center justify-center gap-3.5 sm:gap-4">
          <EditableElement
            elementKey="splash_signup_btn"
            titleBn="প্রাইমারি সাইন আপ বাটন"
            type="ui_config"
            initialData={{ titleBn: 'বিনামূল্যে একাউন্ট খুলুন' }}
          >
            <button
              type="button"
              onClick={() => onNavigate('signup')}
              className="relative overflow-hidden min-h-[48px] px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#10B981] to-[#22C58B] hover:brightness-110 active:scale-[0.98] text-[#031A14] font-bold text-sm sm:text-[15px] shadow-[0_0_28px_rgba(16,185,129,0.45)] transition-all duration-200 inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent skew-x-[-20deg] animate-shimmer"
              />
              <span className="relative z-10">বিনামূল্যে একাউন্ট খুলুন</span>
              <ChevronRight className="relative z-10 w-4 h-4 stroke-[2.5]" />
            </button>
          </EditableElement>

          <EditableElement
            elementKey="splash_login_btn"
            titleBn="সাইন ইন বাটন"
            type="ui_config"
            initialData={{ titleBn: 'সাইন ইন' }}
          >
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="min-h-[48px] px-7 py-3.5 rounded-xl bg-[#07191E]/90 hover:bg-[#0D2830] border border-white/15 hover:border-emerald-400/40 text-white font-semibold text-sm sm:text-[15px] transition-all duration-200 inline-flex items-center justify-center whitespace-nowrap cursor-pointer"
            >
              সাইন ইন
            </button>
          </EditableElement>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-10 pt-4 pb-[calc(var(--hl-safe-bottom,env(safe-area-inset-bottom,0px))+1.1rem)] border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400 font-hind">
        <span>© {new Date().getFullYear()} Hasib Learn · শিক্ষা ও পরীক্ষার ডিজিটাল একাডেমি</span>
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="hover:text-white transition-colors cursor-pointer"
          >
            সাইন ইন
          </button>
          <button
            type="button"
            onClick={() => onNavigate('signup')}
            className="text-emerald-300 hover:text-emerald-200 font-semibold transition-colors cursor-pointer"
          >
            সাইন আপ
          </button>
        </div>
      </footer>
    </div>
  );
};
