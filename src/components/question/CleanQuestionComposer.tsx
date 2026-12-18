import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronRight,
  Plus,
  Trash2,
  X,
  Save,
  AlertCircle,
  BookOpen,
  Layers,
  Lightbulb,
  ListChecks,
  HelpCircle,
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
  /** True when rendered directly inside CleanQuestionModal (avoids double card border & fits single mobile screen) */
  embeddedInModal?: boolean;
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
  embeddedInModal = false,
}) => {
  const [isDestSheetOpen, setIsDestSheetOpen] = useState(false);

  const selectedLabels = useMemo(
    () => getSelectedDestinationLabels(value.destinations, currentFormatTitle),
    [value.destinations, currentFormatTitle]
  );

  const selectedCount =
    countSelectedDestinations(value.destinations) + (currentFormatTitle ? 1 : 0);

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
        className={`w-full min-w-0 flex flex-col overflow-x-hidden ${
          embeddedInModal
            ? 'h-full'
            : 'rounded-2xl bg-white dark:bg-[#0D1726] border border-slate-200/90 dark:border-slate-700/80 shadow-[0_14px_40px_-14px_rgba(10,77,104,0.18)] overflow-hidden'
        }`}
      >
        {/* Compact Scrollable Body — engineered to fit ALL 5 fields on 1 mobile screen */}
        <div
          className={`flex-1 min-w-0 overflow-y-auto overflow-x-hidden overscroll-contain ${
            embeddedInModal ? 'px-3.5 py-2.5 space-y-2.5' : 'px-4 py-3.5 sm:px-5 sm:py-4 space-y-3'
          }`}
        >
          <AnimatePresence>
            {errorMsg && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.18 }}
                className="flex items-start gap-2 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/80 text-rose-700 dark:text-rose-300 text-xs font-medium"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span className="min-w-0 break-words">{errorMsg}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ১. প্রশ্ন */}
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-1 min-w-0"
          >
            <label className="flex items-center gap-1.5 text-[12px] font-bold text-[#0A4D68] dark:text-teal-300">
              <span className="w-5 h-5 rounded-md bg-gradient-to-br from-[#0A4D68] to-[#0F766E] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 tabular-nums shadow-2xs">
                ১
              </span>
              <HelpCircle className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>প্রশ্ন</span>
            </label>
            <textarea
              value={value.questionText}
              onChange={(e) => onChange({ ...value, questionText: e.target.value })}
              rows={2}
              placeholder="প্রশ্নটি লিখুন..."
              required
              className="w-full min-w-0 px-3 py-2 rounded-xl bg-gradient-to-br from-slate-50 to-teal-50/35 dark:from-[#122033] dark:to-[#0F2429] border border-slate-200/90 dark:border-slate-700/80 text-[13.5px] leading-snug text-slate-900 dark:text-white outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:bg-white dark:focus:bg-[#13253A] transition-all resize-none placeholder:text-slate-400/50 dark:placeholder:text-slate-500/45"
            />
          </motion.div>

          {/* ২. অপশন (সঠিক উত্তর, যোগ ও ডিলিট — overflow-safe) */}
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: 0.03, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-1.5 min-w-0 pt-2 border-t border-slate-100 dark:border-slate-800/80"
          >
            <div className="flex items-center justify-between gap-2 min-w-0">
              <label className="flex items-center gap-1.5 text-[12px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                <span className="w-5 h-5 rounded-md bg-gradient-to-br from-emerald-500 to-teal-600 text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 tabular-nums shadow-2xs">
                  ২
                </span>
                <ListChecks className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>অপশন</span>
              </label>
              <span className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 truncate">
                সঠিক উত্তরে চাপ দিন
              </span>
            </div>

            <div className="space-y-1.5 min-w-0">
              <AnimatePresence initial={false}>
                {value.options.map((opt, idx) => {
                  const isCorrect = value.correctIndex === idx;
                  const letter = OPTION_LETTERS_BN[idx] || toBengaliDigits(idx + 1);
                  return (
                    <motion.div
                      key={idx}
                      layout
                      initial={{ opacity: 0, y: -6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, x: 16, scale: 0.95 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="flex items-center gap-1.5 w-full min-w-0"
                    >
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        onClick={() => onChange({ ...value, correctIndex: idx })}
                        title={isCorrect ? 'সঠিক উত্তর নির্বাচিত' : 'সঠিক উত্তর হিসেবে চিহ্নিত করুন'}
                        aria-label={`অপশন ${letter} সঠিক উত্তর হিসেবে চিহ্নিত করুন`}
                        className={`w-9 h-9 rounded-lg border font-bold text-xs flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                          isCorrect
                            ? 'bg-gradient-to-br from-emerald-500 to-teal-600 border-emerald-500 text-white shadow-sm shadow-emerald-600/30'
                            : 'bg-slate-50 dark:bg-[#132033] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300'
                        }`}
                      >
                        {isCorrect ? (
                          <motion.span
                            key="chk"
                            initial={{ scale: 0.4, rotate: -20 }}
                            animate={{ scale: 1, rotate: 0 }}
                            transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                            className="flex items-center justify-center"
                          >
                            <Check className="w-4 h-4 stroke-[2.6]" />
                          </motion.span>
                        ) : (
                          letter
                        )}
                      </motion.button>

                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => handleOptionChange(idx, e.target.value)}
                        placeholder={`অপশন ${letter}`}
                        className={`flex-1 min-w-0 w-0 h-9 px-2.5 rounded-lg border text-[13px] text-slate-900 dark:text-white outline-none transition-all placeholder:text-slate-400/50 dark:placeholder:text-slate-500/45 ${
                          isCorrect
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-400 dark:border-emerald-600/80 ring-1 ring-emerald-500/20 font-medium'
                            : 'bg-slate-50/80 dark:bg-[#122033] border-slate-200 dark:border-slate-700/80 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15 focus:bg-white dark:focus:bg-[#13253A]'
                        }`}
                      />

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        onClick={() => handleDeleteOption(idx)}
                        disabled={value.options.length <= 2}
                        aria-label={`অপশন ${letter} মুছে ফেলুন`}
                        title="অপশন মুছুন"
                        className="w-9 h-9 rounded-lg border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#122033] text-slate-400 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-300 dark:hover:bg-rose-950/40 dark:hover:border-rose-800 disabled:opacity-25 disabled:cursor-not-allowed flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </motion.button>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            {value.options.length < OPTION_LETTERS_BN.length && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={handleAddOption}
                className="w-full h-8 px-3 rounded-lg border border-dashed border-emerald-300/90 dark:border-emerald-700/70 bg-emerald-50/40 dark:bg-emerald-950/20 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:border-emerald-500 text-emerald-700 dark:text-emerald-300 text-[11.5px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>আরও অপশন যোগ করুন</span>
              </motion.button>
            )}
          </motion.div>

          {/* ৩. সমাধান */}
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-1 min-w-0 pt-2 border-t border-slate-100 dark:border-slate-800/80"
          >
            <label className="flex items-center gap-1.5 text-[12px] font-bold text-indigo-700 dark:text-indigo-300">
              <span className="w-5 h-5 rounded-md bg-gradient-to-br from-indigo-500 to-blue-600 text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 tabular-nums shadow-2xs">
                ৩
              </span>
              <Lightbulb className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>সমাধান</span>
            </label>
            <textarea
              value={value.explanation}
              onChange={(e) => onChange({ ...value, explanation: e.target.value })}
              rows={2}
              placeholder="সমাধান বা ব্যাখ্যা লিখুন..."
              className="w-full min-w-0 px-3 py-2 rounded-xl bg-gradient-to-br from-slate-50 to-indigo-50/35 dark:from-[#122033] dark:to-[#181D38] border border-slate-200/90 dark:border-slate-700/80 text-[13px] leading-snug text-slate-900 dark:text-white outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:bg-white dark:focus:bg-[#13253A] transition-all resize-none placeholder:text-slate-400/50 dark:placeholder:text-slate-500/45"
            />
          </motion.div>

          {/* ৪. রেফারেন্স */}
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: 0.09, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-1 min-w-0 pt-2 border-t border-slate-100 dark:border-slate-800/80"
          >
            <label className="flex items-center gap-1.5 text-[12px] font-bold text-amber-700 dark:text-amber-300">
              <span className="w-5 h-5 rounded-md bg-gradient-to-br from-amber-500 to-orange-500 text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 tabular-nums shadow-2xs">
                ৪
              </span>
              <BookOpen className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>রেফারেন্স</span>
            </label>
            <input
              type="text"
              value={value.reference}
              onChange={(e) => onChange({ ...value, reference: e.target.value })}
              placeholder="যেমন: ৪৫তম বিসিএস · প্রাইমারি ২০২৩"
              className="w-full min-w-0 h-9 px-3 rounded-xl bg-gradient-to-br from-slate-50 to-amber-50/40 dark:from-[#122033] dark:to-[#241E14] border border-slate-200/90 dark:border-slate-700/80 text-[13px] text-slate-900 dark:text-white outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 focus:bg-white dark:focus:bg-[#13253A] transition-all placeholder:text-slate-400/50 dark:placeholder:text-slate-500/45"
            />
          </motion.div>

          {/* ৫. আর কোথায় কোথায় অ্যাড করবেন */}
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-1.5 min-w-0 pt-2 border-t border-slate-100 dark:border-slate-800/80"
          >
            <label className="flex items-center gap-1.5 text-[12px] font-bold text-[#0F766E] dark:text-cyan-300">
              <span className="w-5 h-5 rounded-md bg-gradient-to-br from-[#0284C7] to-[#059669] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 tabular-nums shadow-2xs">
                ৫
              </span>
              <Layers className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-400 shrink-0" />
              <span>আর কোথায় কোথায় অ্যাড করবেন</span>
            </label>

            <motion.button
              type="button"
              whileTap={{ scale: 0.985 }}
              onClick={() => setIsDestSheetOpen(true)}
              className="w-full min-w-0 px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-50 via-teal-50/80 to-sky-50/70 dark:from-emerald-950/45 dark:via-teal-950/40 dark:to-sky-950/40 border border-emerald-300/80 dark:border-teal-700/70 hover:border-teal-500 flex items-center justify-between gap-2 text-left transition-all cursor-pointer shadow-2xs"
            >
              <div className="min-w-0 flex-1">
                <div className="text-[12.5px] font-bold text-[#0A4D68] dark:text-teal-200 truncate">
                  অন্যান্য জায়গা নির্বাচন করুন
                </div>
                <div className="text-[10.5px] font-medium text-teal-700/85 dark:text-teal-300/80 truncate tabular-nums">
                  {selectedCount > 0
                    ? `${toBengaliDigits(selectedCount)}টি জায়গায় একসাথে যুক্ত হবে`
                    : 'প্রশ্নব্যাংক, বিষয় বা পরীক্ষা বেছে নিন'}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="px-2 py-0.5 rounded-md bg-gradient-to-r from-[#0F766E] to-[#059669] text-white text-[10.5px] font-bold tabular-nums">
                  {toBengaliDigits(selectedCount)}
                </span>
                <ChevronRight className="w-4 h-4 text-teal-600 dark:text-teal-300" />
              </div>
            </motion.button>

            {selectedLabels.length > 0 && (
              <div className="flex flex-wrap gap-1.5 min-w-0">
                <AnimatePresence initial={false}>
                  {selectedLabels.map((item) => (
                    <motion.span
                      key={item.key}
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      transition={{ duration: 0.16 }}
                      className="inline-flex items-center gap-1 max-w-full text-[11px] font-semibold text-teal-900 dark:text-teal-100 bg-teal-50 dark:bg-teal-950/60 border border-teal-300/80 dark:border-teal-700/70 rounded-lg px-2 py-0.5"
                    >
                      <span className="truncate">{item.label}</span>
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
                          className="text-teal-600 dark:text-teal-400 hover:text-rose-600 shrink-0 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </motion.span>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </motion.div>
        </div>

        {/* Sticky Compact Action Footer — Always visible without scrolling */}
        <div
          className={`shrink-0 flex items-center justify-end gap-2 px-3.5 py-2.5 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/90 dark:bg-[#09111E]/95 backdrop-blur-sm`}
        >
          {onCancel && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={onCancel}
              className="h-10 px-4 rounded-xl border border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-bold cursor-pointer transition-colors"
            >
              বাতিল
            </motion.button>
          )}
          <motion.button
            type="submit"
            disabled={isSaving}
            whileTap={{ scale: 0.97 }}
            className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#0A4D68] via-[#0F766E] to-[#059669] hover:brightness-110 disabled:opacity-60 text-white text-xs sm:text-[13px] font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-teal-700/25 transition-all"
          >
            <Save className="w-4 h-4 shrink-0" />
            <span>{isSaving ? 'সংরক্ষণ হচ্ছে...' : submitLabel}</span>
          </motion.button>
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
