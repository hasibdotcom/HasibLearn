import React, { useState, useMemo } from 'react';
import {
  Search,
  BookOpen,
  Layers,
  Video,
  FileText,
  Users,
  Award,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { ScreenType, MCQQuestion, Course, ClassItem, TeacherProfile } from '../../types';
import { subjectsData } from '../../data/mockData';
import { questionBankService } from '../../services/questionBankService';
import { courseService } from '../../services/courseService';
import { examService } from '../../services/examService';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
import { MathMarkdownRenderer } from '../common/MathMarkdownRenderer';
import { usePersistentDraft } from '../../hooks/usePersistentDraft';

interface SearchScreenProps {
  onNavigate: (screen: ScreenType) => void;
  onSelectClass: (classItem: ClassItem) => void;
  onSelectCourse: (course: Course) => void;
  onSelectSubject: (subjectId: string) => void;
}

export const SearchScreen: React.FC<SearchScreenProps> = ({
  onNavigate,
  onSelectClass,
  onSelectCourse,
  onSelectSubject,
}) => {
  const { isEditModeActive } = useEditablePage(
    {
      pageKey: 'search',
      pageTitleBn: 'অনুসন্ধান ও ফিল্টার',
      pageType: 'search',
    },
    {
      pageTitleBn: 'অনুসন্ধান ও ফিল্টার',
      pageType: 'search',
    }
  );
  const [searchTerm, setSearchTerm] = usePersistentDraft<string>('search_screen_term', '');
  const [filterType, setFilterType] = usePersistentDraft<
    'all' | 'questions' | 'courses' | 'subjects' | 'exams'
  >('search_screen_filter', 'all');

  const term = searchTerm.trim().toLowerCase();

  const matchedQuestions = useMemo(() => {
    if (!term) return [];
    return questionBankService.getQuestions({ search: term }).slice(0, 8);
  }, [term]);

  const matchedCourses = useMemo(() => {
    if (!term) return [];
    return courseService.getCourses().filter(
      (c) =>
        c.titleBn.toLowerCase().includes(term) ||
        c.descriptionBn.toLowerCase().includes(term) ||
        c.teacherNameBn.toLowerCase().includes(term)
    );
  }, [term]);

  const matchedClasses = useMemo(() => {
    if (!term) return [];
    const allCourses = courseService.getCourses();
    const allClasses = allCourses.flatMap((c) => courseService.getClassesByCourse(c.id));
    return allClasses.filter(
      (cls) => cls.titleBn.toLowerCase().includes(term) || cls.teacherNameBn.toLowerCase().includes(term)
    );
  }, [term]);

  const matchedSubjects = useMemo(() => {
    if (!term) return [];
    return subjectsData.filter((s) => s.nameBn.toLowerCase().includes(term));
  }, [term]);

  const matchedExams = useMemo(() => {
    if (!term) return [];
    return examService.getAllExams().filter((e) => e.titleBn.toLowerCase().includes(term));
  }, [term]);

  const totalResults =
    matchedQuestions.length + matchedCourses.length + matchedClasses.length + matchedSubjects.length + matchedExams.length;

  return (
    <div className="min-h-screen bg-slate-50 pb-24 p-4 max-w-3xl mx-auto space-y-4">
      {/* Search Bar Input */}
      <EditableElement elementKey="search_bar_card" titleBn="সার্চ বার ও জনপ্রিয় কিওয়ার্ড সাজেশন" disableDirectClick>
      <div className="bg-white p-3.5 rounded-3xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-slate-600">স্মার্ট অনুসন্ধান</span>
          <AdminQuickEditToggle tone="light" compact />
        </div>
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            autoFocus
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="প্রশ্ন, বিষয়, অধ্যায়, ক্লাস বা শিক্ষক অনুসন্ধান করুন..."
            className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-700"
            >
              মুছুন
            </button>
          )}
        </div>

        {/* Quick Suggestion Tags */}
        {!searchTerm && (
          <div className="space-y-1.5 pt-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              জনপ্রিয় অনুসন্ধান:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {['ক্যালকুলাস', 'পরাবৃত্ত', 'সমাস', 'নিউটনিয়ান বলবিদ্যা', 'মুক্তিযুদ্ধ', 'BCS English'].map((tag) => (
                <button
                  key={tag}
                  onClick={() => setSearchTerm(tag)}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-medium transition-colors"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      </EditableElement>

      {/* Results Section */}
      {searchTerm && (
        <div className="space-y-4 animate-in fade-in">
          <div className="text-xs font-bold text-slate-500">
            "{searchTerm}" এর জন্য {totalResults} টি ফলাফল পাওয়া গেছে:
          </div>

          {totalResults === 0 && (
            <div className="p-8 bg-white rounded-3xl border border-slate-200 text-center space-y-2">
              <p className="text-sm font-bold text-slate-800">কোনো ফলাফল পাওয়া যায়নি</p>
              <p className="text-xs text-slate-500">অন্য কোনো শব্দ বা বানান দিয়ে অনুসন্ধান করে দেখুন।</p>
            </div>
          )}

          {/* Matched Subjects */}
          {matchedSubjects.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider">বিষয়সমূহ</h3>
              <div className="grid grid-cols-2 gap-2">
                {matchedSubjects.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => {
                      onSelectSubject(s.id);
                      onNavigate('chapters');
                    }}
                    className="p-3 bg-white rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between cursor-pointer hover:border-blue-500"
                  >
                    <div className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-blue-600" />
                      <span className="text-xs font-bold text-slate-900">{s.nameBn}</span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Matched Courses & Classes */}
          {(matchedCourses.length > 0 || matchedClasses.length > 0) && (
            <div className="space-y-2">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider">ক্লাস ও কোর্স</h3>
              <div className="space-y-2">
                {matchedCourses.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => onSelectCourse(c)}
                    className="p-3 bg-white rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between cursor-pointer hover:border-blue-500"
                  >
                    <div className="flex items-center gap-3">
                      <img src={c.thumbnailUrl} alt={c.titleBn} className="w-12 h-12 rounded-xl object-cover" />
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 line-clamp-1">{c.titleBn}</h4>
                        <p className="text-[11px] text-slate-500">{c.teacherNameBn} • {c.totalClasses} টি ক্লাস</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </div>
                ))}

                {matchedClasses.map((cls) => (
                  <div
                    key={cls.id}
                    onClick={() => onSelectClass(cls)}
                    className="p-3 bg-white rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between cursor-pointer hover:border-blue-500"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                        <Video className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 line-clamp-1">{cls.titleBn}</h4>
                        <p className="text-[11px] text-slate-500">{cls.teacherNameBn} • {cls.durationMinutes} মিনিট</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Matched Questions */}
          {matchedQuestions.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider">প্রশ্নব্যাংক</h3>
              <div className="space-y-2">
                {matchedQuestions.map((q) => (
                  <div
                    key={q.id}
                    onClick={() => onNavigate('question_bank')}
                    className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-xs cursor-pointer hover:border-blue-500 space-y-1.5"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-bold">
                        {q.subjectNameBn}
                      </span>
                      {q.previousExamTag && (
                        <span className="text-[10px] bg-amber-50 text-amber-800 px-2 py-0.5 rounded font-bold">
                          {q.previousExamTag}
                        </span>
                      )}
                    </div>
                    <div className="font-math text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug">
                      <MathMarkdownRenderer content={q.questionBn} inline />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
