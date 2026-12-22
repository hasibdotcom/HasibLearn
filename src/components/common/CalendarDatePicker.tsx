import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight, X, Check } from 'lucide-react';
import { toBengaliDigits } from '../../utils/bengali';
import { formatToDDMMYYYY } from '../../utils/dateFormat';

const BN_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

const EN_MONTH_INDEX: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

const BN_WEEKDAYS = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];

const BN_TO_EN_DIGITS: Record<string, string> = {
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
};

function toAsciiDigits(str: string): string {
  return str.replace(/[০-৯]/g, (d) => BN_TO_EN_DIGITS[d] || d);
}

function parseFlexibleDate(raw?: string): Date | null {
  if (!raw || !raw.trim()) return null;
  const s = toAsciiDigits(raw.trim());

  // YYYY-MM-DD
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (m) {
    const y = Number(m[1]), mo = Number(m[2]) - 1, d = Number(m[3]);
    const dt = new Date(y, mo, d);
    if (!isNaN(dt.getTime()) && dt.getMonth() === mo && dt.getDate() === d) return dt;
  }

  // DD-MM-YYYY or DD-MM-YY or DD.MM.YY
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (m) {
    const d = Number(m[1]), mo = Number(m[2]) - 1;
    let y = Number(m[3]);
    if (y < 100) y += 2000;
    const dt = new Date(y, mo, d);
    if (!isNaN(dt.getTime()) && dt.getMonth() === mo && dt.getDate() === d) return dt;
  }

  // "January, 2026" or "October 2025" or "22 April 2026"
  m = s.match(/^(\d{1,2})\s+([a-zA-Z]+),?\s*(\d{4})$/);
  if (m) {
    const d = Number(m[1]);
    const mo = EN_MONTH_INDEX[m[2].toLowerCase()];
    const y = Number(m[3]);
    if (mo !== undefined) {
      const dt = new Date(y, mo, d);
      if (!isNaN(dt.getTime())) return dt;
    }
  }
  m = s.match(/^([a-zA-Z]+),?\s*(\d{4})$/);
  if (m) {
    const mo = EN_MONTH_INDEX[m[1].toLowerCase()];
    const y = Number(m[2]);
    if (mo !== undefined) {
      return new Date(y, mo, 1);
    }
  }

  // 4-digit year only
  m = s.match(/^(\d{4})$/);
  if (m) {
    return new Date(Number(m[1]), 0, 1);
  }

  return null;
}

function formatDateOutput(
  dt: Date,
  format: 'DD/MM/YYYY' | 'DD-MM-YYYY' | 'DD-MM-YY' | 'YYYY-MM-DD'
): string {
  const dd = String(dt.getDate()).padStart(2, '0');
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const yyyy = String(dt.getFullYear());
  if (format === 'YYYY-MM-DD') return `${yyyy}-${mm}-${dd}`;
  if (format === 'DD-MM-YY') return `${dd}-${mm}-${yyyy.slice(-2)}`;
  if (format === 'DD-MM-YYYY') return `${dd}-${mm}-${yyyy}`;
  return `${dd}/${mm}/${yyyy}`;
}

export interface CalendarDatePickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  outputFormat?: 'DD/MM/YYYY' | 'DD-MM-YYYY' | 'DD-MM-YY' | 'YYYY-MM-DD';
  className?: string;
  disabled?: boolean;
  allowClear?: boolean;
  onYearChange?: (year: string) => void;
  ariaLabel?: string;
}

/**
 * Interactive visual calendar date picker for Bangla/English forms.
 * Tapping the field opens a full day/month/year calendar popup so users pick
 * day, month, and year together in one tap.
 */
export const CalendarDatePicker: React.FC<CalendarDatePickerProps> = ({
  value,
  onChange,
  placeholder = 'DD/MM/YYYY',
  outputFormat = 'DD/MM/YYYY',
  className = '',
  disabled = false,
  allowClear = true,
  onYearChange,
  ariaLabel = 'তারিখ নির্বাচন করুন',
}) => {
  const [open, setOpen] = useState(false);
  const today = useMemo(() => new Date(), []);
  const parsedValue = useMemo(() => parseFlexibleDate(value), [value]);

  const [viewYear, setViewYear] = useState<number>(() => (parsedValue || today).getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(() => (parsedValue || today).getMonth());

  useEffect(() => {
    if (open) {
      const base = parseFlexibleDate(value) || new Date();
      setViewYear(base.getFullYear());
      setViewMonth(base.getMonth());
    }
  }, [open, value]);

  const yearOptions = useMemo(() => {
    const start = 1970;
    const end = today.getFullYear() + 10;
    const arr: number[] = [];
    for (let y = end; y >= start; y--) arr.push(y);
    return arr;
  }, [today]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<Date | null> = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(viewYear, viewMonth, d));
    return cells;
  }, [viewYear, viewMonth]);

  const handleSelectDate = (dt: Date) => {
    const formatted = formatDateOutput(dt, outputFormat);
    onChange(formatted);
    if (onYearChange) onYearChange(String(dt.getFullYear()));
    setOpen(false);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const isSameDay = (a: Date | null, b: Date | null) =>
    Boolean(a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate());

  const modalContent =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[100000] bg-slate-950/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
            onClick={() => setOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="ক্যালেন্ডার থেকে তারিখ নির্বাচন"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[340px] bg-white dark:bg-[#131C31] rounded-2xl border border-slate-200 dark:border-[#27354F] shadow-2xl overflow-hidden font-hind animate-in fade-in zoom-in-95 duration-150"
            >
              {/* Header */}
              <div className="px-4 py-3 bg-gradient-to-r from-[#0F766E] to-[#0284C7] text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 shrink-0" />
                  <div>
                    <p className="text-[11px] opacity-90 leading-none">তারিখ নির্বাচন করুন</p>
                    <p className="text-sm font-black leading-tight mt-0.5 tabular-nums">
                      {parsedValue
                        ? `${toBengaliDigits(parsedValue.getDate())} ${BN_MONTHS[parsedValue.getMonth()]} ${toBengaliDigits(parsedValue.getFullYear())}`
                        : `${BN_MONTHS[viewMonth]} ${toBengaliDigits(viewYear)}`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                  aria-label="বন্ধ করুন"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Month / Year Controls */}
              <div className="px-3 py-2.5 bg-slate-50 dark:bg-[#0E1629] border-b border-slate-200 dark:border-[#212D46] flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="w-8 h-8 rounded-lg bg-white dark:bg-[#131C31] border border-slate-200 dark:border-[#27354F] text-slate-700 dark:text-slate-200 flex items-center justify-center hover:bg-slate-100 cursor-pointer shrink-0"
                  aria-label="আগের মাস"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-1.5 flex-1 justify-center">
                  <select
                    value={viewMonth}
                    onChange={(e) => setViewMonth(Number(e.target.value))}
                    className="px-2 py-1.5 rounded-lg bg-white dark:bg-[#131C31] border border-slate-200 dark:border-[#27354F] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#0F766E] cursor-pointer"
                    aria-label="মাস নির্বাচন"
                  >
                    {BN_MONTHS.map((mName, idx) => (
                      <option key={mName} value={idx}>
                        {mName}
                      </option>
                    ))}
                  </select>
                  <select
                    value={viewYear}
                    onChange={(e) => setViewYear(Number(e.target.value))}
                    className="px-2 py-1.5 rounded-lg bg-white dark:bg-[#131C31] border border-slate-200 dark:border-[#27354F] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#0F766E] tabular-nums cursor-pointer"
                    aria-label="বছর নির্বাচন"
                  >
                    {yearOptions.map((y) => (
                      <option key={y} value={y}>
                        {toBengaliDigits(y)}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="w-8 h-8 rounded-lg bg-white dark:bg-[#131C31] border border-slate-200 dark:border-[#27354F] text-slate-700 dark:text-slate-200 flex items-center justify-center hover:bg-slate-100 cursor-pointer shrink-0"
                  aria-label="পরের মাস"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Weekday Headers */}
              <div className="grid grid-cols-7 gap-1 px-3 pt-2.5 pb-1 text-center">
                {BN_WEEKDAYS.map((wd) => (
                  <span
                    key={wd}
                    className="text-[10px] font-bold text-slate-500 dark:text-slate-400"
                  >
                    {wd}
                  </span>
                ))}
              </div>

              {/* Days Grid */}
              <div className="grid grid-cols-7 gap-1 px-3 pb-3">
                {calendarCells.map((dt, idx) => {
                  if (!dt) return <div key={`empty_${idx}`} className="h-9" />;
                  const selected = isSameDay(dt, parsedValue);
                  const isToday = isSameDay(dt, today);
                  return (
                    <button
                      key={dt.toISOString()}
                      type="button"
                      onClick={() => handleSelectDate(dt)}
                      className={`h-9 rounded-xl text-xs font-bold tabular-nums flex items-center justify-center transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#0F766E] text-white shadow-sm ring-2 ring-[#0F766E]/25'
                          : isToday
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-[#0F766E] dark:text-emerald-300 border border-[#0F766E]/40'
                          : 'text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#1E2B45]'
                      }`}
                    >
                      {toBengaliDigits(dt.getDate())}
                    </button>
                  );
                })}
              </div>

              {/* Footer Quick Actions */}
              <div className="px-3 py-2.5 bg-slate-50 dark:bg-[#0E1629] border-t border-slate-200 dark:border-[#212D46] flex items-center justify-between gap-2">
                {allowClear && value ? (
                  <button
                    type="button"
                    onClick={() => {
                      onChange('');
                      setOpen(false);
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  >
                    মুছুন
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  onClick={() => handleSelectDate(new Date())}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#0D9488] text-white text-[11px] font-bold cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>আজকের তারিখ</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen(true)}
        aria-label={ariaLabel}
        className={`w-full flex items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
          className ||
          'px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/90 dark:border-[#27354F] text-xs font-bold text-slate-900 dark:text-white'
        }`}
      >
        <span className={`truncate tabular-nums ${value ? '' : 'text-slate-400 dark:text-slate-500 font-medium'}`}>
          {value ? (outputFormat === 'DD/MM/YYYY' ? formatToDDMMYYYY(value) : value) : placeholder}
        </span>
        <Calendar className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />
      </button>
      {modalContent}
    </>
  );
};
