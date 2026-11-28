import React from 'react';
import {
  Sparkles,
  Sliders,
  Video,
  FileText,
  Bookmark,
  Trophy,
  Calendar,
  Target,
  ArrowRight,
  ChevronRight,
  Flame,
} from 'lucide-react';
import { ScreenType } from '../../types';
import { EditableElement } from '../cms/EditableElement';

interface SpecialFeatureItem {
  id: string;
  titleBn: string;
  subtitleBn: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBgColor: string;
  iconColor: string;
  badgeBn: string;
  badgeBgColor: string;
  targetScreen: ScreenType;
}

interface SpecialFeaturesSectionProps {
  onNavigate: (screen: ScreenType) => void;
}

export const SpecialFeaturesSection: React.FC<SpecialFeaturesSectionProps> = ({ onNavigate }) => {
  // 100% Real, existing features in Hasib Learn (Strictly excludes 'প্রশ্নপত্র সার্চ করুন')
  const specialFeatures: SpecialFeatureItem[] = [
    {
      id: 'feat_custom_exam',
      titleBn: 'কাস্টম পরীক্ষা মেকার',
      subtitleBn: 'পছন্দমতো বিষয়, অধ্যায়, সময় ও নেগেটিভ মার্কিং নির্বাচন করে আনলিমিটেড টেস্ট দিন',
      icon: Sliders,
      iconBgColor: 'bg-indigo-500/10 border-indigo-200/80',
      iconColor: 'text-indigo-600',
      badgeBn: 'পছন্দমতো টেস্ট',
      badgeBgColor: 'bg-indigo-100 text-indigo-800',
      targetScreen: 'custom_exam_creator',
    },
    {
      id: 'feat_live_courses',
      titleBn: 'অনলাইন লাইভ ও ভিডিও ক্লাস',
      subtitleBn: 'শীর্ষ ইন্সট্রাক্টরদের লাইভ ক্লাস, রেকর্ডেড ক্লাস এবং পূর্ণাঙ্গ কোর্স সমাধান',
      icon: Video,
      iconBgColor: 'bg-rose-500/10 border-rose-200/80',
      iconColor: 'text-rose-600',
      badgeBn: 'HD ভিডিও',
      badgeBgColor: 'bg-rose-100 text-rose-800',
      targetScreen: 'courses',
    },
    {
      id: 'feat_handnotes',
      titleBn: 'হ্যান্ডনোট ও PDF লেকচার শিট',
      subtitleBn: 'অধ্যায়ভিত্তিক সারসংক্ষেপ, ফর্মুলা শিট ও অফলাইন পড়ার সমৃদ্ধ লাইব্রেরি',
      icon: FileText,
      iconBgColor: 'bg-emerald-500/10 border-emerald-200/80',
      iconColor: 'text-emerald-600',
      badgeBn: 'লেকচার শিট',
      badgeBgColor: 'bg-emerald-100 text-emerald-800',
      targetScreen: 'notes',
    },
    {
      id: 'feat_wrong_review',
      titleBn: 'ভুল উত্তর ও বুকমার্ক ব্যাংক',
      subtitleBn: 'পরীক্ষায় ভুল করা প্রশ্নের অটোমেটিক তালিকা এবং প্রিয় প্রশ্নগুলো রিভিশন দেওয়ার সুবিধা',
      icon: Bookmark,
      iconBgColor: 'bg-amber-500/10 border-amber-200/80',
      iconColor: 'text-amber-700',
      badgeBn: 'স্মার্ট রিভিশন',
      badgeBgColor: 'bg-amber-100 text-amber-800',
      targetScreen: 'bookmarks',
    },
    {
      id: 'feat_leaderboard',
      titleBn: 'মেধা তালিকা ও লাইভ র‍্যাংকিং',
      subtitleBn: 'সারা দেশের হাজারো শিক্ষার্থীর সাথে নিজের অবস্থান ও রিয়েলটাইম পারফরম্যান্স অ্যানালাইসিস',
      icon: Trophy,
      iconBgColor: 'bg-yellow-500/10 border-yellow-200/80',
      iconColor: 'text-yellow-600',
      badgeBn: 'জাতীয় র‍্যাংক',
      badgeBgColor: 'bg-yellow-100 text-yellow-800',
      targetScreen: 'leaderboard',
    },
    {
      id: 'feat_custom_exam',
      titleBn: 'কাস্টম মডেল টেস্ট ও প্র্যাকটিস',
      subtitleBn: 'পছন্দমতো বিষয়, অধ্যায় ও সময়সীমা নির্বাচন করে নিজস্ব পরীক্ষা তৈরি',
      icon: Sliders,
      iconBgColor: 'bg-purple-500/10 border-purple-200/80',
      iconColor: 'text-purple-600',
      badgeBn: 'কাস্টম টেস্ট',
      badgeBgColor: 'bg-purple-100 text-purple-800',
      targetScreen: 'custom_exam_creator',
    },
    {
      id: 'feat_notes',
      titleBn: 'লেকচার শিট ও অধ্যায়ভিত্তিক হ্যান্ডনোট',
      subtitleBn: 'অভিজ্ঞ শিক্ষক ও বিশেষজ্ঞদের তৈরি বিষয়ভিত্তিক সাজানো নোট ও সূত্রসমগ্র',
      icon: FileText,
      iconBgColor: 'bg-cyan-500/10 border-cyan-200/80',
      iconColor: 'text-cyan-600',
      badgeBn: 'পিডিএফ ও নোটস',
      badgeBgColor: 'bg-cyan-100 text-cyan-800',
      targetScreen: 'notes',
    },
    {
      id: 'feat_topic_guru',
      titleBn: 'টপিক গুরু ও সেন্ট্রাল প্রশ্নব্যাংক',
      subtitleBn: 'বিগত বিসিএস, ব্যাংক ও বিশ্ববিদ্যালয় ভর্তি পরীক্ষার সম্পূর্ণ টপিকভিত্তিক আর্কাইভ',
      icon: Target,
      iconBgColor: 'bg-teal-500/10 border-teal-200/80',
      iconColor: 'text-teal-600',
      badgeBn: 'টপিকওয়াইজ',
      badgeBgColor: 'bg-teal-100 text-teal-800',
      targetScreen: 'question_bank',
    },
  ];

  return (
    <EditableElement
      elementKey="home_special_features_section"
      titleBn="হোম স্পেশাল ফিচার সেকশন"
      type="section"
    >
      <section className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/85 p-3.5 sm:p-4 shadow-xs hover:shadow-sm transition-all duration-200 space-y-3">
        {/* Section Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500/15 to-indigo-500/20 border border-purple-400/30 flex items-center justify-center text-purple-700 shadow-2xs shrink-0">
            <Sparkles className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                স্পেশাল ফিচার
              </h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200/60">
                এক্সক্লুসিভ টুলস
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium leading-tight mt-0.5 truncate">
              পড়াশোনাকে আরও সহজ, দ্রুত ও কার্যকর করার বিশেষ উদ্ভাবনী সুবিধাসমূহ
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('custom_exam_creator')}
          className="flex items-center gap-1 text-xs font-bold text-purple-600 hover:text-purple-800 bg-purple-50 hover:bg-purple-100/80 px-2.5 py-1.5 rounded-xl transition-all shrink-0 cursor-pointer active:scale-95"
          title="স্পেশাল ফিচার দেখুন"
        >
          <span>ব্যবহার করুন</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Special Features Grid (2 Columns Mobile, 3/4 Desktop) */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
        {specialFeatures.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              onClick={() => onNavigate(item.targetScreen)}
              className="group relative p-3 rounded-2xl border border-slate-200/90 hover:border-purple-300 bg-slate-50/50 hover:bg-white shadow-2xs hover:shadow-xs transition-all duration-150 cursor-pointer flex flex-col justify-between gap-2.5 active:scale-98"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-1.5">
                  <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${item.iconBgColor} group-hover:scale-105 transition-transform`}>
                    <Icon className={`w-4.5 h-4.5 ${item.iconColor}`} />
                  </div>
                  <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${item.badgeBgColor} line-clamp-1`}>
                    {item.badgeBn}
                  </span>
                </div>

                <div>
                  <h3 className="text-xs sm:text-xs font-bold text-slate-900 group-hover:text-purple-900 transition-colors leading-snug line-clamp-1">
                    {item.titleBn}
                  </h3>
                  <p className="text-[10px] text-slate-500 leading-snug line-clamp-2 mt-0.5">
                    {item.subtitleBn}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[10px] text-purple-600 font-bold group-hover:text-purple-800">
                <span>চালু করুন</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>
          );
        })}
      </div>
      </section>
    </EditableElement>
  );
};
