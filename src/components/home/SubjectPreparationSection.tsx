import React, { useState } from 'react';
import {
  BookOpen,
  Calculator,
  Globe,
  Cpu,
  Atom,
  Feather,
  GraduationCap,
  ShieldCheck,
  Compass,
  Brain,
  Scale,
  Sparkles,
  Flame,
  ChevronRight,
  ArrowRight,
  Layers,
  FlaskConical,
  Dna,
} from 'lucide-react';
import { Subject, ScreenType } from '../../types';
import { subjectsData } from '../../data/mockData';
import { EditableElement } from '../cms/EditableElement';

interface SubjectItemDetail {
  id: string;
  nameBn: string;
  nameEn: string;
  marksOrChapterBn: string;
  questionsCountBn: string;
  topicsSampleBn: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconColor: string;
  categoryTag: 'all' | 'bcs' | 'science' | 'language' | 'gk';
  matchedSubject?: Subject;
}

interface SubjectPreparationSectionProps {
  onNavigate: (screen: ScreenType) => void;
  onSelectSubject?: (subject: Subject) => void;
}

export const SubjectPreparationSection: React.FC<SubjectPreparationSectionProps> = ({
  onNavigate,
  onSelectSubject,
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'bcs' | 'language' | 'science' | 'gk'>('all');

  // Find or map to existing subjects in subjectsData so real actions fire
  const findExistingSubject = (id: string, nameBn: string): Subject => {
    const existing = subjectsData.find((s) => s.id === id || s.nameBn.includes(nameBn.slice(0, 4)));
    if (existing) return existing;
    return {
      id,
      nameBn,
      nameEn: id,
      icon: 'BookOpen',
      color: 'bg-indigo-600',
      descriptionBn: nameBn,
      chaptersCount: 12,
      questionsCount: 500,
      totalStudents: 1000,
      category: 'job',
    };
  };

  const allSubjectsList: SubjectItemDetail[] = [
    {
      id: 'bangla',
      nameBn: 'বাংলা ভাষা ও সাহিত্য',
      nameEn: 'Bangla Language & Literature',
      marksOrChapterBn: '৩৫ নম্বর • ১৬ অধ্যায়',
      questionsCountBn: '৬৪০+ প্রশ্ন',
      topicsSampleBn: 'ব্যাকরণ, প্রাচীন ও মধ্যযুগ, আধুনিক সাহিত্য',
      icon: Feather,
      iconBg: 'bg-emerald-500/10 border-emerald-200/80',
      iconColor: 'text-emerald-600',
      categoryTag: 'language',
      matchedSubject: findExistingSubject('bangla', 'বাংলা'),
    },
    {
      id: 'english',
      nameBn: 'English Language',
      nameEn: 'English Language & Literature',
      marksOrChapterBn: '৩৫ নম্বর • ১৫ অধ্যায়',
      questionsCountBn: '৭২০+ প্রশ্ন',
      topicsSampleBn: 'Grammar, Vocabulary, Synonyms, Literary Eras',
      icon: GraduationCap,
      iconBg: 'bg-indigo-500/10 border-indigo-200/80',
      iconColor: 'text-indigo-600',
      categoryTag: 'language',
      matchedSubject: findExistingSubject('english', 'ইংরেজি'),
    },
    {
      id: 'math',
      nameBn: 'গাণিতিক যুক্তি',
      nameEn: 'Mathematical Reasoning',
      marksOrChapterBn: '১৫ নম্বর • ১৪ অধ্যায়',
      questionsCountBn: '৮৫০+ প্রশ্ন',
      topicsSampleBn: 'বাস্তব সংখ্যা, বীজগণিত, শতকরা, জ্যামিতি',
      icon: Calculator,
      iconBg: 'bg-blue-500/10 border-blue-200/80',
      iconColor: 'text-blue-600',
      categoryTag: 'science',
      matchedSubject: findExistingSubject('math', 'গণিত'),
    },
    {
      id: 'bd_affairs',
      nameBn: 'বাংলাদেশ বিষয়াবলি',
      nameEn: 'Bangladesh Affairs',
      marksOrChapterBn: '৩০ নম্বর • ১৪ অধ্যায়',
      questionsCountBn: '১২০০+ প্রশ্ন',
      topicsSampleBn: 'মুক্তিযুদ্ধ, সংবিধান, অর্থনীতি, জাতীয় বিষয়',
      icon: Globe,
      iconBg: 'bg-rose-500/10 border-rose-200/80',
      iconColor: 'text-rose-600',
      categoryTag: 'gk',
      matchedSubject: findExistingSubject('gk', 'বাংলাদেশ'),
    },
    {
      id: 'intl_affairs',
      nameBn: 'আন্তর্জাতিক বিষয়াবলি',
      nameEn: 'International Affairs',
      marksOrChapterBn: '২০ নম্বর • ১০ অধ্যায়',
      questionsCountBn: '৮৯০+ প্রশ্ন',
      topicsSampleBn: 'আন্তর্জাতিক নিরাপত্তা, সংস্থা ও চুক্তি',
      icon: Globe,
      iconBg: 'bg-amber-500/10 border-amber-200/80',
      iconColor: 'text-amber-700',
      categoryTag: 'gk',
      matchedSubject: findExistingSubject('gk', 'আন্তর্জাতিক'),
    },
    {
      id: 'science',
      nameBn: 'সাধারণ বিজ্ঞান',
      nameEn: 'General Science',
      marksOrChapterBn: '১৫ নম্বর • ১১ অধ্যায়',
      questionsCountBn: '৫৯০+ প্রশ্ন',
      topicsSampleBn: 'দৈনন্দিন বিজ্ঞান, আলো, শব্দ, শক্তি ও খাদ্য',
      icon: Atom,
      iconBg: 'bg-purple-500/10 border-purple-200/80',
      iconColor: 'text-purple-600',
      categoryTag: 'science',
      matchedSubject: findExistingSubject('science', 'বিজ্ঞান'),
    },
    {
      id: 'ict',
      nameBn: 'কম্পিউটার ও তথ্য প্রযুক্তি',
      nameEn: 'Computer & ICT',
      marksOrChapterBn: '১৫ নম্বর • ৮ অধ্যায়',
      questionsCountBn: '৪৫০+ প্রশ্ন',
      topicsSampleBn: 'সংখ্যা পদ্ধতি, সাইবার সিকিউরিটি, নেটওয়ার্ক',
      icon: Cpu,
      iconBg: 'bg-cyan-500/10 border-cyan-200/80',
      iconColor: 'text-cyan-600',
      categoryTag: 'science',
      matchedSubject: findExistingSubject('ict', 'তথ্য প্রযুক্তি'),
    },
    {
      id: 'ethics',
      nameBn: 'নৈতিকতা ও মূল্যবোধ',
      nameEn: 'Ethics, Values & Governance',
      marksOrChapterBn: '১০ নম্বর • ৬ অধ্যায়',
      questionsCountBn: '৩৫০+ প্রশ্ন',
      topicsSampleBn: 'সুশাসন, সামাজিক মূল্যবোধ, মানবাধিকার',
      icon: ShieldCheck,
      iconBg: 'bg-teal-500/10 border-teal-200/80',
      iconColor: 'text-teal-600',
      categoryTag: 'bcs',
      matchedSubject: findExistingSubject('job_prep', 'নৈতিকতা'),
    },
    {
      id: 'geography',
      nameBn: 'ভূগোল ও পরিবেশ',
      nameEn: 'Geography & Environment',
      marksOrChapterBn: '১০ নম্বর • ৭ অধ্যায়',
      questionsCountBn: '৪২০+ প্রশ্ন',
      topicsSampleBn: 'বাংলাদেশের সীমানা, দুর্যোগ ব্যবস্থাপনা, আবহাওয়া',
      icon: Compass,
      iconBg: 'bg-emerald-500/10 border-emerald-200/80',
      iconColor: 'text-emerald-700',
      categoryTag: 'gk',
      matchedSubject: findExistingSubject('gk', 'ভূগোল'),
    },
    {
      id: 'mental_ability',
      nameBn: 'মানসিক দক্ষতা',
      nameEn: 'Mental Ability',
      marksOrChapterBn: '১৫ নম্বর • ৯ অধ্যায়',
      questionsCountBn: '৫৮০+ প্রশ্ন',
      topicsSampleBn: 'ভাষাগত যুক্তি, সংখ্যার ধারা, চিত্র ও দিক-নির্ণয়',
      icon: Brain,
      iconBg: 'bg-violet-500/10 border-violet-200/80',
      iconColor: 'text-violet-600',
      categoryTag: 'bcs',
      matchedSubject: findExistingSubject('math', 'মানসিক দক্ষতা'),
    },
    {
      id: 'law_judicial',
      nameBn: 'আইন-কানুন ও বিচার ব্যবস্থা',
      nameEn: 'Law & Judicial Rules',
      marksOrChapterBn: 'স্পেশাল • ৮ অধ্যায়',
      questionsCountBn: '৪৬০+ প্রশ্ন',
      topicsSampleBn: 'দণ্ডবিধি, সাক্ষ্য আইন, দেওয়ানি ও ফৌজদারি বিধি',
      icon: Scale,
      iconBg: 'bg-amber-500/10 border-amber-200/80',
      iconColor: 'text-amber-800',
      categoryTag: 'bcs',
      matchedSubject: findExistingSubject('job_prep', 'আইন'),
    },
    {
      id: 'recent_affairs',
      nameBn: 'সাম্প্রতিক বিষয়াবলি',
      nameEn: 'Recent Affairs',
      marksOrChapterBn: 'প্রতিমাসের আপডেট',
      questionsCountBn: '৩০০+ প্রশ্ন',
      topicsSampleBn: 'কারেন্ট অ্যাফেয়ার্স, জাতীয় ও বৈশ্বিক সাম্প্রতিক ঘটনা',
      icon: Sparkles,
      iconBg: 'bg-rose-500/10 border-rose-200/80',
      iconColor: 'text-rose-600',
      categoryTag: 'gk',
      matchedSubject: findExistingSubject('gk', 'সাম্প্রতিক'),
    },
  ];

  const handleSubjectClick = (item: SubjectItemDetail) => {
    if (item.matchedSubject && onSelectSubject) {
      onSelectSubject(item.matchedSubject);
    } else {
      onNavigate('subjects');
    }
  };

  const filterTabs: { id: 'all' | 'bcs' | 'language' | 'science' | 'gk'; labelBn: string }[] = [
    { id: 'all', labelBn: 'সকল বিষয় (১২+)' },
    { id: 'bcs', labelBn: 'বিসিএস ও প্রস্তুতি' },
    { id: 'language', labelBn: 'ভাষা ও সাহিত্য' },
    { id: 'science', labelBn: 'বিজ্ঞান ও গণিত' },
    { id: 'gk', labelBn: 'সাধারণ জ্ঞান' },
  ];

  const filteredSubjects = activeTab === 'all'
    ? allSubjectsList
    : allSubjectsList.filter((s) => s.categoryTag === activeTab || (activeTab === 'bcs' && ['bcs', 'language', 'gk'].includes(s.categoryTag)));

  return (
    <EditableElement
      elementKey="home_subject_preparation_section"
      titleBn="হোম বিষয়ভিত্তিক প্রস্তুতি সেকশন"
      type="section"
    >
      <section className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/85 p-3.5 sm:p-4 shadow-xs hover:shadow-sm transition-all duration-200 space-y-3">
        {/* Section Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500/15 to-teal-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-700 shadow-2xs shrink-0">
            <BookOpen className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                বিষয় ভিত্তিক প্রস্তুতি
              </h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                পূর্ণাঙ্গ সিলেবাস
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium leading-tight mt-0.5 truncate">
              সিলেবাস অনুযায়ী সকল বিষয়ের বিষয়ভিত্তিক অধ্যায় ও অধ্যায়ভিত্তিক প্রশ্নব্যাংক
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('subjects')}
          className="flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100/80 px-2.5 py-1.5 rounded-xl transition-all shrink-0 cursor-pointer active:scale-95"
          title="সকল পাঠ্যবিষয় দেখুন"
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
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-1 rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer text-xs ${
              activeTab === tab.id
                ? 'bg-emerald-600 text-white shadow-2xs shadow-emerald-600/30'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
            }`}
          >
            {tab.labelBn}
          </button>
        ))}
      </div>

      {/* Subjects Grid (2 Columns Mobile, 3/4 Desktop) */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
        {filteredSubjects.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              onClick={() => handleSubjectClick(item)}
              className="group relative p-3 rounded-2xl border border-slate-200/90 hover:border-emerald-300 bg-slate-50/50 hover:bg-white shadow-2xs hover:shadow-xs transition-all duration-150 cursor-pointer flex flex-col justify-between gap-2 active:scale-98"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-1.5">
                  <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${item.iconBg} group-hover:scale-105 transition-transform`}>
                    <Icon className={`w-4.5 h-4.5 ${item.iconColor}`} />
                  </div>
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700 line-clamp-1">
                    {item.questionsCountBn}
                  </span>
                </div>

                <div>
                  <h3 className="text-xs sm:text-xs font-bold text-slate-900 group-hover:text-emerald-900 transition-colors leading-snug line-clamp-1">
                    {item.nameBn}
                  </h3>
                  <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                    {item.marksOrChapterBn}
                  </p>
                  <p className="text-[10px] text-slate-500 leading-snug line-clamp-1 mt-0.5">
                    {item.topicsSampleBn}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[10px] text-emerald-600 font-bold group-hover:text-emerald-800">
                <span>অধ্যায়সমূহ পড়ুন</span>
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
