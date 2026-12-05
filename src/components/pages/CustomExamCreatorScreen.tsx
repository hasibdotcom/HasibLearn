import React, { useState, useMemo } from 'react';
import {
  Sliders,
  Play,
  CheckCircle2,
  Clock,
  HelpCircle,
  Sparkles,
  Layers,
  BookOpen,
  Shuffle,
  Award,
} from 'lucide-react';
import { Exam, MCQQuestion, ScreenType, Subject, QuestionDifficulty } from '../../types';
import { subjectsData, chaptersData } from '../../data/mockData';
import { questionBankService } from '../../services/questionBankService';
import { PremiumSelect } from '../common/PremiumSelect';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { usePersistentDraft } from '../../hooks/usePersistentDraft';

interface CustomExamCreatorScreenProps {
  onStartExam: (exam: Exam) => void;
  onNavigate: (screen: ScreenType) => void;
}

export const CustomExamCreatorScreen: React.FC<CustomExamCreatorScreenProps> = ({
  onStartExam,
  onNavigate,
}) => {
  const { isEditModeActive } = useEditablePage({
    pageKey: 'custom_exam_creator',
    pageTitleBn: 'কাস্টম পরীক্ষা ক্রিয়েটর',
    pageType: 'custom_exam_creator',
  });

  const [examTitle, setExamTitle] = usePersistentDraft<string>(
    'custom_exam_title',
    'আমার কাস্টম প্র্যাকটিস পরীক্ষা'
  );
  const [selectedSubject, setSelectedSubject] = usePersistentDraft<string>(
    'custom_exam_subject',
    'math'
  );
  const [selectedChapter, setSelectedChapter] = usePersistentDraft<string>(
    'custom_exam_chapter',
    'all'
  );
  const [selectedDifficulty, setSelectedDifficulty] = usePersistentDraft<
    QuestionDifficulty | 'all'
  >('custom_exam_difficulty', 'all');
  const [selectedCategory, setSelectedCategory] = usePersistentDraft<string>(
    'custom_exam_category',
    'all'
  );
  const [questionCount, setQuestionCount] = usePersistentDraft<number>('custom_exam_count', 10);
  const [durationMinutes, setDurationMinutes] = usePersistentDraft<number>(
    'custom_exam_duration',
    15
  );
  const [negativeMarking, setNegativeMarking] = usePersistentDraft<number>(
    'custom_exam_neg_mark',
    0.25
  );
  const [randomizeQuestions, setRandomizeQuestions] = usePersistentDraft<boolean>(
    'custom_exam_rand_q',
    true
  );
  const [randomizeOptions, setRandomizeOptions] = usePersistentDraft<boolean>(
    'custom_exam_rand_opt',
    false
  );

  // Available chapters for selected subject
  const availableChapters = useMemo(() => {
    if (selectedSubject === 'all') return [];
    return chaptersData[selectedSubject] || [];
  }, [selectedSubject]);

  // Preview matching question count
  const matchingQuestions = useMemo(() => {
    return questionBankService.getQuestions({
      subjectId: selectedSubject === 'all' ? undefined : selectedSubject,
      chapterId: selectedChapter === 'all' ? undefined : selectedChapter,
      difficulty: selectedDifficulty === 'all' ? undefined : selectedDifficulty,
      examCategory: selectedCategory === 'all' ? undefined : selectedCategory,
    });
  }, [selectedSubject, selectedChapter, selectedDifficulty, selectedCategory]);

  const handleLaunchExam = () => {
    let pool = [...matchingQuestions];
    if (pool.length === 0) {
      pool = questionBankService.getRandomQuestions(questionCount);
    }

    if (randomizeQuestions) {
      pool = pool.sort(() => Math.random() - 0.5);
    }

    const finalQuestions = pool.slice(0, questionCount);

    const exam: Exam = {
      id: `custom_exam_${Date.now()}`,
      titleBn: examTitle || 'কাস্টম প্র্যাকটিস পরীক্ষা',
      category: 'subject_test',
      durationMinutes,
      totalQuestions: finalQuestions.length,
      totalMarks: finalQuestions.length,
      passMarks: Math.ceil(finalQuestions.length * 0.5),
      negativeMarking,
      questions: finalQuestions,
      tagBn: 'কাস্টম টেস্ট',
    };

    onStartExam(exam);
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24 p-4 max-w-3xl mx-auto space-y-4">
      {/* Header card */}
      <EditableElement
        elementKey="custom_exam_header"
        titleBn="কাস্টম পরীক্ষা ক্রিয়েটর হেডার"
        type="header"
        initialData={{ titleBn: 'কাস্টম পরীক্ষা তৈরি করুন', subtitleBn: 'নিজের পছন্দমতো বিষয়, প্রশ্ন সংখ্যা ও সময় নির্ধারণ করুন' }}
      >
        <div className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white p-5 rounded-3xl shadow-sm space-y-2">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-white/10 rounded-2xl">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-black">কাস্টম পরীক্ষা তৈরি করুন</h1>
              <p className="text-xs text-blue-100">নিজের পছন্দমতো বিষয়, প্রশ্ন সংখ্যা ও সময় নির্ধারণ করুন</p>
            </div>
          </div>
        </div>
      </EditableElement>

      <EditableElement
        elementKey="custom_exam_form"
        titleBn="পরীক্ষা তৈরির ফর্ম ও প্যারামিটার"
        type="card"
      >
        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-5">
          {/* Exam Title */}
          <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">পরীক্ষার নাম (Exam Title)</label>
          <input
            type="text"
            value={examTitle}
            onChange={(e) => setExamTitle(e.target.value)}
            placeholder="পরীক্ষার শিরোনাম লিখুন..."
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium text-slate-900 outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Subject & Chapter Selection */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <PremiumSelect
            label="বিষয় নির্বাচন করুন"
            value={selectedSubject}
            onChange={(val) => {
              setSelectedSubject(String(val));
              setSelectedChapter('all');
            }}
            options={[
              { value: 'all', label: 'সকল বিষয় (মিশ্রিত)' },
              ...subjectsData.map((s) => ({
                value: s.id,
                label: s.nameBn,
                labelEn: s.nameEn,
              })),
            ]}
            title="বিষয় নির্বাচন করুন"
            placeholder="বিষয় সিলেক্ট করুন"
          />

          <PremiumSelect
            label="অধ্যায় নির্বাচন করুন"
            value={selectedChapter}
            onChange={(val) => setSelectedChapter(String(val))}
            disabled={selectedSubject === 'all'}
            options={[
              { value: 'all', label: 'সকল অধ্যায়' },
              ...availableChapters.map((c) => ({
                value: c.id,
                label: c.titleBn,
              })),
            ]}
            title="অধ্যায় নির্বাচন করুন"
            placeholder="সকল অধ্যায়"
          />
        </div>

        {/* Category & Difficulty */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <PremiumSelect
            label="পরীক্ষার ক্যাটাগরি"
            value={selectedCategory}
            onChange={(val) => setSelectedCategory(String(val))}
            options={[
              { value: 'all', label: 'যেকোনো ক্যাটাগরি' },
              { value: 'SSC', label: 'এসএসসি (SSC)' },
              { value: 'HSC', label: 'এইচএসসি (HSC)' },
              { value: 'Admission', label: 'বিশ্ববিদ্যালয় ভর্তি' },
              { value: 'BCS', label: 'বিসিএস (BCS)' },
              { value: 'Job', label: 'সরকারি ও ব্যাংক চাকরি' },
            ]}
            title="পরীক্ষার ক্যাটাগরি নির্বাচন করুন"
            placeholder="ক্যাটাগরি সিলেক্ট করুন"
          />

          <PremiumSelect
            label="কঠিন্য মাত্রা"
            value={selectedDifficulty}
            onChange={(val) => setSelectedDifficulty(val as QuestionDifficulty | 'all')}
            options={[
              { value: 'all', label: 'সকল মাত্রা (সহজ, মাঝারি ও কঠিন)' },
              { value: 'সহজ', label: 'সহজ প্রশ্নসমূহ' },
              { value: 'মাঝারি', label: 'মাঝারি প্রশ্নসমূহ' },
              { value: 'কঠিন', label: 'কঠিন প্রশ্নসমূহ' },
            ]}
            title="কঠিন্য মাত্রা নির্বাচন করুন"
            searchable={false}
          />
        </div>

        {/* Question Count Selector */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold text-slate-700">প্রশ্ন সংখ্যা (Total Questions)</label>
            <span className="text-xs font-extrabold text-blue-600">{questionCount} টি প্রশ্ন</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {[5, 10, 15, 20, 25, 30].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setQuestionCount(num)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  questionCount === num
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {num} টি
              </button>
            ))}
          </div>
        </div>

        {/* Duration Selector */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold text-slate-700">পরীক্ষার সময় (Duration)</label>
            <span className="text-xs font-extrabold text-blue-600">{durationMinutes} মিনিট</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {[5, 10, 15, 20, 30, 45].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setDurationMinutes(mins)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  durationMinutes === mins
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {mins} মিনিট
              </button>
            ))}
          </div>
        </div>

        {/* Negative Marking Rate */}
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1.5">নেগেটিভ মার্কিং (প্রতি ভুল উত্তরে কর্তন)</label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { rate: 0, label: 'নেগেটিভ মার্কিং নেই (০)' },
              { rate: 0.25, label: '০.২৫ নম্বর (স্ট্যান্ডার্ড)' },
              { rate: 0.5, label: '০.৫০ নম্বর (বিসিএস)' },
            ].map((item) => (
              <button
                key={item.rate}
                type="button"
                onClick={() => setNegativeMarking(item.rate)}
                className={`p-2.5 rounded-xl text-xs font-bold border transition-all text-center ${
                  negativeMarking === item.rate
                    ? 'bg-blue-50 border-blue-500 text-blue-800'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Additional Toggles */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 cursor-pointer">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
              <Shuffle className="w-4 h-4 text-blue-600" />
              <span>প্রশ্নের ক্রম এলোমেলো করুন (Randomize Order)</span>
            </div>
            <input
              type="checkbox"
              checked={randomizeQuestions}
              onChange={(e) => setRandomizeQuestions(e.target.checked)}
              className="w-4 h-4 accent-blue-600 rounded"
            />
          </label>
        </div>

        {/* Matching Pool Indicator */}
        <div className="p-3.5 bg-blue-50 rounded-2xl border border-blue-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-600" />
            <span className="text-xs font-bold text-blue-950">
              উপলব্ধ প্রশ্নব্যাংক পুল: {matchingQuestions.length} টি প্রশ্ন
            </span>
          </div>
          <span className="text-[11px] text-blue-700 font-medium">
            পরীক্ষায় অংশ নেবে {Math.min(questionCount, matchingQuestions.length || questionCount)} টি
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('question_bank')}
            className="w-1/3 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl text-xs font-bold transition-colors"
          >
            বাতিল
          </button>
          <button
            type="button"
            onClick={handleLaunchExam}
            className="w-2/3 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-2xl text-sm font-black shadow-md flex items-center justify-center gap-2 active:scale-98 transition-transform"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>এখনই পরীক্ষা শুরু করুন</span>
          </button>
        </div>
      </div>
    </EditableElement>
  </div>
);
};
