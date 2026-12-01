import React, { useState } from 'react';
import {
  Layers,
  BookOpen,
  CheckCircle2,
  Clock,
  ChevronRight,
  ArrowRight,
  Sparkles,
  HelpCircle,
  FileText,
  Play,
  Calculator,
  Globe,
  Feather,
  Cpu,
  Atom,
  Briefcase,
} from 'lucide-react';
import { Chapter, Subject, Exam, ScreenType } from '../../types';
import { chaptersData, subjectsData } from '../../data/mockData';
import { EditableElement } from '../cms/EditableElement';
import { hierarchyService } from '../../services/hierarchyService';
import { questionBankService } from '../../services/questionBankService';

interface ChapterDisplayItem {
  id: string;
  subjectId: string;
  subjectNameBn: string;
  subjectIcon: React.ComponentType<{ className?: string }>;
  subjectColor: string;
  chapterNumber: number;
  titleBn: string;
  topicsCount: number;
  mcqsCount: number;
  notesCount: number;
  progressPercentage: number;
  isCompleted?: boolean;
  keyTopicsBn: string[];
}

interface ChapterPreparationSectionProps {
  onNavigate: (screen: ScreenType) => void;
  onSelectSubject?: (subject: Subject) => void;
  onStartExam?: (exam: Exam) => void;
}

export const ChapterPreparationSection: React.FC<ChapterPreparationSectionProps> = ({
  onNavigate,
  onSelectSubject,
  onStartExam,
}) => {
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('all');

  // Structural chapters synced dynamically with real questionBankService & hierarchyService counts (0 until Admin adds)
  const rawChaptersList: ChapterDisplayItem[] = [
    // --- গণিত (Math) ---
    {
      id: 'math_ch1',
      subjectId: 'math',
      subjectNameBn: 'গণিত',
      subjectIcon: Calculator,
      subjectColor: 'text-blue-600 bg-blue-50 border-blue-200/80',
      chapterNumber: 1,
      titleBn: 'বাস্তব সংখ্যা ও অসমতা',
      topicsCount: 0,
      mcqsCount: 0,
      notesCount: 0,
      progressPercentage: 0,
      isCompleted: false,
      keyTopicsBn: ['মূলদ ও অমূলদ সংখ্যা', 'পরম মান সমীকরণ', 'বাস্তব সংখ্যার স্বীকার্য'],
    },
    {
      id: 'math_ch2',
      subjectId: 'math',
      subjectNameBn: 'গণিত',
      subjectIcon: Calculator,
      subjectColor: 'text-blue-600 bg-blue-50 border-blue-200/80',
      chapterNumber: 2,
      titleBn: 'বীজগাণিতিক রাশি ও সমীকরণ',
      topicsCount: 0,
      mcqsCount: 0,
      notesCount: 0,
      progressPercentage: 0,
      isCompleted: false,
      keyTopicsBn: ['উৎপাদকে বিশ্লেষণ', 'দ্বিপদী বিস্তৃতি', 'দ্বিঘাত সমীকরণ', 'লগারিদম'],
    },
    {
      id: 'math_ch3',
      subjectId: 'math',
      subjectNameBn: 'গণিত',
      subjectIcon: Calculator,
      subjectColor: 'text-blue-600 bg-blue-50 border-blue-200/80',
      chapterNumber: 3,
      titleBn: 'ত্রিকোণমিতি ও অনুপাত',
      topicsCount: 0,
      mcqsCount: 0,
      notesCount: 0,
      progressPercentage: 0,
      isCompleted: false,
      keyTopicsBn: ['সংযুক্ত কোণ', 'বিপরীত ত্রিকোণমিতি', 'দূরত্ব ও উচ্চতা'],
    },
    {
      id: 'math_ch4',
      subjectId: 'math',
      subjectNameBn: 'গণিত',
      subjectIcon: Calculator,
      subjectColor: 'text-blue-600 bg-blue-50 border-blue-200/80',
      chapterNumber: 4,
      titleBn: 'ক্যালকুলাস (অন্তরীকরণ ও যোগজীকরণ)',
      topicsCount: 0,
      mcqsCount: 0,
      notesCount: 0,
      progressPercentage: 0,
      isCompleted: false,
      keyTopicsBn: ['লিমিট ও অবিচ্ছিন্নতা', 'স্পর্শক ও অন্তরীকরণ', 'যোগজীকরণ ও ক্ষেত্রফল'],
    },

    // --- সাধারণ জ্ঞান (GK) ---
    {
      id: 'gk_ch1',
      subjectId: 'gk',
      subjectNameBn: 'সাধারণ জ্ঞান',
      subjectIcon: Globe,
      subjectColor: 'text-rose-600 bg-rose-50 border-rose-200/80',
      chapterNumber: 1,
      titleBn: 'বাংলাদেশের মুক্তিযুদ্ধ ও স্বাধীনতা',
      topicsCount: 0,
      mcqsCount: 0,
      notesCount: 0,
      progressPercentage: 0,
      isCompleted: false,
      keyTopicsBn: ['১৯৫২ ভাষা আন্দোলন', '৬ দফা ও গণঅভ্যুত্থান', '১১টি সেক্টর', 'বীরশ্রেষ্ঠগণ'],
    },
    {
      id: 'gk_ch2',
      subjectId: 'gk',
      subjectNameBn: 'সাধারণ জ্ঞান',
      subjectIcon: Globe,
      subjectColor: 'text-rose-600 bg-rose-50 border-rose-200/80',
      chapterNumber: 2,
      titleBn: 'বাংলাদেশের সংবিধান ও সরকার ব্যবস্থা',
      topicsCount: 0,
      mcqsCount: 0,
      notesCount: 0,
      progressPercentage: 0,
      isCompleted: false,
      keyTopicsBn: ['গুরুত্বপূর্ণ অনুচ্ছেদ', 'মৌলিক অধিকার', 'সংসদ ও বিচার বিভাগ'],
    },

    // --- বাংলা (Bangla) ---
    {
      id: 'bangla_ch1',
      subjectId: 'bangla',
      subjectNameBn: 'বাংলা',
      subjectIcon: Feather,
      subjectColor: 'text-emerald-600 bg-emerald-50 border-emerald-200/80',
      chapterNumber: 1,
      titleBn: 'ধ্বনি, বর্ণ ও বানান শুদ্ধিকরণ',
      topicsCount: 0,
      mcqsCount: 0,
      notesCount: 0,
      progressPercentage: 0,
      isCompleted: false,
      keyTopicsBn: ['ণ-ত্ব ও ষ-ত্ব বিধান', 'যুক্তবর্ণ ও স্বরধ্বনি', 'প্রমিত বাংলা বানান'],
    },
    {
      id: 'bangla_ch2',
      subjectId: 'bangla',
      subjectNameBn: 'বাংলা',
      subjectIcon: Feather,
      subjectColor: 'text-emerald-600 bg-emerald-50 border-emerald-200/80',
      chapterNumber: 2,
      titleBn: 'সমাস, কারক ও উপসর্গ',
      topicsCount: 0,
      mcqsCount: 0,
      notesCount: 0,
      progressPercentage: 0,
      isCompleted: false,
      keyTopicsBn: ['দ্বন্দ্ব ও বহুব্রীহি সমাস', 'কারক ও বিভক্তি', 'তৎসম ও বাংলা উপসর্গ'],
    },

    // --- ইংরেজি (English) ---
    {
      id: 'eng_ch1',
      subjectId: 'english',
      subjectNameBn: 'ইংরেজি',
      subjectIcon: BookOpen,
      subjectColor: 'text-indigo-600 bg-indigo-50 border-indigo-200/80',
      chapterNumber: 1,
      titleBn: 'Parts of Speech & Identification',
      topicsCount: 0,
      mcqsCount: 0,
      notesCount: 0,
      progressPercentage: 0,
      isCompleted: false,
      keyTopicsBn: ['Noun vs Adjective', 'Gerund & Participles', 'Prepositions'],
    },

    // --- ICT ---
    {
      id: 'ict_ch1',
      subjectId: 'ict',
      subjectNameBn: 'তথ্য প্রযুক্তি',
      subjectIcon: Cpu,
      subjectColor: 'text-cyan-600 bg-cyan-50 border-cyan-200/80',
      chapterNumber: 1,
      titleBn: 'সংখ্যা পদ্ধতি ও ডিজিটাল লজিক',
      topicsCount: 0,
      mcqsCount: 0,
      notesCount: 0,
      progressPercentage: 0,
      isCompleted: false,
      keyTopicsBn: ['বাইনারি ও হেক্সাডেসিমেল', '২ এর পরিপূরক', 'লজিক গেইট ও বুলিয়ান'],
    },

    // --- চাকরি ও বিসিএস (Job Prep) ---
    {
      id: 'job_ch1',
      subjectId: 'job_prep',
      subjectNameBn: 'বিসিএস প্রশ্নব্যাংক',
      subjectIcon: Briefcase,
      subjectColor: 'text-rose-600 bg-rose-50 border-rose-200/80',
      chapterNumber: 1,
      titleBn: 'বিসিএস প্রিলিমিনারি বিগত সমাধান (৩৫-৪৫তম)',
      topicsCount: 0,
      mcqsCount: 0,
      notesCount: 0,
      progressPercentage: 0,
      isCompleted: false,
      keyTopicsBn: ['৪৫তম ও ৪৪তম সমাধান', '৪৩তম ও ৪২তম সমাধান', 'শর্ট ট্রিকস'],
    },

    // --- বিজ্ঞান (Science) ---
    {
      id: 'sci_ch1',
      subjectId: 'science',
      subjectNameBn: 'সাধারণ বিজ্ঞান',
      subjectIcon: Atom,
      subjectColor: 'text-purple-600 bg-purple-50 border-purple-200/80',
      chapterNumber: 1,
      titleBn: 'গতিবিদ্যা ও নিউটনের গতিসূত্র',
      topicsCount: 0,
      mcqsCount: 0,
      notesCount: 0,
      progressPercentage: 0,
      isCompleted: false,
      keyTopicsBn: ['বেগ ও ত্বরণ', 'নিউটনের তিনটি সূত্র', 'ভরবেগ সংরক্ষণ'],
    },
  ];

  const allChaptersList = rawChaptersList.map((ch) => {
    const liveTopics = hierarchyService.getTopics(ch.subjectId, true);
    const liveQuestions = questionBankService.getQuestions({ subjectId: ch.subjectId, status: 'published' });
    return {
      ...ch,
      topicsCount: liveTopics.length,
      mcqsCount: liveQuestions.length,
    };
  });

  const subjectFilterOptions = [
    { id: 'all', labelBn: 'সকল অধ্যায়' },
    { id: 'math', labelBn: 'গণিত' },
    { id: 'gk', labelBn: 'সাধারণ জ্ঞান' },
    { id: 'bangla', labelBn: 'বাংলা' },
    { id: 'english', labelBn: 'ইংরেজি' },
    { id: 'ict', labelBn: 'ICT' },
    { id: 'job_prep', labelBn: 'চাকরি প্রস্তুতি' },
    { id: 'science', labelBn: 'বিজ্ঞান' },
  ];

  const filteredChapters = selectedSubjectFilter === 'all'
    ? allChaptersList
    : allChaptersList.filter((ch) => ch.subjectId === selectedSubjectFilter);

  const handleChapterClick = (chapterItem: ChapterDisplayItem) => {
    const parentSub = subjectsData.find((s) => s.id === chapterItem.subjectId) || subjectsData[0];
    if (onSelectSubject) {
      onSelectSubject(parentSub);
    } else {
      onNavigate('chapters');
    }
  };

  return (
    <EditableElement
      elementKey="home_chapter_preparation_section"
      titleBn="হোম অধ্যায়ভিত্তিক প্রস্তুতি সেকশন"
      type="section"
    >
      <section className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/85 p-3.5 sm:p-4 shadow-xs hover:shadow-sm transition-all duration-200 space-y-3">
        {/* Section Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500/15 to-indigo-500/20 border border-blue-400/30 flex items-center justify-center text-blue-700 shadow-2xs shrink-0">
            <Layers className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                অধ্যায় ভিত্তিক প্রস্তুতি
              </h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/60">
                টপিক অনুযায়ী প্র্যাকটিস
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium leading-tight mt-0.5 truncate">
              প্রতিটি অধ্যায়ের টপিকভিত্তিক লেকচার, রিভিশন নোট ও আনলিমিটেড এমসিকিউ টেস্ট
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('subjects')}
          className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100/80 px-2.5 py-1.5 rounded-xl transition-all shrink-0 cursor-pointer active:scale-95"
          title="সকল অধ্যায় দেখুন"
        >
          <span>সব দেখুন</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
        {subjectFilterOptions.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setSelectedSubjectFilter(opt.id)}
            className={`px-3 py-1 rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer text-xs ${
              selectedSubjectFilter === opt.id
                ? 'bg-blue-600 text-white shadow-2xs shadow-blue-600/30'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
            }`}
          >
            {opt.labelBn}
          </button>
        ))}
      </div>

      {/* Chapters Grid (2 Columns Mobile, 3/4 Desktop) */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
        {filteredChapters.map((chapter) => {
          const SubIcon = chapter.subjectIcon;
          return (
            <div
              key={chapter.id}
              onClick={() => handleChapterClick(chapter)}
              className="group relative p-3 rounded-2xl border border-slate-200/90 hover:border-blue-300 bg-slate-50/50 hover:bg-white shadow-2xs hover:shadow-xs transition-all duration-150 cursor-pointer flex flex-col justify-between gap-2.5 active:scale-98"
            >
              <div className="space-y-1.5">
                {/* Subject & Chapter tag */}
                <div className="flex items-center justify-between gap-1.5">
                  <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border flex items-center gap-1 ${chapter.subjectColor}`}>
                    <SubIcon className="w-3 h-3" />
                    <span>{chapter.subjectNameBn}</span>
                  </span>
                  <span className="text-[10px] font-bold text-slate-500">
                    অধ্যায় {chapter.chapterNumber.toString().padStart(2, '0')}
                  </span>
                </div>

                {/* Chapter Title */}
                <h3 className="text-xs sm:text-xs font-bold text-slate-900 group-hover:text-blue-900 transition-colors leading-snug line-clamp-2">
                  {chapter.titleBn}
                </h3>

                {/* Topics Badges */}
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {chapter.keyTopicsBn.slice(0, 2).map((top, idx) => (
                    <span
                      key={idx}
                      className="text-[9px] font-medium px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded-md line-clamp-1"
                    >
                      {top}
                    </span>
                  ))}
                </div>

                {/* Metadata: Topics count & MCQ count */}
                <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                  <span>{chapter.topicsCount}টি টপিক</span>
                  <span className="font-semibold text-blue-700">{chapter.mcqsCount} টি MCQ</span>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-slate-200/80 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-blue-600 h-full rounded-full transition-all duration-300"
                    style={{ width: `${chapter.progressPercentage}%` }}
                  />
                </div>
              </div>

              {/* Action row */}
              <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[10px] font-bold text-blue-600 group-hover:text-blue-800">
                <span>অনুশীলন শুরু করুন</span>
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
