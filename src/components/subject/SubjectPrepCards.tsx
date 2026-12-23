import React from 'react';
import {
  ChevronsRight,
  Crown,
  CheckCircle2,
  Edit3,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
} from 'lucide-react';
import { toBengaliDigits } from '../../utils/bengali';
import { SubjectPrepBadgeIcon } from './SubjectPrepIcons';
import { SubjectPrepIconKey } from '../../data/subjectPrepSeed';

interface SubjectExamProgressCardProps {
  title: string;
  iconKey?: SubjectPrepIconKey | string;
  totalQuestions: number;
  readCount: number;
  isLocked: boolean;
  isDraft?: boolean;
  isAdmin: boolean;
  onClick: () => void;
  onToggleLock?: () => void;
  onTogglePublish?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
}

export const SubjectExamProgressCard: React.FC<SubjectExamProgressCardProps> = ({
  title,
  iconKey = 'bcs',
  totalQuestions,
  readCount,
  isLocked,
  isDraft,
  isAdmin,
  onClick,
  onToggleLock,
  onTogglePublish,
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
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className="bg-white dark:bg-[#131C31] rounded-2xl border border-emerald-100/95 dark:border-[#27354F] hover:border-emerald-400 dark:hover:border-emerald-600 px-3.5 py-3 shadow-[0_2px_8px_rgba(16,185,129,0.06)] transition-all cursor-pointer active:scale-[0.995]"
    >
      <div className="flex items-center justify-between gap-3">
        {/* Left: Custom Mint-Cloud Domain SVG Icon */}
        <div className="relative shrink-0">
          <SubjectPrepBadgeIcon iconKey={iconKey} title={title} className="w-12 h-12 sm:w-13 sm:h-13" />
          {isLocked && (
            <span
              className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-sm border border-white dark:border-slate-900"
              title="প্রিমিয়াম"
            >
              <Crown className="w-2.5 h-2.5" />
            </span>
          )}
        </div>

        {/* Center: Exam Name + Total & Read Stats (Clean unboxed typography) */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h3 className="text-[14px] sm:text-[15px] font-bold text-[#14452F] dark:text-emerald-100 leading-snug break-words">
              {title}
            </h3>
            {isAdmin && isDraft && (
              <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300">
                · ড্রাফট
              </span>
            )}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs font-semibold tabular-nums">
            <span className="text-slate-600 dark:text-slate-300">
              মোট প্রশ্ন {toBengaliDigits(totalQuestions)} টি
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
              ·
            </span>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
              পড়া হয়েছে {toBengaliDigits(safeRead)} টি
            </span>
          </div>
        </div>

        {/* Right: Circular Progress Ring + Double Chevron >> */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="relative w-11 h-11 flex items-center justify-center">
            <svg className="w-11 h-11 -rotate-90" viewBox="0 0 44 44">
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
            <span className="absolute text-[10px] font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
              {toBengaliDigits(progressPercent)}%
            </span>
          </div>

          <ChevronsRight className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
        </div>
      </div>

      {/* Admin Controls Strip */}
      {isAdmin && (
        <div
          className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1.5 flex-wrap"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="text-[10px] font-bold text-slate-400">অ্যাডমিন কন্ট্রোল:</span>
          <div className="flex items-center gap-1">
            {onToggleLock && (
              <button
                type="button"
                onClick={onToggleLock}
                className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer inline-flex items-center gap-1 transition-all ${
                  isLocked
                    ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60'
                    : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60'
                }`}
                title={isLocked ? 'ফ্রি করুন' : 'প্রিমিয়াম করুন'}
              >
                {isLocked ? <Crown className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                <span>{isLocked ? 'প্রিমিয়াম' : 'ফ্রি'}</span>
              </button>
            )}
            {onTogglePublish && (
              <button
                type="button"
                onClick={onTogglePublish}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-100 text-slate-600 dark:text-slate-300 cursor-pointer"
                title={isDraft ? 'পাবলিশ করুন' : 'ড্রাফট করুন'}
              >
                {isDraft ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              </button>
            )}
            {onMoveUp && (
              <button
                type="button"
                disabled={!canMoveUp}
                onClick={onMoveUp}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                title="উপরে নিন"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            )}
            {onMoveDown && (
              <button
                type="button"
                disabled={!canMoveDown}
                onClick={onMoveDown}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                title="নিচে নিন"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 text-blue-600 dark:text-blue-400 cursor-pointer"
                title="সম্পাদনা"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 text-rose-600 dark:text-rose-400 cursor-pointer"
                title="মুছে ফেলুন"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface SubjectYearChapterRowCardProps {
  title: string;
  iconKey?: SubjectPrepIconKey | string;
  subtitleBn?: string;
  hasStudyNotes?: boolean;
  totalQuestions: number;
  readCount: number;
  isLocked: boolean;
  isDraft?: boolean;
  isAdmin: boolean;
  onClick: () => void;
  onToggleLock?: () => void;
  onTogglePublish?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
}

export const SubjectYearChapterRowCard: React.FC<SubjectYearChapterRowCardProps> = ({
  title,
  iconKey,
  subtitleBn,
  hasStudyNotes,
  totalQuestions,
  readCount,
  isLocked,
  isDraft,
  isAdmin,
  onClick,
  onToggleLock,
  onTogglePublish,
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

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className="bg-white dark:bg-[#131C31] rounded-2xl border border-emerald-100/95 dark:border-[#27354F] hover:border-emerald-400 dark:hover:border-emerald-600 px-3.5 py-3 shadow-[0_2px_8px_rgba(16,185,129,0.06)] transition-all cursor-pointer active:scale-[0.995]"
    >
      <div className="flex items-center justify-between gap-3">
        {/* Left: Contextual Topic/Subject Domain SVG Icon */}
        <div className="shrink-0">
          <SubjectPrepBadgeIcon iconKey={iconKey} title={title} className="w-12 h-12 sm:w-13 sm:h-13" />
        </div>

        {/* Center: Year/Chapter Title + Total Questions */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h3 className="text-[13.5px] sm:text-[15px] font-bold text-[#14452F] dark:text-emerald-100 leading-snug break-words">
              {title}
            </h3>
            {hasStudyNotes && (
              <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-[9.5px] font-bold">
                নোট + MCQ
              </span>
            )}
            {isAdmin && isDraft && (
              <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300">
                · ড্রাফট
              </span>
            )}
          </div>

          {subtitleBn && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {subtitleBn}
            </p>
          )}

          <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] sm:text-xs font-semibold tabular-nums">
            <span className="text-slate-600 dark:text-slate-300">
              মোট প্রশ্ন {toBengaliDigits(totalQuestions)} টি
            </span>
            {!isLocked && safeRead > 0 && (
              <>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                  ·
                </span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                  পড়া {toBengaliDigits(safeRead)} টি ({toBengaliDigits(progressPercent)}%)
                </span>
              </>
            )}
          </div>
        </div>

        {/* Right: Sleek Premium Crown Badge or Open Free Progress Indicator + >> */}
        <div className="flex items-center gap-2 shrink-0">
          {isLocked ? (
            <div
              className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-gradient-to-r from-amber-400/20 to-orange-400/20 border border-amber-400/70 dark:border-amber-500/60 text-amber-700 dark:text-amber-300 text-[10px] font-black shadow-2xs"
              aria-label="প্রিমিয়াম"
              title="প্রিমিয়াম"
            >
              <Crown className="w-3 h-3 text-amber-500 dark:text-amber-400 shrink-0" />
              <span>প্রিমিয়াম</span>
            </div>
          ) : (
            <div
              className="w-8 h-8 rounded-full border border-emerald-400/70 bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400"
              aria-label="ফ্রি"
              title="ফ্রি"
            >
              <CheckCircle2 className="w-4 h-4 stroke-[2.2]" />
            </div>
          )}

          <ChevronsRight className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
        </div>
      </div>

      {/* Admin Controls Strip */}
      {isAdmin && (
        <div
          className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1.5 flex-wrap"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="text-[10px] font-bold text-slate-400">অ্যাডমিন কন্ট্রোল:</span>
          <div className="flex items-center gap-1">
            {onToggleLock && (
              <button
                type="button"
                onClick={onToggleLock}
                className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer inline-flex items-center gap-1 transition-all ${
                  isLocked
                    ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60'
                    : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60'
                }`}
                title={isLocked ? 'ফ্রি করুন' : 'প্রিমিয়াম করুন'}
              >
                {isLocked ? <Crown className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                <span>{isLocked ? 'প্রিমিয়াম' : 'ফ্রি'}</span>
              </button>
            )}
            {onTogglePublish && (
              <button
                type="button"
                onClick={onTogglePublish}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-100 text-slate-600 dark:text-slate-300 cursor-pointer"
                title={isDraft ? 'পাবলিশ করুন' : 'ড্রাফট করুন'}
              >
                {isDraft ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              </button>
            )}
            {onMoveUp && (
              <button
                type="button"
                disabled={!canMoveUp}
                onClick={onMoveUp}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                title="উপরে নিন"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            )}
            {onMoveDown && (
              <button
                type="button"
                disabled={!canMoveDown}
                onClick={onMoveDown}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                title="নিচে নিন"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 text-blue-600 dark:text-blue-400 cursor-pointer"
                title="সম্পাদনা"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 text-rose-600 dark:text-rose-400 cursor-pointer"
                title="মুছে ফেলুন"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
