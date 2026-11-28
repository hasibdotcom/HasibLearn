import React, { useState } from 'react';
import {
  Briefcase,
  GraduationCap,
  Landmark,
  School,
  Building2,
  Scale,
  Award,
  BookOpen,
  Stethoscope,
  ChevronRight,
  Sparkles,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { ScreenType } from '../../types';
import { EditableElement } from '../cms/EditableElement';

interface JobCategoryItem {
  id: string;
  titleBn: string;
  titleEn: string;
  subtitleBn: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBgColor: string;
  iconColor: string;
  badgeBn: string;
  badgeBgColor: string;
  targetScreen: ScreenType;
  filterTag: 'all' | 'bcs' | 'bank' | 'teacher' | 'ministry' | 'admission';
}

interface JobSolutionSectionProps {
  onNavigate: (screen: ScreenType) => void;
}

export const JobSolutionSection: React.FC<JobSolutionSectionProps> = ({ onNavigate }) => {
  const [activeFilter, setActiveFilter] = useState<'all' | 'bcs' | 'bank' | 'teacher' | 'ministry' | 'admission'>('all');

  // Complete list of existing Job & Examination categories across the app
  const jobCategories: JobCategoryItem[] = [
    {
      id: 'job_bcs_preli',
      titleBn: 'বিসিএস প্রিলিমিনারি',
      titleEn: 'BCS Preliminary',
      subtitleBn: 'বিগত পরীক্ষা • বিষয়গুলো • স্পেশাল মডেল টেস্ট',
      icon: Award,
      iconBgColor: 'bg-emerald-500/10 border-emerald-200/80',
      iconColor: 'text-emerald-600',
      badgeBn: 'মোট প্রশ্ন: ০ টি',
      badgeBgColor: 'bg-emerald-100 text-emerald-800',
      targetScreen: 'bcs_preli',
      filterTag: 'bcs',
    },
    {
      id: 'job_bank_all',
      titleBn: 'ব্যাংক জবস (সকল ব্যাংক)',
      titleEn: 'Bank Jobs Combined',
      subtitleBn: 'বাংলাদেশ ব্যাংক, সোনালী, জনতা ও সমন্বিত সরকারি ব্যাংক',
      icon: Landmark,
      iconBgColor: 'bg-cyan-500/10 border-cyan-200/80',
      iconColor: 'text-cyan-600',
      badgeBn: 'অফিসার / ক্যাশ',
      badgeBgColor: 'bg-cyan-100 text-cyan-800',
      targetScreen: 'question_bank',
      filterTag: 'bank',
    },
    {
      id: 'job_teacher_recruit',
      titleBn: 'শিক্ষক নিয়োগ (NTRCA ও প্রাইমারি)',
      titleEn: 'Teacher Recruitment',
      subtitleBn: 'এনটিআরসিএ নিবন্ধন ও প্রাথমিক সহকারী শিক্ষক নিয়োগ',
      icon: School,
      iconBgColor: 'bg-teal-500/10 border-teal-200/80',
      iconColor: 'text-teal-600',
      badgeBn: 'স্কুল ও কলেজ',
      badgeBgColor: 'bg-teal-100 text-teal-800',
      targetScreen: 'teacher_recruitment',
      filterTag: 'teacher',
    },
    {
      id: 'job_ministry_all',
      titleBn: 'বিভিন্ন মন্ত্রণালয় ও অধিদপ্তর',
      titleEn: 'Ministries & Departments',
      subtitleBn: '৯ম থেকে ২০তম গ্রেডের নন-ক্যাডার ও সরকারি চাকরির পরীক্ষা',
      icon: Building2,
      iconBgColor: 'bg-blue-500/10 border-blue-200/80',
      iconColor: 'text-blue-600',
      badgeBn: '৯ম-২০তম গ্রেড',
      badgeBgColor: 'bg-blue-100 text-blue-800',
      targetScreen: 'question_bank',
      filterTag: 'ministry',
    },
    {
      id: 'job_edu_officer',
      titleBn: 'শিক্ষা অফিসার ও স্পেশাল বিসিএস',
      titleEn: 'Education Officer & Special BCS',
      subtitleBn: 'উপজেলা শিক্ষা অফিসার, প্রভাষক ও শিক্ষা ক্যাডার প্রস্তুতি',
      icon: GraduationCap,
      iconBgColor: 'bg-indigo-500/10 border-indigo-200/80',
      iconColor: 'text-indigo-600',
      badgeBn: 'শিক্ষা ক্যাডার',
      badgeBgColor: 'bg-indigo-100 text-indigo-800',
      targetScreen: 'question_bank',
      filterTag: 'bcs',
    },
    {
      id: 'job_judicial_service',
      titleBn: 'জুডিসিয়াল সার্ভিস ও বার কাউন্সিল',
      titleEn: 'Judicial Service (BJS)',
      subtitleBn: 'সহকারী জজ, জুডিসিয়াল ম্যাজিস্ট্রেট ও বাংলাদেশ বার কাউন্সিল',
      icon: Scale,
      iconBgColor: 'bg-amber-500/10 border-amber-200/80',
      iconColor: 'text-amber-700',
      badgeBn: 'বিজেএস / আইন',
      badgeBgColor: 'bg-amber-100 text-amber-800',
      targetScreen: 'question_bank',
      filterTag: 'ministry',
    },
    {
      id: 'job_admission_all',
      titleBn: 'ভর্তি পরীক্ষা (মেডিকেল, বুয়েট, ঢাবি)',
      titleEn: 'University Admission Test',
      subtitleBn: 'মেডিকেল, ইঞ্জিনিয়ারিং, ঢাকা বিশ্ববিদ্যালয় ও সমন্বিত গুচ্ছ',
      icon: BookOpen,
      iconBgColor: 'bg-rose-500/10 border-rose-200/80',
      iconColor: 'text-rose-600',
      badgeBn: 'মেডিকেল ও ঢাবি',
      badgeBgColor: 'bg-rose-100 text-rose-800',
      targetScreen: 'syllabus',
      filterTag: 'admission',
    },
    {
      id: 'job_health_nurse',
      titleBn: 'স্বাস্থ্য সেবা ও নার্সিং',
      titleEn: 'Health & Nursing Jobs',
      subtitleBn: 'স্পেশাল বিসিএস (স্বাস্থ্য), সিনিয়র স্টাফ নার্স ও মিডওয়াইফারি',
      icon: Stethoscope,
      iconBgColor: 'bg-purple-500/10 border-purple-200/80',
      iconColor: 'text-purple-600',
      badgeBn: 'স্বাস্থ্য ক্যাডার',
      badgeBgColor: 'bg-purple-100 text-purple-800',
      targetScreen: 'question_bank',
      filterTag: 'ministry',
    },
  ];

  const filterTabs: { id: 'all' | 'bcs' | 'bank' | 'teacher' | 'ministry' | 'admission'; labelBn: string }[] = [
    { id: 'all', labelBn: 'সকল চাকরি' },
    { id: 'bcs', labelBn: 'বিসিএস' },
    { id: 'bank', labelBn: 'ব্যাংক' },
    { id: 'teacher', labelBn: 'শিক্ষক নিয়োগ' },
    { id: 'ministry', labelBn: 'মন্ত্রণালয় ও বিজেএস' },
    { id: 'admission', labelBn: 'ভর্তি পরীক্ষা' },
  ];

  const filteredCategories = activeFilter === 'all'
    ? jobCategories
    : jobCategories.filter((cat) => cat.filterTag === activeFilter);

  return (
    <EditableElement
      elementKey="home_job_solution_section"
      titleBn="হোম জব সল্যুশন সেকশন"
      type="section"
    >
      <section className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/85 p-3.5 sm:p-4 shadow-xs hover:shadow-sm transition-all duration-200 space-y-3">
        {/* Section Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500/15 to-blue-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-700 shadow-2xs shrink-0">
            <Briefcase className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                জব সল্যুশন
              </h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                সকল নিয়োগ পরীক্ষা
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium leading-tight mt-0.5 truncate">
              বিসিএস, ব্যাংক, শিক্ষক নিবন্ধন ও সরকারি চাকুরির সকল প্রশ্নব্যাংক
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('question_bank')}
          className="flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100/80 px-2.5 py-1.5 rounded-xl transition-all shrink-0 cursor-pointer active:scale-95"
          title="সকল প্রশ্নব্যাংক দেখুন"
        >
          <span>সব দেখুন</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
        {filterTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveFilter(tab.id)}
            className={`px-3 py-1 rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer text-xs ${
              activeFilter === tab.id
                ? 'bg-indigo-600 text-white shadow-2xs shadow-indigo-600/30'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
            }`}
          >
            {tab.labelBn}
          </button>
        ))}
      </div>

      {/* Categories Grid (2 Columns Mobile, 3/4 on larger screens) */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
        {filteredCategories.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              onClick={() => onNavigate(item.targetScreen)}
              className="group relative p-3 rounded-2xl border border-slate-200/90 hover:border-indigo-300 bg-slate-50/50 hover:bg-white shadow-2xs hover:shadow-xs transition-all duration-150 cursor-pointer flex flex-col justify-between gap-2.5 active:scale-98"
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
                  <h3 className="text-xs sm:text-xs font-bold text-slate-900 group-hover:text-indigo-900 transition-colors leading-snug line-clamp-1">
                    {item.titleBn}
                  </h3>
                  <p className="text-[10px] text-slate-500 leading-snug line-clamp-2 mt-0.5">
                    {item.subtitleBn}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[10px] text-indigo-600 font-bold group-hover:text-indigo-800">
                <span>প্রস্তুতি শুরু করুন</span>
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
