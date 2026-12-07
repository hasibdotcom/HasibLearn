import React, { useState, useEffect } from 'react';
import {
  X,
  Play,
  RotateCcw,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Clock,
  Award,
  ChevronRight,
  ChevronLeft,
  Bookmark,
  Flag,
  Sparkles,
  Layers,
  BarChart3,
  Check,
  AlertCircle,
} from 'lucide-react';
import {
  MCQQuestion,
  Subject,
  Topic,
  Subtopic,
  UserProfile,
  PracticeSessionConfig,
  PracticeResultSummary,
  QuestionDifficulty,
  ReportIssueType,
} from '../../types';
import { hierarchyService } from '../../services/hierarchyService';
import { questionBankService } from '../../services/questionBankService';
import { PremiumSelect } from '../common/PremiumSelect';
import { UniversalModal } from '../common/UniversalModal';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { EditableElement } from '../cms/EditableElement';
import { MathMarkdownRenderer } from '../common/MathMarkdownRenderer';
import { usePersistentDraft } from '../../hooks/usePersistentDraft';

interface PracticeModeModalProps {
  user: UserProfile | null;
  initialSubjectId?: string;
  initialTopicId?: string;
  initialSubtopicId?: string;
  onClose: () => void;
  onOpenReportModal?: (question: MCQQuestion) => void;
}

export const PracticeModeModal: React.FC<PracticeModeModalProps> = ({
  user,
  initialSubjectId = 'math',
  initialTopicId,
  initialSubtopicId,
  onClose,
  onOpenReportModal,
}) => {
  // Step: 'configure' | 'practicing' | 'result'
  const [step, setStep] = useState<'configure' | 'practicing' | 'result'>('configure');

  // Hierarchy selection state
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [subtopics, setSubtopics] = useState<Subtopic[]>([]);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(initialSubjectId);
  const [selectedTopicId, setSelectedTopicId] = useState<string>(initialTopicId || 'all');
  const [selectedSubtopicId, setSelectedSubtopicId] = useState<string>(initialSubtopicId || 'all');
  const [selectedExamType, setSelectedExamType] = useState<string>('all');
  const [selectedBcsYear, setSelectedBcsYear] = useState<string>('all');
  const [questionCount, setQuestionCount] = useState<number | 'all'>(10);
  const [selectedDifficulty, setSelectedDifficulty] = useState<'all' | QuestionDifficulty>('all');
  const [isRandomize, setIsRandomize] = useState<boolean>(true);

  // Practice state
  const [questions, setQuestions] = useState<MCQQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [revealedExplanations, setRevealedExplanations] = useState<Record<string, boolean>>({});
  const [timeSpentSeconds, setTimeSpentSeconds] = useState<number>(0);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);

  // Result summary
  const [resultSummary, setResultSummary] = useState<PracticeResultSummary | null>(null);
  const [filterError, setFilterError] = useState<string | null>(null);

  // Inline reporting modal
  const [reportingQ, setReportingQ] = useState<MCQQuestion | null>(null);
  const [reportIssueType, setReportIssueType] = useState<ReportIssueType>('wrong_answer');
  const reportDraftKey = reportingQ?.id ? `report_practice_${reportingQ.id}` : '';
  const [reportComment, setReportComment, clearReportDraft] = usePersistentDraft<string>(
    reportDraftKey,
    '',
    { enabled: Boolean(reportDraftKey) }
  );
  const [reportSubmitted, setReportSubmitted] = useState(false);

  // Load hierarchy
  useEffect(() => {
    const subs = hierarchyService.getSubjects(undefined, true);
    setSubjects(subs);
  }, []);

  useEffect(() => {
    if (selectedSubjectId && selectedSubjectId !== 'all') {
      const topList = hierarchyService.getTopics(selectedSubjectId, true);
      setTopics(topList);
      if (selectedTopicId !== 'all' && !topList.some((t) => t.id === selectedTopicId)) {
        setSelectedTopicId('all');
      }
    } else {
      setTopics([]);
      setSelectedTopicId('all');
    }
  }, [selectedSubjectId]);

  useEffect(() => {
    if (selectedTopicId && selectedTopicId !== 'all') {
      const subList = hierarchyService.getSubtopics(selectedTopicId, true);
      setSubtopics(subList);
      if (selectedSubtopicId !== 'all' && !subList.some((st) => st.id === selectedSubtopicId)) {
        setSelectedSubtopicId('all');
      }
    } else {
      setSubtopics([]);
      setSelectedSubtopicId('all');
    }
  }, [selectedTopicId]);

  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerRunning && step === 'practicing') {
      interval = setInterval(() => {
        setTimeSpentSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, step]);

  const handleStartPractice = () => {
    const config: PracticeSessionConfig = {
      subjectId: selectedSubjectId,
      topicId: selectedTopicId !== 'all' ? selectedTopicId : undefined,
      subtopicId: selectedSubtopicId !== 'all' ? selectedSubtopicId : undefined,
      examType: selectedExamType !== 'all' ? selectedExamType : undefined,
      bcsYear: selectedBcsYear !== 'all' ? selectedBcsYear : undefined,
      questionCount,
      difficulty: selectedDifficulty,
      randomize: isRandomize,
    };

    setFilterError(null);
    const practiceQuestions = questionBankService.generatePracticeQuestions(config);

    if (practiceQuestions.length === 0) {
      setFilterError('শিগগিরই এই সাবটপিক ও ফিল্টারে নতুন প্রশ্ন যুক্ত হচ্ছে! আমাদের একাডেমিক টিম প্রশ্ন প্রস্তুত করছেন — হতাশ হবেন না, আপাতত অন্য বিষয় বা সব টপিক নির্বাচন করে অনুশীলন চালিয়ে যান।');
      return;
    }

    setQuestions(practiceQuestions);
    setCurrentIndex(0);
    setSelectedAnswers({});
    setRevealedExplanations({});
    setTimeSpentSeconds(0);
    setIsTimerRunning(true);
    setStep('practicing');
  };

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    // If already answered, don't re-answer or allow instant review
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
    setRevealedExplanations((prev) => ({ ...prev, [questionId]: true }));

    // Record attempt for student history
    if (user) {
      questionBankService.recordAttempt(user.id, questionId, optionIndex, 5);
    }
  };

  const handleToggleBookmark = (qId: string) => {
    questionBankService.toggleBookmark(qId);
    setQuestions((prev) =>
      prev.map((q) => (q.id === qId ? { ...q, isBookmarked: !q.isBookmarked } : q))
    );
  };

  const handleFinishPractice = () => {
    setIsTimerRunning(false);

    let correct = 0;
    let incorrect = 0;
    let skipped = 0;

    questions.forEach((q) => {
      const selected = selectedAnswers[q.id];
      if (selected === undefined || selected === -1) {
        skipped++;
      } else if (selected === q.correctAnswer) {
        correct++;
      } else {
        incorrect++;
      }
    });

    const attemptedCount = correct + incorrect;
    const accuracy = attemptedCount > 0 ? Math.round((correct / attemptedCount) * 100) : 0;
    const score = +(correct - incorrect * 0.25).toFixed(2);

    const subObj = hierarchyService.getSubjectById(selectedSubjectId);
    const topObj = selectedTopicId !== 'all' ? hierarchyService.getTopicById(selectedTopicId) : undefined;
    const subtopObj = selectedSubtopicId !== 'all' ? hierarchyService.getSubtopicById(selectedSubtopicId) : undefined;

    const summary: PracticeResultSummary = {
      totalQuestions: questions.length,
      attemptedCount,
      correctCount: correct,
      incorrectCount: incorrect,
      skippedCount: skipped,
      score,
      accuracyPercentage: accuracy,
      totalTimeSpentSeconds: timeSpentSeconds,
      subjectNameBn: subObj?.nameBn || 'সাধারণ বিষয়',
      topicNameBn: topObj?.nameBn,
      subtopicNameBn: subtopObj?.nameBn,
      userAnswers: selectedAnswers,
      questions,
    };

    setResultSummary(summary);
    setStep('result');
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingQ || !reportComment.trim()) return;

    questionBankService.reportQuestion({
      questionId: reportingQ.id,
      questionText: reportingQ.questionText || reportingQ.questionBn || '',
      userId: user?.id || 'guest_user',
      userName: user?.name || 'শিক্ষার্থী',
      issueType: reportIssueType,
      comment: reportComment.trim(),
    });

    setReportSubmitted(true);
    setTimeout(() => {
      setReportingQ(null);
      clearReportDraft('');
      setReportSubmitted(false);
    }, 1200);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const currentQ = questions[currentIndex];

  return (
    <AdaptiveModalPortal isOpen onClose={onClose} baseZIndex={70} bottomSheetOnMobile>
      <div className="relative w-full max-w-2xl bg-white dark:bg-[#111A24] rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-full sm:max-h-[calc(100dvh-4rem)] animate-in fade-in zoom-in-[0.96] duration-200">
        {/* MODAL HEADER */}
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 text-white p-4 sm:p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/10 rounded-2xl">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <EditableElement
              elementKey="practice_modal_header"
              titleBn="প্র্যাকটিস মোড হেডার ও সাবটাইটেল"
              type="text"
              initialData={{
                titleBn: step === 'configure' ? 'প্র্যাকটিস মোড সেটআপ' : step === 'practicing' ? 'সরাসরি প্র্যাকটিস সেশন' : 'প্র্যাকটিস ফলাফল',
                subtitleBn: 'বিষয় ➔ টপিক ➔ সাবটপিক ভিত্তিক নির্ভুল স্ব-মূল্যায়ন',
                icon: 'Sparkles',
              }}
            >
              <div>
                <h2 className="text-base sm:text-lg font-black">
                  {step === 'configure'
                    ? 'প্র্যাকটিস মোড সেটআপ'
                    : step === 'practicing'
                    ? 'সরাসরি প্র্যাকটিস সেশন'
                    : 'প্র্যাকটিস ফলাফল'}
                </h2>
                <p className="text-xs text-emerald-100">
                  বিষয় ➔ টপিক ➔ সাবটপিক ভিত্তিক নির্ভুল স্ব-মূল্যায়ন
                </p>
              </div>
            </EditableElement>
          </div>

          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-full text-white/80 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* STEP 1: CONFIGURE PRACTICE */}
        {step === 'configure' && (
          <div className="p-4 sm:p-6 space-y-5 overflow-y-auto">
            {/* Subject Selector */}
            <PremiumSelect
              label="১. বিষয় নির্বাচন করুন (Select Subject)"
              value={selectedSubjectId}
              onChange={(val) => setSelectedSubjectId(String(val))}
              options={subjects.map((s) => {
                const count = s.questionsCount ?? (s as any).totalQuestions;
                return {
                  value: s.id,
                  label: s.nameBn,
                  labelEn: s.nameEn,
                  badge: count ? `${count}টি প্রশ্ন` : undefined,
                };
              })}
              title="বিষয় নির্বাচন করুন"
              subtitle="আপনার অনুশীলনের জন্য নির্দিষ্ট বিষয় সিলেক্ট করুন"
              placeholder="বিষয় নির্বাচন করুন..."
            />

            {/* Topic Selector */}
            <PremiumSelect
              label="২. টপিক নির্বাচন করুন (Select Topic)"
              value={selectedTopicId}
              onChange={(val) => setSelectedTopicId(String(val))}
              options={[
                { value: 'all', label: 'সকল টপিক (All Topics)' },
                ...topics.map((t) => {
                  const count = t.questionsCount ?? (t as any).totalQuestions;
                  return {
                    value: t.id,
                    label: t.nameBn,
                    labelEn: t.nameEn,
                    badge: count ? `${count}টি প্রশ্ন` : undefined,
                  };
                }),
              ]}
              title="টপিক নির্বাচন করুন"
              subtitle="নির্ধারিত বিষয়ের অধীনস্থ টপিক"
              placeholder="টপিক নির্বাচন করুন..."
            />

            {/* Subtopic Selector */}
            <PremiumSelect
              label="৩. সাবটপিক নির্বাচন করুন (Select Subtopic)"
              value={selectedSubtopicId}
              onChange={(val) => setSelectedSubtopicId(String(val))}
              disabled={selectedTopicId === 'all'}
              options={[
                {
                  value: 'all',
                  label:
                    selectedTopicId === 'all'
                      ? 'আগে টপিক সিলেক্ট করুন অথবা সকল সাবটপিক'
                      : 'সকল সাবটপিক (All Subtopics)',
                },
                ...subtopics.map((st) => {
                  const count = st.questionsCount ?? (st as any).totalQuestions;
                  return {
                    value: st.id,
                    label: st.nameBn,
                    badge: count ? `${count}টি প্রশ্ন` : undefined,
                  };
                }),
              ]}
              title="সাবটপিক নির্বাচন করুন"
              subtitle="আরও নিখুঁত অনুশীলনের জন্য সাবটপিক বাছাই করুন"
              placeholder="সকল সাবটপিক (All Subtopics)"
            />

            {/* Exam Type & BCS Year Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <PremiumSelect
                label="৪. পরীক্ষার ধরন (Exam Type)"
                value={selectedExamType}
                onChange={(val) => setSelectedExamType(String(val))}
                options={[
                  { value: 'all', label: 'সকল পরীক্ষা (All Exams)' },
                  { value: 'BCS', label: 'বিসিএস প্রিলিমিনারি (BCS)', badge: 'BCS' },
                  { value: 'Primary', label: 'প্রাথমিক শিক্ষক নিয়োগ (Primary)', badge: 'Primary' },
                  { value: 'Bank', label: 'ব্যাংক নিয়োগ (Bank)', badge: 'Bank' },
                  { value: 'Admission', label: 'বিশ্ববিদ্যালয় ভর্তি (Admission)', badge: 'Admission' },
                  { value: 'HSC', label: 'এইচএসসি (HSC)', badge: 'HSC' },
                  { value: 'SSC', label: 'এসএসসি (SSC)', badge: 'SSC' },
                ]}
                title="পরীক্ষার ধরন নির্বাচন করুন"
                placeholder="সকল পরীক্ষা"
              />

              <PremiumSelect
                label="৫. বিসিএস সাল/ব্যাচ (BCS Year)"
                value={selectedBcsYear}
                onChange={(val) => setSelectedBcsYear(String(val))}
                options={[
                  { value: 'all', label: 'সকল বিসিএস (All BCS)' },
                  { value: '৪৬তম BCS', label: '৪৬তম বিসিএস প্রিলিমিনারি' },
                  { value: '৪৫তম BCS', label: '৪৫তম বিসিএস প্রিলিমিনারি' },
                  { value: '৪৪তম BCS', label: '৪৪তম বিসিএস প্রিলিমিনারি' },
                  { value: '৪৩তম BCS', label: '৪৩তম বিসিএস প্রিলিমিনারি' },
                  { value: '৪১তম BCS', label: '৪১তম বিসিএস প্রিলিমিনারি' },
                  { value: '৪০তম BCS', label: '৪০তম বিসিএস প্রিলিমিনারি' },
                ]}
                title="বিসিএস ব্যাচ বা সাল নির্বাচন করুন"
                placeholder="সকল বিসিএস"
              />
            </div>

            {/* Config Grid: Questions Count, Difficulty & Random */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  প্রশ্নের সংখ্যা (Number of Questions)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[5, 10, 20, 'all'].map((count) => (
                    <button
                      key={String(count)}
                      type="button"
                      onClick={() => setQuestionCount(count as number | 'all')}
                      className={`py-2 rounded-xl text-xs font-bold transition-colors ${
                        questionCount === count
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      {count === 'all' ? 'সকল' : `${count} টি`}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  কঠিন্যের স্তর (Difficulty)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(['all', 'সহজ', 'মাঝারি', 'কঠিন'] as const).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setSelectedDifficulty(diff)}
                      className={`py-2 rounded-xl text-xs font-bold transition-colors ${
                        selectedDifficulty === diff
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      {diff === 'all' ? 'সকল' : diff}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Random shuffle toggle */}
            <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
              <div>
                <span className="text-xs font-bold text-slate-800 block">র‍্যান্ডম প্রশ্ন (Random Questions)</span>
                <span className="text-[11px] text-slate-500">প্রশ্নের ক্রম এলোমেলো করে প্র্যাকটিস করুন</span>
              </div>
              <input
                type="checkbox"
                checked={isRandomize}
                onChange={(e) => setIsRandomize(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded-md focus:ring-emerald-500"
              />
            </div>

            {filterError && (
              <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs font-bold text-amber-800 dark:text-amber-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>{filterError}</span>
              </div>
            )}

            {/* Start Button */}
            <button
              onClick={handleStartPractice}
              className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white rounded-2xl font-black text-sm shadow-md flex items-center justify-center gap-2 active:scale-98 transition-transform"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>প্র্যাকটিস শুরু করুন</span>
            </button>
          </div>
        )}

        {/* STEP 2: ACTIVE PRACTICE SESSION */}
        {step === 'practicing' && currentQ && (
          <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1 flex flex-col justify-between">
            {/* Top info bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 font-extrabold rounded-lg">
                    প্রশ্ন {currentIndex + 1} / {questions.length}
                  </span>
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[11px] font-semibold">
                    {currentQ.difficulty}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 text-slate-600 font-mono font-bold text-xs bg-slate-100 px-2.5 py-1 rounded-lg">
                    <Clock className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{formatTime(timeSpentSeconds)}</span>
                  </div>

                  <button
                    onClick={() => handleToggleBookmark(currentQ.id)}
                    className={`p-1.5 rounded-lg border transition-colors ${
                      currentQ.isBookmarked
                        ? 'bg-amber-50 border-amber-300 text-amber-600'
                        : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-600'
                    }`}
                    title="বুকমার্ক করুন"
                  >
                    <Bookmark className={`w-4 h-4 ${currentQ.isBookmarked ? 'fill-amber-500' : ''}`} />
                  </button>

                  <button
                    onClick={() => setReportingQ(currentQ)}
                    className="p-1.5 rounded-lg border bg-slate-50 border-slate-200 text-slate-400 hover:text-rose-600 transition-colors"
                    title="রিপোর্ট করুন"
                  >
                    <Flag className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-500 h-full transition-all duration-300"
                  style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
                />
              </div>
            </div>

              {/* Question Text */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-bold">
                <span>{currentQ.subjectNameBn}</span>
                <span>➔</span>
                <span>{currentQ.subtopicNameBn || currentQ.topicNameBn}</span>
              </div>
              <h3 className="font-math text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-relaxed">
                <MathMarkdownRenderer content={currentQ.questionText || currentQ.questionBn} inline />
              </h3>
              {currentQ.questionImage && (
                <img
                  src={currentQ.questionImage}
                  alt="Question Diagram"
                  className="max-h-48 rounded-xl border border-slate-200 object-contain mx-auto"
                />
              )}
            </div>

            {/* 4 Options */}
            <div className="space-y-3">
              {(currentQ.options || currentQ.optionsBn || []).map((opt, optIdx) => {
                const isSelected = selectedAnswers[currentQ.id] === optIdx;
                const hasAnswered = selectedAnswers[currentQ.id] !== undefined;
                const isCorrect = optIdx === currentQ.correctAnswer;

                let btnStyle = 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-900 dark:text-slate-100 hover:border-blue-300';
                if (hasAnswered) {
                  if (isCorrect) {
                    btnStyle = 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-950 dark:text-emerald-100 ring-2 ring-emerald-400/20';
                  } else if (isSelected) {
                    btnStyle = 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-950 dark:text-rose-100 ring-2 ring-rose-400/20';
                  } else {
                    btnStyle = 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300';
                  }
                }

                return (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() => handleSelectOption(currentQ.id, optIdx)}
                    className={`w-full p-3.5 sm:p-4 rounded-2xl border-2 text-left text-sm sm:text-base font-semibold flex items-center justify-between gap-3 transition-all ${btnStyle}`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                          hasAnswered && isCorrect
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : hasAnswered && isSelected && !isCorrect
                            ? 'bg-rose-600 text-white shadow-xs'
                            : 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-600'
                        }`}
                      >
                        {['ক', 'খ', 'গ', 'ঘ'][optIdx]}
                      </span>
                      <span className="font-math leading-relaxed break-words whitespace-normal flex-1">
                        <MathMarkdownRenderer content={opt} inline />
                      </span>
                    </div>

                    {hasAnswered && (
                      <div className="shrink-0">
                        {isCorrect && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
                        {isSelected && !isCorrect && <XCircle className="w-5 h-5 text-rose-500" />}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Explanation box after answer */}
            {revealedExplanations[currentQ.id] && (
              <div className="p-3.5 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-2xl text-xs space-y-1 animate-in fade-in">
                <span className="font-extrabold text-blue-800 dark:text-blue-300 block">ব্যাখ্যা (Explanation):</span>
                <div className="font-math text-slate-700 dark:text-slate-200 leading-relaxed">
                  <MathMarkdownRenderer content={currentQ.explanation || currentQ.explanationBn || 'কোনো ব্যাখ্যা দেওয়া হয়নি।'} />
                </div>
                {currentQ.source && (
                  <span className="text-[11px] text-blue-600 dark:text-blue-400 block pt-1 font-semibold">
                    উৎস/পরীক্ষা: {currentQ.source}
                  </span>
                )}
              </div>
            )}

            {/* Navigation buttons */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                disabled={currentIndex === 0}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>পূর্ববর্তী</span>
              </button>

              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs"
                >
                  <span>পরবর্তী</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleFinishPractice}
                  className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white rounded-xl text-xs font-black shadow-md flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>প্র্যাকটিস সম্পন্ন করুন</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: PRACTICE RESULT SUMMARY */}
        {step === 'result' && resultSummary && (
          <div className="p-4 sm:p-6 space-y-5 overflow-y-auto">
            {/* Score Banner */}
            <div className="bg-gradient-to-br from-emerald-600 via-teal-700 to-slate-900 text-white p-5 rounded-3xl shadow-sm text-center space-y-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full inline-block">
                {resultSummary.subjectNameBn} {resultSummary.subtopicNameBn ? `• ${resultSummary.subtopicNameBn}` : ''}
              </span>
              <div className="text-3xl font-black">{resultSummary.score} / {resultSummary.totalQuestions}</div>
              <p className="text-xs text-emerald-100">
                সঠিকতার হার (Accuracy): <span className="font-bold text-amber-300">{resultSummary.accuracyPercentage}%</span>
              </p>
            </div>

            {/* Metrics Breakdown */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-2xl text-center">
                <span className="text-[11px] font-bold text-emerald-700 block">সঠিক উত্তর</span>
                <span className="text-lg font-black text-emerald-900">{resultSummary.correctCount}</span>
              </div>
              <div className="bg-rose-50 border border-rose-200 p-3 rounded-2xl text-center">
                <span className="text-[11px] font-bold text-rose-700 block">ভুল উত্তর</span>
                <span className="text-lg font-black text-rose-900">{resultSummary.incorrectCount}</span>
              </div>
              <div className="bg-slate-50 border border-slate-200 p-3 rounded-2xl text-center">
                <span className="text-[11px] font-bold text-slate-600 block">উত্তর না দেওয়া</span>
                <span className="text-lg font-black text-slate-800">{resultSummary.skippedCount}</span>
              </div>
              <div className="bg-blue-50 border border-blue-200 p-3 rounded-2xl text-center">
                <span className="text-[11px] font-bold text-blue-700 block">ব্যয়িত সময়</span>
                <span className="text-lg font-black text-blue-900">{formatTime(resultSummary.totalTimeSpentSeconds)}</span>
              </div>
            </div>

            {/* Detailed Question Review */}
            <div className="space-y-3 pt-2">
              <h4 className="text-xs font-extrabold text-slate-800">উত্তর বিশ্লেষণ ও ব্যাখ্যা (Question Review)</h4>
              <div className="space-y-3">
                {resultSummary.questions.map((q, idx) => {
                  const selected = resultSummary.userAnswers[q.id];
                  const isCorrect = selected === q.correctAnswer;
                  const isSkipped = selected === undefined;

                  return (
                    <div key={q.id} className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-700">প্রশ্ন {idx + 1}</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            isCorrect
                              ? 'bg-emerald-100 text-emerald-800'
                              : isSkipped
                              ? 'bg-slate-200 text-slate-600'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {isCorrect ? 'সঠিক' : isSkipped ? 'উত্তর দেননি' : 'ভুল উত্তর'}
                        </span>
                      </div>

                      <div className="font-math font-bold text-slate-900 dark:text-white">
                        <MathMarkdownRenderer content={q.questionText || q.questionBn} inline />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {(q.options || q.optionsBn || []).map((opt, oIdx) => (
                          <div
                            key={oIdx}
                            className={`font-math p-2 rounded-xl border text-xs ${
                              oIdx === q.correctAnswer
                                ? 'bg-emerald-100/70 dark:bg-emerald-950/50 border-emerald-400 font-bold text-emerald-900 dark:text-emerald-200'
                                : oIdx === selected
                                ? 'bg-rose-100/70 dark:bg-rose-950/50 border-rose-300 font-bold text-rose-900 dark:text-rose-200'
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            <span className="font-bold mr-1">{['(ক)', '(খ)', '(গ)', '(ঘ)'][oIdx]}</span>
                            <MathMarkdownRenderer content={opt} inline />
                          </div>
                        ))}
                      </div>

                      {(q.explanation || q.explanationBn) && (
                        <div className="font-math text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                          <span className="font-bold text-blue-700 dark:text-blue-300 mr-1">ব্যাখ্যা:</span>
                          <MathMarkdownRenderer content={q.explanation || q.explanationBn} inline />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep('configure')}
                className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-2xl text-xs font-bold flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>নতুন প্র্যাকটিস</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-black shadow-md flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                <span>প্রশ্নব্যাংকে ফিরে যান</span>
              </button>
            </div>
          </div>
        )}

        {/* INLINE REPORTING UNIVERSAL MODAL */}
        <UniversalModal
          isOpen={Boolean(reportingQ)}
          onClose={() => setReportingQ(null)}
          title="প্রশ্নটি রিপোর্ট করুন"
          subtitle="আমাদের একাডেমিক টিম দ্রুত এটি পর্যালোচনা করবে"
          badge="রিপোর্ট"
          themeColor="amber"
          zIndex={70}
          icon={<Flag className="w-4 h-4 text-rose-600" />}
        >
          {reportSubmitted ? (
            <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">আপনার রিপোর্টটি সফলভাবে গ্রহণ করা হয়েছে!</p>
              <p className="text-[11px] text-emerald-700 dark:text-emerald-300">আমাদের একাডেমিক টিম দ্রুত এটি পর্যালোচনা করবে।</p>
            </div>
          ) : (
            <form onSubmit={handleReportSubmit} className="space-y-3">
              <div>
                <PremiumSelect
                  label="সমস্যার ধরণ (Issue Type)"
                  value={reportIssueType}
                  onChange={(val) => setReportIssueType(val as ReportIssueType)}
                  options={[
                    { value: 'wrong_answer', label: 'ভুল উত্তর', labelEn: 'Wrong answer' },
                    { value: 'wrong_explanation', label: 'ভুল ব্যাখ্যা', labelEn: 'Wrong explanation' },
                    { value: 'typo', label: 'বানান/টাইপো ভুল', labelEn: 'Typographical error' },
                    { value: 'duplicate', label: 'ডুপ্লিকেট প্রশ্ন', labelEn: 'Duplicate question' },
                    { value: 'incorrect_info', label: 'ভুল তথ্য', labelEn: 'Incorrect information' },
                    { value: 'other', label: 'অন্যান্য', labelEn: 'Other' },
                  ]}
                  title="সমস্যার ধরণ নির্বাচন করুন"
                  placeholder="সমস্যার ধরণ সিলেক্ট করুন"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">বিস্তারিত বিবরণ</label>
                <textarea
                  value={reportComment}
                  onChange={(e) => setReportComment(e.target.value)}
                  rows={3}
                  placeholder="সমস্যাটি স্পষ্টভাবে লিখুন..."
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReportingQ(null)}
                  className="px-3 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold shadow-sm"
                >
                  রিপোর্ট জমা দিন
                </button>
              </div>
            </form>
          )}
        </UniversalModal>
      </div>
    </AdaptiveModalPortal>
  );
};
