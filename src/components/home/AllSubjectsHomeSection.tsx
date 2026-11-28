import React, { useState } from 'react';
import {
  BookOpen,
  Calculator,
  Globe,
  Cpu,
  Atom,
  Briefcase,
  Feather,
  ChevronRight,
  Sparkles,
  GraduationCap,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { Subject, ScreenType } from '../../types';
import { subjectsData } from '../../data/mockData';
import { EditableElement } from '../cms/EditableElement';

interface AllSubjectsHomeSectionProps {
  onSelectSubject: (subject: Subject) => void;
  onNavigate: (screen: ScreenType) => void;
}

// Icon mapping helper
const getSubjectIcon = (iconName?: string) => {
  switch (iconName) {
    case 'Calculator':
      return Calculator;
    case 'BookOpen':
      return BookOpen;
    case 'Feather':
      return Feather;
    case 'Globe':
      return Globe;
    case 'Cpu':
      return Cpu;
    case 'Atom':
      return Atom;
    case 'Briefcase':
      return Briefcase;
    default:
      return BookOpen;
  }
};

const getSubjectColorStyles = (id: string) => {
  switch (id) {
    case 'math':
      return {
        bg: 'bg-blue-50/80 hover:bg-blue-50',
        border: 'border-blue-200/80 hover:border-blue-400',
        iconBg: 'bg-blue-600 text-white shadow-blue-500/20',
        badge: 'text-blue-700 bg-blue-100/60',
      };
    case 'english':
      return {
        bg: 'bg-indigo-50/80 hover:bg-indigo-50',
        border: 'border-indigo-200/80 hover:border-indigo-400',
        iconBg: 'bg-indigo-600 text-white shadow-indigo-500/20',
        badge: 'text-indigo-700 bg-indigo-100/60',
      };
    case 'bangla':
      return {
        bg: 'bg-emerald-50/80 hover:bg-emerald-50',
        border: 'border-emerald-200/80 hover:border-emerald-400',
        iconBg: 'bg-emerald-600 text-white shadow-emerald-500/20',
        badge: 'text-emerald-700 bg-emerald-100/60',
      };
    case 'gk':
      return {
        bg: 'bg-amber-50/80 hover:bg-amber-50',
        border: 'border-amber-200/80 hover:border-amber-400',
        iconBg: 'bg-amber-600 text-white shadow-amber-500/20',
        badge: 'text-amber-700 bg-amber-100/60',
      };
    case 'ict':
      return {
        bg: 'bg-cyan-50/80 hover:bg-cyan-50',
        border: 'border-cyan-200/80 hover:border-cyan-400',
        iconBg: 'bg-cyan-600 text-white shadow-cyan-500/20',
        badge: 'text-cyan-700 bg-cyan-100/60',
      };
    case 'science':
      return {
        bg: 'bg-purple-50/80 hover:bg-purple-50',
        border: 'border-purple-200/80 hover:border-purple-400',
        iconBg: 'bg-purple-600 text-white shadow-purple-500/20',
        badge: 'text-purple-700 bg-purple-100/60',
      };
    case 'job_prep':
      return {
        bg: 'bg-rose-50/80 hover:bg-rose-50',
        border: 'border-rose-200/80 hover:border-rose-400',
        iconBg: 'bg-rose-600 text-white shadow-rose-500/20',
        badge: 'text-rose-700 bg-rose-100/60',
      };
    default:
      return {
        bg: 'bg-slate-50/80 hover:bg-slate-50',
        border: 'border-slate-200/80 hover:border-blue-400',
        iconBg: 'bg-blue-600 text-white shadow-blue-500/20',
        badge: 'text-slate-700 bg-slate-100',
      };
  }
};

export const AllSubjectsHomeSection: React.FC<AllSubjectsHomeSectionProps> = ({
  onSelectSubject,
  onNavigate,
}) => {
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'academic' | 'admission' | 'job'>('all');

  const filteredSubjects = subjectsData.filter((sub) => {
    if (selectedFilter === 'all') return true;
    if (selectedFilter === 'academic') return sub.category === 'academic' || !sub.category;
    if (selectedFilter === 'admission') return sub.category === 'admission';
    if (selectedFilter === 'job') return sub.category === 'job';
    return true;
  });

  return (
    <EditableElement
      elementKey="home_all_subjects_section"
      titleBn="হোম সকল পাঠ্যবিষয় সেকশন"
      type="section"
    >
      <section className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/85 p-3.5 sm:p-4 shadow-xs hover:shadow-sm transition-all duration-200 space-y-3">
        {/* Header Area */}
        <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <div className="w-6 h-6 rounded-lg bg-blue-600/10 text-blue-600 flex items-center justify-center shrink-0">
              <Layers className="w-3.5 h-3.5" />
            </div>
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
              সকল পাঠ্যবিষয়
            </h2>
          </div>
          <p className="text-[11px] sm:text-xs text-slate-500 font-medium mt-0.5 ml-7">
            প্রাথমিক থেকে উচ্চশিক্ষা ও প্রতিযোগিতামূলক পরীক্ষা পর্যন্ত
          </p>
        </div>

        {/* View All Button */}
        <button
          onClick={() => onNavigate('subjects')}
          className="flex items-center gap-0.5 px-2.5 py-1 rounded-xl bg-slate-50 hover:bg-blue-50 text-slate-600 hover:text-blue-600 border border-slate-200/80 hover:border-blue-200 text-xs font-bold transition-all cursor-pointer shrink-0 active:scale-95 shadow-2xs"
          title="সকল বিষয় দেখুন"
        >
          <span>সবগুলো ({subjectsData.length})</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Category Pills Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        <button
          onClick={() => setSelectedFilter('all')}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
            selectedFilter === 'all'
              ? 'bg-blue-600 text-white shadow-2xs shadow-blue-600/30'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
          }`}
        >
          সকল বিষয় ({subjectsData.length})
        </button>
        <button
          onClick={() => setSelectedFilter('academic')}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
            selectedFilter === 'academic'
              ? 'bg-blue-600 text-white shadow-2xs shadow-blue-600/30'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
          }`}
        >
          একাডেমিক (SSC/HSC)
        </button>
        <button
          onClick={() => setSelectedFilter('admission')}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
            selectedFilter === 'admission'
              ? 'bg-blue-600 text-white shadow-2xs shadow-blue-600/30'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
          }`}
        >
          বিশ্ববিদ্যালয় ভর্তি
        </button>
        <button
          onClick={() => setSelectedFilter('job')}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
            selectedFilter === 'job'
              ? 'bg-blue-600 text-white shadow-2xs shadow-blue-600/30'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
          }`}
        >
          বিসিএস ও চাকরি
        </button>
      </div>

      {/* Grid of Subject Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-2.5">
        {filteredSubjects.map((subject) => {
          const Icon = getSubjectIcon(subject.icon);
          const style = getSubjectColorStyles(subject.id);

          return (
            <div
              key={subject.id}
              onClick={() => onSelectSubject(subject)}
              className={`p-2.5 sm:p-3 rounded-xl sm:rounded-2xl border ${style.border} ${style.bg} transition-all duration-200 cursor-pointer group flex flex-col justify-between shadow-2xs hover:shadow-xs active:scale-[0.98] min-h-[92px]`}
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <div
                    className={`w-7 h-7 rounded-lg ${style.iconBg} flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${style.badge}`}>
                    {subject.chaptersCount} অধ্যায়
                  </span>
                </div>

                <h3 className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-1 group-hover:text-blue-600 transition-colors">
                  {subject.nameBn}
                </h3>
              </div>

              <div className="mt-2 pt-1.5 border-t border-slate-200/50 flex items-center justify-between text-[10px] sm:text-[11px] text-slate-500">
                <span className="truncate">{subject.questionsCount}+ প্রশ্ন</span>
                <div className="flex items-center gap-0.5 text-blue-600 font-bold group-hover:translate-x-0.5 transition-transform">
                  <span>অনুশীলন</span>
                  <ChevronRight className="w-3 h-3" />
                </div>
              </div>
            </div>
          );
        })}
      </div>
      </section>
    </EditableElement>
  );
};
