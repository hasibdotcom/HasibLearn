import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  XCircle,
  Clock,
  RotateCcw,
  Home,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Share2,
  Target,
  Zap,
  BookOpen,
  Layers,
  AlertTriangle,
  Flame,
  ArrowRight,
  TrendingUp,
  Brain,
  HelpCircle,
  ArrowLeft,
} from 'lucide-react';
import { ExamSubmission, ScreenType, MCQQuestion } from '../../types';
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

export const QuizResultScreen: React.FC<QuizResultScreenProps> = ({
  result,
  onRetakeExam,
  onNavigate,
  onBack,
  onStartWrongPractice,
}) => {
  const { isEditModeActive } = useEditablePage(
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

  const isPass = result.isPassed ?? (result.accuracyPercentage >= 50);

  const filteredQuestions = (result.questions || []).filter((q) => {
    const userChoice = result.answers[q.id];
    const correctIdx = q.correctAnswer ?? q.correctOptionIndex ?? 0;
    const isCorrect = userChoice === correctIdx;
    const isSkipped = userChoice === undefined || userChoice === -1;

    if (filterType === 'correct') return isCorrect;
    if (filterType === 'incorrect') return !isSkipped && !isCorrect;
    if (filterType === 'skipped') return isSkipped;
    return true;
  });

  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    if (m > 0) return `${m} মিনিট ${s} সেকেন্ড`;
    return `${s} সেকেন্ড`;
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
          text: `আমি Hasib Learn-এ ${result.examTitleBn} পরীক্ষায় ${result.totalMarks}-এর মধ্যে ${result.score} পেয়েছি! নির্ভুলতা: ${result.accuracyPercentage}%।`,
          url: window.location.href,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(
        `Hasib Learn - ${result.examTitleBn}: স্কোর: ${result.score}/${result.totalMarks} (${result.accuracyPercentage}%)`
      );
      setShareSuccessToast(true);
      setTimeout(() => setShareSuccessToast(false), 2500);
    }
  };

  const wrongCount = result.incorrectAnswersCount || 0;

  return (
    <div className="flex-1 bg-slate-50 min-h-screen pb-16 space-y-5">
      {/* Top Banner / Scoreboard */}
      <EditableElement
        elementKey="quiz_result_banner"
        titleBn="পরীক্ষার ফলাফল ব্যানার"
        type="banner"
        disableDirectClick
      >
      <div
        className={`px-6 sm:px-8 pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+1.5rem)] sm:pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+2rem)] pb-6 sm:pb-8 rounded-b-3xl text-white shadow-lg text-center relative overflow-hidden ${
          isPass
            ? 'bg-gradient-to-b from-blue-700 via-indigo-800 to-slate-900'
            : 'bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950'
        }`}
      >
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            style={{ top: 'calc(var(--hl-safe-top, env(safe-area-inset-top, 0px)) + 1rem)' }}
            className="absolute left-4 z-20 w-9 h-9 rounded-xl bg-white/20 hover:bg-white/30 active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer border border-white/25 shadow-xs"
            aria-label="পেছনে যান"
            title="পূর্ববর্তী স্ক্রিনে ফিরে যান"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.3]" />
          </button>
        )}
        <div
          style={{ top: 'calc(var(--hl-safe-top, env(safe-area-inset-top, 0px)) + 1rem)' }}
          className="absolute right-4 z-20"
        >
          <AdminQuickEditToggle tone="dark" compact />
        </div>
        <div className="relative z-10 max-w-xl mx-auto">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 mb-3 shadow-md">
            {isPass ? (
              <Award className="w-9 h-9 text-amber-400 animate-bounce" />
            ) : (
              <Target className="w-9 h-9 text-blue-300" />
            )}
          </div>

          <div className="flex items-center justify-center gap-2 mb-1">
            <span
              className={`px-3 py-0.5 rounded-full text-xs font-black tracking-wide ${
                isPass ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-400/40' : 'bg-rose-500/30 text-rose-300 border border-rose-400/40'
              }`}
            >
              {isPass ? '✓ পরীক্ষায় উত্তীর্ণ' : '✗ অনুত্তীর্ণ (পুনরায় চেষ্টা করুন)'}
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-black mb-1">
            {isPass ? 'চমৎকার পারফরম্যান্স! 🎉' : 'আরেকটু নিবিড় অনুশীলন প্রয়োজন 💪'}
          </h1>
          <p className="text-xs text-blue-100/90 mb-4">{result.examTitleBn}</p>

          {/* Score Pill */}
          <div className="inline-block px-7 py-3 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 mb-4 shadow-sm">
            <div className="text-3xl sm:text-4xl font-black font-english text-white tracking-tight">
              {result.score}{' '}
              <span className="text-sm font-semibold text-blue-200">/ {result.totalMarks}</span>
            </div>
            <div className="flex items-center justify-center gap-2 mt-1 text-[11px] text-blue-100 font-medium">
              <span>নির্ভুলতা: {result.accuracyPercentage}%</span>
              {result.negativeDeductions ? (
                <span>• কর্তন: -{result.negativeDeductions}</span>
              ) : null}
            </div>
          </div>

          {/* 5 Key Statistics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center pt-2">
            <div className="p-2.5 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15">
              <span className="text-base font-black text-white font-english block">
                {result.totalQuestions || result.questions?.length || 0}
              </span>
              <p className="text-[10px] font-semibold text-slate-200">মোট প্রশ্ন</p>
            </div>

            <div className="p-2.5 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15">
              <span className="text-base font-black text-emerald-400 font-english block">
                {result.correctAnswersCount}
              </span>
              <p className="text-[10px] font-semibold text-slate-200">সঠিক উত্তর</p>
            </div>

            <div className="p-2.5 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15">
              <span className="text-base font-black text-rose-400 font-english block">
                {result.incorrectAnswersCount}
              </span>
              <p className="text-[10px] font-semibold text-slate-200">ভুল উত্তর</p>
            </div>

            <div className="p-2.5 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15">
              <span className="text-base font-black text-amber-300 font-english block">
                {result.skippedCount}
              </span>
              <p className="text-[10px] font-semibold text-slate-200">অনুত্তরিত</p>
            </div>

            <div className="col-span-2 sm:col-span-1 p-2.5 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15">
              <span className="text-base font-black text-blue-300 font-english block">
                {formatSeconds(result.timeSpentSeconds || result.timeTakenSeconds || 0)}
              </span>
              <p className="text-[10px] font-semibold text-slate-200">ব্যয়িত সময়</p>
            </div>
          </div>
        </div>
      </div>
      </EditableElement>

      {shareSuccessToast && (
        <div className="max-w-md mx-auto px-4">
          <div className="bg-emerald-600 text-white text-xs font-bold p-3 rounded-2xl text-center shadow-lg animate-in fade-in">
            ফলাফলের তথ্য ক্লিপবোর্ডে কপি করা হয়েছে!
          </div>
        </div>
      )}

      {/* Action Buttons Section */}
      <div className="max-w-3xl mx-auto px-4">
        <EditableElement
          elementKey="quiz_result_actions"
          titleBn="ফলাফল অ্যাকশন বাটন"
          type="card"
          disableDirectClick
        >
        <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* Wrong Questions Practice Button */}
            {wrongCount > 0 && (
              <Button
                variant="primary"
                size="md"
                icon={Flame}
                onClick={handlePracticeWrong}
                className="w-full font-bold text-xs bg-gradient-to-r from-amber-600 to-rose-600 hover:from-amber-700 hover:to-rose-700 text-white shadow-sm"
              >
                ভুল প্রশ্নগুলো পুনরায় প্র্যাকটিস করুন ({wrongCount}টি)
              </Button>
            )}

            <Button
              variant="outline"
              size="md"
              icon={RotateCcw}
              onClick={onRetakeExam}
              className="w-full font-bold text-xs bg-slate-50 hover:bg-slate-100"
            >
              আবার পরীক্ষা দিন
            </Button>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Button
              variant="outline"
              size="sm"
              icon={Share2}
              onClick={handleShareResult}
              className="flex-1 font-semibold text-xs bg-white"
            >
              ফলাফল শেয়ার করুন
            </Button>

            <Button
              variant="outline"
              size="sm"
              icon={Home}
              onClick={() => onNavigate('exam_hub')}
              className="flex-1 font-semibold text-xs bg-white"
            >
              পরীক্ষা তালিকা (Hub)
            </Button>
          </div>
        </div>
        </EditableElement>
      </div>

      {/* Performance Topic & Subtopic Analytics */}
      <div className="max-w-3xl mx-auto px-4 space-y-4">
        {result.topicBreakdown && Object.keys(result.topicBreakdown).length > 0 && (
          <EditableElement
            elementKey="quiz_result_topic_mastery"
            titleBn="টপিকভিত্তিক দক্ষতা বিশ্লেষণ"
            type="card"
            disableDirectClick
          >
          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3">
            <h3 className="text-xs font-black text-slate-900 flex items-center gap-1.5 uppercase tracking-wider">
              <TrendingUp className="w-4 h-4 text-blue-600" />
              টপিকভিত্তিক দক্ষতা বিশ্লেষণ (Topic Mastery)
            </h3>

            <div className="space-y-2.5">
              {(Object.values(result.topicBreakdown) as { topicNameBn: string; correct: number; total: number; percentage: number }[]).map((st, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{st.topicNameBn}</span>
                    <span className="font-semibold text-slate-500 font-english text-[11px]">
                      {st.correct}/{st.total} সঠিক ({st.percentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        st.percentage >= 80
                          ? 'bg-emerald-500'
                          : st.percentage >= 50
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${st.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
          </EditableElement>
        )}

        {/* AI Recommendations for Weak Areas */}
        {result.weakTopicsBn && result.weakTopicsBn.length > 0 && (
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-3xl p-4 sm:p-5 border border-amber-200/80 shadow-xs flex items-start gap-3.5">
            <div className="p-2 bg-amber-100 rounded-2xl text-amber-800 shrink-0 mt-0.5">
              <Brain className="w-5 h-5" />
            </div>
            <div className="text-xs space-y-1.5 flex-1">
              <h4 className="font-bold text-amber-900">Hasib Learn সুপারিশ</h4>
              <p className="text-amber-800 leading-relaxed text-[11px]">
                আপনার দুর্বল টপিকসমূহ:{' '}
                <strong className="font-black text-amber-950">
                  {result.weakTopicsBn.join(', ')}
                </strong>
                । এই বিষয়গুলোর কনসেপ্ট ক্লিয়ার করার জন্য প্রশ্নব্যাংক থেকে সংশ্লিষ্ট অধ্যায়টি রিভিশন করার পরামর্শ দেওয়া হচ্ছে।
              </p>
              <button
                onClick={() => onNavigate('question_bank')}
                className="inline-flex items-center gap-1 font-black text-amber-900 hover:text-amber-950 text-[11px] underline mt-1"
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
        <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-blue-600" />
                বিস্তারিত উত্তর ও সমাধান (Detailed Solutions)
              </h3>
              <p className="text-[11px] text-slate-500">
                প্রতিটি প্রশ্নের সঠিক উত্তর ও ব্যাখ্যা পর্যালোচনা করুন
              </p>
            </div>

            {/* Solution Filter Tabs */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl self-start sm:self-auto overflow-x-auto max-w-full">
              <button
                onClick={() => setFilterType('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  filterType === 'all' ? 'bg-white text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                সবগুলো ({result.questions?.length || 0})
              </button>
              <button
                onClick={() => setFilterType('correct')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  filterType === 'correct' ? 'bg-white text-emerald-700 dark:text-emerald-300 shadow-xs' : 'text-slate-600 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-300'
                }`}
              >
                সঠিক ({result.correctAnswersCount})
              </button>
              <button
                onClick={() => setFilterType('incorrect')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  filterType === 'incorrect' ? 'bg-white text-rose-700 dark:text-rose-300 shadow-xs' : 'text-slate-600 hover:text-rose-700 dark:text-slate-300 dark:hover:text-rose-300'
                }`}
              >
                ভুল ({result.incorrectAnswersCount})
              </button>
              <button
                onClick={() => setFilterType('skipped')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  filterType === 'skipped' ? 'bg-white text-amber-700 dark:text-amber-300 shadow-xs' : 'text-slate-600 hover:text-amber-700 dark:text-slate-300 dark:hover:text-amber-300'
                }`}
              >
                বাকি ({result.skippedCount})
              </button>
            </div>
          </div>

          {/* Question List */}
          <div className="space-y-4 pt-1">
            {filteredQuestions.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs">
                এই ক্যাটাগরিতে কোনো প্রশ্ন নেই।
              </div>
            ) : (
              filteredQuestions.map((q, idx) => {
                const userChoice = result.answers[q.id];
                const correctIdx = q.correctAnswer ?? q.correctOptionIndex ?? 0;
                const isCorrect = userChoice === correctIdx;
                const isSkipped = userChoice === undefined || userChoice === -1;
                const isExpanded = Boolean(expandedQuestions[q.id]);
                const optionsList = q.options || q.optionsBn || [];

                return (
                  <div
                    key={q.id}
                    className={`rounded-2xl border transition-all overflow-hidden ${
                      isCorrect
                        ? 'border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/20 dark:bg-emerald-950/20'
                        : isSkipped
                        ? 'border-slate-200 dark:border-slate-700/70 bg-slate-50/50 dark:bg-slate-900/50'
                        : 'border-rose-200 dark:border-rose-800/60 bg-rose-50/20 dark:bg-rose-950/20'
                    }`}
                  >
                    {/* Question Card Header */}
                    <div className="p-4 flex items-start justify-between gap-3">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black ${
                              isCorrect
                                ? 'bg-emerald-600 text-white'
                                : isSkipped
                                ? 'bg-slate-400 dark:bg-slate-600 text-white'
                                : 'bg-rose-600 text-white'
                            }`}
                          >
                            {idx + 1}
                          </span>

                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              isCorrect
                                ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                                : isSkipped
                                ? 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                : 'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300'
                            }`}
                          >
                            {isCorrect ? '✓ সঠিক' : isSkipped ? '○ উত্তর দেননি' : '✗ ভুল উত্তর'}
                          </span>

                          {q.difficulty && (
                            <span className="text-[10px] font-semibold text-slate-500">
                              • {q.difficulty}
                            </span>
                          )}
                        </div>

                        <div className="text-[15px] font-semibold text-slate-900 dark:text-white leading-[1.65] font-hind break-words whitespace-normal">
                          <MathMarkdownRenderer content={q.questionText || q.questionBn} />
                        </div>

                        {q.imageUrl && (
                          <div className="my-2 rounded-xl overflow-hidden border border-slate-200 max-w-sm">
                            <img
                              src={q.imageUrl}
                              alt="Diagram"
                              className="w-full h-auto max-h-48 object-contain bg-[#FFFFFF]"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => toggleQuestionExpand(q.id)}
                        className="p-1 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 text-slate-500 transition-colors"
                      >
                        {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                      </button>
                    </div>

                    {/* Options List */}
                    <div className="px-4 pb-3 space-y-2">
                      {optionsList.map((optText, optIdx) => {
                        const isOptionCorrect = optIdx === correctIdx;
                        const isUserChoice = userChoice === optIdx;
                        const label = banglaIndexLabels[optIdx] || `${optIdx + 1}`;

                        let optClasses = 'bg-white border-slate-200 text-slate-900';

                        if (isOptionCorrect) {
                          optClasses = 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 dark:border-emerald-600 text-emerald-950 dark:text-emerald-100 ring-2 ring-emerald-400/20';
                        } else if (isUserChoice && !isCorrect) {
                          optClasses = 'bg-rose-50 dark:bg-rose-950/45 border-rose-500 dark:border-rose-600 text-rose-950 dark:text-rose-100 ring-2 ring-rose-400/20';
                        }

                        return (
                          <div
                            key={optIdx}
                            className={`px-3.5 py-2.5 rounded-2xl border-2 text-[14px] leading-[1.55] font-hind flex items-start justify-between gap-2.5 transition-all ${optClasses}`}
                          >
                            <div className="flex items-start gap-2.5 min-w-0 flex-1">
                              <span
                                className={`w-7 h-7 rounded-lg flex items-center justify-center font-semibold text-[13px] shrink-0 ${
                                  isOptionCorrect
                                    ? 'bg-emerald-600 text-white shadow-xs'
                                    : isUserChoice && !isCorrect
                                    ? 'bg-rose-600 text-white shadow-xs'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-800 border border-slate-200'
                                }`}
                              >
                                {label}
                              </span>
                              <div className={`leading-[1.55] break-words whitespace-normal flex-1 min-w-0 pt-0.5 ${isOptionCorrect || isUserChoice ? 'font-medium' : 'font-normal'}`}>
                                <MathMarkdownRenderer content={optText} inline />
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0 text-[12px] font-semibold pt-0.5">
                              {isOptionCorrect && (
                                <span className="text-emerald-800 dark:text-emerald-200 bg-emerald-100/80 dark:bg-emerald-950/70 px-2 py-0.5 rounded-lg flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> সঠিক
                                </span>
                              )}
                              {isUserChoice && !isCorrect && (
                                <span className="text-rose-800 dark:text-rose-200 bg-rose-100/80 dark:bg-rose-950/70 px-2 py-0.5 rounded-lg flex items-center gap-1">
                                  <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" /> আপনার
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Detailed Bengali Explanation (Visible if expanded or always highlighted) */}
                    {(q.explanation || q.explanationBn) && (
                      <div className="px-4 pb-4 pt-1">
                        <div className="p-3 bg-blue-50/80 dark:bg-blue-950/40 rounded-xl border border-blue-200/80 dark:border-blue-800/60 text-[14px] leading-[1.65] font-hind space-y-1">
                          <span className="font-semibold text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                            <HelpCircle className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                            ব্যাখ্যা:
                          </span>
                          <div className="text-blue-950/90 dark:text-slate-200 leading-[1.65]">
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
