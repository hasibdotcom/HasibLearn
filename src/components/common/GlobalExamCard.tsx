import React, { useRef, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  Clock,
  Edit3,
  Globe,
  Lock,
  Play,
  Share2,
} from 'lucide-react';
import { toBengaliDigits } from '../../services/bcsPreliminaryService';
import { AutoPositionPopover } from './AutoPositionPopover';

export interface GlobalExamCardBadge {
  label: string;
  tone?: 'blue' | 'amber' | 'emerald' | 'rose' | 'slate';
}

export interface GlobalExamCardMenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  tone?: 'default' | 'danger';
}

export type GlobalExamPublishStatus =
  | 'published'
  | 'draft'
  | 'scheduled'
  | 'archived'
  | 'hidden';

export interface GlobalExamCardProps {
  serial: number | string;
  categorySubtitle?: string;
  title: string;
  description?: string;
  badges?: GlobalExamCardBadge[];
  isLocked?: boolean;

  // Edit action — visible ONLY for authorized Admin/Teacher
  canEdit?: boolean;
  onEdit?: () => void;
  editTitle?: string;

  // Meta Strip (only defined values are displayed; never forces fake/N/A fields)
  fullMarks?: number;
  durationMinutes?: number;
  dateLabel?: string;
  passMarks?: number;
  negativeMarking?: number;

  // Middle Stats & Progress Ring (only defined values are displayed)
  statsMode?: 'exam' | 'reading';
  totalQuestions?: number;
  answeredCount?: number;
  unansweredCount?: number;
  answeredLabel?: string;
  unansweredLabel?: string;
  correctCount?: number;
  correctLabel?: string;
  wrongCount?: number;
  scorePercent?: number;
  wrongPercent?: number;
  attemptsCount?: number;

  // Primary Action Row
  onAnswerSheet?: () => void;
  answerSheetLabel?: string;
  answerSheetMenuItems?: GlobalExamCardMenuItem[];
  onStartExam?: () => void;
  primaryActionLabel?: string;
  onResult?: () => void;
  resultLabel?: string;
  resultMenuItems?: GlobalExamCardMenuItem[];

  // Optional header/body click handler (when card itself navigates/opens details)
  onCardClick?: () => void;

  // Footer & Publish status
  footerNote?: string;
  publishStatus?: GlobalExamPublishStatus;
  canTogglePublish?: boolean;
  onTogglePublish?: () => void;
  showPublishBadgeReadOnly?: boolean;

  // Optional Admin/Teacher controls row (duplicate, move, questions, delete, etc.)
  adminActionsSlot?: React.ReactNode;
  className?: string;
}

export interface ExamAttemptMetricSummary {
  totalQuestions: number;
  answeredCount: number;
  unansweredCount: number;
  correctCount: number;
  wrongCount: number;
  scorePercent: number;
  wrongPercent: number;
}

export function clampPercentage(value: number | undefined | null): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function computeExamAttemptSummary(input: {
  totalQuestions: number;
  correctAnswersCount?: number;
  incorrectAnswersCount?: number;
  skippedCount?: number;
  answeredCount?: number;
  scorePercentage?: number;
  wrongPercentage?: number;
}): ExamAttemptMetricSummary {
  const totalQuestions = Math.max(0, Math.round(input.totalQuestions || 0));
  const correctCount = Math.max(0, Math.round(input.correctAnswersCount || 0));
  const wrongCount = Math.max(0, Math.round(input.incorrectAnswersCount || 0));

  const computedAnswered =
    typeof input.answeredCount === 'number'
      ? Math.max(0, Math.min(totalQuestions, Math.round(input.answeredCount)))
      : typeof input.skippedCount === 'number'
      ? Math.max(0, totalQuestions - Math.max(0, Math.round(input.skippedCount)))
      : Math.min(totalQuestions, correctCount + wrongCount);

  const unansweredCount =
    typeof input.skippedCount === 'number'
      ? Math.max(0, Math.min(totalQuestions, Math.round(input.skippedCount)))
      : Math.max(0, totalQuestions - computedAnswered);

  const rawScorePct =
    typeof input.scorePercentage === 'number'
      ? input.scorePercentage
      : totalQuestions > 0
      ? (correctCount / totalQuestions) * 100
      : 0;

  const rawWrongPct =
    typeof input.wrongPercentage === 'number'
      ? input.wrongPercentage
      : totalQuestions > 0
      ? (wrongCount / totalQuestions) * 100
      : 0;

  return {
    totalQuestions,
    answeredCount: computedAnswered,
    unansweredCount,
    correctCount,
    wrongCount,
    scorePercent: clampPercentage(rawScorePct),
    wrongPercent: clampPercentage(rawWrongPct),
  };
}

const BADGE_TONE_CLASSES: Record<NonNullable<GlobalExamCardBadge['tone']>, string> = {
  blue: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/70',
  amber: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
  rose: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70',
  slate: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

function formatSerialDisplay(serial: number | string): string {
  if (typeof serial === 'number') {
    return toBengaliDigits(serial);
  }
  const trimmed = String(serial).trim();
  if (/^\d+$/.test(trimmed)) {
    return toBengaliDigits(trimmed);
  }
  return trimmed;
}

export const GlobalExamCard: React.FC<GlobalExamCardProps> = ({
  serial,
  categorySubtitle,
  title,
  description,
  badges,
  isLocked = false,
  canEdit = false,
  onEdit,
  editTitle = 'সম্পাদনা করুন',
  fullMarks,
  durationMinutes,
  dateLabel,
  passMarks,
  negativeMarking,
  statsMode = 'exam',
  totalQuestions,
  answeredCount,
  unansweredCount,
  answeredLabel,
  unansweredLabel,
  correctCount,
  correctLabel,
  wrongCount,
  scorePercent,
  wrongPercent,
  attemptsCount,
  onAnswerSheet,
  answerSheetLabel = 'উত্তরপত্র',
  answerSheetMenuItems,
  onStartExam,
  primaryActionLabel = 'পরীক্ষা দিন',
  onResult,
  resultLabel = 'ফলাফল',
  resultMenuItems,
  onCardClick,
  footerNote,
  publishStatus,
  canTogglePublish = false,
  onTogglePublish,
  showPublishBadgeReadOnly = false,
  adminActionsSlot,
  className = '',
}) => {
  const answerAnchorRef = useRef<HTMLButtonElement>(null);
  const resultAnchorRef = useRef<HTMLButtonElement>(null);
  const [isAnswerMenuOpen, setIsAnswerMenuOpen] = useState(false);
  const [isResultMenuOpen, setIsResultMenuOpen] = useState(false);

  const metaParts: React.ReactNode[] = [];
  if (typeof fullMarks === 'number') {
    metaParts.push(
      <span key="marks">পূর্ণমান: {toBengaliDigits(fullMarks)}</span>
    );
  }
  if (typeof durationMinutes === 'number') {
    metaParts.push(
      <span key="duration" className="inline-flex items-center gap-1">
        <Clock className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
        সময়: {toBengaliDigits(durationMinutes)} মিনিট
      </span>
    );
  }
  if (dateLabel) {
    metaParts.push(
      <span key="date" className="inline-flex items-center gap-1 font-english">
        <Calendar className="w-3 h-3 text-indigo-600 dark:text-indigo-400 shrink-0" />
        {dateLabel.startsWith('তারিখ:') || dateLabel.startsWith('বছর:')
          ? dateLabel
          : `তারিখ: ${dateLabel}`}
      </span>
    );
  }
  if (typeof passMarks === 'number') {
    metaParts.push(
      <span key="pass">পাস: {toBengaliDigits(passMarks)}</span>
    );
  }
  if (typeof negativeMarking === 'number' && negativeMarking > 0) {
    metaParts.push(
      <span key="neg" className="text-rose-600 dark:text-rose-400">
        নেগেটিভ: -{toBengaliDigits(negativeMarking)}
      </span>
    );
  }

  const hasStatsLeft =
    typeof totalQuestions === 'number' ||
    typeof answeredCount === 'number' ||
    typeof unansweredCount === 'number';
  const hasProgressRing =
    typeof scorePercent === 'number' ||
    typeof wrongPercent === 'number' ||
    typeof correctCount === 'number';
  const showStatsSection = hasStatsLeft || hasProgressRing;

  const clampedScorePct = clampPercentage(scorePercent);
  const hasWrongPct = typeof wrongPercent === 'number';
  const clampedWrongPct = hasWrongPct ? clampPercentage(wrongPercent) : 0;

  const resolvedAnsweredLabel =
    answeredLabel || (statsMode === 'reading' ? 'পড়া হয়েছে' : 'উত্তর দিয়েছেন');
  const resolvedUnansweredLabel =
    unansweredLabel || (statsMode === 'reading' ? 'বাকি' : 'অনুত্তরিত');

  const showAnswerBtn = Boolean(
    onAnswerSheet || (answerSheetMenuItems && answerSheetMenuItems.length > 0)
  );
  const showResultBtn = Boolean(
    onResult || (resultMenuItems && resultMenuItems.length > 0)
  );
  const showActionButtonsRow = showAnswerBtn || Boolean(onStartExam) || showResultBtn;

  const showPublishControl = Boolean(
    publishStatus && ((canTogglePublish && onTogglePublish) || showPublishBadgeReadOnly)
  );

  const showFooterRow = Boolean(
    typeof wrongCount === 'number' ||
      (typeof attemptsCount === 'number' && attemptsCount > 0) ||
      footerNote ||
      showPublishControl
  );

  const isPublished = publishStatus === 'published';
  const publishLabel =
    publishStatus === 'published'
      ? 'Published'
      : publishStatus === 'scheduled'
      ? 'Scheduled'
      : publishStatus === 'archived'
      ? 'Archived'
      : publishStatus === 'hidden'
      ? 'Hidden'
      : 'Publish';

  const handleAnswerBtnClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (answerSheetMenuItems && answerSheetMenuItems.length > 0) {
      setIsAnswerMenuOpen((prev) => !prev);
      setIsResultMenuOpen(false);
    } else if (onAnswerSheet) {
      onAnswerSheet();
    }
  };

  const handleResultBtnClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (resultMenuItems && resultMenuItems.length > 0) {
      setIsResultMenuOpen((prev) => !prev);
      setIsAnswerMenuOpen(false);
    } else if (onResult) {
      onResult();
    }
  };

  return (
    <div
      className={`bg-white dark:bg-[#131C31] border border-[#E1E7EE] dark:border-[#27354F] rounded-2xl shadow-[0_2px_10px_rgba(30,41,59,0.05)] p-3.5 sm:p-5 space-y-3.5 hover:border-blue-300 dark:hover:border-blue-600/70 transition-all ${className}`}
    >
      {/* 1. HEADER ROW: Serial Badge + Centered Category/Title + Authorized Edit Icon */}
      <div
        onClick={onCardClick}
        className={`relative flex items-start sm:items-center justify-between gap-2 ${
          onCardClick ? 'cursor-pointer group' : ''
        }`}
      >
        <div className="w-8.5 h-8.5 rounded-full bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-black border border-blue-200 dark:border-blue-800 shadow-2xs flex items-center justify-center text-xs shrink-0 tabular-nums mt-0.5 sm:mt-0">
          {formatSerialDisplay(serial)}
        </div>

        <div className="flex-1 min-w-0 text-center px-1 sm:px-2">
          {(categorySubtitle || (badges && badges.length > 0) || isLocked) && (
            <div className="flex items-center justify-center gap-1.5 flex-wrap mb-0.5">
              {categorySubtitle && (
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {categorySubtitle}
                </span>
              )}
              {badges?.map((badge, idx) => (
                <span
                  key={`${badge.label}-${idx}`}
                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md border ${
                    BADGE_TONE_CLASSES[badge.tone || 'blue']
                  }`}
                >
                  {badge.label}
                </span>
              ))}
              {isLocked && (
                <Lock className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
              )}
            </div>
          )}

          <h3
            className={`text-sm sm:text-lg font-black text-slate-900 dark:text-white leading-snug break-words ${
              onCardClick ? 'group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors' : ''
            }`}
          >
            {title}
          </h3>

          {description && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
              {description}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0 min-w-[34px] justify-end">
          {canEdit && onEdit && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/70 transition-colors cursor-pointer"
              title={editTitle}
              aria-label={editTitle}
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 2. META STRIP: পূর্ণমান | সময় | তারিখ (only defined fields) */}
      {metaParts.length > 0 && (
        <div className="text-center text-[11px] text-slate-600 dark:text-slate-300 font-semibold flex flex-wrap items-center justify-center gap-x-2 gap-y-1 tabular-nums">
          {metaParts.map((part, idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && (
                <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                  |
                </span>
              )}
              {part}
            </React.Fragment>
          ))}
        </div>
      )}

      {(metaParts.length > 0 || showStatsSection) && (
        <hr className="border-slate-100 dark:border-[#27354F]" />
      )}

      {/* 3. MIDDLE STATS & DUAL-PERCENTAGE PROGRESS RING */}
      {showStatsSection && (
        <div
          className={`grid items-center gap-3 sm:gap-4 ${
            hasStatsLeft && hasProgressRing ? 'grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {hasStatsLeft && (
            <div className="space-y-2 text-xs tabular-nums">
              {typeof totalQuestions === 'number' && (
                <div className="flex items-center justify-between font-semibold gap-2">
                  <span className="text-slate-600 dark:text-slate-400">মোট প্রশ্ন</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100 shrink-0">
                    » {toBengaliDigits(totalQuestions)}
                  </span>
                </div>
              )}

              {typeof answeredCount === 'number' && (
                <div className="flex items-center justify-between font-semibold gap-2">
                  <span className="text-slate-600 dark:text-slate-400">
                    {resolvedAnsweredLabel}
                  </span>
                  <span className="font-bold text-blue-600 dark:text-blue-400 shrink-0">
                    » {toBengaliDigits(answeredCount)}
                  </span>
                </div>
              )}

              {typeof unansweredCount === 'number' && (
                <div className="flex items-center justify-between font-semibold gap-2">
                  <span className="text-slate-600 dark:text-slate-400">
                    {resolvedUnansweredLabel}
                  </span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 shrink-0">
                    » {toBengaliDigits(unansweredCount)}
                  </span>
                </div>
              )}
            </div>
          )}

          {hasProgressRing && (
            <div className="flex flex-col items-center justify-center">
              <div className="relative w-17 h-17 flex items-center justify-center">
                <svg className="w-17 h-17 -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-slate-200 dark:text-slate-700"
                    strokeWidth="3.6"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-blue-600 dark:text-blue-400 transition-all duration-500"
                    strokeDasharray="100, 100"
                    strokeDashoffset={100 - clampedScorePct}
                    strokeWidth="3.6"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="absolute flex flex-col items-center justify-center leading-tight tabular-nums">
                  <span className="text-[11px] font-black text-blue-600 dark:text-blue-400">
                    {toBengaliDigits(clampedScorePct)}%
                  </span>
                  {hasWrongPct && (
                    <span className="text-[10px] font-black text-rose-500 dark:text-rose-400">
                      {toBengaliDigits(clampedWrongPct)}%
                    </span>
                  )}
                </div>
              </div>

              {typeof correctCount === 'number' ? (
                <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200 mt-1 tabular-nums text-center">
                  {correctLabel || (statsMode === 'reading' ? 'পড়া হয়েছে' : 'সঠিক উত্তর')}:{' '}
                  <span
                    className={
                      statsMode === 'reading'
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }
                  >
                    {toBengaliDigits(correctCount)} টি
                  </span>
                </div>
              ) : statsMode === 'reading' && typeof answeredCount === 'number' ? (
                <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200 mt-1 tabular-nums text-center">
                  পড়া হয়েছে:{' '}
                  <span className="text-blue-600 dark:text-blue-400">
                    {toBengaliDigits(answeredCount)} টি
                  </span>
                </div>
              ) : null}
            </div>
          )}
        </div>
      )}

      {/* 4. ACTION BAR & FOOTER */}
      {(showActionButtonsRow || showFooterRow) && (
        <div className="pt-2 border-t border-slate-100 dark:border-[#27354F] space-y-2.5">
          {showActionButtonsRow && (
            <div className="flex items-center justify-between gap-1.5 sm:gap-2">
              {showAnswerBtn && (
                <>
                  <button
                    ref={answerAnchorRef}
                    type="button"
                    onClick={handleAnswerBtnClick}
                    className="inline-flex items-center justify-center gap-0.5 sm:gap-1 px-2.5 sm:px-3 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-[11px] sm:text-xs font-bold text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/60 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <span>{answerSheetLabel}</span>
                    <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                  </button>

                  {answerSheetMenuItems && answerSheetMenuItems.length > 0 && (
                    <AutoPositionPopover
                      isOpen={isAnswerMenuOpen}
                      onClose={() => setIsAnswerMenuOpen(false)}
                      anchorRef={answerAnchorRef}
                      align="left"
                      matchAnchorWidth={false}
                      minWidth={170}
                      maxWidth={260}
                      className="bg-white dark:bg-[#131C31] border border-slate-200 dark:border-[#27354F] rounded-2xl shadow-xl p-1.5 space-y-1"
                    >
                      {answerSheetMenuItems.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsAnswerMenuOpen(false);
                            item.onClick();
                          }}
                          className={`w-full px-3 py-2 rounded-xl text-left text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer ${
                            item.tone === 'danger'
                              ? 'text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                              : 'text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:text-blue-700 dark:hover:text-blue-300'
                          }`}
                        >
                          {item.icon}
                          <span>{item.label}</span>
                        </button>
                      ))}
                    </AutoPositionPopover>
                  )}
                </>
              )}

              {onStartExam && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onStartExam();
                  }}
                  className="flex-1 min-w-0 min-h-[44px] px-2.5 sm:px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 active:scale-[0.98] text-white font-black text-xs sm:text-sm shadow-md shadow-blue-600/20 flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current shrink-0" />
                  <span className="truncate">{primaryActionLabel}</span>
                </button>
              )}

              {showResultBtn && (
                <>
                  <button
                    ref={resultAnchorRef}
                    type="button"
                    onClick={handleResultBtnClick}
                    className="inline-flex items-center justify-center gap-0.5 sm:gap-1 px-2.5 sm:px-3 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-[11px] sm:text-xs font-bold text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/60 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <span>{resultLabel}</span>
                    <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                  </button>

                  {resultMenuItems && resultMenuItems.length > 0 && (
                    <AutoPositionPopover
                      isOpen={isResultMenuOpen}
                      onClose={() => setIsResultMenuOpen(false)}
                      anchorRef={resultAnchorRef}
                      align="right"
                      matchAnchorWidth={false}
                      minWidth={170}
                      maxWidth={260}
                      className="bg-white dark:bg-[#131C31] border border-slate-200 dark:border-[#27354F] rounded-2xl shadow-xl p-1.5 space-y-1"
                    >
                      {resultMenuItems.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsResultMenuOpen(false);
                            item.onClick();
                          }}
                          className={`w-full px-3 py-2 rounded-xl text-left text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer ${
                            item.tone === 'danger'
                              ? 'text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                              : 'text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:text-blue-700 dark:hover:text-blue-300'
                          }`}
                        >
                          {item.icon}
                          <span>{item.label}</span>
                        </button>
                      ))}
                    </AutoPositionPopover>
                  )}
                </>
              )}
            </div>
          )}

          {showFooterRow && (
            <div className="flex items-center justify-between gap-2 pt-0.5 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                {typeof wrongCount === 'number' && (
                  <span>
                    ভুল উত্তর:{' '}
                    <strong className="text-rose-600 dark:text-rose-400">
                      {toBengaliDigits(wrongCount)} টি
                    </strong>
                  </span>
                )}
                {typeof attemptsCount === 'number' && attemptsCount > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                    অংশগ্রহণ: {toBengaliDigits(attemptsCount)} বার
                  </span>
                )}
                {footerNote && (
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                    {footerNote}
                  </span>
                )}
              </div>

              {showPublishControl && (
                canTogglePublish && onTogglePublish ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTogglePublish();
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-bold text-xs shadow-2xs transition-all active:scale-95 cursor-pointer ml-auto ${
                      isPublished
                        ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300'
                        : 'bg-white dark:bg-[#1A2642] border-slate-200 dark:border-[#27354F] hover:bg-slate-50 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {isPublished ? (
                      <>
                        <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        <span>Published</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        <span>{publishLabel}</span>
                      </>
                    )}
                  </button>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-bold text-[11px] ml-auto ${
                      isPublished
                        ? 'bg-blue-50/80 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {isPublished ? (
                      <>
                        <Globe className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                        <span>Published</span>
                      </>
                    ) : (
                      <span>{publishLabel}</span>
                    )}
                  </span>
                )
              )}
            </div>
          )}
        </div>
      )}

      {/* 5. OPTIONAL ADMIN / TEACHER QUICK CONTROLS */}
      {adminActionsSlot && (
        <div className="pt-2 border-t border-slate-100 dark:border-[#27354F] flex items-center justify-between gap-2 flex-wrap">
          {adminActionsSlot}
        </div>
      )}
    </div>
  );
};
