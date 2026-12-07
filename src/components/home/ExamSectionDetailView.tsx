import React, { useState } from 'react';
import {
  ArrowLeft,
  Search,
  ChevronRight,
  BookOpen,
  Sparkles,
  HelpCircle,
  CheckCircle2,
  Filter,
  Flame,
  Layers,
  Crown,
  Share2,
} from 'lucide-react';
import { CategoryCardData } from '../../data/hasibLearnExamSectionsData';
import { ScreenType, Subject } from '../../types';
import { subjectsData } from '../../data/mockData';
import { EditableElement } from '../cms/EditableElement';
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';

interface ExamSectionDetailViewProps {
  title: string;
  subtitle: string;
  items: CategoryCardData[];
  formatTag?: string;
  onBack: () => void;
  onNavigate: (screen: ScreenType) => void;
  onSelectSubject?: (subject: Subject) => void;
}

export const ExamSectionDetailView: React.FC<ExamSectionDetailViewProps> = ({
  title,
  subtitle,
  items,
  formatTag,
  onBack,
  onNavigate,
  onSelectSubject,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredItems = items.filter((item) =>
    item.titleBn.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.questionCountBn.includes(searchQuery)
  );

  const totalQuestions = items.reduce((acc, curr) => acc + curr.questionCount, 0);

  const handleCardClick = (item: CategoryCardData) => {
    // If it maps to an existing subject, select it
    if (onSelectSubject) {
      const matchedSubject = subjectsData.find(
        (s) =>
          s.id === item.filterParam ||
          s.nameBn.toLowerCase().includes(item.titleBn.toLowerCase()) ||
          item.titleBn.toLowerCase().includes(s.nameBn.toLowerCase())
      );
      if (matchedSubject) {
        onSelectSubject(matchedSubject);
      }
    }
    // Navigate to question bank
    onNavigate('question_bank');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 animate-in fade-in duration-200">
      {/* Top Sticky Header */}
      <EditableElement
        elementKey="exam_section_detail_header"
        titleBn="এক্সাম সেকশন হেডার ও সার্চ"
        type="header"
      >
        <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-2xs">
        <div className="max-w-4xl mx-auto px-4 py-3 sm:py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={onBack}
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer shrink-0 active:scale-95"
              aria-label="ফিরে যান"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate leading-tight">
                  {title}
                </h1>
                {formatTag && (
                  <span className="text-[10px] sm:text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
                    {formatTag}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 truncate leading-tight mt-0.5">
                {subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] sm:text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 block">
              মোট {totalQuestions.toLocaleString('bn-BD')} প্রশ্ন
            </span>
            <FormatAdminManageButton formatId={formatTag || 'fmt_job_bcs_preli'} variant="icon" />
          </div>
        </div>

        {/* Quick Search Field */}
        <div className="max-w-4xl mx-auto px-4 pb-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ক্যাটাগরি বা বিষয় খুঁজুন..."
              className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl bg-slate-100/90 border border-slate-200/80 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-hidden transition-all placeholder:text-slate-400"
            />
          </div>
        </div>
        </div>
      </EditableElement>

      {/* Main Grid View */}
      <EditableElement
        elementKey="exam_section_detail_grid"
        titleBn="এক্সাম সেকশন আইটেম গ্রিড"
        type="grid"
      >
        <div className="max-w-4xl mx-auto px-3.5 sm:px-4 pt-4 space-y-4">
          {/* 2-Column Grid of Category Cards */}
          <div className="grid grid-cols-2 gap-3 sm:gap-3.5">
            {filteredItems.map((item) => {
              const ItemIcon = item.icon;
              return (
                <div
                  key={item.id}
                  onClick={() => handleCardClick(item)}
                  className="group relative p-3 sm:p-3.5 rounded-2xl bg-white border border-slate-200/90 hover:border-blue-400/80 shadow-2xs hover:shadow-xs transition-all duration-200 cursor-pointer active:scale-[0.98] flex flex-col justify-between min-h-[92px] sm:min-h-[104px]"
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <div
                      className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${item.iconBgColor}`}
                    >
                      <ItemIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-transform group-hover:translate-x-0.5 shrink-0" />
                  </div>

                  <div className="mt-2.5">
                    <h3 className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-blue-600 line-clamp-1 transition-colors leading-tight">
                      {item.titleBn}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-500 font-medium mt-0.5">
                      {item.questionCountBn}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredItems.length === 0 && (
            <div className="text-center py-12 px-4 space-y-1.5">
              <Sparkles className="w-7 h-7 text-emerald-500 mx-auto" />
              <p className="text-sm font-bold text-slate-700">শিগগিরই নতুন বিষয় ও প্রশ্ন যুক্ত হচ্ছে!</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">হতাশ হবেন না, আমাদের একাডেমিক টিম দ্রুত নতুন ক্যাটাগরি ও প্রশ্ন যুক্ত করছেন।</p>
            </div>
          )}
        </div>
      </EditableElement>
    </div>
  );
};
