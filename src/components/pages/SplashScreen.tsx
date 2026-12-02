import React from 'react';
import { ChevronRight } from 'lucide-react';
import { ScreenType } from '../../types';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';

interface SplashScreenProps {
  onNavigate: (screen: ScreenType) => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onNavigate }) => {
  useEditablePage(
    {
      pageKey: 'splash',
      pageTitleBn: 'HasibLearn হোম পেজ',
      pageType: 'onboarding',
    },
    {
      pageTitleBn: 'HasibLearn হোম পেজ',
      pageType: 'onboarding',
    }
  );

  return (
    <div className="min-h-[100dvh] w-full flex flex-col justify-between bg-[#030711] text-white relative overflow-x-clip">
      {/* Ambient Deep Obsidian & Electric Cyan Radial Backdrop */}
      <div
        aria-hidden="true"
        className="hl-landing-aurora pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 54% at 50% 42%, rgba(6, 182, 212, 0.16) 0%, rgba(14, 116, 144, 0.06) 46%, transparent 74%)',
        }}
      />

      {/* Subtle Ambient Horizon Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.14]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(34, 211, 238, 0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(34, 211, 238, 0.12) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          maskImage: 'radial-gradient(ellipse 75% 58% at 50% 44%, #000 12%, transparent 78%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 75% 58% at 50% 44%, #000 12%, transparent 78%)',
        }}
      />

      {/* Top Navigation Bar (Brand Left — সাইন ইন & সাইন আপ Right) */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-10 pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+1rem)] pb-4 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('splash')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-xl"
        >
          <div className="w-9 h-9 rounded-xl overflow-hidden shadow-[0_6px_20px_rgba(6,182,212,0.32)] border border-white/15 flex items-center justify-center shrink-0 bg-[#071526] group-hover:scale-105 transition-transform duration-200">
            <img
              src="/assets/branding/hasiblearn-logo-icon.png"
              alt="HasibLearn"
              width={36}
              height={36}
              className="w-full h-full object-contain rounded-xl"
            />
          </div>
          <span className="text-lg sm:text-xl font-bold tracking-tight text-white font-english">
            Hasib<span className="text-[#22D3EE]">Learn</span>
          </span>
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
            className="px-4 sm:px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#22D3EE] hover:brightness-110 active:scale-[0.98] text-[#03131F] text-sm font-bold shadow-[0_0_24px_rgba(34,211,238,0.38)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            সাইন আপ
          </button>
        </nav>
      </header>

      {/* Center Hero Focal Stage */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 sm:px-8 py-10 sm:py-14 text-center max-w-4xl mx-auto w-full font-hind">
        <EditableElement
          elementKey="splash_header_badge"
          titleBn="হিরো কিকার"
          type="text"
          initialData={{ titleBn: 'বাংলাদেশের শিক্ষার্থীদের পূর্ণাঙ্গ ডিজিটাল একাডেমি' }}
        >
          <p className="hl-hero-stagger-1 text-xs sm:text-[13px] font-medium text-[#38BDF8] tracking-wide mb-6 px-4 py-1.5 rounded-full border border-cyan-400/25 bg-[#071628]/80">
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
              <span className="text-[#22D3EE]">স্বপ্নের সেরা প্রস্তুতি।</span>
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
              className="min-h-[48px] px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#22D3EE] hover:brightness-110 active:scale-[0.98] text-[#03131F] font-bold text-sm sm:text-[15px] shadow-[0_0_28px_rgba(34,211,238,0.4)] transition-all duration-200 inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <span>বিনামূল্যে একাউন্ট খুলুন</span>
              <ChevronRight className="w-4 h-4 stroke-[2.5]" />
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
              className="min-h-[48px] px-7 py-3.5 rounded-xl bg-[#0A1324]/90 hover:bg-[#111D35] border border-white/15 hover:border-cyan-400/40 text-white font-semibold text-sm sm:text-[15px] transition-all duration-200 inline-flex items-center justify-center whitespace-nowrap cursor-pointer"
            >
              সাইন ইন
            </button>
          </EditableElement>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-10 pt-4 pb-[calc(var(--hl-safe-bottom,env(safe-area-inset-bottom,0px))+1.1rem)] border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400 font-hind">
        <span>© {new Date().getFullYear()} HasibLearn · শিক্ষা ও পরীক্ষার ডিজিটাল একাডেমি</span>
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
            className="text-cyan-300 hover:text-cyan-200 font-semibold transition-colors cursor-pointer"
          >
            সাইন আপ
          </button>
        </div>
      </footer>
    </div>
  );
};
