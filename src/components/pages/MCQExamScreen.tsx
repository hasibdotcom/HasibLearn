import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Clock,
  AlertCircle,
  Bookmark,
  CheckCircle2,
  Send,
  RotateCcw,
  Grid,
  Check,
  AlertTriangle,
  ShieldAlert,
  CheckCheck,
  X,
  ArrowLeft,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Award,
  BookOpen,
  Loader2,
} from 'lucide-react';
import { Exam, MCQQuestion, QuestionPaletteState } from '../../types';
import { Button } from '../common/Button';
import { UniversalModal } from '../common/UniversalModal';
import { examService, ActiveExamSession } from '../../services/examService';
import { authService } from '../../services/authService';
import { navigationService } from '../../services/navigationService';
import { useAdminEdit } from '../../context/AdminEditContext';
import { MathMarkdownRenderer } from '../common/MathMarkdownRenderer';
import { formatToDDMMYYYY } from '../../utils/dateFormat';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
import { toBengaliDigits } from '../../utils/bengali';

interface MCQExamScreenProps {
  exam: Exam;
  onSubmitExam: (answers: Record<string, number>, timeSpentSeconds: number, attemptId?: string) => void | Promise<void>;
  onCancelExam: () => void;
  isPreviewMode?: boolean;
  studentRollNumber?: string;
}

const BANGLA_INDEX_LABELS = ['ক', 'খ', 'গ', 'ঘ', 'ঙ'];

interface ExamQuestionCardProps {
  question: MCQQuestion;
  index: number;
  chosenOption: number | undefined;
  isMarked: boolean;
  onSelectOption: (questionId: string, optIndex: number) => void;
  onClearAnswer: (questionId: string) => void;
  onToggleReview: (questionId: string) => void;
}

/**
 * Memoized single question card for continuous vertical scrolling.
 * Isolates re-renders strictly to the single card whose selection or review state changed.
 */
const ExamQuestionCard: React.FC<ExamQuestionCardProps> = React.memo(
  ({
    question,
    index,
    chosenOption,
    isMarked,
    onSelectOption,
    onClearAnswer,
    onToggleReview,
  }) => {
    const optionsList = question.options || question.optionsBn || [];
    const isAnswered = chosenOption !== undefined && chosenOption !== -1;

    return (
      <article
        id={`exam-question-${index}`}
        className="exam-question-card scroll-mt-20 w-full max-w-full min-w-0 overflow-hidden bg-white dark:bg-[#0F172A] rounded-xl p-3 sm:p-4 border border-slate-200/90 dark:border-slate-800 shadow-[0_1px_4px_rgba(15,23,42,0.03)] flex flex-col gap-2.5 transition-colors"
      >
        {/* Question Meta Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            <span className="px-2 py-0.5 rounded-lg bg-slate-900 dark:bg-teal-600 text-white font-bold text-[11px] tabular-nums shrink-0">
              প্রশ্ন {toBengaliDigits(index + 1)}
            </span>

            {isAnswered && (
              <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[9.5px] font-bold flex items-center gap-0.5 shrink-0">
                <Check className="w-2.5 h-2.5 stroke-[2.6]" />
                <span>নির্বাচিত</span>
              </span>
            )}

            {question.difficulty && (
              <span
                className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-bold shrink-0 ${
                  question.difficulty === 'সহজ'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                    : question.difficulty === 'কঠিন'
                    ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                    : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                }`}
              >
                {question.difficulty}
              </span>
            )}

            {(question.topicNameBn || question.chapterNameBn) && (
              <span className="text-[10.5px] text-slate-500 dark:text-slate-400 font-medium truncate max-w-[160px] sm:max-w-xs">
                • {question.topicNameBn || question.chapterNameBn}
              </span>
            )}
          </div>

          {/* Mark for Review Button */}
          <button
            type="button"
            onClick={() => onToggleReview(question.id)}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg font-bold text-[10px] transition-all border shrink-0 cursor-pointer ${
              isMarked
                ? 'bg-teal-600 text-white border-teal-600 shadow-2xs'
                : 'bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-teal-50 dark:hover:bg-teal-950/50 hover:text-teal-700'
            }`}
          >
            <Bookmark className={`w-3 h-3 ${isMarked ? 'fill-current' : ''}`} />
            <span className="hidden xs:inline sm:inline">
              {isMarked ? 'মার্কড' : 'রিভিউ'}
            </span>
          </button>
        </div>

        {/* Question Text */}
        <div className="space-y-2 min-w-0">
          <div className="text-[13.5px] sm:text-[14.5px] font-semibold text-slate-900 dark:text-white leading-[1.5] font-hind break-words whitespace-normal">
            <MathMarkdownRenderer content={question.questionText || question.questionBn} />
          </div>

          {question.imageUrl && (
            <div className="my-1.5 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 max-w-sm bg-slate-50 dark:bg-slate-900">
              <img
                src={question.imageUrl}
                alt={`প্রশ্ন ${index + 1} চিত্র`}
                className="w-full h-auto object-contain max-h-52"
                referrerPolicy="no-referrer"
              />
            </div>
          )}
        </div>

        {/* Options List directly below question */}
        <div className="space-y-1.5">
          {optionsList.map((optText, optIdx) => {
            const isSelected = chosenOption === optIdx;
            const optionLetter = BANGLA_INDEX_LABELS[optIdx] || `${optIdx + 1}`;

            return (
              <button
                key={optIdx}
                type="button"
                onClick={() => onSelectOption(question.id, optIdx)}
                className={`w-full text-left px-2.5 py-2 rounded-xl border transition-all flex items-center gap-2.5 group cursor-pointer ${
                  isSelected
                    ? 'bg-teal-50/90 dark:bg-teal-950/50 border-teal-600 dark:border-teal-500 ring-1 ring-teal-500/20 text-slate-950 dark:text-white shadow-2xs'
                    : 'bg-slate-50/40 dark:bg-slate-800/35 hover:bg-slate-50 dark:hover:bg-slate-800/70 border-slate-200/90 dark:border-slate-700/80 text-slate-800 dark:text-slate-100 hover:border-teal-400/70 dark:hover:border-teal-600'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-md flex items-center justify-center font-bold text-[12px] shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-[#0F766E] text-white'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 group-hover:border-teal-400 group-hover:text-teal-700'
                  }`}
                >
                  {optionLetter}
                </span>

                <div className={`flex-1 min-w-0 text-[13px] leading-[1.42] font-hind text-slate-900 dark:text-slate-100 break-words whitespace-normal ${isSelected ? 'font-semibold' : 'font-normal'}`}>
                  <MathMarkdownRenderer content={optText} inline />
                </div>

                <div
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                    isSelected
                      ? 'border-[#0F766E] bg-[#0F766E] text-white'
                      : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                  }`}
                >
                  {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Clear Answer Footer (when selected) */}
        {isAnswered && (
          <div className="flex items-center justify-end pt-0.5">
            <button
              type="button"
              onClick={() => onClearAnswer(question.id)}
              className="text-[10.5px] font-bold text-rose-600 dark:text-rose-400 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 px-2 py-0.5 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>উত্তর মুছুন</span>
            </button>
          </div>
        )}
      </article>
    );
  }
);

export const MCQExamScreen: React.FC<MCQExamScreenProps> = ({
  exam,
  onSubmitExam,
  onCancelExam,
  isPreviewMode: isPreviewModeProp,
  studentRollNumber: studentRollNumberProp,
}) => {
  useEditablePage(
    {
      pageKey: `exam_${exam.id}`,
      pageTitleBn: exam.titleBn,
      pageType: 'mcq_exam',
      examId: exam.id,
    },
    {
      pageTitleBn: exam.titleBn,
      pageType: 'mcq_exam',
    }
  );

  const { isPreviewMode: ctxPreviewMode } = useAdminEdit();
  const currentUser = authService.getCurrentUserSync();
  const isVerifiedAdminUser = authService.isVerifiedAdmin(currentUser);
  const effectivePreviewMode = Boolean(isPreviewModeProp ?? ctxPreviewMode);
  const resolvedStudentRoll = (studentRollNumberProp || currentUser?.rollNumber || '').trim().toUpperCase();
  const hasValidRoll = Boolean(
    resolvedStudentRoll &&
      /^HL-[A-Z0-9-]+$/i.test(resolvedStudentRoll) &&
      resolvedStudentRoll !== 'HL-STUDENT'
  );

  const questions: MCQQuestion[] =
    exam.questions && exam.questions.length > 0 ? exam.questions : [];

  const totalDurationSeconds = (exam.durationMinutes || 15) * 60;

  // Answer, Review, and Timer State
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [markedForReview, setMarkedForReview] = useState<Record<string, boolean>>({});
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number>(totalDurationSeconds);
  const [timeSpentSeconds, setTimeSpentSeconds] = useState<number>(0);

  // Authoritative gate & error state
  const [attemptError, setAttemptError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Progressive mount for huge exams (> 25 questions) so initial open is instant (<16ms)
  // while mounting ALL questions sequentially on the single continuous page within ~100ms
  const [renderedCount, setRenderedCount] = useState<number>(() =>
    Math.min(questions.length, 25)
  );

  const [showQuestionPalette, setShowQuestionPalette] = useState<boolean>(false);
  const [paletteFilter, setPaletteFilter] = useState<'all' | 'unanswered'>('all');
  const [showConfirmSubmit, setShowConfirmSubmit] = useState<boolean>(false);
  const [showConfirmExit, setShowConfirmExit] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [tabSwitchWarning, setTabSwitchWarning] = useState<string | null>(null);
  const [currentVisibleIdx, setCurrentVisibleIdx] = useState<number>(0);

  const startedAtRef = useRef<string>(new Date().toISOString());
  const attemptIdRef = useRef<string>(
    `att_${exam.id}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`
  );

  // Intercept Android hardware / edge-swipe back while exam is in progress
  useEffect(() => {
    if (attemptError || questions.length === 0) return;
    return navigationService.registerBackHandler(() => {
      setShowConfirmExit(true);
      return true;
    });
  }, [attemptError, questions.length]);

  // Progressively hydrate remaining questions smoothly without pagination
  useEffect(() => {
    const initialBatch = Math.min(questions.length, 25);
    setRenderedCount(initialBatch);
    if (questions.length <= 25) return;

    let rafId = 0;
    let current = initialBatch;
    const step = () => {
      current = Math.min(questions.length, current + 35);
      setRenderedCount(current);
      if (current < questions.length) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [exam.id, questions.length]);

  // Enforce mandatory Roll Number & synchronize authoritative server attempt session
  useEffect(() => {
    let cancelled = false;

    const initExamSession = async () => {
      setAttemptError(null);

      // Mandatory roll gate for non-preview students
      if (!effectivePreviewMode && !isVerifiedAdminUser && (!currentUser || !hasValidRoll)) {
        setAttemptError(
          'রোল নম্বর দিয়ে পরীক্ষা দেওয়া বাধ্যতামূলক। পরীক্ষায় অংশগ্রহণের জন্য স্থায়ী রোল নম্বর (HL-...) সহ লগইন করুন।'
        );
        return;
      }

      const existingSession = examService.getActiveSession(exam.id);
      if (existingSession) {
        setSelectedAnswers(existingSession.answers || {});
        const reviewMap: Record<string, boolean> = {};
        (existingSession.markedForReview || []).forEach((id) => {
          reviewMap[id] = true;
        });
        setMarkedForReview(reviewMap);

        if (existingSession.remainingSeconds > 0) {
          setTimeLeftSeconds(existingSession.remainingSeconds);
          setTimeSpentSeconds(
            Math.max(0, totalDurationSeconds - existingSession.remainingSeconds)
          );
        }
        startedAtRef.current = existingSession.startedAt || new Date().toISOString();
      } else {
        startedAtRef.current = new Date().toISOString();
      }

      if (!effectivePreviewMode && currentUser && hasValidRoll && !exam.id.startsWith('bcs_')) {
        try {
          const started = await examService.startExamAttempt(exam);
          if (cancelled) return;
          attemptIdRef.current = started.attemptId;
          startedAtRef.current = started.startedAt;
          const remaining = Math.max(
            1,
            Math.floor(
              (new Date(started.expiresAt).getTime() - new Date(started.serverTime).getTime()) /
                1000
            )
          );
          setTimeLeftSeconds(remaining);
          setTimeSpentSeconds(Math.max(0, totalDurationSeconds - remaining));
        } catch (err: any) {
          if (cancelled) return;
          setAttemptError(
            err?.message ||
              'পরীক্ষাটি শুরু করা সম্ভব হয়নি। অনুগ্রহ করে রোল নম্বরসহ লগইন নিশ্চিত করুন।'
          );
        }
      }
    };

    void initExamSession();
    return () => {
      cancelled = true;
    };
  }, [exam.id, totalDurationSeconds, effectivePreviewMode, isVerifiedAdminUser, hasValidRoll]);

  // Handle visibility change warning
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setTabSwitchWarning(
          'সতর্কতা: পরীক্ষা চলাকালীন অন্য ট্যাব বা অ্যাপে যাওয়া নীতিমালার পরিপন্থী।'
        );
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Authoritative 1-second timer loop
  useEffect(() => {
    if (isSubmitting || attemptError) return;

    const timer = setInterval(() => {
      setTimeLeftSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
      setTimeSpentSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [isSubmitting, attemptError]);

  const triggerFinalSubmit = useCallback(async () => {
    if (isSubmitting || attemptError) return;
    setIsSubmitting(true);
    setSubmitError(null);
    setShowConfirmSubmit(false);
    try {
      await onSubmitExam(selectedAnswers, timeSpentSeconds, attemptIdRef.current);
      examService.clearActiveSession(exam.id);
    } catch (err: any) {
      setSubmitError(err?.message || 'পরীক্ষা জমা দিতে সমস্যা হয়েছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন।');
      setIsSubmitting(false);
    }
  }, [isSubmitting, attemptError, exam.id, onSubmitExam, selectedAnswers, timeSpentSeconds]);

  // Auto-submit cleanly when countdown reaches 0
  useEffect(() => {
    if (timeLeftSeconds === 0 && !isSubmitting && !attemptError && questions.length > 0) {
      void triggerFinalSubmit();
    }
  }, [timeLeftSeconds, isSubmitting, attemptError, questions.length, triggerFinalSubmit]);

  // Periodic Auto-save
  useEffect(() => {
    if (isSubmitting || questions.length === 0) return;

    const autoSaveTimer = setTimeout(() => {
      const activeSession: ActiveExamSession = {
        examId: exam.id,
        startedAt: startedAtRef.current,
        totalDurationSeconds,
        remainingSeconds: timeLeftSeconds,
        currentQuestionIndex: 0,
        answers: selectedAnswers,
        markedForReview: Object.keys(markedForReview).filter((k) => markedForReview[k]),
        visitedQuestions: questions.map((q) => q.id),
        lastSavedAt: new Date().toISOString(),
      };
      examService.saveActiveSession(activeSession);
    }, 450);

    return () => clearTimeout(autoSaveTimer);
  }, [
    selectedAnswers,
    markedForReview,
    timeLeftSeconds,
    isSubmitting,
    exam.id,
    totalDurationSeconds,
    questions,
  ]);

  // Stable handlers for memoized QuestionCards
  const handleSelectOption = useCallback((questionId: string, optIndex: number) => {
    setSelectedAnswers((prev) => {
      if (prev[questionId] === optIndex) return prev;
      return {
        ...prev,
        [questionId]: optIndex,
      };
    });
  }, []);

  const handleClearAnswer = useCallback((questionId: string) => {
    setSelectedAnswers((prev) => {
      if (prev[questionId] === undefined) return prev;
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  }, []);

  const handleToggleReview = useCallback((questionId: string) => {
    setMarkedForReview((prev) => ({
      ...prev,
      [questionId]: !prev[questionId],
    }));
  }, []);

  // Scroll smoothly to any question on the continuous vertical page (NO pagination)
  const scrollToQuestion = (idx: number) => {
    if (idx < 0 || idx >= questions.length) return;
    setCurrentVisibleIdx(idx);
    if (renderedCount < questions.length) {
      setRenderedCount(questions.length);
    }
    setShowQuestionPalette(false);
    // Wait for modal close animation & body scroll unlock before scrolling
    setTimeout(() => {
      const el = document.getElementById(`exam-question-${idx}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('ring-2', 'ring-teal-500');
        setTimeout(() => el.classList.remove('ring-2', 'ring-teal-500'), 1400);
      }
    }, 230);
  };

  // Palette state calculation
  const getQuestionPaletteState = (q: MCQQuestion): QuestionPaletteState => {
    const isAnswered =
      selectedAnswers[q.id] !== undefined && selectedAnswers[q.id] !== -1;
    const isMarked = Boolean(markedForReview[q.id]);

    if (isAnswered && isMarked) return 'answered_and_marked';
    if (isMarked) return 'marked_for_review';
    if (isAnswered) return 'answered';
    return 'unanswered';
  };

  // Stats calculation
  const answeredCount = Object.keys(selectedAnswers).filter(
    (k) => selectedAnswers[k] !== undefined && selectedAnswers[k] !== -1
  ).length;
  const markedCount = Object.keys(markedForReview).filter(
    (k) => markedForReview[k]
  ).length;
  const unansweredCount = Math.max(0, questions.length - answeredCount);

  const formatTimer = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hours > 0) {
      return `${hours.toString().padStart(2, '0')}:${mins
        .toString()
        .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const isLowTime = timeLeftSeconds < 120;
  const negativeMark = exam.negativeMark ?? exam.negativeMarking ?? 0.25;
  const totalMarks = exam.totalMarks || questions.length * (exam.marksPerQuestion || 1);
  const passMarks = exam.passMarks || exam.passingMarks || Math.ceil(totalMarks * 0.5);

  if (attemptError) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-slate-50 dark:bg-[#0B1120] min-h-screen">
        <div className="text-center bg-white dark:bg-[#131C31] p-7 rounded-3xl shadow-md max-w-md border border-rose-200 dark:border-rose-800/60 space-y-4">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
          <div className="space-y-1.5">
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              পরীক্ষায় প্রবেশ অনুমোদিত নয়
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {attemptError}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2.5 pt-1">
            <Button variant="outline" onClick={onCancelExam} size="sm">
              ফিরে যান
            </Button>
            {(!currentUser || !hasValidRoll) && (
              <Button
                variant="primary"
                onClick={() => {
                  onCancelExam();
                  window.dispatchEvent(
                    new CustomEvent('hasiblearn:navigate', { detail: { screen: 'login' } })
                  );
                }}
                size="sm"
              >
                লগইন করুন
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-slate-50 dark:bg-[#0B1120] min-h-screen">
        <div className="text-center bg-white dark:bg-[#131C31] p-8 rounded-3xl shadow-md max-w-md border border-emerald-100 dark:border-[#27354F]">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-800 dark:text-white mb-2">
            শিগগিরই এই পরীক্ষার প্রশ্ন যুক্ত হচ্ছে!
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 leading-relaxed">
            আমাদের অভিজ্ঞ শিক্ষকমণ্ডলী এই পরীক্ষার জন্য মানসম্মত ও আপডেটেড প্রশ্ন প্রস্তুত করছেন। হতাশ হবেন না, খুব শিগগিরই এখানে প্রশ্ন যুক্ত করা হবে এবং আপনি অংশগ্রহণ করতে পারবেন!
          </p>
          <Button variant="primary" onClick={onCancelExam} size="sm">
            ফিরে যান
          </Button>
        </div>
      </div>
    );
  }

  const visibleQuestions =
    renderedCount >= questions.length ? questions : questions.slice(0, renderedCount);

  return (
    <div className="flex-1 flex flex-col w-full max-w-full overflow-x-clip min-w-0 bg-[#F1F4F8] dark:bg-[#0B1120] min-h-screen text-slate-900 dark:text-slate-100 select-none pt-14 pb-24 sm:pb-20 font-hind">
      {/* SLEEK FULLSCREEN SUBMITTING OVERLAY */}
      {isSubmitting && (
        <div className="fixed inset-0 z-[150] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 hl-backdrop-enter">
          <div className="bg-white dark:bg-[#101925] rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xl px-6 py-5 flex flex-col items-center gap-3 text-center max-w-xs w-full hl-modal-enter">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md">
              <Loader2 className="w-5 h-5 text-white animate-spin" />
            </div>
            <div className="space-y-0.5">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                ফলাফল তৈরি হচ্ছে...
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                অনুগ্রহ করে একটু অপেক্ষা করুন
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* FIXED TOP EXAM HEADER: Portaled to body so scroll never hides it      */}
      {/* ===================================================================== */}
      {typeof document !== 'undefined' &&
        createPortal(
          <header className="fixed top-0 inset-x-0 z-[95] w-full max-w-full overflow-x-clip bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 shadow-[0_4px_18px_-8px_rgba(15,23,42,0.18)] dark:shadow-[0_4px_18px_-8px_rgba(0,0,0,0.6)]">
            <EditableElement
              elementKey={`exam_${exam.id}_header`}
              titleBn={`${exam.titleBn} হেডার`}
              type="header"
              disableDirectClick
            >
              <div className="px-2.5 sm:px-4 pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+0.45rem)] pb-2">
                <div className="max-w-4xl w-full min-w-0 mx-auto flex items-center justify-between gap-1.5">
                  {/* Left: Exit Button + Exam Info */}
                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => setShowConfirmExit(true)}
                      className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700 cursor-pointer transition-all"
                      title="পরীক্ষা ত্যাগ করুন / পেছনে যান"
                      aria-label="পরীক্ষা ত্যাগ করুন"
                    >
                      <ArrowLeft className="w-4 h-4 stroke-[2.3]" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <span className="px-1.5 py-0.5 rounded bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 text-[9.5px] font-bold shrink-0 truncate max-w-[130px]">
                          {exam.subjectNameBn || 'পরীক্ষা'}
                        </span>
                      </div>
                      <h1 className="text-[11.5px] sm:text-xs font-black text-slate-900 dark:text-white truncate leading-tight mt-0.5">
                        {exam.titleBn}
                      </h1>
                    </div>
                  </div>

                  {/* Right: Timer + Quick-Jump Palette + Top Submit */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <div
                      className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border font-english font-black transition-all ${
                        isLowTime
                          ? 'bg-rose-50 text-rose-700 border-rose-300 animate-pulse ring-2 ring-rose-200'
                          : 'bg-slate-900 dark:bg-blue-950 text-white border-slate-800 dark:border-blue-800'
                      }`}
                    >
                      <Clock
                        className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                          isLowTime ? 'text-rose-600' : 'text-amber-400'
                        }`}
                      />
                      <span className="text-xs sm:text-sm tracking-wider tabular-nums">
                        {formatTimer(timeLeftSeconds)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setPaletteFilter('all');
                        setShowQuestionPalette(true);
                      }}
                      className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                      title="প্রশ্ন তালিকা (দ্রুত জাম্প)"
                      aria-label="প্রশ্ন তালিকা"
                    >
                      <Grid className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      <span className="hidden md:inline tabular-nums">
                        ({toBengaliDigits(answeredCount)}/{toBengaliDigits(questions.length)})
                      </span>
                    </button>

                    <AdminQuickEditToggle tone="light" compact />

                    <button
                      type="button"
                      onClick={() => setShowConfirmSubmit(true)}
                      className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">জমা দিন</span>
                    </button>
                  </div>
                </div>
              </div>
            </EditableElement>
          </header>,
          document.body
        )}

      {/* Tab Switch Warning Notice */}
      {tabSwitchWarning && (
        <div className="bg-amber-500 text-white px-4 py-2 text-xs font-semibold flex items-center justify-between shadow-xs animate-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-2 max-w-4xl mx-auto">
            <ShieldAlert className="w-4 h-4 shrink-0 text-amber-100" />
            <span>{tabSwitchWarning}</span>
          </div>
          <button
            type="button"
            onClick={() => setTabSwitchWarning(null)}
            className="p-1 hover:bg-amber-600 rounded-md cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SINGLE CONTINUOUS VERTICAL EXAM BODY                                  */}
      {/* ===================================================================== */}
      <main className="flex-1 max-w-4xl w-full min-w-0 overflow-x-clip mx-auto p-2.5 sm:p-4 space-y-2.5">
        {submitError && (
          <div className="fixed top-16 left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:max-w-md z-[140] p-3 rounded-xl bg-rose-600 text-white shadow-xl text-xs flex items-center justify-between gap-2 hl-modal-enter">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="font-semibold break-words">{submitError}</span>
            </div>
            <button
              type="button"
              onClick={() => setSubmitError(null)}
              className="p-1 hover:bg-white/20 rounded-lg cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Complete Exam Paper Identity Banner + Live Progress Card */}
        <section
          aria-label="পরীক্ষার বিস্তারিত তথ্য"
          className="rounded-xl overflow-hidden bg-white dark:bg-[#0F172A] border border-slate-200/90 dark:border-slate-800 shadow-2xs"
        >
          {/* Exam Title & Category Header */}
          <div className="bg-gradient-to-r from-[#0F172A] via-[#0F4C4C] to-[#0F766E] px-3 py-2.5 text-white text-center space-y-0.5">
            <div className="flex items-center justify-center gap-1.5 flex-wrap">
              <span className="px-2 py-0.5 rounded-md bg-white/15 text-[9.5px] font-bold">
                {exam.subjectNameBn || 'পরীক্ষা'}
              </span>
              {exam.setNameBn && (
                <span className="px-2 py-0.5 rounded-md bg-white/15 text-[9.5px] font-bold">
                  {exam.setNameBn}
                </span>
              )}
              {effectivePreviewMode && (
                <span className="px-2 py-0.5 rounded-md bg-amber-400/90 text-slate-900 text-[9.5px] font-black">
                  প্রিভিউ মোড
                </span>
              )}
            </div>
            <h2 className="text-sm sm:text-base font-black leading-snug tracking-tight break-words">
              {exam.titleBn}
            </h2>
            {exam.descriptionBn && (
              <p className="text-[10.5px] text-white/80 leading-snug max-w-xl mx-auto">
                {exam.descriptionBn}
              </p>
            )}
          </div>

          {/* Exam Metadata Strip (Date, Questions, Marks, Duration, Negative, Pass) */}
          <div className="px-2.5 py-2 bg-slate-50/90 dark:bg-[#0B1220] border-b border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[10.5px] sm:text-[11px] font-bold text-slate-700 dark:text-slate-200 tabular-nums">
            {exam.examDate && (
              <span className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-300 font-english">
                <Calendar className="w-3 h-3 shrink-0" />
                <span>তারিখ: {formatToDDMMYYYY(exam.examDate)}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <BookOpen className="w-3 h-3 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />
              <span>মোট প্রশ্ন: {toBengaliDigits(questions.length)}টি</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Award className="w-3 h-3 text-slate-600 dark:text-slate-300 shrink-0" />
              <span>পূর্ণমান: {toBengaliDigits(totalMarks)}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>সময়: {toBengaliDigits(exam.durationMinutes)} মিনিট</span>
            </span>
            <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
              <span>নেগেটিভ: -{toBengaliDigits(negativeMark)}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
              <span>পাস নম্বর: {toBengaliDigits(passMarks)}</span>
            </span>
          </div>

          {/* Live Candidate & Answer Status */}
          <div className="p-3 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap tabular-nums">
                {hasValidRoll && (
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-black border border-indigo-200 dark:border-indigo-800/60 font-english">
                    রোল: {resolvedStudentRoll}
                  </span>
                )}
                <span className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold border border-blue-200 dark:border-blue-800/60">
                  মোট প্রশ্ন: {toBengaliDigits(questions.length)}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-800/60">
                  উত্তর: {toBengaliDigits(answeredCount)}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold border border-slate-200 dark:border-slate-700">
                  বাকি: {toBengaliDigits(unansweredCount)}
                </span>
                {markedCount > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 font-bold border border-purple-200 dark:border-purple-800/60">
                    রিভিউ: {toBengaliDigits(markedCount)}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 font-medium shrink-0">
                <CheckCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>স্বয়ংক্রিয় সেভ সক্রিয়</span>
              </div>
            </div>

          {/* Live Answer Completion Progress Bar */}
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className="bg-blue-600 h-full transition-all duration-300 rounded-full"
              style={{
                width: `${
                  questions.length > 0
                    ? Math.round((answeredCount / questions.length) * 100)
                    : 0
                }%`,
              }}
            />
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 flex-wrap">
            <span className="inline-flex items-center gap-1">
              <ArrowDown className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>সব প্রশ্ন নিচে ক্রমানুসারে দেওয়া হয়েছে — স্ক্রল করে উত্তর দিন</span>
            </span>

            {questions.length > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={currentVisibleIdx <= 0}
                  onClick={() => scrollToQuestion(Math.max(0, currentVisibleIdx - 1))}
                  className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 font-bold text-[11px] inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>পূর্ববর্তী</span>
                </button>
                <span className="px-2 py-0.5 text-[11px] font-bold text-slate-600 tabular-nums">
                  {toBengaliDigits(currentVisibleIdx + 1)}/{toBengaliDigits(questions.length)}
                </span>
                <button
                  type="button"
                  disabled={currentVisibleIdx >= questions.length - 1}
                  onClick={() =>
                    scrollToQuestion(Math.min(questions.length - 1, currentVisibleIdx + 1))
                  }
                  className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 font-bold text-[11px] inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <span>পরবর্তী</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
          </div>
        </section>

        {/* Continuous Sequential List of All Questions (১, ২, ৩ ... N) */}
        <div className="space-y-3.5 sm:space-y-4">
          {visibleQuestions.map((q, idx) => (
            <ExamQuestionCard
              key={q.id || `q_${idx}`}
              question={q}
              index={idx}
              chosenOption={selectedAnswers[q.id]}
              isMarked={Boolean(markedForReview[q.id])}
              onSelectOption={handleSelectOption}
              onClearAnswer={handleClearAnswer}
              onToggleReview={handleToggleReview}
            />
          ))}
        </div>

        {/* =================================================================== */}
        {/* BOTTOM SUBMIT EXAM SECTION (ALWAYS AT THE END OF ALL QUESTIONS)     */}
        {/* =================================================================== */}
        <div className="bg-white dark:bg-[#131C31] rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200 dark:border-[#27354F] shadow-sm space-y-3.5 mt-2 mb-12 sm:mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-[#27354F] pb-3">
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                পরীক্ষা সম্পন্ন হয়েছে?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                আপনি মোট {toBengaliDigits(questions.length)}টি প্রশ্নের মধ্যে{' '}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {toBengaliDigits(answeredCount)}টি
                </strong>{' '}
                উত্তর দিয়েছেন ({toBengaliDigits(unansweredCount)}টি বাকি)।
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setPaletteFilter(unansweredCount > 0 ? 'unanswered' : 'all');
                setShowQuestionPalette(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
            >
              <Grid className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>বাকি প্রশ্ন যাচাই করুন</span>
            </button>
          </div>

          {submitError && (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowConfirmSubmit(true)}
            disabled={isSubmitting}
            className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 active:scale-[0.99] text-white font-black text-sm sm:text-base shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
          >
            <Send className="w-4.5 h-4.5" />
            <span>{isSubmitting ? 'ফলাফল তৈরি হচ্ছে...' : 'পরীক্ষা জমা দিন (Submit Exam)'}</span>
          </button>
        </div>
      </main>

      {/* ===================================================================== */}
      {/* COMPACT FIXED BOTTOM BAR: Portaled to body so scroll never moves it   */}
      {/* ===================================================================== */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed bottom-0 inset-x-0 z-[95] pointer-events-none px-2.5 sm:px-4 pb-[calc(env(safe-area-inset-bottom,0px)+0.45rem)] pt-1.5">
            <div className="pointer-events-auto max-w-4xl mx-auto flex items-center gap-2 rounded-2xl bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-700/80 shadow-[0_8px_28px_-6px_rgba(15,23,42,0.22)] dark:shadow-[0_8px_28px_-6px_rgba(0,0,0,0.65)] p-1.5">
              <button
                type="button"
                onClick={() => {
                  setPaletteFilter(unansweredCount > 0 ? 'unanswered' : 'all');
                  setShowQuestionPalette(true);
                }}
                className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-[0.98] text-[11.5px] sm:text-xs font-extrabold text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
              >
                <Grid className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                <span className="truncate">বাকি প্রশ্ন যাচাই করুন</span>
                {unansweredCount > 0 ? (
                  <span className="shrink-0 px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 text-[10px] font-black tabular-nums leading-none">
                    {toBengaliDigits(unansweredCount)}
                  </span>
                ) : (
                  <span className="shrink-0 px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-[10px] font-black leading-none">
                    ✓
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowConfirmSubmit(true)}
                disabled={isSubmitting}
                className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 active:scale-[0.98] text-white text-[11.5px] sm:text-xs font-black shadow-md shadow-emerald-600/20 transition-all cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Send className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="truncate">
                  {isSubmitting ? 'জমা হচ্ছে...' : 'পরীক্ষা জমা দিন'}
                </span>
              </button>
            </div>
          </div>,
          document.body
        )}

      {/* ===================================================================== */}
      {/* 1. QUICK JUMP QUESTION PALETTE MODAL (Scrolls on Same Continuous Page) */}
      {/* ===================================================================== */}
      <UniversalModal
        isOpen={showQuestionPalette}
        onClose={() => setShowQuestionPalette(false)}
        title="প্রশ্ন নেভিগেশন তালিকা"
        subtitle="যেকোনো প্রশ্নে স্ক্রল করতে নম্বরে ক্লিক করুন"
        badge={`মোট ${toBengaliDigits(questions.length)}টি প্রশ্ন`}
        themeColor="blue"
        maxWidth="lg"
        zIndex={120}
        footer={
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium tabular-nums">
              উত্তর সম্পন্ন:{' '}
              <strong className="text-emerald-700 dark:text-emerald-400">
                {toBengaliDigits(answeredCount)}
              </strong>{' '}
              / {toBengaliDigits(questions.length)}টি
            </span>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowQuestionPalette(false)}
              className="text-xs font-bold"
            >
              বন্ধ করুন
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-800 grid grid-cols-3 gap-2 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
            <div className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-md bg-emerald-600 text-white flex items-center justify-center text-[9px] font-bold shrink-0">
                ✓
              </span>
              <span className="truncate">উত্তর ({toBengaliDigits(answeredCount)})</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-md bg-amber-500 text-white flex items-center justify-center text-[9px] font-bold shrink-0">
                ●
              </span>
              <span className="truncate">বাকি ({toBengaliDigits(unansweredCount)})</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-md bg-purple-600 text-white flex items-center justify-center text-[9px] font-bold shrink-0">
                ★
              </span>
              <span className="truncate">রিভিউ ({toBengaliDigits(markedCount)})</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPaletteFilter('all')}
              className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                paletteFilter === 'all'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              সব প্রশ্ন ({toBengaliDigits(questions.length)})
            </button>
            <button
              type="button"
              onClick={() => setPaletteFilter('unanswered')}
              className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                paletteFilter === 'unanswered'
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              শুধু বাকি ({toBengaliDigits(unansweredCount)})
            </button>
          </div>

          {paletteFilter === 'unanswered' && unansweredCount === 0 ? (
            <div className="p-6 text-center rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              সাবাশ! সকল প্রশ্নের উত্তর দেওয়া সম্পন্ন হয়েছে। এখন পরীক্ষা জমা দিতে পারেন।
            </div>
          ) : (
            <div className="grid grid-cols-5 sm:grid-cols-6 gap-2 pt-1">
              {questions.map((q, qIndex) => {
                const state = getQuestionPaletteState(q);
                if (paletteFilter === 'unanswered' && (state === 'answered' || state === 'answered_and_marked')) {
                  return null;
                }

                let colorClasses =
                  'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700 font-bold';
                let iconElement: React.ReactNode = null;

                if (state === 'answered_and_marked') {
                  colorClasses =
                    'bg-indigo-600 text-white border-indigo-700 shadow-xs font-bold';
                  iconElement = (
                    <span className="text-[8px] absolute top-0.5 right-1">★</span>
                  );
                } else if (state === 'marked_for_review') {
                  colorClasses =
                    'bg-purple-600 text-white border-purple-700 shadow-xs font-bold';
                  iconElement = (
                    <span className="text-[8px] absolute top-0.5 right-1">★</span>
                  );
                } else if (state === 'answered') {
                  colorClasses =
                    'bg-emerald-600 text-white border-emerald-700 shadow-xs font-bold';
                }

                return (
                  <button
                    key={q.id || qIndex}
                    type="button"
                    onClick={() => scrollToQuestion(qIndex)}
                    className={`relative h-10 rounded-xl border flex flex-col items-center justify-center text-xs transition-all cursor-pointer active:scale-95 ${colorClasses}`}
                  >
                    {iconElement}
                    <span className="tabular-nums text-xs">
                      {toBengaliDigits(qIndex + 1)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </UniversalModal>

      {/* ===================================================================== */}
      {/* 2. CONFIRM SUBMISSION MODAL                                           */}
      {/* ===================================================================== */}
      <UniversalModal
        isOpen={showConfirmSubmit}
        onClose={() => {
          if (!isSubmitting) setShowConfirmSubmit(false);
        }}
        title="পরীক্ষা জমা দিতে চান?"
        subtitle="সাবমিটের পর উত্তর পরিবর্তন করা যাবে না"
        badge="চূড়ান্ত"
        themeColor="emerald"
        maxWidth="sm"
        zIndex={120}
        icon={<CheckCircle2 className="w-4 h-4 text-emerald-600" />}
        footer={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={isSubmitting}
              onClick={() => setShowConfirmSubmit(false)}
              className="flex-1 font-bold text-xs py-2.5"
            >
              ফিরুন
            </Button>

            <Button
              variant="primary"
              size="sm"
              disabled={isSubmitting}
              icon={Send}
              onClick={triggerFinalSubmit}
              className="flex-[1.4] font-bold text-xs py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-sm active:scale-[0.98]"
            >
              হ্যাঁ, জমা দিন
            </Button>
          </div>
        }
      >
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-1.5 text-center text-xs tabular-nums">
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200/80 dark:border-emerald-800 hl-result-pop" style={{ '--hl-delay': '30ms' } as React.CSSProperties}>
              <span className="text-base font-black text-emerald-700 dark:text-emerald-400 block leading-tight">
                {toBengaliDigits(answeredCount)}
              </span>
              <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                উত্তর দিয়েছেন
              </span>
            </div>

            <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-700 hl-result-pop" style={{ '--hl-delay': '70ms' } as React.CSSProperties}>
              <span className="text-base font-black text-slate-700 dark:text-slate-300 block leading-tight">
                {toBengaliDigits(unansweredCount)}
              </span>
              <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                বাকি
              </span>
            </div>

            <div className="p-2 bg-purple-50 dark:bg-purple-950/40 rounded-xl border border-purple-200/80 dark:border-purple-800 hl-result-pop" style={{ '--hl-delay': '110ms' } as React.CSSProperties}>
              <span className="text-base font-black text-purple-700 dark:text-purple-400 block leading-tight">
                {toBengaliDigits(markedCount)}
              </span>
              <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                রিভিউ
              </span>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug text-center">
            জমা দেওয়ার সাথে সাথেই স্কোর, নির্ভুলতা ও সমাধান দেখা যাবে।
          </p>
        </div>
      </UniversalModal>

      {/* ===================================================================== */}
      {/* 3. CONFIRM EXIT MODAL                                                 */}
      {/* ===================================================================== */}
      <UniversalModal
        isOpen={showConfirmExit}
        onClose={() => setShowConfirmExit(false)}
        title="পরীক্ষা ত্যাগ করতে চান?"
        subtitle="অগ্রগতি ড্রাফট হিসেবে সংরক্ষিত থাকবে"
        badge="সতর্কতা"
        themeColor="amber"
        maxWidth="sm"
        zIndex={120}
        icon={<AlertTriangle className="w-4 h-4 text-amber-600" />}
        footer={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowConfirmExit(false)}
              className="flex-1 font-bold text-xs py-2.5"
            >
              চালিয়ে যান
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setShowConfirmExit(false);
                onCancelExam();
              }}
              className="flex-1 font-bold text-xs py-2.5 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white active:scale-[0.98]"
            >
              হ্যাঁ, ফিরে যান
            </Button>
          </div>
        }
      >
        <div className="space-y-2">
          <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200/80 dark:border-amber-800 text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed font-medium">
            পরীক্ষা স্থগিত করলে বর্তমান উত্তরগুলো সংরক্ষিত থাকবে। পরে যেকোনো সময় আবার শুরু করতে পারবেন।
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 px-1 font-medium tabular-nums">
            <span>বর্তমান অগ্রগতি:</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">
              {toBengaliDigits(answeredCount)} / {toBengaliDigits(questions.length)} সম্পন্ন
            </span>
          </div>
        </div>
      </UniversalModal>
    </div>
  );
};
