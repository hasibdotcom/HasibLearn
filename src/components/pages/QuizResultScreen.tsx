import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Home,
  ChevronDown,
  ChevronUp,
  Share2,
  Target,
  BookOpen,
  Flame,
  ArrowRight,
  TrendingUp,
  Brain,
  HelpCircle,
  ArrowLeft,
  Clock,
  Sparkles,
} from 'lucide-react';
import { ExamSubmission, ScreenType } from '../../types';
import { Button } from '../common/Button';
import { examService } from '../../services/examService';
import { MathMarkdownRenderer } from '../common/MathMarkdownRenderer';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';

interface QuizResultScreenProps {
  result: ExamSubmission;
  onRetakeExam: () => void;
  onNavigate: (screen: ScreenType) => void;
  onBack?: () => void;
  onStartWrongPractice?: (wrongQuestionsExam: any) => void;
}

const toBengaliDigits = (value: number | string) => {
  const map: Record<string, string> = {
    '0': '০',
    '1': '১',
    '2': '২',
    '3': '৩',
    '4': '৪',
    '5': '৫',
    '6': '৬',
    '7': '৭',
    '8': '৮',
    '9': '৯',
  };
  return String(value).replace(/[0-9]/g, (d) => map[d] || d);
};

export const QuizResultScreen: React.FC<QuizResultScreenProps> = ({
  result,
  onRetakeExam,
  onNavigate,
  onBack,
  onStartWrongPractice,
}) => {
  useEditablePage(
    {
      pageKey: `result_${result.id}`,
      pageTitleBn: `${result.examTitleBn} - ফলাফল`,
      pageType: 'quiz_result',
    },
    {
      pageTitleBn: `${result.examTitleBn} - ফলাফল`,
      pageType: 'quiz_result',
    }
  );

  const [filterType, setFilterType] = useState<'all' | 'correct' | 'incorrect' | 'skipped'>('all');
  const [expandedQuestions, setExpandedQuestions] = useState<Record<string, boolean>>({});
  const [shareSuccessToast, setShareSuccessToast] = useState(false);

  const toggleQuestionExpand = (qId: string) => {
    setExpandedQuestions((prev) => ({
      ...prev,
      [qId]: !prev[qId],
    }));
  };

  const accuracy = Math.max(0, Math.min(100, Number(result.accuracyPercentage) || 0));
  const isPass = result.isPassed ?? accuracy >= 50;
  const totalQuestions = result.totalQuestions || result.questions?.length || 0;
  const correctCount = result.correctAnswersCount || 0;
  const wrongCount = result.incorrectAnswersCount || 0;
  const skippedCount = result.skippedCount || 0;

  // Animated circular score ring math
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - accuracy / 100);

  const filteredQuestions = useMemo(
    () =>
      (result.questions || []).filter((q) => {
        const userChoice = result.answers?.[q.id];
        const correctIdx = q.correctAnswer ?? q.correctOptionIndex ?? 0;
        const isCorrect = userChoice === correctIdx;
        const isSkipped = userChoice === undefined || userChoice === -1;

        if (filterType === 'correct') return isCorrect;
        if (filterType === 'incorrect') return !isSkipped && !isCorrect;
        if (filterType === 'skipped') return isSkipped;
        return true;
      }),
    [result.questions, result.answers, filterType]
  );

  const formatSecondsCompact = (sec: number) => {
    const safeSec = Math.max(0, Math.round(sec || 0));
    const m = Math.floor(safeSec / 60);
    const s = safeSec % 60;
    if (m > 0) return `${toBengaliDigits(m)}মি ${toBengaliDigits(s)}সে`;
    return `${toBengaliDigits(s)} সে`;
  };

  const banglaIndexLabels = ['ক', 'খ', 'গ', 'ঘ', 'ঙ'];

  const handlePracticeWrong = () => {
    const wrongExam = examService.createWrongQuestionsPracticeSession(result);
    if (onStartWrongPractice) {
      onStartWrongPractice(wrongExam);
    } else {
      onRetakeExam();
    }
  };

  const handleShareResult = () => {
    if (navigator.share) {
      navigator
        .share({
          title: `Hasib Learn - ${result.examTitleBn}`,
          text: `আমি Hasib Learn-এ ${result.examTitleBn} পরীক্ষায় ${result.totalMarks}-এর মধ্যে ${result.score} পেয়েছি! নির্ভুলতা: ${accuracy}%।`,
          url: window.location.href,
        })
        .catch(() => {});
    } else {
      navigator.clipboard?.writeText(
        `Hasib Learn - ${result.examTitleBn}: স্কোর: ${result.score}/${result.totalMarks} (${accuracy}%)`
      );
      setShareSuccessToast(true);
      setTimeout(() => setShareSuccessToast(false), 2400);
    }
  };

  const gradeBadge = useMemo(() => {
    if (accuracy >= 80) return { label: 'অসাধারণ', color: 'from-amber-400 to-yellow-500 text-amber-950' };
    if (accuracy >= 60) return { label: 'খুব ভালো', color: 'from-emerald-400 to-teal-500 text-emerald-950' };
    if (isPass) return { label: 'উত্তীর্ণ', color: 'from-cyan-400 to-sky-500 text-slate-950' };
    return { label: 'আরও অনুশীলন', color: 'from-rose-400 to-orange-400 text-white' };
  }, [accuracy, isPass]);

  return (
    <div className="flex-1 w-full max-w-full overflow-x-clip min-w-0 bg-[#F3F6FA] dark:bg-[#09111F] min-h-screen pb-16 space-y-3.5 font-hind">
      {/* Compact Vibrant Score Banner */}
      <EditableElement
        elementKey="quiz_result_banner"
        titleBn="পরীক্ষার ফলাফল ব্যানার"
        type="banner"
        disableDirectClick
      >
        <div
          className={`relative overflow-hidden px-3.5 sm:px-6 pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+0.85rem)] pb-4 rounded-b-[1.75rem] text-white shadow-lg ${
            isPass
              ? 'bg-gradient-to-br from-emerald-600 via-teal-700 to-cyan-900'
              : 'bg-gradient-to-br from-slate-800 via-indigo-950 to-rose-950'
          }`}
        >
          {/* Ambient decorative glow (zero-blur GPU-friendly) */}
          <div
            className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.22)_0%,transparent_70%)]"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-10 -left-10 w-40 h-40 rounded-full bg-[radial-gradient(circle,rgba(103,232,249,0.22)_0%,transparent_70%)]"
            aria-hidden="true"
          />

          {/* Top Bar */}
          <div className="relative z-10 max-w-3xl mx-auto flex items-center justify-between gap-2 mb-3">
            {onBack ? (
              <button
                type="button"
                onClick={onBack}
                className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer border border-white/20"
                aria-label="পেছনে যান"
              >
                <ArrowLeft className="w-4 h-4 stroke-[2.4]" />
              </button>
            ) : (
              <div className="w-8" />
            )}

            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-black bg-gradient-to-r shadow-xs hl-result-pop ${gradeBadge.color}`}
              >
                {isPass ? <Sparkles className="w-3 h-3" /> : <Target className="w-3 h-3" />}
                {gradeBadge.label}
              </span>
            </div>

            <AdminQuickEditToggle tone="dark" compact />
          </div>

          {/* Main Compact Scoreboard Row */}
          <div className="relative z-10 max-w-3xl mx-auto flex items-center gap-3.5 sm:gap-5">
            {/* Animated SVG Circular Score Ring */}
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 hl-result-pop">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90 drop-shadow-sm">
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.18)"
                  strokeWidth="8.5"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke={isPass ? '#6EE7B7' : '#FDA4AF'}
                  strokeWidth="8.5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-700 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-none">
                <span className="text-lg sm:text-xl font-black font-english tabular-nums tracking-tight">
                  {Math.round(accuracy)}%
                </span>
                <span className="text-[9.5px] font-semibold text-white/80 mt-0.5">
                  নির্ভুলতা
                </span>
              </div>
            </div>

            {/* Right Info */}
            <div className="min-w-0 flex-1 space-y-1.5 hl-result-rise" style={{ '--hl-delay': '60ms' } as React.CSSProperties}>
              <div className="flex items-center gap-1.5 text-amber-300">
                {isPass ? (
                  <Award className="w-4 h-4 shrink-0" />
                ) : (
                  <Target className="w-4 h-4 text-rose-300 shrink-0" />
                )}
                <h1 className="text-[15px] sm:text-lg font-black text-white leading-tight truncate">
                  {isPass ? 'চমৎকার পারফরম্যান্স!' : 'আরেকটু অনুশীলন প্রয়োজন'}
                </h1>
              </div>

              <p className="text-[11px] sm:text-xs text-white/80 font-medium line-clamp-1">
                {result.examTitleBn}
              </p>

              {/* Score Pill + Negative + Time */}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="px-2.5 py-1 rounded-xl bg-white/18 backdrop-blur-xs border border-white/25 text-xs font-black font-english tabular-nums">
                  {result.score} / {result.totalMarks}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-black/20 border border-white/15 text-[10.5px] font-semibold text-white/90 tabular-nums">
                  <Clock className="w-3 h-3 text-cyan-200" />
                  {formatSecondsCompact(result.timeSpentSeconds || result.timeTakenSeconds || 0)}
                </span>
                {result.negativeDeductions ? (
                  <span className="px-2 py-1 rounded-xl bg-rose-500/30 border border-rose-300/30 text-[10.5px] font-bold font-english text-rose-100 tabular-nums">
                    -{result.negativeDeductions} কর্তন
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {/* Compact 4-Stat Strip */}
          <div className="relative z-10 max-w-3xl mx-auto grid grid-cols-4 gap-1.5 mt-3.5 text-center">
            <div
              className="py-1.5 px-1 rounded-xl bg-white/12 backdrop-blur-xs border border-white/15 hl-result-rise"
              style={{ '--hl-delay': '80ms' } as React.CSSProperties}
            >
              <span className="text-sm font-black tabular-nums block leading-tight">
                {toBengaliDigits(totalQuestions)}
              </span>
              <span className="text-[9.5px] font-semibold text-white/80">মোট</span>
            </div>

            <div
              className="py-1.5 px-1 rounded-xl bg-emerald-500/25 backdrop-blur-xs border border-emerald-300/25 hl-result-rise"
              style={{ '--hl-delay': '120ms' } as React.CSSProperties}
            >
              <span className="text-sm font-black text-emerald-200 tabular-nums block leading-tight">
                {toBengaliDigits(correctCount)}
              </span>
              <span className="text-[9.5px] font-semibold text-emerald-100">সঠিক</span>
            </div>

            <div
              className="py-1.5 px-1 rounded-xl bg-rose-500/25 backdrop-blur-xs border border-rose-300/25 hl-result-rise"
              style={{ '--hl-delay': '160ms' } as React.CSSProperties}
            >
              <span className="text-sm font-black text-rose-200 tabular-nums block leading-tight">
                {toBengaliDigits(wrongCount)}
              </span>
              <span className="text-[9.5px] font-semibold text-rose-100">ভুল</span>
            </div>

            <div
              className="py-1.5 px-1 rounded-xl bg-amber-500/25 backdrop-blur-xs border border-amber-300/25 hl-result-rise"
              style={{ '--hl-delay': '200ms' } as React.CSSProperties}
            >
              <span className="text-sm font-black text-amber-200 tabular-nums block leading-tight">
                {toBengaliDigits(skippedCount)}
              </span>
              <span className="text-[9.5px] font-semibold text-amber-100">বাকি</span>
            </div>
          </div>
        </div>
      </EditableElement>

      {shareSuccessToast && (
        <div className="max-w-xs mx-auto px-3 hl-modal-enter">
          <div className="bg-emerald-600 text-white text-[11px] font-bold py-2 px-3 rounded-xl text-center shadow-md">
            ফলাফলের তথ্য কপি করা হয়েছে!
          </div>
        </div>
      )}

      {/* Compact Action Buttons */}
      <div className="max-w-3xl mx-auto px-3 sm:px-4 hl-result-rise" style={{ '--hl-delay': '140ms' } as React.CSSProperties}>
        <EditableElement
          elementKey="quiz_result_actions"
          titleBn="ফলাফল অ্যাকশন বাটন"
          type="card"
          disableDirectClick
        >
          <div className="bg-white dark:bg-[#111A2C] rounded-2xl p-2.5 sm:p-3 border border-slate-200/85 dark:border-slate-800 shadow-xs space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {wrongCount > 0 && (
                <Button
                  variant="primary"
                  size="sm"
                  icon={Flame}
                  onClick={handlePracticeWrong}
                  className="w-full font-bold text-xs py-2 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 text-white shadow-xs active:scale-[0.98]"
                >
                  ভুল প্রশ্ন অনুশীলন ({toBengaliDigits(wrongCount)}টি)
                </Button>
              )}

              <Button
                variant="outline"
                size="sm"
                icon={RotateCcw}
                onClick={onRetakeExam}
                className="w-full font-bold text-xs py-2 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                আবার পরীক্ষা দিন
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                size="sm"
                icon={Share2}
                onClick={handleShareResult}
                className="w-full font-semibold text-[11px] py-1.5 bg-white dark:bg-slate-900/60"
              >
                শেয়ার করুন
              </Button>

              <Button
                variant="outline"
                size="sm"
                icon={Home}
                onClick={() => onNavigate('exam_hub')}
                className="w-full font-semibold text-[11px] py-1.5 bg-white dark:bg-slate-900/60"
              >
                পরীক্ষা তালিকা
              </Button>
            </div>
          </div>
        </EditableElement>
      </div>

      {/* Topic Mastery Analytics */}
      <div className="max-w-3xl mx-auto px-3 sm:px-4 space-y-3">
        {result.topicBreakdown && Object.keys(result.topicBreakdown).length > 0 && (
          <EditableElement
            elementKey="quiz_result_topic_mastery"
            titleBn="টপিকভিত্তিক দক্ষতা বিশ্লেষণ"
            type="card"
            disableDirectClick
          >
            <div className="bg-white dark:bg-[#111A2C] rounded-2xl p-3.5 border border-slate-200/85 dark:border-slate-800 shadow-xs space-y-2.5 hl-result-rise" style={{ '--hl-delay': '180ms' } as React.CSSProperties}>
              <h3 className="text-[11.5px] font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                টপিকভিত্তিক দক্ষতা
              </h3>

              <div className="space-y-2">
                {(Object.values(result.topicBreakdown) as { topicNameBn: string; correct: number; total: number; percentage: number }[]).map((st, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
                        {st.topicNameBn}
                      </span>
                      <span className="font-semibold text-slate-500 dark:text-slate-400 font-english shrink-0 tabular-nums">
                        {st.correct}/{st.total} ({st.percentage}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ease-out ${
                          st.percentage >= 80
                            ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                            : st.percentage >= 50
                            ? 'bg-gradient-to-r from-amber-500 to-orange-400'
                            : 'bg-gradient-to-r from-rose-500 to-red-400'
                        }`}
                        style={{ width: `${Math.max(2, st.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </EditableElement>
        )}

        {/* Weak Topics Suggestion */}
        {result.weakTopicsBn && result.weakTopicsBn.length > 0 && (
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/35 dark:to-orange-950/25 rounded-2xl p-3 border border-amber-200/80 dark:border-amber-800/60 flex items-start gap-2.5">
            <div className="p-1.5 bg-amber-100 dark:bg-amber-900/60 rounded-xl text-amber-800 dark:text-amber-300 shrink-0 mt-0.5">
              <Brain className="w-4 h-4" />
            </div>
            <div className="text-[11px] space-y-1 flex-1 min-w-0">
              <h4 className="font-bold text-amber-900 dark:text-amber-200">রিভিশন পরামর্শ</h4>
              <p className="text-amber-800 dark:text-amber-200/90 leading-snug break-words">
                দুর্বল টপিক:{' '}
                <strong className="font-black text-amber-950 dark:text-amber-100">
                  {result.weakTopicsBn.join(', ')}
                </strong>
              </p>
              <button
                type="button"
                onClick={() => onNavigate('question_bank')}
                className="inline-flex items-center gap-1 font-bold text-amber-900 dark:text-amber-300 hover:underline text-[10.5px] cursor-pointer"
              >
                প্রশ্নব্যাংকে রিভিশন করুন <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

        {/* Detailed Solutions Section */}
        <EditableElement
          elementKey="quiz_result_solutions"
          titleBn="বিস্তারিত উত্তর ও সমাধান"
          type="section"
          disableDirectClick
        >
          <div className="bg-white dark:bg-[#111A2C] rounded-2xl p-3 sm:p-4 border border-slate-200/85 dark:border-slate-800 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                  <span>বিস্তারিত উত্তর ও সমাধান</span>
                </h3>
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/90 p-0.5 rounded-xl self-start sm:self-auto overflow-x-auto max-w-full">
                {[
                  { key: 'all', label: `সব (${toBengaliDigits(totalQuestions)})`, activeCls: 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white' },
                  { key: 'correct', label: `সঠিক (${toBengaliDigits(correctCount)})`, activeCls: 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300' },
                  { key: 'incorrect', label: `ভুল (${toBengaliDigits(wrongCount)})`, activeCls: 'bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-300' },
                  { key: 'skipped', label: `বাকি (${toBengaliDigits(skippedCount)})`, activeCls: 'bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-300' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilterType(tab.key as any)}
                    className={`px-2 py-1 rounded-lg text-[10.5px] font-bold transition-all whitespace-nowrap cursor-pointer ${
                      filterType === tab.key
                        ? `${tab.activeCls} shadow-2xs`
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Question List */}
            <div className="space-y-2.5">
              {filteredQuestions.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-xs">
                  এই ক্যাটাগরিতে কোনো প্রশ্ন নেই।
                </div>
              ) : (
                filteredQuestions.map((q, idx) => {
                  const userChoice = result.answers?.[q.id];
                  const correctIdx = q.correctAnswer ?? q.correctOptionIndex ?? 0;
                  const isCorrect = userChoice === correctIdx;
                  const isSkipped = userChoice === undefined || userChoice === -1;
                  const isExpanded = Boolean(expandedQuestions[q.id]);
                  const optionsList = q.options || q.optionsBn || [];

                  return (
                    <div
                      key={q.id}
                      className={`w-full max-w-full min-w-0 rounded-xl border transition-all overflow-hidden ${
                        isCorrect
                          ? 'border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/20 dark:bg-emerald-950/15'
                          : isSkipped
                          ? 'border-slate-200 dark:border-slate-700/70 bg-slate-50/60 dark:bg-slate-900/40'
                          : 'border-rose-200 dark:border-rose-800/60 bg-rose-50/20 dark:bg-rose-950/15'
                      }`}
                    >
                      <div className="p-3 flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`w-5 h-5 rounded-md flex items-center justify-center text-[10.5px] font-black shrink-0 ${
                                isCorrect
                                  ? 'bg-emerald-600 text-white'
                                  : isSkipped
                                  ? 'bg-slate-400 dark:bg-slate-600 text-white'
                                  : 'bg-rose-600 text-white'
                              }`}
                            >
                              {toBengaliDigits(idx + 1)}
                            </span>

                            <span
                              className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold shrink-0 ${
                                isCorrect
                                  ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                                  : isSkipped
                                  ? 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                  : 'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300'
                              }`}
                            >
                              {isCorrect ? '✓ সঠিক' : isSkipped ? '○ বাকি' : '✗ ভুল'}
                            </span>
                          </div>

                          <div className="text-[13.5px] font-semibold text-slate-900 dark:text-white leading-[1.6] font-hind break-words whitespace-normal">
                            <MathMarkdownRenderer content={q.questionText || q.questionBn} />
                          </div>

                          {q.imageUrl && (
                            <div className="my-1.5 rounded-lg overflow-hidden border border-slate-200 max-w-full sm:max-w-xs">
                              <img
                                src={q.imageUrl}
                                alt="Diagram"
                                className="w-full h-auto max-h-44 object-contain bg-white"
                                referrerPolicy="no-referrer"
                              />
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleQuestionExpand(q.id)}
                          className="p-1 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 text-slate-500 transition-colors shrink-0 cursor-pointer"
                        >
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                      </div>

                      <div className="px-3 pb-2.5 space-y-1.5">
                        {optionsList.map((optText, optIdx) => {
                          const isOptionCorrect = optIdx === correctIdx;
                          const isUserChoice = userChoice === optIdx;
                          const label = banglaIndexLabels[optIdx] || `${optIdx + 1}`;

                          let optClasses = 'bg-white dark:bg-[#0D1526] border-slate-200/90 dark:border-slate-700/80 text-slate-800 dark:text-slate-100';
                          if (isOptionCorrect) {
                            optClasses = 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 dark:border-emerald-600 text-emerald-950 dark:text-emerald-100';
                          } else if (isUserChoice && !isCorrect) {
                            optClasses = 'bg-rose-50 dark:bg-rose-950/45 border-rose-500 dark:border-rose-600 text-rose-950 dark:text-rose-100';
                          }

                          return (
                            <div
                              key={optIdx}
                              className={`px-2.5 py-2 rounded-xl border text-[13px] leading-[1.5] font-hind flex items-start justify-between gap-2 min-w-0 ${optClasses}`}
                            >
                              <div className="flex items-start gap-2 min-w-0 flex-1">
                                <span
                                  className={`w-6 h-6 rounded-md flex items-center justify-center font-semibold text-[11.5px] shrink-0 ${
                                    isOptionCorrect
                                      ? 'bg-emerald-600 text-white'
                                      : isUserChoice && !isCorrect
                                      ? 'bg-rose-600 text-white'
                                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                                  }`}
                                >
                                  {label}
                                </span>
                                <div className={`leading-[1.5] break-words whitespace-normal flex-1 min-w-0 pt-0.5 ${isOptionCorrect || isUserChoice ? 'font-semibold' : ''}`}>
                                  <MathMarkdownRenderer content={optText} inline />
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0 text-[10.5px] font-bold pt-0.5">
                                {isOptionCorrect && (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                )}
                                {isUserChoice && !isCorrect && (
                                  <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {(q.explanation || q.explanationBn) && (
                        <div className="px-3 pb-3">
                          <div className="p-2.5 bg-blue-50/80 dark:bg-blue-950/40 rounded-xl border border-blue-200/80 dark:border-blue-800/60 text-[12.5px] leading-[1.6] font-hind space-y-1">
                            <span className="font-semibold text-blue-900 dark:text-blue-200 flex items-center gap-1">
                              <HelpCircle className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                              ব্যাখ্যা:
                            </span>
                            <div className="text-blue-950/90 dark:text-slate-200 break-words">
                              <MathMarkdownRenderer content={q.explanation || q.explanationBn} />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </EditableElement>
      </div>
    </div>
  );
};
