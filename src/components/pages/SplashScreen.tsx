import React from 'react';
import { BookOpen, Sparkles, Award, ArrowRight, ShieldCheck } from 'lucide-react';
import { Button } from '../common/Button';
import { ScreenType } from '../../types';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';

interface SplashScreenProps {
  onNavigate: (screen: ScreenType) => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onNavigate }) => {
  const { isEditModeActive } = useEditablePage(
    {
      pageKey: 'splash',
      pageTitleBn: 'ওয়েলকাম ও স্প্ল্যাশ স্ক্রিন',
      pageType: 'onboarding',
    },
    {
      pageTitleBn: 'ওয়েলকাম ও স্প্ল্যাশ স্ক্রিন',
      pageType: 'onboarding',
    }
  );
  return (
    <div className="flex-1 flex flex-col justify-between p-6 bg-gradient-to-b from-[#F2F6FF] via-[#F8FAFF] to-[#E6F0FF] dark:from-[#050B1D] dark:via-[#081330] dark:to-[#040917] text-slate-900 dark:text-white min-h-[100dvh] lg:min-h-full relative overflow-hidden">
      {/* Decorative background glow circles */}
      <div className="absolute top-10 -right-20 w-72 h-72 bg-sky-300/30 dark:bg-sky-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-20 -left-20 w-80 h-80 bg-blue-400/20 dark:bg-blue-500/15 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header */}
      <div className="pt-8 flex items-center justify-between z-10">
        <EditableElement
          elementKey="splash_header_badge"
          titleBn="টপ হেডার ব্যাজ"
          type="text"
          initialData={{ titleBn: 'স্মার্ট বাংলাদেশ এডুকেশন ২০২৬', icon: 'Sparkles' }}
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-sky-300">
            <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
            <span>স্মার্ট বাংলাদেশ এডুকেশন ২০২৬</span>
          </div>
        </EditableElement>

        <button
          onClick={() => onNavigate('home')}
          className="text-xs text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-white font-semibold underline-offset-4 hover:underline cursor-pointer"
        >
          গেস্ট হিসেবে দেখুন
        </button>
      </div>

      {/* Center Branding & Illustration */}
      <div className="flex flex-col items-center text-center my-auto py-8 z-10">
        <div className="relative mb-6">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl overflow-hidden shadow-2xl shadow-blue-500/25 border border-blue-100 dark:border-white/10 flex items-center justify-center bg-white dark:bg-[#0B1530]">
            <img
              src="/assets/branding/hasiblearn-logo-icon.png"
              alt="HasibLearn Logo"
              width="100"
              height="100"
              className="w-full h-full object-contain rounded-2xl"
            />
          </div>
          <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg border-2 border-white dark:border-slate-900">
            <Award className="w-4 h-4" />
          </div>
        </div>

        <EditableElement
          elementKey="splash_brand_title"
          titleBn="স্প্ল্যাশ অ্যাপ টাইটেল ও ট্যাগলাইন"
          type="text"
          initialData={{
            titleBn: 'Hasib Learn',
            subtitleBn: 'শিক্ষা ও পরীক্ষার পূর্ণাঙ্গ ডিজিটাল প্ল্যাটফর্ম',
            descriptionBn: 'এসএসসি, এইচএসসি, ভর্তি পরীক্ষা ও বিসিএস প্রস্তুতির জন্য এআই চালিত স্মার্ট স্টাডি অ্যাসিস্ট্যান্ট ও লাইভ কুইজ।',
          }}
        >
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-2 font-english text-slate-900 dark:text-white">
              Hasib <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-sky-500 dark:from-sky-400 dark:to-blue-400">Learn</span>
            </h1>
            <p className="text-xl font-bold text-slate-800 dark:text-sky-100 mb-3">
              শিক্ষা ও পরীক্ষার পূর্ণাঙ্গ ডিজিটাল প্ল্যাটফর্ম
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xs leading-relaxed">
              এসএসসি, এইচএসসি, ভর্তি পরীক্ষা ও বিসিএস প্রস্তুতির জন্য এআই চালিত স্মার্ট স্টাডি অ্যাসিস্ট্যান্ট ও লাইভ কুইজ।
            </p>
          </div>
        </EditableElement>

        {/* Feature Cards */}
        <div className="grid grid-cols-2 gap-2.5 mt-6 w-full max-w-xs">
          <EditableElement
            elementKey="splash_feature_pill_1"
            titleBn="ফিচার ১: AI সমাধানকারী"
            type="ui_config"
            initialData={{ titleBn: 'AI গণিত সমাধানকারী', icon: 'Sparkles' }}
          >
            <div className="p-2.5 rounded-xl bg-white/90 dark:bg-white/5 border border-blue-100 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 text-left shadow-2xs">
              AI গণিত সমাধানকারী
            </div>
          </EditableElement>

          <EditableElement
            elementKey="splash_feature_pill_2"
            titleBn="ফিচার ২: MCQ টেস্ট"
            type="ui_config"
            initialData={{ titleBn: 'বোর্ড স্ট্যান্ডার্ড MCQ', icon: 'Award' }}
          >
            <div className="p-2.5 rounded-xl bg-white/90 dark:bg-white/5 border border-blue-100 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 text-left shadow-2xs">
              বোর্ড স্ট্যান্ডার্ড MCQ
            </div>
          </EditableElement>

          <EditableElement
            elementKey="splash_feature_pill_3"
            titleBn="ফিচার ৩: হ্যান্ডনোট"
            type="ui_config"
            initialData={{ titleBn: 'সেরা হ্যান্ডনোট ও PDF', icon: 'FileText' }}
          >
            <div className="p-2.5 rounded-xl bg-white/90 dark:bg-white/5 border border-blue-100 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 text-left shadow-2xs">
              সেরা হ্যান্ডনোট ও PDF
            </div>
          </EditableElement>

          <EditableElement
            elementKey="splash_feature_pill_4"
            titleBn="ফিচার ৪: র‍্যাঙ্কিং"
            type="ui_config"
            initialData={{ titleBn: 'সারাদেশে র‍্যাঙ্কিং', icon: 'Trophy' }}
          >
            <div className="p-2.5 rounded-xl bg-white/90 dark:bg-white/5 border border-blue-100 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 text-left shadow-2xs">
              সারাদেশে র‍্যাঙ্কিং
            </div>
          </EditableElement>
        </div>
      </div>

      {/* Bottom Actions */}
      <div className="flex flex-col gap-3 pb-4 z-10">
        <EditableElement
          elementKey="splash_login_btn"
          titleBn="শুরু করুন বাটন"
          type="ui_config"
          initialData={{ titleBn: 'শুরু করুন (লগইন)' }}
        >
          <Button
            variant="primary"
            size="lg"
            fullWidth
            icon={ArrowRight}
            iconPosition="right"
            onClick={() => onNavigate('login')}
            className="bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#0284C7] hover:from-[#1E40AF] hover:to-[#0369A1] text-white font-bold text-base py-3.5 shadow-lg shadow-blue-500/30 border-none"
          >
            শুরু করুন (লগইন)
          </Button>
        </EditableElement>

        <EditableElement
          elementKey="splash_signup_btn"
          titleBn="নতুন অ্যাকাউন্ট বাটন"
          type="ui_config"
          initialData={{ titleBn: 'নতুন অ্যাকাউন্ট তৈরি করুন' }}
        >
          <Button
            variant="outline"
            size="md"
            fullWidth
            onClick={() => onNavigate('signup')}
            className="bg-white/90 dark:bg-[#0B1530]/90 border-blue-200 dark:border-blue-400/30 text-blue-700 dark:text-sky-300 hover:bg-blue-50 dark:hover:bg-[#11224D] hover:border-blue-400"
          >
            নতুন অ্যাকাউন্ট তৈরি করুন
          </Button>
        </EditableElement>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 pt-2">
          <ShieldCheck className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
          <span>১০০% নিরাপদ ও শিক্ষার্থী বান্ধব ইন্টারফেস</span>
        </div>
      </div>
    </div>
  );
};
