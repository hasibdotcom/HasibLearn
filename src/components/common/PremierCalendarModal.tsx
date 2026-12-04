import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  Sparkles,
  X,
} from 'lucide-react';
import { AdaptiveModalPortal } from './AdaptiveModalPortal';

interface PremierCalendarModalProps {
  isOpen: boolean;
  value: string; // YYYY-MM-DD
  onChange: (isoDate: string) => void;
  onClose: () => void;
  minYear?: number;
  maxDate?: string; // YYYY-MM-DD
  title?: string;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const FULL_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const pad2 = (n: number) => String(n).padStart(2, '0');

export const formatIsoToDisplay = (iso: string): string => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d || m < 1 || m > 12) return '';
  return `${pad2(d)} ${SHORT_MONTHS[m - 1]} ${y}`;
};

const parseIsoParts = (iso: string): { year: number; month: number; day: number } | null => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d || m < 1 || m > 12 || d < 1 || d > 31) return null;
  return { year: y, month: m - 1, day: d };
};

const toIso = (year: number, monthIndex: number, day: number): string =>
  `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;

export const PremierCalendarModal: React.FC<PremierCalendarModalProps> = ({
  isOpen,
  value,
  onChange,
  onClose,
  minYear = 1950,
  maxDate,
  title = 'Date of Birth',
}) => {
  const today = useMemo(() => {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth(),
      day: now.getDate(),
      iso: toIso(now.getFullYear(), now.getMonth(), now.getDate()),
    };
  }, []);

  const effectiveMaxIso = maxDate || today.iso;
  const maxParts = useMemo(
    () => parseIsoParts(effectiveMaxIso) || { year: today.year, month: today.month, day: today.day },
    [effectiveMaxIso, today]
  );

  const [viewMode, setViewMode] = useState<'days' | 'months' | 'years'>('days');
  const [draftIso, setDraftIso] = useState<string>('');
  const [viewYear, setViewYear] = useState<number>(2006);
  const [viewMonth, setViewMonth] = useState<number>(0);
  const activeYearRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setViewMode('days');
    const parsed = parseIsoParts(value);
    if (parsed) {
      setDraftIso(value);
      setViewYear(parsed.year);
      setViewMonth(parsed.month);
    } else {
      setDraftIso('');
      const defaultYear = Math.min(2006, maxParts.year - 10 >= minYear ? maxParts.year - 16 : maxParts.year);
      setViewYear(Math.max(minYear, defaultYear));
      setViewMonth(0);
    }
  }, [isOpen, value, maxParts.year, minYear]);

  useEffect(() => {
    if (viewMode === 'years' && activeYearRef.current) {
      const t = setTimeout(() => {
        activeYearRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, 40);
      return () => clearTimeout(t);
    }
  }, [viewMode]);

  const yearsList = useMemo(() => {
    const list: number[] = [];
    for (let y = maxParts.year; y >= minYear; y--) {
      list.push(y);
    }
    return list;
  }, [maxParts.year, minYear]);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const cells: Array<{
      day: number;
      iso: string;
      inCurrentMonth: boolean;
      disabled: boolean;
    }> = [];

    // Leading days from previous month
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const pm = viewMonth === 0 ? 11 : viewMonth - 1;
      const py = viewMonth === 0 ? viewYear - 1 : viewYear;
      const iso = toIso(py, pm, d);
      cells.push({
        day: d,
        iso,
        inCurrentMonth: false,
        disabled: py < minYear || iso > effectiveMaxIso,
      });
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = toIso(viewYear, viewMonth, d);
      cells.push({
        day: d,
        iso,
        inCurrentMonth: true,
        disabled: iso > effectiveMaxIso,
      });
    }

    // Trailing days to complete 42 cells (6 clean rows)
    const remaining = 42 - cells.length;
    for (let d = 1; d <= remaining; d++) {
      const nm = viewMonth === 11 ? 0 : viewMonth + 1;
      const ny = viewMonth === 11 ? viewYear + 1 : viewYear;
      const iso = toIso(ny, nm, d);
      cells.push({
        day: d,
        iso,
        inCurrentMonth: false,
        disabled: ny > maxParts.year || iso > effectiveMaxIso,
      });
    }

    return cells;
  }, [viewYear, viewMonth, minYear, effectiveMaxIso, maxParts.year]);

  const canGoPrevMonth = viewYear > minYear || (viewYear === minYear && viewMonth > 0);
  const canGoNextMonth =
    viewYear < maxParts.year || (viewYear === maxParts.year && viewMonth < maxParts.month);

  const handlePrevMonth = () => {
    if (!canGoPrevMonth) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (!canGoNextMonth) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const draftParts = useMemo(() => parseIsoParts(draftIso), [draftIso]);
  const formattedHeaderDate = useMemo(() => {
    if (!draftParts) return 'Choose Birth Date';
    const dt = new Date(draftParts.year, draftParts.month, draftParts.day);
    return `${FULL_WEEKDAYS[dt.getDay()]}, ${pad2(draftParts.day)} ${SHORT_MONTHS[draftParts.month]} ${draftParts.year}`;
  }, [draftParts]);

  const handleSelectCell = (cell: { iso: string; disabled: boolean; inCurrentMonth: boolean }) => {
    if (cell.disabled) return;
    setDraftIso(cell.iso);
    if (!cell.inCurrentMonth) {
      const p = parseIsoParts(cell.iso);
      if (p) {
        setViewYear(p.year);
        setViewMonth(p.month);
      }
    }
  };

  const handleConfirm = () => {
    if (draftIso) {
      onChange(draftIso);
    }
    onClose();
  };

  const handleClear = () => {
    setDraftIso('');
    onChange('');
    onClose();
  };

  return (
    <AdaptiveModalPortal
      isOpen={isOpen}
      onClose={onClose}
      baseZIndex={95}
      backdropClassName="bg-slate-950/70 backdrop-blur-md"
    >
      <div className="w-full max-w-[360px] sm:max-w-[385px] rounded-3xl bg-white dark:bg-[#07181E] border border-emerald-200/80 dark:border-emerald-400/25 shadow-[0_28px_70px_-14px_rgba(10,83,99,0.34)] dark:shadow-[0_28px_80px_-14px_rgba(0,0,0,0.9),0_0_50px_rgba(16,185,129,0.18)] overflow-hidden hl-calendar-pop font-english">
        {/* Premier Animated Aurora Header */}
        <div className="relative px-5 pt-4 pb-4 text-white hl-color-flow-calendar overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute -right-8 -top-10 w-36 h-36 rounded-full bg-emerald-300/25 blur-2xl pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute -left-10 -bottom-10 w-32 h-32 rounded-full bg-teal-400/25 blur-2xl pointer-events-none"
          />

          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-100/90">
              <Sparkles className="w-3.5 h-3.5 text-emerald-300 animate-pulse" />
              <span>{title}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close calendar"
              className="w-7 h-7 rounded-full bg-white/12 hover:bg-white/22 border border-white/15 flex items-center justify-center text-white/90 transition-all cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="relative z-10 mt-2.5 flex items-end justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold text-emerald-200/90 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setViewMode(viewMode === 'years' ? 'days' : 'years')}
                  className="px-2 py-0.5 rounded-lg bg-white/12 hover:bg-white/22 border border-white/15 transition-colors cursor-pointer"
                >
                  {draftParts ? draftParts.year : viewYear}
                </button>
                <span className="text-white/50">•</span>
                <button
                  type="button"
                  onClick={() => setViewMode(viewMode === 'months' ? 'days' : 'months')}
                  className="px-2 py-0.5 rounded-lg bg-white/12 hover:bg-white/22 border border-white/15 transition-colors cursor-pointer"
                >
                  {draftParts ? MONTH_NAMES[draftParts.month] : MONTH_NAMES[viewMonth]}
                </button>
              </div>
              <h3 className="text-lg sm:text-xl font-extrabold tracking-tight text-white mt-1.5">
                {formattedHeaderDate}
              </h3>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-white/14 border border-white/20 backdrop-blur-md flex items-center justify-center shrink-0 shadow-inner">
              <CalendarIcon className="w-5 h-5 text-emerald-200" />
            </div>
          </div>
        </div>

        {/* Navigation Toolbar */}
        <div className="px-4 py-3 bg-[#F2FBF8] dark:bg-[#051419]/90 border-b border-emerald-100/80 dark:border-emerald-400/15 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'months' ? 'days' : 'months')}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                viewMode === 'months'
                  ? 'hl-color-flow text-white shadow-sm'
                  : 'bg-white dark:bg-[#0C262E] text-slate-800 dark:text-emerald-100 border border-emerald-100 dark:border-emerald-400/20 hover:border-emerald-400'
              }`}
            >
              <span>{MONTH_NAMES[viewMonth]}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  viewMode === 'months' ? 'rotate-180' : ''
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'years' ? 'days' : 'years')}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer tabular-nums ${
                viewMode === 'years'
                  ? 'hl-color-flow text-white shadow-sm'
                  : 'bg-white dark:bg-[#0C262E] text-slate-800 dark:text-emerald-100 border border-emerald-100 dark:border-emerald-400/20 hover:border-emerald-400'
              }`}
            >
              <span>{viewYear}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  viewMode === 'years' ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          {viewMode === 'days' && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrevMonth}
                disabled={!canGoPrevMonth}
                aria-label="Previous month"
                className="w-8 h-8 rounded-xl bg-white dark:bg-[#0C262E] border border-emerald-100 dark:border-emerald-400/20 hover:border-emerald-400 dark:hover:border-emerald-400 text-slate-700 dark:text-emerald-200 flex items-center justify-center transition-all disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                disabled={!canGoNextMonth}
                aria-label="Next month"
                className="w-8 h-8 rounded-xl bg-white dark:bg-[#0C262E] border border-emerald-100 dark:border-emerald-400/20 hover:border-emerald-400 dark:hover:border-emerald-400 text-slate-700 dark:text-emerald-200 flex items-center justify-center transition-all disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Body Views */}
        <div className="p-4 bg-white dark:bg-[#07181E]">
          {viewMode === 'days' && (
            <div className="animate-in fade-in duration-200">
              <div className="grid grid-cols-7 gap-1 mb-2">
                {WEEKDAYS.map((wd) => (
                  <div
                    key={wd}
                    className="text-center text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400 py-1"
                  >
                    {wd}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {calendarCells.map((cell) => {
                  const isSelected = draftIso === cell.iso;
                  const isToday = today.iso === cell.iso;
                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      disabled={cell.disabled}
                      onClick={() => handleSelectCell(cell)}
                      className={`h-9 w-full rounded-xl text-xs font-semibold tabular-nums flex items-center justify-center transition-all duration-200 relative ${
                        cell.disabled
                          ? 'text-slate-300 dark:text-slate-700 cursor-not-allowed'
                          : isSelected
                          ? 'hl-color-flow text-white font-extrabold shadow-[0_6px_16px_rgba(16,185,129,0.42)] hl-day-pop cursor-pointer'
                          : cell.inCurrentMonth
                          ? isToday
                            ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/60 dark:border-emerald-400/50 font-bold cursor-pointer hover:bg-emerald-100 dark:hover:bg-emerald-500/25'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-500/20 hover:text-emerald-700 dark:hover:text-emerald-300 cursor-pointer'
                          : 'text-slate-400/75 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800/70 cursor-pointer'
                      }`}
                    >
                      {cell.day}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {viewMode === 'months' && (
            <div className="grid grid-cols-3 gap-2 py-2 animate-in fade-in zoom-in-95 duration-200">
              {SHORT_MONTHS.map((mName, idx) => {
                const isFutureMonth = viewYear === maxParts.year && idx > maxParts.month;
                const isActive = viewMonth === idx;
                return (
                  <button
                    key={mName}
                    type="button"
                    disabled={isFutureMonth}
                    onClick={() => {
                      setViewMonth(idx);
                      setViewMode('days');
                    }}
                    className={`py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                      isFutureMonth
                        ? 'text-slate-300 dark:text-slate-700 cursor-not-allowed'
                        : isActive
                        ? 'hl-color-flow text-white shadow-[0_6px_18px_rgba(16,185,129,0.35)]'
                        : 'bg-[#F2FBF8] dark:bg-[#051419] text-slate-700 dark:text-slate-200 border border-emerald-100 dark:border-emerald-400/20 hover:border-emerald-400 dark:hover:border-emerald-400'
                    }`}
                  >
                    {mName}
                  </button>
                );
              })}
            </div>
          )}

          {viewMode === 'years' && (
            <div className="grid grid-cols-4 gap-2 max-h-[252px] overflow-y-auto pr-1 py-1 animate-in fade-in zoom-in-95 duration-200">
              {yearsList.map((yr) => {
                const isActive = viewYear === yr;
                return (
                  <button
                    key={yr}
                    ref={isActive ? activeYearRef : undefined}
                    type="button"
                    onClick={() => {
                      setViewYear(yr);
                      if (yr === maxParts.year && viewMonth > maxParts.month) {
                        setViewMonth(maxParts.month);
                      }
                      setViewMode('days');
                    }}
                    className={`py-2.5 rounded-xl text-xs font-bold tabular-nums transition-all cursor-pointer ${
                      isActive
                        ? 'hl-color-flow text-white shadow-[0_6px_16px_rgba(16,185,129,0.38)]'
                        : 'bg-[#F2FBF8] dark:bg-[#051419] text-slate-700 dark:text-slate-200 border border-emerald-100 dark:border-emerald-400/20 hover:border-emerald-400 dark:hover:border-emerald-400'
                    }`}
                  >
                    {yr}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-[#F2FBF8] dark:bg-[#051419]/90 border-t border-emerald-100/80 dark:border-emerald-400/15 flex items-center justify-between gap-2">
          <div>
            {(draftIso || value) && (
              <button
                type="button"
                onClick={handleClear}
                className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-[#0C262E] border border-slate-200 dark:border-emerald-400/20 hover:bg-slate-50 dark:hover:bg-[#11333D] transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!draftIso}
              onClick={handleConfirm}
              className="px-4 py-2 rounded-xl text-xs font-bold text-white hl-color-flow shadow-[0_8px_20px_-4px_rgba(5,150,105,0.45)] hover:shadow-[0_10px_24px_-4px_rgba(16,185,129,0.55)] active:scale-[0.98] transition-all flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Confirm Date</span>
            </button>
          </div>
        </div>
      </div>
    </AdaptiveModalPortal>
  );
};
