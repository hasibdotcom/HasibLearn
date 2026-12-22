import React from 'react';
import {
  ChevronRight,
  ChevronsRight,
  Lock,
  LockOpen,
  Edit3,
  Trash2,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { toBengaliDigits } from '../../utils/bengali';
import { formatSubtitleDatesToDDMMYYYY } from '../../utils/dateFormat';

interface JobExamProgressCardProps {
  serialBn: string;
  title: string;
  dateSubtitle?: string;
  totalQuestions: number;
  readCount: number;
  isLocked: boolean;
  isDraft?: boolean;
  isAdmin: boolean;
  onClick: () => void;
  onToggleLock?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
}

export const JobExamProgressCard: React.FC<JobExamProgressCardProps> = ({
  serialBn,
  title,
  dateSubtitle,
  totalQuestions,
  readCount,
  isLocked,
  isDraft,
  isAdmin,
  onClick,
  onToggleLock,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
  canMoveUp = true,
  canMoveDown = true,
}) => {
  const safeRead = Math.min(readCount, totalQuestions);
  const progressPercent =
    totalQuestions > 0 ? Math.min(100, Math.round((safeRead / totalQuestions) * 100)) : 0;

  const radius = 19;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (progressPercent / 100) * circumference;

  return (
    <div
      onClick={onClick}
      className="bg-white dark:bg-[#131C31] rounded-xl border border-emerald-100/95 dark:border-[#27354F] hover:border-emerald-400 dark:hover:border-emerald-600 px-2.5 py-2 shadow-[0_2px_6px_rgba(16,185,129,0.05)] transition-all cursor-pointer active:scale-[0.995]"
    >
      <div className="flex items-center justify-between gap-2">
        {/* Left: Serial circle + Lock pill badge */}
        <div className="relative shrink-0 pt-1">
          {isAdmin && onToggleLock ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleLock();
              }}
              title={isLocked ? 'আনলক করুন' : 'লক করুন'}
              className={`absolute -top-2 -left-0.5 z-10 inline-flex items-center rounded-full p-0.5 transition-all shadow-2xs cursor-pointer ${
                isLocked
                  ? 'bg-slate-600/95 pr-2.5 text-white'
                  : 'bg-emerald-600 pl-2.5 text-white'
              }`}
            >
              <span className="w-4 h-4 rounded-full bg-emerald-800/90 flex items-center justify-center">
                {isLocked ? (
                  <Lock className="w-2.5 h-2.5 text-white" />
                ) : (
                  <LockOpen className="w-2.5 h-2.5 text-white" />
                )}
              </span>
            </button>
          ) : isLocked ? (
            <span
              className="absolute -top-2 -left-0.5 z-10 inline-flex items-center rounded-full p-0.5 pr-2.5 bg-slate-600/95 text-white shadow-2xs"
              aria-label="লক করা"
            >
              <span className="w-4 h-4 rounded-full bg-emerald-900 flex items-center justify-center">
                <Lock className="w-2.5 h-2.5 text-white" />
              </span>
            </span>
          ) : null}

          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#74C686] dark:bg-emerald-600 text-white font-black text-xs sm:text-sm flex items-center justify-center shadow-2xs tabular-nums">
            {serialBn}
          </div>
        </div>

        {/* Center: Title, Date, Total Questions */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h3 className="text-[13px] sm:text-sm font-bold text-[#14452F] dark:text-emerald-100 leading-snug break-words">
              {title}
            </h3>
            {isAdmin && isDraft && (
              <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[9px] font-black">
                ড্রাফট
              </span>
            )}
          </div>
          {dateSubtitle && (
            <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 font-medium mt-0.5 truncate tabular-nums">
              {formatSubtitleDatesToDDMMYYYY(dateSubtitle)}
            </p>
          )}
          <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 font-semibold mt-0.5 tabular-nums">
            মোট প্রশ্ন :~{' '}
            <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">
              {toBengaliDigits(totalQuestions)}
            </span>{' '}
            টি
          </p>
        </div>

        {/* Right: Circular Progress Ring + Chevron */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex flex-col items-center">
            <div className="relative w-10 h-10 flex items-center justify-center">
              <svg className="w-10 h-10 -rotate-90" viewBox="0 0 44 44">
                <circle
                  cx="22"
                  cy="22"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  className="text-slate-200 dark:text-slate-700"
                />
                <circle
                  cx="22"
                  cy="22"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="text-emerald-600 dark:text-emerald-400 transition-all duration-300"
                />
              </svg>
              <span className="absolute text-[9.5px] font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                {toBengaliDigits(progressPercent)}%
              </span>
            </div>
            <span className="text-[9.5px] text-slate-600 dark:text-slate-400 font-semibold whitespace-nowrap leading-none mt-0.5 tabular-nums">
              পড়া হয়েছে {toBengaliDigits(safeRead)} টি
            </span>
          </div>

          <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
        </div>
      </div>

      {/* Admin Controls Strip (100% hidden for students) */}
      {isAdmin && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mt-2 pt-1.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1.5 flex-wrap"
        >
          <div className="flex items-center gap-1">
            {onMoveUp && (
              <button
                type="button"
                disabled={!canMoveUp}
                onClick={onMoveUp}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-35 cursor-pointer"
                title="উপরে নিন"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
            )}
            {onMoveDown && (
              <button
                type="button"
                disabled={!canMoveDown}
                onClick={onMoveDown}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-35 cursor-pointer"
                title="নিচে নিন"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold hover:bg-emerald-100 cursor-pointer"
              >
                <Edit3 className="w-3 h-3" />
                <span>এডিট</span>
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 text-[10px] font-bold hover:bg-rose-100 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>মুছুন</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface JobCategoryRowCardProps {
  serialBn: string;
  title: string;
  countLabel: string;
  isLocked: boolean;
  isDraft?: boolean;
  isAdmin: boolean;
  onClick: () => void;
  onToggleLock?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
}

export const JobCategoryRowCard: React.FC<JobCategoryRowCardProps> = ({
  serialBn,
  title,
  countLabel,
  isLocked,
  isDraft,
  isAdmin,
  onClick,
  onToggleLock,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
  canMoveUp = true,
  canMoveDown = true,
}) => {
  return (
    <div
      onClick={onClick}
      className="bg-white dark:bg-[#131C31] rounded-xl border border-emerald-100/95 dark:border-[#27354F] hover:border-emerald-400 dark:hover:border-emerald-600 px-2.5 py-2 shadow-[0_2px_6px_rgba(16,185,129,0.05)] transition-all cursor-pointer active:scale-[0.995]"
    >
      <div className="flex items-center justify-between gap-2">
        {/* Left: Serial badge */}
        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#74C686] dark:bg-emerald-600 text-white font-black text-xs sm:text-sm flex items-center justify-center shrink-0 shadow-2xs tabular-nums">
          {serialBn}
        </div>

        {/* Center: Title + Count label */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h3 className="text-[13px] sm:text-sm font-bold text-[#14452F] dark:text-emerald-100 leading-snug break-words">
              {title}
            </h3>
            {isAdmin && isDraft && (
              <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[9px] font-black">
                ড্রাফট
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 font-semibold mt-0.5 tabular-nums">
            {countLabel}
          </p>
        </div>

        {/* Right: Lock indicator / Admin toggle + Double chevron */}
        <div className="flex items-center gap-1.5 shrink-0">
          {isAdmin && onToggleLock ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleLock();
              }}
              title={isLocked ? 'আনলক করুন' : 'লক করুন'}
              className={`inline-flex items-center rounded-full p-0.5 transition-all cursor-pointer ${
                isLocked
                  ? 'bg-slate-400/90 dark:bg-slate-600 pr-4'
                  : 'bg-emerald-500 pl-4'
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-emerald-800 flex items-center justify-center shadow-xs">
                {isLocked ? (
                  <Lock className="w-3.5 h-3.5 text-white" />
                ) : (
                  <LockOpen className="w-3.5 h-3.5 text-white" />
                )}
              </span>
            </button>
          ) : isLocked ? (
            <span
              className="inline-flex items-center rounded-full p-0.5 pr-4 bg-slate-400/90 dark:bg-slate-600"
              aria-label="লক করা"
            >
              <span className="w-6 h-6 rounded-full bg-emerald-800 flex items-center justify-center shadow-xs">
                <Lock className="w-3.5 h-3.5 text-white" />
              </span>
            </span>
          ) : null}

          <ChevronsRight className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
        </div>
      </div>

      {/* Admin Controls Strip (100% hidden for students) */}
      {isAdmin && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mt-2 pt-1.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1.5 flex-wrap"
        >
          <div className="flex items-center gap-1">
            {onMoveUp && (
              <button
                type="button"
                disabled={!canMoveUp}
                onClick={onMoveUp}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-35 cursor-pointer"
                title="উপরে নিন"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
            )}
            {onMoveDown && (
              <button
                type="button"
                disabled={!canMoveDown}
                onClick={onMoveDown}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-35 cursor-pointer"
                title="নিচে নিন"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold hover:bg-emerald-100 cursor-pointer"
              >
                <Edit3 className="w-3 h-3" />
                <span>এডিট</span>
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 text-[10px] font-bold hover:bg-rose-100 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>মুছুন</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
