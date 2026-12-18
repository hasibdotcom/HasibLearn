import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Plus,
  Trash2,
  X,
  Save,
  AlertCircle,
} from 'lucide-react';
import {
  QuestionDestinationsSelection,
  QuestionDestinationsSheet,
  countSelectedDestinations,
  getSelectedDestinationLabels,
} from './QuestionDestinationsSheet';
import { toBengaliDigits } from '../../utils/bengali';

export interface CleanQuestionFormValue {
  questionText: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  reference: string;
  destinations: QuestionDestinationsSelection;
}

const OPTION_LETTERS_BN = ['ক', 'খ', 'গ', 'ঘ', 'ঙ', 'চ', 'ছ', 'জ', 'ঝ', 'ঞ'];

interface CleanQuestionComposerProps {
  value: CleanQuestionFormValue;
  onChange: (next: CleanQuestionFormValue) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel?: () => void;
  submitLabel?: string;
  isSaving?: boolean;
  errorMsg?: string | null;
  lockedFormatId?: string;
  currentFormatTitle?: string;
  compact?: boolean;
}

export const CleanQuestionComposer: React.FC<CleanQuestionComposerProps> = ({
  value,
  onChange,
  onSubmit,
  onCancel,
  submitLabel = 'সংরক্ষণ করুন',
  isSaving = false,
  errorMsg,
  lockedFormatId,
  currentFormatTitle,
  compact = false,
}) => {
  const [isDestSheetOpen, setIsDestSheetOpen] = useState(false);

  const selectedLabels = useMemo(
    () => getSelectedDestinationLabels(value.destinations, currentFormatTitle),
    [value.destinations, currentFormatTitle]
  );

  const selectedCount = countSelectedDestinations(value.destinations) + (currentFormatTitle ? 1 : 0);

  const handleOptionChange = (idx: number, text: string) => {
    const nextOptions = [...value.options];
    nextOptions[idx] = text;
    onChange({ ...value, options: nextOptions });
  };

  const handleAddOption = () => {
    if (value.options.length >= OPTION_LETTERS_BN.length) return;
    onChange({ ...value, options: [...value.options, ''] });
  };

  const handleDeleteOption = (idx: number) => {
    if (value.options.length <= 2) return;
    const nextOptions = value.options.filter((_, i) => i !== idx);
    let nextCorrect = value.correctIndex;
    if (idx === value.correctIndex) {
      nextCorrect = 0;
    } else if (idx < value.correctIndex) {
      nextCorrect = value.correctIndex - 1;
    }
    onChange({
      ...value,
      options: nextOptions,
      correctIndex: Math.min(Math.max(0, nextCorrect), nextOptions.length - 1),
    });
  };

  return (
    <>
      <form
        onSubmit={onSubmit}
        className={`w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 ${
          compact ? 'p-4 space-y-5' : 'p-5 sm:p-7 space-y-6'
        }`}
      >
        {errorMsg && (
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs sm:text-sm font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* ১. প্রশ্ন */}
        <div className="space-y-2">
          <label className="flex items-baseline gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            <span className="text-teal-700 dark:text-teal-400 tabular-nums">১.</span>
            <span>প্রশ্ন</span>
          </label>
          <textarea
            value={value.questionText}
            onChange={(e) => onChange({ ...value, questionText: e.target.value })}
            rows={3}
            placeholder="প্রশ্নটি লিখুন..."
            required
            className="w-full px-4 py-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-[15px] leading-relaxed text-slate-900 dark:text-white outline-none focus:border-teal-600 focus:bg-white dark:focus:bg-slate-900 transition-colors resize-y placeholder:text-slate-400/40 dark:placeholder:text-slate-500/35"
          />
        </div>

        {/* ২. অপশন (সঠিক উত্তর নির্বাচন, নতুন অপশন যোগ ও ডিলিট) */}
        <div className="space-y-2.5 pt-1 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center justify-between gap-2 pt-3">
            <label className="flex items-baseline gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
              <span className="text-teal-700 dark:text-teal-400 tabular-nums">২.</span>
              <span>অপশন</span>
            </label>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              সঠিক উত্তরের অক্ষরে চাপ দিন
            </span>
          </div>

          <div className="space-y-2">
            {value.options.map((opt, idx) => {
              const isCorrect = value.correctIndex === idx;
              const letter = OPTION_LETTERS_BN[idx] || toBengaliDigits(idx + 1);
              return (
                <div key={idx} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onChange({ ...value, correctIndex: idx })}
                    title={isCorrect ? 'সঠিক উত্তর নির্বাচিত' : 'সঠিক উত্তর হিসেবে চিহ্নিত করুন'}
                    aria-label={`অপশন ${letter} সঠিক উত্তর হিসেবে চিহ্নিত করুন`}
                    className={`min-w-[44px] min-h-[44px] rounded-xl border font-bold text-sm flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      isCorrect
                        ? 'bg-teal-600 border-teal-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-teal-500'
                    }`}
                  >
                    {isCorrect ? <Check className="w-4 h-4 stroke-[2.5]" /> : letter}
                  </button>

                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => handleOptionChange(idx, e.target.value)}
                    placeholder={`অপশন ${letter} লিখুন...`}
                    className={`flex-1 min-h-[44px] px-3.5 rounded-xl border text-sm text-slate-900 dark:text-white outline-none transition-colors placeholder:text-slate-400/40 dark:placeholder:text-slate-500/35 ${
                      isCorrect
                        ? 'bg-teal-50/50 dark:bg-teal-950/25 border-teal-500/70 focus:border-teal-600'
                        : 'bg-slate-50/70 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 focus:border-teal-600 focus:bg-white dark:focus:bg-slate-900'
                    }`}
                  />

                  <button
                    type="button"
                    onClick={() => handleDeleteOption(idx)}
                    disabled={value.options.length <= 2}
                    aria-label={`অপশন ${letter} মুছে ফেলুন`}
                    title="অপশন মুছুন"
                    className="min-w-[44px] min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 hover:border-rose-300 dark:hover:border-rose-800 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>

          {value.options.length < OPTION_LETTERS_BN.length && (
            <button
              type="button"
              onClick={handleAddOption}
              className="w-full min-h-[44px] px-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-teal-500 text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-400 text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>আরও অপশন যোগ করুন</span>
            </button>
          )}
        </div>

        {/* ৩. সমাধান */}
        <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800/80">
          <label className="flex items-baseline gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            <span className="text-teal-700 dark:text-teal-400 tabular-nums">৩.</span>
            <span>সমাধান</span>
          </label>
          <textarea
            value={value.explanation}
            onChange={(e) => onChange({ ...value, explanation: e.target.value })}
            rows={3}
            placeholder="প্রশ্নের সমাধান বা ব্যাখ্যা লিখুন..."
            className="w-full px-4 py-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm leading-relaxed text-slate-900 dark:text-white outline-none focus:border-teal-600 focus:bg-white dark:focus:bg-slate-900 transition-colors resize-y placeholder:text-slate-400/40 dark:placeholder:text-slate-500/35"
          />
        </div>

        {/* ৪. রেফারেন্স */}
        <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800/80">
          <label className="flex items-baseline gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            <span className="text-teal-700 dark:text-teal-400 tabular-nums">৪.</span>
            <span>রেফারেন্স</span>
          </label>
          <input
            type="text"
            value={value.reference}
            onChange={(e) => onChange({ ...value, reference: e.target.value })}
            placeholder="যেমন: ৪৫তম বিসিএস · প্রাইমারি ২০২৩ · বোর্ড বই"
            className="w-full min-h-[46px] px-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white outline-none focus:border-teal-600 focus:bg-white dark:focus:bg-slate-900 transition-colors placeholder:text-slate-400/40 dark:placeholder:text-slate-500/35"
          />
        </div>

        {/* ৫. আর কোথায় কোথায় অ্যাড করবেন */}
        <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800/80">
          <label className="flex items-baseline gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            <span className="text-teal-700 dark:text-teal-400 tabular-nums">৫.</span>
            <span>আর কোথায় কোথায় অ্যাড করবেন</span>
          </label>

          <button
            type="button"
            onClick={() => setIsDestSheetOpen(true)}
            className="w-full min-h-[50px] px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 hover:border-teal-500 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
          >
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                অন্যান্য জায়গা নির্বাচন করুন
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {selectedCount > 0
                  ? `${toBengaliDigits(selectedCount)}টি জায়গায় একসাথে যুক্ত হবে`
                  : 'অ্যাপের যেকোনো প্রশ্নব্যাংক, বিষয় বা পরীক্ষা বেছে নিন'}
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
          </button>

          {selectedLabels.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-0.5">
              {selectedLabels.map((item) => (
                <span
                  key={item.key}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-800 dark:text-teal-200 bg-teal-50 dark:bg-teal-950/50 border border-teal-200/80 dark:border-teal-800 rounded-lg px-2.5 py-1"
                >
                  <span>{item.label}</span>
                  {item.key !== 'current_fmt' && (
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...value,
                          destinations: item.remove(value.destinations),
                        })
                      }
                      aria-label={`${item.label} বাদ দিন`}
                      className="text-teal-600 dark:text-teal-400 hover:text-rose-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[46px] px-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold cursor-pointer transition-colors"
            >
              বাতিল
            </button>
          )}
          <button
            type="submit"
            disabled={isSaving}
            className="min-h-[46px] px-6 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'সংরক্ষণ হচ্ছে...' : submitLabel}</span>
          </button>
        </div>
      </form>

      <QuestionDestinationsSheet
        isOpen={isDestSheetOpen}
        onClose={() => setIsDestSheetOpen(false)}
        value={value.destinations}
        onChange={(destinations) => onChange({ ...value, destinations })}
        lockedFormatId={lockedFormatId}
      />
    </>
  );
};
