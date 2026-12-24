import React, { useState, useMemo, useEffect } from 'react';
import {
  Sliders,
  Play,
  Shuffle,
  Layers,
  Clock,
  Sparkles,
  CheckCircle2,
  ShieldAlert,
  ArrowLeft,
  Target,
  Hash,
} from 'lucide-react';
import { Exam, MCQQuestion, ScreenType, QuestionDifficulty } from '../../types';
import { subjectsData, chaptersData } from '../../data/mockData';
import { questionBankService } from '../../services/questionBankService';
import { universalFormatService } from '../../services/universalFormatService';
import { PremiumSelect } from '../common/PremiumSelect';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { usePersistentDraft } from '../../hooks/usePersistentDraft';
import { toBengaliDigits } from '../../utils/bengali';

interface CustomExamCreatorScreenProps {
  onStartExam: (exam: Exam) => void;
  onNavigate: (screen: ScreenType) => void;
}

const SUBJECT_KEYWORDS: Record<string, string[]> = {
  bangla: ['বাংলা', 'bangla', 'সাহিত্য', 'ব্যাকরণ'],
  english: ['ইংরেজি', 'english', 'grammar', 'literature'],
  math: ['গণিত', 'math', 'বীজগণিত', 'জ্যামিতি', 'পাটিগণিত'],
  bangladesh: ['বাংলাদেশ', 'bangladesh', 'সংবিধান', 'মুক্তিযুদ্ধ'],
  international: ['আন্তর্জাতিক', 'international'],
  science: ['বিজ্ঞান', 'science', 'পদার্থ', 'রসায়ন', 'জীব'],
  ict: ['কম্পিউটার', 'তথ্যপ্রযুক্তি', 'ict', 'computer'],
  geography: ['ভূগোল', 'geography', 'পরিবেশ'],
  ethics: ['নৈতিকতা', 'মূল্যবোধ', 'সুশাসন', 'ethics'],
  mental_ability: ['মানসিক দক্ষতা', 'mental'],
};

function mapDifficultyBn(diff?: string): QuestionDifficulty {
  if (diff === 'easy' || diff === 'সহজ') return 'সহজ';
  if (diff === 'hard' || diff === 'কঠিন') return 'কঠিন';
  return 'মাঝারি';
}

function convertUniversalPoolQuestions(): MCQQuestion[] {
  const formats = universalFormatService.getAllFormats(false);
  const seen = new Set<string>();
  const collected: MCQQuestion[] = [];

  for (const fmt of formats) {
    const qs = Array.isArray(fmt.questions) ? fmt.questions : [];
    const metaSubjectId =
      typeof fmt.metadata?.subjectId === 'string' ? fmt.metadata.subjectId : '';

    for (const q of qs) {
      if (!q || !q.questionBn || !Array.isArray(q.optionsBn) || q.optionsBn.length < 2) continue;
      if (q.status === 'draft' || q.status === 'archived' || q.isDeleted) continue;
      const key = q.questionBn.trim().toLowerCase().slice(0, 120);
      if (!key || seen.has(key)) continue;
      seen.add(key);

      const hint = `${metaSubjectId} ${fmt.key || ''} ${fmt.titleBn || ''} ${fmt.subtitleBn || ''} ${(q.tags || []).join(' ')} ${q.questionBn}`.toLowerCase();
      let inferredSubject = metaSubjectId || 'general';
      if (inferredSubject === 'general' || !SUBJECT_KEYWORDS[inferredSubject]) {
        for (const [subId, kws] of Object.entries(SUBJECT_KEYWORDS)) {
          if (kws.some((kw) => hint.includes(kw))) {
            inferredSubject = subId;
            break;
          }
        }
      }

      const correctIdx = typeof q.correctIndex === 'number' ? q.correctIndex : 0;
      const isBcs =
        fmt.key?.toLowerCase().includes('bcs') ||
        fmt.titleBn?.toLowerCase().includes('বিসিএস') ||
        fmt.titleEn?.toLowerCase().includes('bcs');

      collected.push({
        id: q.id || `uf_${fmt.id}_${collected.length}`,
        subjectId: inferredSubject,
        topicId: fmt.id,
        chapterId: fmt.id,
        questionText: q.questionBn,
        questionImage: q.imageUrl,
        options: q.optionsBn,
        correctAnswer: correctIdx,
        correctOptionIndex: correctIdx,
        explanation: q.explanationBn || '',
        difficulty: mapDifficultyBn(q.difficulty),
        examType: isBcs ? 'BCS' : 'Job',
        examCategory: isBcs ? 'BCS' : 'Job',
        examName: fmt.titleBn,
        examAppearances: Array.isArray(q.examAppearances) ? q.examAppearances : undefined,
        tags: q.tags,
      } as MCQQuestion);
    }
  }
  return collected;
}

export const CustomExamCreatorScreen: React.FC<CustomExamCreatorScreenProps> = ({
  onStartExam,
  onNavigate,
}) => {
  useEditablePage({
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
    'all'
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
  const [poolTick, setPoolTick] = useState(0);

  useEffect(() => {
    const unsub = universalFormatService.subscribe(() => setPoolTick((v) => v + 1));
    return () => unsub();
  }, []);

  const availableChapters = useMemo(() => {
    if (selectedSubject === 'all') return [];
    return chaptersData[selectedSubject] || [];
  }, [selectedSubject]);

  const combinedPool = useMemo(() => {
    const qbQuestions = questionBankService.getQuestions({});
    const ufQuestions = convertUniversalPoolQuestions();
    const seen = new Set<string>();
    const merged: MCQQuestion[] = [];
    for (const q of [...qbQuestions, ...ufQuestions]) {
      const k = (q.questionText || '').trim().toLowerCase().slice(0, 120);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      merged.push(q);
    }
    return merged;
  }, [poolTick]);

  const matchingQuestions = useMemo(() => {
    return combinedPool.filter((q) => {
      if (selectedSubject !== 'all' && q.subjectId !== selectedSubject) {
        // Also match by keywords in case subject ID differs
        const kws = SUBJECT_KEYWORDS[selectedSubject] || [];
        const hay = `${q.subjectId || ''} ${q.chapterId || ''} ${q.questionText || ''}`.toLowerCase();
        if (!kws.some((kw) => hay.includes(kw))) return false;
      }
      if (selectedChapter !== 'all' && q.chapterId !== selectedChapter) return false;
      if (selectedDifficulty !== 'all' && q.difficulty && q.difficulty !== selectedDifficulty) return false;
      if (
        selectedCategory !== 'all' &&
        (q.examCategory || q.examType) &&
        (q.examCategory || q.examType) !== selectedCategory
      )
        return false;
      return true;
    });
  }, [combinedPool, selectedSubject, selectedChapter, selectedDifficulty, selectedCategory]);

  const handleLaunchExam = () => {
    let pool = matchingQuestions.length > 0 ? [...matchingQuestions] : [...combinedPool];
    if (pool.length === 0) {
      pool = questionBankService.getRandomQuestions(questionCount);
    }
    if (randomizeQuestions) {
      pool = pool.sort(() => Math.random() - 0.5);
    }
    const finalQuestions = pool.slice(0, questionCount);
    if (finalQuestions.length === 0) return;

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

  const activePoolCount = matchingQuestions.length > 0 ? matchingQuestions.length : combinedPool.length;
  const effectiveExamCount = Math.min(questionCount, activePoolCount || questionCount);

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#F1F5F9] dark:bg-[#080F1E] pb-24 font-hind">
      {/* Premier Jewel Header */}
      <EditableElement
        elementKey="custom_exam_header"
        titleBn="কাস্টম পরীক্ষা ক্রিয়েটর হেডার"
        type="header"
        initialData={{ titleBn: 'কাস্টম পরীক্ষা তৈরি করুন', subtitleBn: 'নিজের পছন্দমতো বিষয়, প্রশ্ন সংখ্যা ও সময় সাজান' }}
        disableDirectClick
      >
        <div className="relative overflow-hidden bg-gradient-to-br from-[#064E3B] via-[#0F4C5C] to-[#1E1B4B] text-white px-4 pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+1rem)] pb-5 rounded-b-[1.75rem] shadow-lg">
          <div className="pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-full bg-[radial-gradient(circle,rgba(52,211,153,0.28)_0%,transparent_70%)]" />
          <div className="pointer-events-none absolute -bottom-12 -left-10 w-44 h-44 rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.26)_0%,transparent_70%)]" />

          <div className="max-w-3xl mx-auto relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-white/14 border border-white/25 flex items-center justify-center shrink-0 shadow-inner">
                <Sliders className="w-5 h-5 text-emerald-200" />
              </div>
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 text-[10px] font-black tracking-wide text-amber-300 uppercase">
                  <Sparkles className="w-3 h-3" />
                  <span>স্মার্ট এক্সাম স্টুডিও</span>
                </span>
                <h1 className="text-lg sm:text-xl font-black leading-tight truncate">
                  কাস্টম পরীক্ষা তৈরি করুন
                </h1>
                <p className="text-[11px] sm:text-xs text-emerald-100/90 mt-0.5 truncate">
                  নিজের পছন্দমতো বিষয়, প্রশ্ন সংখ্যা ও সময় নির্ধারণ করুন
                </p>
              </div>
            </div>
          </div>

          {/* Live Pool Stat Pill Strip */}
          <div className="max-w-3xl mx-auto relative z-10 mt-3.5 grid grid-cols-3 gap-2 text-center">
            <div className="px-2.5 py-2 rounded-xl bg-white/12 border border-white/15">
              <span className="block text-sm sm:text-base font-black text-emerald-200 tabular-nums">
                {toBengaliDigits(activePoolCount)}
              </span>
              <span className="text-[10px] font-semibold text-white/80">মোট প্রশ্ন পুল</span>
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-white/12 border border-white/15">
              <span className="block text-sm sm:text-base font-black text-amber-200 tabular-nums">
                {toBengaliDigits(effectiveExamCount)}
              </span>
              <span className="text-[10px] font-semibold text-white/80">পরীক্ষার প্রশ্ন</span>
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-white/12 border border-white/15">
              <span className="block text-sm sm:text-base font-black text-sky-200 tabular-nums">
                {toBengaliDigits(durationMinutes)} মি.
              </span>
              <span className="text-[10px] font-semibold text-white/80">মোট সময়</span>
            </div>
          </div>
        </div>
      </EditableElement>

      <div className="max-w-3xl mx-auto px-3 sm:px-4 -mt-3 space-y-3.5 relative z-10">
        <EditableElement
          elementKey="custom_exam_form"
          titleBn="পরীক্ষা তৈরির ফর্ম ও প্যারামিটার"
          type="card"
          disableDirectClick
        >
          <div className="bg-white dark:bg-[#111A2E] rounded-2xl p-4 sm:p-5 border border-slate-200/85 dark:border-[#24324E] shadow-sm space-y-4">
            {/* Exam Title */}
            <div>
              <label className="text-[11.5px] font-extrabold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 mb-1.5">
                <Target className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>পরীক্ষার শিরোনাম</span>
              </label>
              <input
                type="text"
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="পরীক্ষার নাম লিখুন..."
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#0B1221] border border-slate-200 dark:border-[#2B3A5A] rounded-xl text-sm font-semibold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-all"
              />
            </div>

            {/* Subject & Chapter */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <PremiumSelect
                label="বিষয় নির্বাচন করুন"
                value={selectedSubject}
                onChange={(val) => {
                  setSelectedSubject(String(val));
                  setSelectedChapter('all');
                }}
                options={[
                  { value: 'all', label: 'সকল বিষয় (মিশ্রিত)' },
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
                  { value: 'all', label: 'সকল অধ্যায়' },
                  ...availableChapters.map((c) => ({
                    value: c.id,
                    label: c.titleBn,
                  })),
                ]}
                title="অধ্যায় নির্বাচন করুন"
                placeholder="সকল অধ্যায়"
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
                  { value: 'BCS', label: 'বিসিএস (BCS)' },
                  { value: 'Job', label: 'সরকারি ও ব্যাংক চাকরি' },
                  { value: 'Admission', label: 'বিশ্ববিদ্যালয় ভর্তি' },
                  { value: 'SSC', label: 'এসএসসি (SSC)' },
                  { value: 'HSC', label: 'এইচএসসি (HSC)' },
                ]}
                title="পরীক্ষার ক্যাটাগরি নির্বাচন করুন"
                placeholder="ক্যাটাগরি সিলেক্ট করুন"
              />

              <PremiumSelect
                label="কঠিন্য মাত্রা"
                value={selectedDifficulty}
                onChange={(val) => setSelectedDifficulty(val as QuestionDifficulty | 'all')}
                options={[
                  { value: 'all', label: 'সকল মাত্রা (মিশ্রিত)' },
                  { value: 'সহজ', label: 'সহজ প্রশ্নসমূহ' },
                  { value: 'মাঝারি', label: 'মাঝারি প্রশ্নসমূহ' },
                  { value: 'কঠিন', label: 'কঠিন প্রশ্নসমূহ' },
                ]}
                title="কঠিন্য মাত্রা নির্বাচন করুন"
                searchable={false}
              />
            </div>

            {/* Question Count Selector */}
            <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-800/45 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11.5px] font-extrabold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                  <Hash className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>প্রশ্ন সংখ্যা</span>
                </label>
                <span className="text-[11.5px] font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                  {toBengaliDigits(questionCount)} টি প্রশ্ন
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {[5, 10, 15, 20, 25, 30].map((num) => {
                  const active = questionCount === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setQuestionCount(num)}
                      className={`py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer tabular-nums ${
                        active
                          ? 'bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-sm scale-[1.03]'
                          : 'bg-white dark:bg-[#0B1221] text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 hover:border-emerald-400'
                      }`}
                    >
                      {toBengaliDigits(num)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Duration Selector */}
            <div className="p-3 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/25 border border-indigo-200/70 dark:border-indigo-800/45 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11.5px] font-extrabold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>পরীক্ষার সময়</span>
                </label>
                <span className="text-[11.5px] font-black text-indigo-700 dark:text-indigo-300 tabular-nums">
                  {toBengaliDigits(durationMinutes)} মিনিট
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {[5, 10, 15, 20, 30, 45].map((mins) => {
                  const active = durationMinutes === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setDurationMinutes(mins)}
                      className={`py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer tabular-nums ${
                        active
                          ? 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm scale-[1.03]'
                          : 'bg-white dark:bg-[#0B1221] text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 hover:border-indigo-400'
                      }`}
                    >
                      {toBengaliDigits(mins)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Negative Marking */}
            <div className="space-y-1.5">
              <label className="text-[11.5px] font-extrabold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>নেগেটিভ মার্কিং (প্রতি ভুল উত্তরে কর্তন)</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { rate: 0, label: 'নেই (০)' },
                  { rate: 0.25, label: '০.২৫ (স্ট্যান্ডার্ড)' },
                  { rate: 0.5, label: '০.৫০ (বিসিএস)' },
                ].map((item) => {
                  const active = negativeMarking === item.rate;
                  return (
                    <button
                      key={item.rate}
                      type="button"
                      onClick={() => setNegativeMarking(item.rate)}
                      className={`py-2.5 px-2 rounded-xl text-[11.5px] font-extrabold border transition-all cursor-pointer text-center ${
                        active
                          ? 'bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/60 dark:to-orange-950/40 border-amber-500 text-amber-900 dark:text-amber-200 shadow-2xs'
                          : 'bg-slate-50 dark:bg-[#0B1221] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-amber-300'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Randomize Switch Row */}
            <label className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1221] border border-slate-200/80 dark:border-slate-800 cursor-pointer">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
                <Shuffle className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>প্রশ্নের ক্রম এলোমেলো করুন</span>
              </div>
              <input
                type="checkbox"
                checked={randomizeQuestions}
                onChange={(e) => setRandomizeQuestions(e.target.checked)}
                className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
              />
            </label>

            {/* Live Pool Indicator */}
            <div className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/35 border border-emerald-200/80 dark:border-emerald-800/50 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="text-xs font-bold text-emerald-950 dark:text-emerald-100 truncate">
                  {matchingQuestions.length > 0
                    ? `নির্বাচিত বিষয়ে ${toBengaliDigits(matchingQuestions.length)}টি প্রশ্ন প্রস্তুত`
                    : `মোট পুল থেকে ${toBengaliDigits(combinedPool.length)}টি প্রশ্ন প্রস্তুত`}
                </span>
              </div>
              <Layers className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('question_bank')}
                className="w-[30%] py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>বাতিল</span>
              </button>
              <button
                type="button"
                onClick={handleLaunchExam}
                disabled={activePoolCount === 0}
                className="flex-1 py-3 bg-gradient-to-r from-[#059669] via-[#0D9488] to-[#0284C7] hover:brightness-105 text-white rounded-xl text-xs sm:text-sm font-black shadow-md shadow-emerald-600/25 flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>এখনই পরীক্ষা শুরু করুন</span>
              </button>
            </div>
          </div>
        </EditableElement>
      </div>
    </div>
  );
};
