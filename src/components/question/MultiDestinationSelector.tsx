import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Layers,
  Sparkles,
  Search,
  BookOpen,
  Calendar,
  Award,
  FileCheck2,
  Plus,
  X,
  FolderTree,
} from 'lucide-react';
import { hierarchyService } from '../../services/hierarchyService';
import { examService } from '../../services/examService';
import {
  BCS_BATCH_PRESETS,
  EXAM_CATEGORY_PRESETS,
  EXAM_YEAR_PRESETS,
  QUESTION_RULE_OPTIONS,
  questionRoutingService,
} from '../../services/questionRoutingService';
import { toBengaliDigits } from '../../utils/bengali';

export interface MultiDestinationValue {
  questionTypes: ('previous' | 'practice')[];
  subjectIds: string[];
  topicIds: string[];
  subtopicIds: string[];
  examCategories: string[];
  bcsYears: string[];
  examYears: string[];
  targetFormatIds: string[];
  targetExamIds: string[];
}

export const EMPTY_MULTI_DESTINATION: MultiDestinationValue = {
  questionTypes: ['previous'],
  subjectIds: [],
  topicIds: [],
  subtopicIds: [],
  examCategories: [],
  bcsYears: [],
  examYears: [],
  targetFormatIds: [],
  targetExamIds: [],
};

interface MultiDestinationSelectorProps {
  value: MultiDestinationValue;
  onChange: (next: MultiDestinationValue) => void;
  primarySubjectId?: string;
  primaryTopicId?: string;
  primarySubtopicId?: string;
  primaryQuestionType?: 'previous' | 'practice';
  primaryExamCategory?: string;
  primaryExamYear?: string;
  defaultExpanded?: boolean;
}

function toggleArrayItem<T extends string>(arr: T[], item: T): T[] {
  return arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];
}

export const MultiDestinationSelector: React.FC<MultiDestinationSelectorProps> = ({
  value,
  onChange,
  primarySubjectId,
  primaryTopicId,
  primarySubtopicId,
  primaryQuestionType,
  primaryExamCategory,
  primaryExamYear,
  defaultExpanded = true,
}) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [showExtraHierarchy, setShowExtraHierarchy] = useState(false);
  const [formatSearch, setFormatSearch] = useState('');
  const [examSearch, setExamSearch] = useState('');
  const [customExamInput, setCustomExamInput] = useState('');
  const [customYearInput, setCustomYearInput] = useState('');
  const [openGroupIds, setOpenGroupIds] = useState<string[]>(['bcs', 'subject_prep']);

  const allSubjects = useMemo(() => hierarchyService.getSubjects(undefined, true), []);
  const destinationGroups = useMemo(() => questionRoutingService.getGroupedFormatDestinations(), []);
  const allExams = useMemo(() => examService.getAllExams('admin'), []);

  // Effective combined sets including primary form values
  const effectiveSubjects = useMemo(
    () => Array.from(new Set([...(primarySubjectId ? [primarySubjectId] : []), ...value.subjectIds])),
    [primarySubjectId, value.subjectIds]
  );
  const effectiveExamCategories = useMemo(
    () => Array.from(new Set([...(primaryExamCategory ? [primaryExamCategory] : []), ...value.examCategories])),
    [primaryExamCategory, value.examCategories]
  );
  const effectiveQuestionTypes = useMemo(
    () => Array.from(new Set([...(primaryQuestionType ? [primaryQuestionType] : []), ...value.questionTypes])),
    [primaryQuestionType, value.questionTypes]
  );
  const effectiveYears = useMemo(
    () =>
      Array.from(
        new Set([
          ...(primaryExamYear ? [primaryExamYear] : []),
          ...value.bcsYears,
          ...value.examYears,
        ])
      ),
    [primaryExamYear, value.bcsYears, value.examYears]
  );

  const totalPlacementsCount =
    effectiveSubjects.length +
    value.topicIds.length +
    effectiveExamCategories.length +
    effectiveYears.length +
    value.targetFormatIds.length +
    value.targetExamIds.length +
    effectiveQuestionTypes.length;

  const extraTopicsForSelectedSubjects = useMemo(() => {
    return effectiveSubjects.flatMap((sid) => {
      const sub = allSubjects.find((s) => s.id === sid);
      return hierarchyService.getTopics(sid, true).map((t) => ({
        ...t,
        subjectNameBn: sub?.nameBn || sid,
      }));
    });
  }, [effectiveSubjects, allSubjects]);

  const effectiveTopics = useMemo(
    () => Array.from(new Set([...(primaryTopicId ? [primaryTopicId] : []), ...value.topicIds])),
    [primaryTopicId, value.topicIds]
  );

  const extraSubtopicsForSelectedTopics = useMemo(() => {
    return effectiveTopics.flatMap((tid) => {
      const tp = extraTopicsForSelectedSubjects.find((t) => t.id === tid) || hierarchyService.getTopicById(tid);
      return hierarchyService.getSubtopics(tid, true).map((st) => ({
        ...st,
        topicNameBn: tp?.nameBn || tid,
      }));
    });
  }, [effectiveTopics, extraTopicsForSelectedSubjects]);

  const handleAutoSuggest = () => {
    const suggestedFormats = questionRoutingService.suggestFormatIds({
      subjectIds: effectiveSubjects,
      examCategories: effectiveExamCategories,
      bcsYears: value.bcsYears,
      examYears: Array.from(new Set([...(primaryExamYear ? [primaryExamYear] : []), ...value.examYears])),
    });

    const mergedFormats = Array.from(new Set([...value.targetFormatIds, ...suggestedFormats]));
    onChange({
      ...value,
      subjectIds: effectiveSubjects,
      examCategories: effectiveExamCategories,
      questionTypes: effectiveQuestionTypes,
      targetFormatIds: mergedFormats,
    });

    // Open groups that have newly matched formats
    const matchedGroupIds = destinationGroups
      .filter((g) => g.formats.some((f) => mergedFormats.includes(f.id)))
      .map((g) => g.id);
    if (matchedGroupIds.length > 0) {
      setOpenGroupIds((prev) => Array.from(new Set([...prev, ...matchedGroupIds])));
    }
  };

  const handleAddCustomExam = () => {
    const clean = customExamInput.trim();
    if (!clean) return;
    if (!value.examCategories.includes(clean)) {
      onChange({ ...value, examCategories: [...value.examCategories, clean] });
    }
    setCustomExamInput('');
  };

  const handleAddCustomYear = () => {
    const clean = customYearInput.trim();
    if (!clean) return;
    const isBcs = clean.toLowerCase().includes('bcs') || clean.includes('বিসিএস') || clean.includes('তম');
    if (isBcs) {
      if (!value.bcsYears.includes(clean)) {
        onChange({ ...value, bcsYears: [...value.bcsYears, clean] });
      }
    } else {
      if (!value.examYears.includes(clean)) {
        onChange({ ...value, examYears: [...value.examYears, clean] });
      }
    }
    setCustomYearInput('');
  };

  const toggleGroup = (id: string) => {
    setOpenGroupIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const filteredGroups = useMemo(() => {
    const q = formatSearch.trim().toLowerCase();
    if (!q) return destinationGroups;
    return destinationGroups
      .map((g) => ({
        ...g,
        formats: g.formats.filter(
          (f) =>
            f.titleBn.toLowerCase().includes(q) ||
            (f.subtitleBn || '').toLowerCase().includes(q) ||
            f.key.toLowerCase().includes(q)
        ),
      }))
      .filter((g) => g.formats.length > 0);
  }, [destinationGroups, formatSearch]);

  const filteredExams = useMemo(() => {
    const q = examSearch.trim().toLowerCase();
    if (!q) return allExams;
    return allExams.filter(
      (e) =>
        e.titleBn.toLowerCase().includes(q) ||
        (e.subjectNameBn || '').toLowerCase().includes(q) ||
        (e.tagBn || '').toLowerCase().includes(q)
    );
  }, [allExams, examSearch]);

  return (
    <div className="rounded-2xl border border-teal-200 dark:border-teal-800/70 bg-gradient-to-br from-teal-50/70 via-white to-emerald-50/50 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950/30 overflow-hidden shadow-xs">
      {/* Header Bar */}
      <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-teal-100 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setIsExpanded((v) => !v)}
          className="flex items-start sm:items-center gap-2.5 text-left cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Layers className="w-4.5 h-4.5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                একসাথে একাধিক নিয়ম ও সেকশনে প্রশ্নটি যুক্ত করুন
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-teal-600 text-white">
                {toBengaliDigits(totalPlacementsCount)}টি নিয়ম সক্রিয়
              </span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
              যে যে বিষয়, পরীক্ষা, সাল, বিসিএস বা মডেল টেস্ট সিলেক্ট করবেন — একবার সেভ করলেই সব জায়গায় স্বয়ংক্রিয়ভাবে দেখাবে
            </p>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          <button
            type="button"
            onClick={handleAutoSuggest}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            title="নির্বাচিত বিষয়, পরীক্ষা ও সাল অনুযায়ী অ্যাপের সঠিক সেকশনগুলো স্বয়ংক্রিয়ভাবে সিলেক্ট করুন"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>অটো-ম্যাচ করুন</span>
          </button>
          <button
            type="button"
            onClick={() => setIsExpanded((v) => !v)}
            className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            aria-label={isExpanded ? 'সংকুচিত করুন' : 'বিস্তারিত দেখুন'}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="p-3.5 sm:p-4 space-y-4">
          {/* Selected Chips Summary */}
          {(value.targetFormatIds.length > 0 ||
            value.examCategories.length > 0 ||
            value.bcsYears.length > 0 ||
            value.examYears.length > 0 ||
            value.subjectIds.length > 1) && (
            <div className="flex flex-wrap items-center gap-1.5 p-2.5 rounded-xl bg-white/90 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
              <span className="text-[10px] font-black uppercase text-teal-700 dark:text-teal-300 mr-1">
                নির্বাচিত গন্তব্য:
              </span>
              {effectiveSubjects.map((sid) => {
                const sName = allSubjects.find((s) => s.id === sid)?.nameBn || sid;
                return (
                  <span
                    key={`sub_${sid}`}
                    className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                  >
                    {sName}
                  </span>
                );
              })}
              {effectiveExamCategories.map((cat) => (
                <span
                  key={`cat_${cat}`}
                  className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800"
                >
                  {cat}
                </span>
              ))}
              {effectiveYears.map((yr) => (
                <span
                  key={`yr_${yr}`}
                  className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                >
                  {yr}
                </span>
              ))}
              {value.targetFormatIds.length > 0 && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  {toBengaliDigits(value.targetFormatIds.length)}টি অ্যাপ সেকশন
                </span>
              )}
              {value.targetExamIds.length > 0 && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                  {toBengaliDigits(value.targetExamIds.length)}টি মডেল টেস্ট
                </span>
              )}
            </div>
          )}

          {/* 1. QUESTION RULES (Previous vs Practice - Multi Select) */}
          <div className="space-y-2">
            <label className="text-[11px] font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <FileCheck2 className="w-3.5 h-3.5 text-teal-600" />
              <span>১. কোন নিয়মে দেখাবে? (একাধিক নির্বাচন করা যাবে)</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {QUESTION_RULE_OPTIONS.map((opt) => {
                const checked = effectiveQuestionTypes.includes(opt.value);
                const isPrimaryOnly = primaryQuestionType === opt.value && effectiveQuestionTypes.length === 1;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      if (isPrimaryOnly) return;
                      const next = toggleArrayItem(effectiveQuestionTypes, opt.value);
                      onChange({
                        ...value,
                        questionTypes: next.length > 0 ? next : [opt.value],
                      });
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                      checked
                        ? 'bg-teal-50 dark:bg-teal-950/50 border-teal-500 ring-1 ring-teal-500/30'
                        : 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 mt-0.5 rounded flex items-center justify-center shrink-0 border ${
                        checked
                          ? 'bg-teal-600 border-teal-600 text-white'
                          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3" />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white">{opt.labelBn}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">{opt.descBn}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. EXTRA SUBJECTS + CHAPTERS + SUBTOPICS */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-[11px] font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                <span>২. একাধিক বিষয় নির্বাচন করুন (যেমন: গণিত + মানসিক দক্ষতা / সাধারণ জ্ঞান)</span>
              </label>
              <button
                type="button"
                onClick={() => setShowExtraHierarchy((v) => !v)}
                className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <FolderTree className="w-3.5 h-3.5" />
                <span>{showExtraHierarchy ? 'অধ্যায়/সাবটপিক লুকান' : 'অতিরিক্ত অধ্যায় ও সাবটপিক বাছাই করুন'}</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {allSubjects.map((sub) => {
                const isPrimary = primarySubjectId === sub.id;
                const checked = effectiveSubjects.includes(sub.id);
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      if (isPrimary) return;
                      onChange({
                        ...value,
                        subjectIds: toggleArrayItem(value.subjectIds, sub.id),
                      });
                    }}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border flex items-center gap-1.5 transition-all cursor-pointer ${
                      checked
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-300'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3" />}
                    <span>{sub.nameBn}</span>
                    {isPrimary && <span className="text-[9px] opacity-80">(মূল)</span>}
                  </button>
                );
              })}
            </div>

            {showExtraHierarchy && (
              <div className="p-3 rounded-xl bg-white dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3">
                <div>
                  <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    অতিরিক্ত অধ্যায় / টপিকসমূহ ({toBengaliDigits(effectiveTopics.length)}টি নির্বাচিত):
                  </div>
                  <div className="max-h-36 overflow-y-auto flex flex-wrap gap-1.5 pr-1">
                    {extraTopicsForSelectedSubjects.map((tp) => {
                      const isPrimary = primaryTopicId === tp.id;
                      const checked = effectiveTopics.includes(tp.id);
                      return (
                        <button
                          key={tp.id}
                          type="button"
                          onClick={() => {
                            if (isPrimary) return;
                            onChange({
                              ...value,
                              topicIds: toggleArrayItem(value.topicIds, tp.id),
                            });
                          }}
                          className={`px-2 py-1 rounded-lg text-[10px] font-semibold border transition-all cursor-pointer ${
                            checked
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {tp.subjectNameBn}: {tp.nameBn}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {extraSubtopicsForSelectedTopics.length > 0 && (
                  <div>
                    <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      অতিরিক্ত সাবটপিকসমূহ:
                    </div>
                    <div className="max-h-32 overflow-y-auto flex flex-wrap gap-1.5 pr-1">
                      {extraSubtopicsForSelectedTopics.map((st) => {
                        const isPrimary = primarySubtopicId === st.id;
                        const checked = isPrimary || value.subtopicIds.includes(st.id);
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => {
                              if (isPrimary) return;
                              onChange({
                                ...value,
                                subtopicIds: toggleArrayItem(value.subtopicIds, st.id),
                              });
                            }}
                            className={`px-2 py-1 rounded-lg text-[10px] font-semibold border transition-all cursor-pointer ${
                              checked
                                ? 'bg-teal-600 text-white border-teal-600'
                                : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {st.topicNameBn} ➔ {st.nameBn}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 3. EXAM CATEGORIES (Multiple Exams) */}
          <div className="space-y-2">
            <label className="text-[11px] font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-purple-600" />
              <span>৩. কোন কোন পরীক্ষায় এসেছে / দেখাবে? (একাধিক পরীক্ষা)</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {EXAM_CATEGORY_PRESETS.map((preset) => {
                const checked = effectiveExamCategories.some(
                  (c) => c.toLowerCase() === preset.value.toLowerCase() || c.toLowerCase() === preset.labelBn.toLowerCase()
                );
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      const next = toggleArrayItem(value.examCategories, preset.value);
                      onChange({ ...value, examCategories: next });
                    }}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border flex items-center gap-1 transition-all cursor-pointer ${
                      checked
                        ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-purple-300'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3" />}
                    <span>{preset.labelBn}</span>
                  </button>
                );
              })}
              {/* Any custom exam tags added by user */}
              {value.examCategories
                .filter(
                  (cat) =>
                    !EXAM_CATEGORY_PRESETS.some(
                      (p) => p.value.toLowerCase() === cat.toLowerCase() || p.labelBn.toLowerCase() === cat.toLowerCase()
                    )
                )
                .map((customCat) => (
                  <span
                    key={customCat}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-purple-600 text-white"
                  >
                    <span>{customCat}</span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...value,
                          examCategories: value.examCategories.filter((c) => c !== customCat),
                        })
                      }
                      className="hover:opacity-75 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
            </div>

            <div className="flex items-center gap-2 max-w-md">
              <input
                type="text"
                value={customExamInput}
                onChange={(e) => setCustomExamInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomExam();
                  }
                }}
                placeholder="অন্য পরীক্ষার নাম যোগ করুন (যেমন: দুদক, বাংলাদেশ ব্যাংক AD)..."
                className="flex-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500"
              />
              <button
                type="button"
                onClick={handleAddCustomExam}
                className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>যোগ</span>
              </button>
            </div>
          </div>

          {/* 4. BCS BATCHES & EXAM YEARS */}
          <div className="space-y-2">
            <label className="text-[11px] font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-amber-600" />
              <span>৪. কত সালে / কোন কোন বিসিএসে এসেছে? (একাধিক সাল ও ব্যাচ)</span>
            </label>

            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {BCS_BATCH_PRESETS.map((bcs) => {
                  const checked = value.bcsYears.includes(bcs);
                  return (
                    <button
                      key={bcs}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...value,
                          bcsYears: toggleArrayItem(value.bcsYears, bcs),
                        })
                      }
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border flex items-center gap-1 transition-all cursor-pointer ${
                        checked
                          ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-300'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3" />}
                      <span>{bcs}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {EXAM_YEAR_PRESETS.map((yr) => {
                  const checked = value.examYears.includes(yr) || primaryExamYear === yr;
                  return (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => {
                        if (primaryExamYear === yr && !value.examYears.includes(yr)) return;
                        onChange({
                          ...value,
                          examYears: toggleArrayItem(value.examYears, yr),
                        });
                      }}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border flex items-center gap-1 transition-all cursor-pointer ${
                        checked
                          ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-orange-300'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3" />}
                      <span>{yr}</span>
                    </button>
                  );
                })}
                {/* Custom year/batch chips */}
                {[...value.bcsYears, ...value.examYears]
                  .filter((item) => !BCS_BATCH_PRESETS.includes(item) && !EXAM_YEAR_PRESETS.includes(item))
                  .map((customYr) => (
                    <span
                      key={customYr}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-amber-600 text-white"
                    >
                      <span>{customYr}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...value,
                            bcsYears: value.bcsYears.filter((x) => x !== customYr),
                            examYears: value.examYears.filter((x) => x !== customYr),
                          })
                        }
                        className="hover:opacity-75 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
              </div>

              <div className="flex items-center gap-2 max-w-md">
                <input
                  type="text"
                  value={customYearInput}
                  onChange={(e) => setCustomYearInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomYear();
                    }
                  }}
                  placeholder="কাস্টম সাল বা ব্যাচ লিখুন (যেমন: ৪৭তম BCS, ঢাবি ২০২৩)..."
                  className="flex-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-500"
                />
                <button
                  type="button"
                  onClick={handleAddCustomYear}
                  className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>যোগ</span>
                </button>
              </div>
            </div>
          </div>

          {/* 5. APP SECTION HUBS (Universal Formats across BCS, Job Solution, Subject Prep, Chapter Prep) */}
          <div className="space-y-2 pt-1">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-[11px] font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  ৫. অ্যাপের নির্দিষ্ট সেকশন ও প্রস্তুতি কার্ড ({toBengaliDigits(value.targetFormatIds.length)}টি নির্বাচিত)
                </span>
              </label>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={formatSearch}
                  onChange={(e) => setFormatSearch(e.target.value)}
                  placeholder="সেকশন খুঁজুন (যেমন: ৪৫তম, গণিত, ব্যাংক)..."
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {filteredGroups.map((group) => {
                const isGroupOpen = Boolean(formatSearch.trim()) || openGroupIds.includes(group.id);
                const selectedInGroup = group.formats.filter((f) => value.targetFormatIds.includes(f.id)).length;

                return (
                  <div
                    key={group.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.id)}
                      className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <span>{group.titleBn}</span>
                          {selectedInGroup > 0 && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-600 text-white font-bold">
                              {toBengaliDigits(selectedInGroup)}টি নির্বাচিত
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">{group.subtitleBn}</div>
                      </div>
                      {isGroupOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                    </button>

                    {isGroupOpen && (
                      <div className="p-2.5 pt-1 border-t border-slate-100 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto">
                        {group.formats.map((fmt) => {
                          const checked = value.targetFormatIds.includes(fmt.id);
                          return (
                            <button
                              key={fmt.id}
                              type="button"
                              onClick={() =>
                                onChange({
                                  ...value,
                                  targetFormatIds: toggleArrayItem(value.targetFormatIds, fmt.id),
                                })
                              }
                              className={`px-2.5 py-1.5 rounded-lg border text-left flex items-center gap-2 transition-all cursor-pointer ${
                                checked
                                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200'
                                  : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-300'
                              }`}
                            >
                              <div
                                className={`w-3.5 h-3.5 rounded flex items-center justify-center shrink-0 border ${
                                  checked
                                    ? 'bg-emerald-600 border-emerald-600 text-white'
                                    : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                                }`}
                              >
                                {checked && <Check className="w-2.5 h-2.5" />}
                              </div>
                              <span className="text-[11px] font-semibold truncate">{fmt.titleBn}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 6. DIRECT EXAMS / MODEL TESTS */}
          {allExams.length > 0 && (
            <div className="space-y-2 pt-1">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-[11px] font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <FileCheck2 className="w-3.5 h-3.5 text-rose-600" />
                  <span>
                    ৬. সরাসরি চলমান পরীক্ষা / মডেল টেস্টে যুক্ত করুন ({toBengaliDigits(value.targetExamIds.length)}টি নির্বাচিত)
                  </span>
                </label>
                {allExams.length > 6 && (
                  <div className="relative w-full sm:w-56">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={examSearch}
                      onChange={(e) => setExamSearch(e.target.value)}
                      placeholder="পরীক্ষা খুঁজুন..."
                      className="w-full pl-8 pr-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-rose-500"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1">
                {filteredExams.map((ex) => {
                  const checked = value.targetExamIds.includes(ex.id);
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...value,
                          targetExamIds: toggleArrayItem(value.targetExamIds, ex.id),
                        })
                      }
                      className={`px-2.5 py-1.5 rounded-lg border text-left flex items-center gap-2 transition-all cursor-pointer ${
                        checked
                          ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-900 dark:text-rose-200'
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-rose-300'
                      }`}
                    >
                      <div
                        className={`w-3.5 h-3.5 rounded flex items-center justify-center shrink-0 border ${
                          checked
                            ? 'bg-rose-600 border-rose-600 text-white'
                            : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                        }`}
                      >
                        {checked && <Check className="w-2.5 h-2.5" />}
                      </div>
                      <span className="text-[11px] font-semibold truncate">{ex.titleBn}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
