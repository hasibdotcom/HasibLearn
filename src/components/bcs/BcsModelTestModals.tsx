import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  BookOpen,
  Check,
  CheckCircle2,
  XCircle,
  Award,
  Clock,
  RotateCcw,
  Play,
  HelpCircle,
  Save,
  Shuffle,
  Trash2,
  Sparkles,
} from 'lucide-react';
import {
  BcsModelTestAttempt,
  toBengaliDigits,
  formatTodayDashDate,
} from '../../services/bcsPreliminaryService';
import {
  FormatQuestionItem,
  UniversalAccessLevel,
  UniversalContentStatus,
  UniversalFormatRecord,
} from '../../types/universalFormat';
import { universalFormatService } from '../../services/universalFormatService';
import { getQuestionDedupKey } from '../../utils/questionDedup';
import { formatToDDMMYYYY } from '../../utils/dateFormat';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { AutoPositionSelect } from '../common/AutoPositionSelect';
import { CalendarDatePicker } from '../common/CalendarDatePicker';
import { MathMarkdownRenderer } from '../common/MathMarkdownRenderer';

const OPTION_LABELS_BN = ['ক', 'খ', 'গ', 'ঘ'];

// ============================================================================
// 1. ANSWER SHEET MODAL (উত্তরপত্র) WITH MULTI-ATTEMPT HISTORY
// ============================================================================
interface BcsAnswerSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  testTitle: string;
  attempts: BcsModelTestAttempt[];
  onStartExam: () => void;
}

export const BcsAnswerSheetModal: React.FC<BcsAnswerSheetModalProps> = ({
  isOpen,
  onClose,
  testTitle,
  attempts,
  onStartExam,
}) => {
  const [selectedAttemptIdx, setSelectedAttemptIdx] = useState(0);
  const [filter, setFilter] = useState<'all' | 'correct' | 'wrong' | 'skipped'>('all');

  useEffect(() => {
    setSelectedAttemptIdx(0);
    setFilter('all');
  }, [isOpen, attempts.length]);

  if (!isOpen) return null;

  const activeAttempt = attempts[selectedAttemptIdx] || attempts[0] || null;
  const questions = activeAttempt?.questions || [];

  const filteredQuestions = questions.filter((q) => {
    if (!activeAttempt) return true;
    const chosen = activeAttempt.answers?.[q.id];
    const correctIdx = q.correctAnswer ?? q.correctOptionIndex ?? 0;
    const isSkipped = chosen === undefined || chosen === null || chosen === -1;
    const isCorrect = !isSkipped && Number(chosen) === Number(correctIdx);
    if (filter === 'correct') return isCorrect;
    if (filter === 'wrong') return !isSkipped && !isCorrect;
    if (filter === 'skipped') return isSkipped;
    return true;
  });

  return (
    <AdaptiveModalPortal isOpen={isOpen} onClose={onClose} baseZIndex={80} bottomSheetOnMobile>
      <div className="bg-[#F1F5F9] dark:bg-[#0B1120] w-full max-w-2xl max-h-full sm:max-h-[92dvh] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#27354F] shadow-2xl flex flex-col min-h-0 overflow-hidden animate-in fade-in duration-150">
        <div className="bg-white dark:bg-[#131C31] px-4 py-3.5 border-b border-slate-200 dark:border-[#27354F] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
              উত্তরপত্র (OMR Answer Sheet)
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{testTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-3.5 sm:p-4 space-y-3">
          {!activeAttempt ? (
            <div className="bg-white dark:bg-[#131C31] rounded-2xl p-6 border border-slate-200 dark:border-[#27354F] text-center space-y-3">
              <BookOpen className="w-10 h-10 text-blue-500 mx-auto" />
              <h4 className="text-sm font-black text-slate-800 dark:text-white">
                এখনো এই মডেল টেস্টে কোনো উত্তর জমা হয়নি
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
                মডেল টেস্ট সম্পন্ন করার পর আপনার নির্বাচিত উত্তর ও সঠিক উত্তরসহ পূর্ণাঙ্গ উত্তরপত্র এখানে দেখতে পাবেন।
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartExam();
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>এখনই পরীক্ষা দিন</span>
              </button>
            </div>
          ) : (
            <>
              {attempts.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  {attempts.map((att, idx) => (
                    <button
                      key={att.attemptId}
                      type="button"
                      onClick={() => setSelectedAttemptIdx(idx)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold shrink-0 border transition-all cursor-pointer ${
                        idx === selectedAttemptIdx
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white dark:bg-[#131C31] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#27354F]'
                      }`}
                    >
                      অ্যাটেম্পট #{toBengaliDigits(att.attemptNumber || attempts.length - idx)} • {toBengaliDigits(att.score)}/{toBengaliDigits(att.totalMarks)}
                    </button>
                  ))}
                </div>
              )}

              <div className="bg-white dark:bg-[#131C31] rounded-2xl p-3 border border-slate-200 dark:border-[#27354F] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-200">
                  প্রাপ্ত নম্বর: <strong className="text-blue-600 dark:text-blue-400">{toBengaliDigits(activeAttempt.score)} / {toBengaliDigits(activeAttempt.totalMarks)}</strong>
                </span>
                <div className="flex items-center gap-1 flex-wrap">
                  {(
                    [
                      { id: 'all', label: `সব (${toBengaliDigits(questions.length)})` },
                      { id: 'correct', label: `সঠিক (${toBengaliDigits(activeAttempt.correctAnswersCount)})` },
                      { id: 'wrong', label: `ভুল (${toBengaliDigits(activeAttempt.incorrectAnswersCount)})` },
                      { id: 'skipped', label: `বাকি (${toBengaliDigits(activeAttempt.skippedCount)})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilter(tab.id)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                        filter === tab.id
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredQuestions.map((q, idx) => {
                const chosen = activeAttempt.answers?.[q.id];
                const correctIdx = q.correctAnswer ?? q.correctOptionIndex ?? 0;
                const isSkipped = chosen === undefined || chosen === null || chosen === -1;
                const isCorrect = !isSkipped && Number(chosen) === Number(correctIdx);
                const opts = q.options || q.optionsBn || [];

                return (
                  <div
                    key={q.id}
                    className={`bg-white dark:bg-[#131C31] rounded-2xl p-3.5 border space-y-2.5 ${
                      isCorrect
                        ? 'border-emerald-200 dark:border-emerald-800/60'
                        : isSkipped
                        ? 'border-slate-200 dark:border-[#27354F]'
                        : 'border-rose-200 dark:border-rose-800/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-black text-slate-700 dark:text-slate-200">
                        প্রশ্ন {toBengaliDigits(idx + 1)}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          isCorrect
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : isSkipped
                            ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        }`}
                      >
                        {isCorrect ? '✓ সঠিক' : isSkipped ? '○ অনুত্তরিত' : '✗ ভুল উত্তর'}
                      </span>
                    </div>

                    <div className="font-hind text-[15px] font-semibold text-slate-900 dark:text-white leading-[1.65] break-words whitespace-normal">
                      <MathMarkdownRenderer content={q.questionText || q.questionBn} inline />
                    </div>

                    <div className="space-y-1.5">
                      {opts.map((opt, oIdx) => {
                        const isOptCorrect = oIdx === Number(correctIdx);
                        const isOptChosen = !isSkipped && oIdx === Number(chosen);
                        return (
                          <div
                            key={oIdx}
                            className={`px-3.5 py-2.5 rounded-xl border text-[14px] leading-[1.55] font-hind flex items-start justify-between gap-2.5 ${
                              isOptCorrect
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-600 text-emerald-900 dark:text-emerald-200 font-medium'
                                : isOptChosen
                                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 dark:border-rose-600 text-rose-900 dark:text-rose-200 font-medium'
                                : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <div className="flex items-start gap-2 min-w-0 flex-1">
                              <span className="font-semibold shrink-0">{OPTION_LABELS_BN[oIdx] || oIdx + 1}.</span>
                              <span className="min-w-0 flex-1 break-words whitespace-normal">
                                <MathMarkdownRenderer content={opt} inline />
                              </span>
                            </div>
                            {isOptCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />}
                            {isOptChosen && !isOptCorrect && <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />}
                          </div>
                        );
                      })}
                    </div>

                    {(q.explanation || q.explanationBn) && (
                      <div className="p-3 rounded-xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/50 text-[14px] leading-[1.65] font-hind text-blue-950 dark:text-blue-200">
                        <span className="font-semibold flex items-center gap-1.5 mb-1 text-blue-800 dark:text-blue-300">
                          <HelpCircle className="w-4 h-4 shrink-0" /> ব্যাখ্যা:
                        </span>
                        <div className="leading-[1.65]">
                          <MathMarkdownRenderer content={q.explanation || q.explanationBn} />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    </AdaptiveModalPortal>
  );
};

// ============================================================================
// 2. RESULT MODAL (ফলাফল ও একাধিক অ্যাটেম্পট ইতিহাস)
// ============================================================================
interface BcsResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  testTitle: string;
  totalConfiguredQuestions: number;
  attempts: BcsModelTestAttempt[];
  onOpenAnswerSheet: () => void;
  onRetakeExam: () => void;
}

export const BcsResultModal: React.FC<BcsResultModalProps> = ({
  isOpen,
  onClose,
  testTitle,
  totalConfiguredQuestions,
  attempts,
  onOpenAnswerSheet,
  onRetakeExam,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    setSelectedIdx(0);
  }, [isOpen, attempts.length]);

  if (!isOpen) return null;

  const att = attempts[selectedIdx] || attempts[0] || null;

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m > 0 ? `${toBengaliDigits(m)} মি. ${toBengaliDigits(s)} সে.` : `${toBengaliDigits(s)} সে.`;
  };

  return (
    <AdaptiveModalPortal isOpen={isOpen} onClose={onClose} baseZIndex={80} bottomSheetOnMobile>
      <div className="bg-[#F1F5F9] dark:bg-[#0B1120] w-full max-w-lg max-h-full sm:max-h-[90dvh] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#27354F] shadow-2xl flex flex-col min-h-0 overflow-hidden animate-in fade-in duration-150">
        <div className="bg-white dark:bg-[#131C31] px-4 py-3.5 border-b border-slate-200 dark:border-[#27354F] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
              মডেল টেস্ট ফলাফল (Scorecard)
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{testTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-4 space-y-3.5">
          {!att ? (
            <div className="bg-white dark:bg-[#131C31] rounded-2xl p-6 border border-slate-200 dark:border-[#27354F] text-center space-y-3">
              <Award className="w-10 h-10 text-blue-600 mx-auto" />
              <div className="text-sm font-black text-slate-900 dark:text-white">
                এখনো কোনো ফলাফল রেকর্ড হয়নি
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                মোট প্রশ্ন: {toBengaliDigits(totalConfiguredQuestions)} টি। পরীক্ষায় অংশগ্রহণ করে সাবমিট করলে প্রতিটি অ্যাটেম্পটের ফলাফল আলাদাভাবে এখানে সংরক্ষিত থাকবে।
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRetakeExam();
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>পরীক্ষা দিন</span>
              </button>
            </div>
          ) : (
            <>
              {attempts.length > 1 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    সকল অ্যাটেম্পট ({toBengaliDigits(attempts.length)} বার):
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                    {attempts.map((item, idx) => (
                      <button
                        key={item.attemptId}
                        type="button"
                        onClick={() => setSelectedIdx(idx)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold shrink-0 border transition-all cursor-pointer ${
                          idx === selectedIdx
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white dark:bg-[#131C31] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#27354F]'
                        }`}
                      >
                        #{toBengaliDigits(item.attemptNumber || attempts.length - idx)} • {toBengaliDigits(item.score)}/{toBengaliDigits(item.totalMarks)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-4 text-white text-center space-y-1.5 shadow-md">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-bold">
                  {att.isPassed ? '✓ পরীক্ষায় উত্তীর্ণ' : 'আরও অনুশীলন প্রয়োজন'} • {att.submittedAt}
                </span>
                <div className="text-3xl font-black tabular-nums">
                  {toBengaliDigits(att.score)} <span className="text-sm font-semibold text-blue-100">/ {toBengaliDigits(att.totalMarks)}</span>
                </div>
                <div className="text-[11px] text-blue-100 font-medium">
                  স্কোর: {toBengaliDigits(att.scorePercentage)}% • নেগেটিভ কর্তন: -{toBengaliDigits(att.negativeDeductions)} • সময়: {formatTime(att.timeSpentSeconds || 0)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-center text-xs">
                <div className="p-3 bg-white dark:bg-[#131C31] rounded-xl border border-slate-200 dark:border-[#27354F]">
                  <span className="text-[10px] text-slate-500 block">মোট প্রশ্ন</span>
                  <span className="font-black text-slate-900 dark:text-white text-sm tabular-nums">
                    {toBengaliDigits(att.totalQuestions)} টি
                  </span>
                </div>
                <div className="p-3 bg-white dark:bg-[#131C31] rounded-xl border border-slate-200 dark:border-[#27354F]">
                  <span className="text-[10px] text-slate-500 block">উত্তর দিয়েছেন</span>
                  <span className="font-black text-blue-600 dark:text-blue-400 text-sm tabular-nums">
                    {toBengaliDigits(att.answeredCount)} টি
                  </span>
                </div>
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800/60">
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-300 block">সঠিক উত্তর</span>
                  <span className="font-black text-emerald-700 dark:text-emerald-300 text-sm tabular-nums">
                    {toBengaliDigits(att.correctAnswersCount)} টি
                  </span>
                </div>
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-800/60">
                  <span className="text-[10px] text-rose-700 dark:text-rose-300 block">ভুল উত্তর</span>
                  <span className="font-black text-rose-700 dark:text-rose-300 text-sm tabular-nums">
                    {toBengaliDigits(att.incorrectAnswersCount)} টি
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAnswerSheet();
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-[#27354F] text-slate-800 dark:text-slate-100 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                  <span>উত্তরপত্র দেখুন</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRetakeExam();
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>আবার পরীক্ষা দিন</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </AdaptiveModalPortal>
  );
};

// ============================================================================
// 3. ADMIN SPECIAL MODEL TEST CREATE / EDIT MODAL
// ============================================================================
interface BcsAdminModelTestModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingFormat: UniversalFormatRecord | null;
  availablePoolQuestions: FormatQuestionItem[];
  sourceExamFormats?: UniversalFormatRecord[];
  onSaved: () => void;
  onOpenQuestionEditor: (formatId: string) => void;
  onShowToast: (msg: string) => void;
}

export const BcsAdminModelTestModal: React.FC<BcsAdminModelTestModalProps> = ({
  isOpen,
  onClose,
  editingFormat,
  availablePoolQuestions,
  sourceExamFormats = [],
  onSaved,
  onOpenQuestionEditor,
  onShowToast,
}) => {
  const [titleBn, setTitleBn] = useState('');
  const [dateStr, setDateStr] = useState(formatTodayDashDate());
  const [questionCount, setQuestionCount] = useState('25');
  const [durationMinutes, setDurationMinutes] = useState('20');
  const [negativeMarking, setNegativeMarking] = useState('0.25');
  const [status, setStatus] = useState<UniversalContentStatus>('published');
  const [accessLevel, setAccessLevel] = useState<UniversalAccessLevel>('free');
  const [selectedSourceIds, setSelectedSourceIds] = useState<string[]>([]);
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [replaceExistingQuestions, setReplaceExistingQuestions] = useState(false);
  const [saving, setSaving] = useState(false);

  const nonEmptySources = useMemo(() => {
    return sourceExamFormats
      .map((fmt) => {
        const activeQs = (fmt.questions || []).filter((q) => q && !q.isDeleted);
        return { fmt, count: activeQs.length };
      })
      .filter((x) => x.count > 0);
  }, [sourceExamFormats]);

  const effectiveSourcePool = useMemo(() => {
    const seenKeys = new Set<string>();
    const out: FormatQuestionItem[] = [];
    const list =
      selectedSourceIds.length > 0
        ? nonEmptySources.filter((s) => selectedSourceIds.includes(s.fmt.id)).flatMap((s) => s.fmt.questions || [])
        : availablePoolQuestions;
    list.forEach((q) => {
      if (!q || q.isDeleted) return;
      const key = getQuestionDedupKey(q);
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        out.push(q);
      }
    });
    return out;
  }, [selectedSourceIds, nonEmptySources, availablePoolQuestions]);

  useEffect(() => {
    if (isOpen) {
      if (editingFormat) {
        const cfg = editingFormat.exams?.[0];
        setTitleBn(editingFormat.titleBn);
        setDateStr(formatToDDMMYYYY(editingFormat.subtitleEn || cfg?.titleEn || formatTodayDashDate()));
        setQuestionCount(String(editingFormat.questions.filter((q) => !q.isDeleted).length || cfg?.totalMarks || 25));
        setDurationMinutes(String(cfg?.durationMinutes || 60));
        setNegativeMarking(String(cfg?.negativeMarkRatio ?? 0.25));
        setStatus(editingFormat.status || 'published');
        setAccessLevel(editingFormat.accessLevel || 'free');
        const savedSources = Array.isArray(editingFormat.metadata?.sourceFormatIds)
          ? (editingFormat.metadata.sourceFormatIds as string[])
          : [];
        setSelectedSourceIds(savedSources);
        setReplaceExistingQuestions(false);
        setShuffleQuestions(false);
      } else {
        setTitleBn('');
        setDateStr(formatTodayDashDate());
        setQuestionCount('25');
        setDurationMinutes('20');
        setNegativeMarking('0.25');
        setStatus('published');
        setAccessLevel('free');
        setSelectedSourceIds([]);
        setReplaceExistingQuestions(false);
        setShuffleQuestions(true);
      }
    }
  }, [isOpen, editingFormat]);

  if (!isOpen) return null;

  const toggleSourceId = (id: string) => {
    setSelectedSourceIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const buildPickedQuestions = (formatId: string, targetCount: number): FormatQuestionItem[] => {
    const base = [...effectiveSourcePool];
    if (shuffleQuestions) {
      for (let i = base.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [base[i], base[j]] = [base[j], base[i]];
      }
    }
    const ts = Date.now();
    return base.slice(0, Math.min(targetCount, base.length)).map((q, idx) => ({
      ...q,
      id: `${q.id}_mt_${ts}_${idx}`,
      formatId,
      order: idx + 1,
      questionNumber: idx + 1,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleBn.trim()) {
      onShowToast('মডেল টেস্টের নাম আবশ্যক');
      return;
    }

    setSaving(true);
    try {
      const targetCount = Math.max(1, Number(questionCount) || 10);
      const dur = Math.max(1, Number(durationMinutes) || 20);
      const neg = negativeMarking === '' ? 0.25 : Math.max(0, Number(negativeMarking));

      const normalizedDate = formatToDDMMYYYY(dateStr) || formatTodayDashDate();
      if (editingFormat) {
        const existingCfg = editingFormat.exams?.[0];
        const nextQuestions = replaceExistingQuestions
          ? buildPickedQuestions(editingFormat.id, targetCount)
          : editingFormat.questions.filter((q) => !q.isDeleted);
        const totalMarks = nextQuestions.length > 0 ? nextQuestions.length : targetCount;
        await universalFormatService.updateFormat(editingFormat.id, {
          titleBn: titleBn.trim(),
          titleEn: titleBn.trim(),
          subtitleBn: `তারিখ: ${normalizedDate} • সময়: ${dur} মিনিট • পূর্ণমান: ${totalMarks}`,
          subtitleEn: normalizedDate,
          status,
          accessLevel,
          metadata: {
            ...(editingFormat.metadata || {}),
            sourceFormatIds: selectedSourceIds,
            examDate: normalizedDate,
          },
          ...(replaceExistingQuestions ? { questions: nextQuestions } : {}),
          exams: [
            {
              id: existingCfg?.id || `exam_${editingFormat.id}`,
              formatId: editingFormat.id,
              titleBn: titleBn.trim(),
              titleEn: normalizedDate,
              examType: 'model_test',
              durationMinutes: dur,
              totalMarks,
              passMarks: Math.ceil(totalMarks * 0.5),
              negativeMarkRatio: neg,
              questionIds: nextQuestions.map((q) => q.id),
              instructionsBn: `প্রতিটি সঠিক উত্তরের জন্য ১ নম্বর, ভুল উত্তরের জন্য ${neg} নম্বর কর্তন।`,
              accessLevel,
              status,
              order: 1,
              isDeleted: false,
              createdAt: existingCfg?.createdAt || new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          ],
        });
        onShowToast(
          replaceExistingQuestions
            ? `মডেল টেস্ট আপডেট হয়েছে (${toBengaliDigits(nextQuestions.length)}টি প্রশ্ন)`
            : 'মডেল টেস্ট আপডেট হয়েছে'
        );
      } else {
        const newId = `bcs_model_${Date.now()}`;
        const picked = buildPickedQuestions(newId, targetCount);
        const totalMarks = picked.length > 0 ? picked.length : targetCount;
        const maxExistingOrder = universalFormatService
          .getAllFormats(true)
          .filter((f) => f.id.startsWith('bcs_model_'))
          .reduce((acc, f) => Math.max(acc, Number(f.order) || 0), 0);

        await universalFormatService.createFormat({
          id: newId,
          key: newId,
          categoryGroup: 'job_solution',
          titleBn: titleBn.trim(),
          titleEn: titleBn.trim(),
          subtitleBn: `তারিখ: ${normalizedDate} • সময়: ${dur} মিনিট • পূর্ণমান: ${totalMarks}`,
          subtitleEn: normalizedDate,
          descriptionBn: `${titleBn.trim()} — বিসিএস প্রিলিমিনারি স্পেশাল মডেল টেস্ট`,
          iconName: 'Award',
          themeColor: 'from-teal-600 to-emerald-700',
          order: maxExistingOrder + 1,
          accessLevel,
          status,
          metadata: {
            sourceFormatIds: selectedSourceIds,
            examDate: normalizedDate,
          },
          questions: picked,
          exams: [
            {
              id: `exam_${newId}`,
              formatId: newId,
              titleBn: titleBn.trim(),
              titleEn: normalizedDate,
              examType: 'model_test',
              durationMinutes: dur,
              totalMarks,
              passMarks: Math.ceil(totalMarks * 0.5),
              negativeMarkRatio: neg,
              questionIds: picked.map((q) => q.id),
              instructionsBn: `প্রতিটি সঠিক উত্তরের জন্য ১ নম্বর, ভুল উত্তরের জন্য ${neg} নম্বর কর্তন।`,
              accessLevel,
              status,
              order: 1,
              isDeleted: false,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          ],
        });

        onShowToast('নতুন স্পেশাল মডেল টেস্ট সংরক্ষিত হয়েছে');
      }
      onSaved();
      onClose();
    } catch (err: any) {
      onShowToast(err?.message || 'সংরক্ষণ ব্যর্থ হয়েছে');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingFormat) return;
    try {
      await universalFormatService.deleteFormat(editingFormat.id, true);
      onShowToast('মডেল টেস্ট মুছে ফেলা হয়েছে');
      onSaved();
      onClose();
    } catch (err: any) {
      onShowToast(err?.message || 'মুছে ফেলা ব্যর্থ হয়েছে');
    }
  };

  return (
    <AdaptiveModalPortal isOpen={isOpen} onClose={onClose} baseZIndex={80} bottomSheetOnMobile>
      <div className="bg-white dark:bg-[#131C31] w-full max-w-md max-h-full rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-[#27354F] shadow-2xl flex flex-col min-h-0 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-[#212D46] bg-gradient-to-r from-blue-50/90 via-indigo-50/50 to-white dark:from-[#0F1E3A] dark:via-[#121D36] dark:to-[#131C31] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <Sparkles className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                {editingFormat ? 'স্পেশাল মডেল টেস্ট এডিট' : 'নতুন স্পেশাল মডেল টেস্ট'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                শিরোনাম, তারিখ, সময় ও মার্কিং সেটিংস
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl bg-slate-100 dark:bg-[#1E2B45] text-slate-500 hover:text-slate-700 dark:text-slate-300 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
          <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-[#0E1629] border border-slate-200/70 dark:border-[#212D46] space-y-3">
            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1.5">
                মডেল টেস্টের নাম *
              </label>
              <input
                type="text"
                value={titleBn}
                onChange={(e) => setTitleBn(e.target.value)}
                placeholder="যেমন: স্পেশাল মডেল টেস্ট - ০২"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/90 dark:border-[#27354F] text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1.5">
                  তারিখ নির্বাচন করুন
                </label>
                <CalendarDatePicker
                  value={dateStr}
                  onChange={setDateStr}
                  outputFormat="DD/MM/YYYY"
                  placeholder="ক্যালেন্ডার থেকে তারিখ দিন"
                  className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/90 dark:border-[#27354F] text-xs font-bold text-slate-900 dark:text-white focus:border-blue-500"
                  ariaLabel="মডেল টেস্টের তারিখ"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1.5">
                  সময় (মিনিট)
                </label>
                <input
                  type="number"
                  min={1}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  placeholder="20"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/90 dark:border-[#27354F] text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 outline-none focus:border-blue-500 tabular-nums"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1.5">
                  প্রশ্ন সংখ্যা (উপলব্ধ: {toBengaliDigits(effectiveSourcePool.length)})
                </label>
                <input
                  type="number"
                  min={1}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(e.target.value)}
                  disabled={Boolean(editingFormat && !replaceExistingQuestions)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/90 dark:border-[#27354F] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500 disabled:opacity-60 tabular-nums"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1.5">
                  নেগেটিভ মার্কিং
                </label>
                <input
                  type="number"
                  step="0.05"
                  min={0}
                  value={negativeMarking}
                  onChange={(e) => setNegativeMarking(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/90 dark:border-[#27354F] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500 tabular-nums"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1.5">
                  স্ট্যাটাস
                </label>
                <AutoPositionSelect
                  value={status}
                  onChange={(val) => setStatus(val as UniversalContentStatus)}
                  options={[
                    { value: 'published', label: 'Published' },
                    { value: 'draft', label: 'Draft' },
                  ]}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/90 dark:border-[#27354F] text-xs font-bold text-slate-900 dark:text-white outline-none"
                  ariaLabel="স্ট্যাটাস"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1.5">
                  অ্যাক্সেস
                </label>
                <AutoPositionSelect
                  value={accessLevel}
                  onChange={(val) => setAccessLevel(val as UniversalAccessLevel)}
                  options={[
                    { value: 'free', label: 'Free' },
                    { value: 'locked', label: 'Locked' },
                    { value: 'premium', label: 'Premium' },
                  ]}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/90 dark:border-[#27354F] text-xs font-bold text-slate-900 dark:text-white outline-none"
                  ariaLabel="অ্যাক্সেস"
                />
              </div>
            </div>
          </div>

          {/* Source Exam Selector (which exam(s) to pull questions from) */}
          {nonEmptySources.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-[#0E1629] border border-slate-200/70 dark:border-[#212D46] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  কোন পরীক্ষার প্রশ্ন থেকে যুক্ত করবেন?
                </label>
                <button
                  type="button"
                  onClick={() => setSelectedSourceIds([])}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer border ${
                    selectedSourceIds.length === 0
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white dark:bg-[#131C31] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#27354F]'
                  }`}
                >
                  সব পরীক্ষা ({toBengaliDigits(availablePoolQuestions.length)})
                </button>
              </div>

              <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                {nonEmptySources.map(({ fmt, count }) => {
                  const checked = selectedSourceIds.includes(fmt.id);
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => toggleSourceId(fmt.id)}
                      className={`w-full px-2.5 py-2 rounded-xl border text-left text-[11px] font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        checked
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200'
                          : 'bg-white dark:bg-[#131C31] border-slate-200/90 dark:border-[#27354F] text-slate-700 dark:text-slate-200 hover:border-emerald-400'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                            checked
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <span className="truncate">{fmt.titleBn}</span>
                      </span>
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                        {toBengaliDigits(count)} টি
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shuffleQuestions}
                    onChange={(e) => setShuffleQuestions(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <Shuffle className="w-3.5 h-3.5 text-emerald-600" />
                  <span>এলোমেলোভাবে প্রশ্ন নিন</span>
                </label>

                {editingFormat && (
                  <label className="inline-flex items-center gap-1.5 font-semibold text-indigo-700 dark:text-indigo-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={replaceExistingQuestions}
                      onChange={(e) => setReplaceExistingQuestions(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>নির্বাচিত পরীক্ষা থেকে প্রশ্ন নতুন করে বসান</span>
                  </label>
                )}
              </div>
            </div>
          )}

          {editingFormat && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenQuestionEditor(editingFormat.id);
              }}
              className="w-full min-h-[42px] py-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/45 border border-indigo-200/80 dark:border-indigo-800/70 text-indigo-700 dark:text-indigo-300 text-xs font-extrabold cursor-pointer transition-colors hover:bg-indigo-100 dark:hover:bg-indigo-950/70"
            >
              এই টেস্টের প্রশ্নাবলি এডিট/যোগ করুন ({toBengaliDigits(editingFormat.questions.filter((q) => !q.isDeleted).length)} টি)
            </button>
          )}

          <div className="flex items-center gap-2 pt-1">
            {editingFormat && (
              <button
                type="button"
                onClick={handleDelete}
                className="min-h-[42px] px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/45 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>মুছুন</span>
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="flex-1 min-h-[42px] py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-extrabold shadow-md shadow-blue-600/20 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}</span>
            </button>
          </div>
        </form>
      </div>
    </AdaptiveModalPortal>
  );
};
