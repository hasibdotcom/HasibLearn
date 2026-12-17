import React, { useState } from 'react';
import { Award, BookMarked, Calendar, Plus, X } from 'lucide-react';
import { QuestionExamAppearance } from '../../types';
import { toBengaliDigits } from '../../utils/bengali';

interface ExamAppearancesEditorProps {
  appearances: QuestionExamAppearance[];
  onChangeAppearances: (next: QuestionExamAppearance[]) => void;
  referenceBook?: string;
  onChangeReferenceBook?: (next: string) => void;
  showReferenceBook?: boolean;
  compact?: boolean;
}

const QUICK_APPEARANCE_PRESETS: Array<{ examName: string; year: string; boardOrSet?: string; label: string }> = [
  { examName: '৪৬তম বিসিএস', year: '২০২৪', label: '৪৬তম BCS' },
  { examName: '৪৫তম বিসিএস', year: '২০২৩', label: '৪৫তম BCS' },
  { examName: '৪৪তম বিসিএস', year: '২০২২', label: '৪৪তম BCS' },
  { examName: 'প্রাইমারি শিক্ষক', year: '২০২৪', label: 'প্রাইমারি ২০২৪' },
  { examName: 'ব্যাংক নিয়োগ', year: '২০২৪', label: 'ব্যাংক ২০২৪' },
  { examName: 'জুডিশিয়াল সার্ভিস', year: '২০২৪', label: 'BJS ২০২৪' },
];

export const ExamAppearancesEditor: React.FC<ExamAppearancesEditorProps> = ({
  appearances,
  onChangeAppearances,
  referenceBook = '',
  onChangeReferenceBook,
  showReferenceBook = true,
  compact = false,
}) => {
  const [examName, setExamName] = useState('');
  const [year, setYear] = useState('');
  const [boardOrSet, setBoardOrSet] = useState('');

  const addAppearance = (entry?: QuestionExamAppearance) => {
    const cleanExam = (entry?.examName ?? examName).trim();
    const cleanYear = (entry?.year ?? year).trim();
    const cleanBoard = (entry?.boardOrSet ?? boardOrSet).trim();
    if (!cleanExam && !cleanYear) return;

    const item: QuestionExamAppearance = {
      examName: cleanExam || 'পরীক্ষা',
      year: cleanYear || '২০২৫',
      ...(cleanBoard ? { boardOrSet: cleanBoard } : {}),
    };

    const exists = appearances.some(
      (a) =>
        a.examName.toLowerCase() === item.examName.toLowerCase() &&
        a.year.toLowerCase() === item.year.toLowerCase() &&
        (a.boardOrSet || '').toLowerCase() === (item.boardOrSet || '').toLowerCase()
    );
    if (!exists) {
      onChangeAppearances([...appearances, item]);
    }
    if (!entry) {
      setExamName('');
      setYear('');
      setBoardOrSet('');
    }
  };

  const removeAppearance = (idx: number) => {
    onChangeAppearances(appearances.filter((_, i) => i !== idx));
  };

  return (
    <div
      className={`rounded-xl border border-slate-200/90 dark:border-[#27354F] bg-white/80 dark:bg-[#0D1526] ${
        compact ? 'p-2.5 space-y-2' : 'p-3 space-y-2.5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-200">
          <Award className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>বিগত পরীক্ষার রেফারেন্স ও সাল তালিকা</span>
          {appearances.length > 0 && (
            <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 tabular-nums">
              · {toBengaliDigits(appearances.length)}টি
            </span>
          )}
        </div>

        {/* Quick presets */}
        <div className="flex flex-wrap gap-1">
          {QUICK_APPEARANCE_PRESETS.map((p) => {
            const active = appearances.some(
              (a) => a.examName === p.examName && a.year === p.year
            );
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => addAppearance({ examName: p.examName, year: p.year })}
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                }`}
              >
                + {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Added chips */}
      {appearances.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {appearances.map((app, idx) => (
            <span
              key={`${app.examName}-${app.year}-${idx}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800/60 text-[11px] font-bold text-amber-900 dark:text-amber-200"
            >
              <Calendar className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                {app.examName} · {app.year}
                {app.boardOrSet ? ` (${app.boardOrSet})` : ''}
              </span>
              <button
                type="button"
                onClick={() => removeAppearance(idx)}
                className="p-0.5 rounded hover:bg-amber-200/60 dark:hover:bg-amber-900/60 text-amber-700 dark:text-amber-300 cursor-pointer"
                aria-label="মুছুন"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Manual add row */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
        <input
          type="text"
          value={examName}
          onChange={(e) => setExamName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addAppearance();
            }
          }}
          placeholder="পরীক্ষার নাম (যেমন: ৪৫তম বিসিএস / ঢাকা বোর্ড)"
          className="sm:col-span-5 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-900 dark:text-white outline-none focus:border-amber-500 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
        />
        <input
          type="text"
          value={year}
          onChange={(e) => setYear(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addAppearance();
            }
          }}
          placeholder="সাল (যেমন: ২০২৩)"
          className="sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-900 dark:text-white outline-none focus:border-amber-500 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
        />
        <input
          type="text"
          value={boardOrSet}
          onChange={(e) => setBoardOrSet(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addAppearance();
            }
          }}
          placeholder="বোর্ড/সেট (ঐচ্ছিক)"
          className="sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-900 dark:text-white outline-none focus:border-amber-500 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
        />
        <button
          type="button"
          onClick={() => addAppearance()}
          className="sm:col-span-1 min-h-[34px] px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer shrink-0"
          title="পরীক্ষার সাল যোগ করুন"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="sm:hidden">যোগ</span>
        </button>
      </div>

      {/* Optional Reference Book input */}
      {showReferenceBook && onChangeReferenceBook && (
        <div className="relative">
          <BookMarked className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={referenceBook}
            onChange={(e) => onChangeReferenceBook(e.target.value)}
            placeholder="মূল রেফারেন্স বই, অধ্যায় ও পৃষ্ঠা (যেমন: নবম-দশম বোর্ড বই, অধ্যায় ৩, পৃ. ৪৫)"
            className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-900 dark:text-white outline-none focus:border-teal-500 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
          />
        </div>
      )}
    </div>
  );
};
