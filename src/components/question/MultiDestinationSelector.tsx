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
  Target,
} from 'lucide-react';
import { hierarchyService } from '../../services/hierarchyService';
import { examService } from '../../services/examService';
import { universalFormatService } from '../../services/universalFormatService';
import {
  BCS_BATCH_PRESETS,
  EXAM_CATEGORY_PRESETS,
  EXAM_PORTAL_FORMAT_IDS,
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

const PRESET_TO_HUB_FORMAT_ID: Record<string, string> = {
  bcs: 'fmt_job_bcs_preli',
  primary: 'fmt_job_teacher_recruit',
  ntrca: 'fmt_job_teacher_recruit',
  bank: 'fmt_job_bank_jobs',
  judicial: 'fmt_job_judicial',
  ministries: 'fmt_job_ministries',
  edu_officer: 'fmt_job_edu_officer',
  admission: 'fmt_job_admission',
};

const STUDY_ROOM_EXTRA_FORMATS = ['fmt_f6_flashcards', 'fmt_f6_confusion'];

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
  defaultExpanded = false,
}) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [activeTab, setActiveTab] = useState<'hierarchy' | 'exams' | 'destinations'>('destinations');
  const [formatSearch, setFormatSearch] = useState('');
  const [examSearch, setExamSearch] = useState('');
  const [customExamInput, setCustomExamInput] = useState('');
  const [customYearInput, setCustomYearInput] = useState('');
  const [openGroupIds, setOpenGroupIds] = useState<string[]>(['study_room', 'bcs', 'job_solution']);

  const allSubjects = useMemo(() => hierarchyService.getSubjects(undefined, true), []);
  const destinationGroups = useMemo(() => questionRoutingService.getGroupedFormatDestinations(), []);
  const allExams = useMemo(() => examService.getAllExams('admin'), []);
  const availableFormatIds = useMemo(
    () => new Set(universalFormatService.getAllFormats(true).map((f) => f.id)),
    []
  );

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

  const isExamPortalEnabled = useMemo(
    () =>
      EXAM_PORTAL_FORMAT_IDS.some((fid) => value.targetFormatIds.includes(fid)) ||
      value.targetExamIds.length > 0,
    [value.targetFormatIds, value.targetExamIds]
  );

  const isStudyRoomEnabled = useMemo(
    () => STUDY_ROOM_EXTRA_FORMATS.some((fid) => value.targetFormatIds.includes(fid)),
    [value.targetFormatIds]
  );

  const totalPlacementsCount =
    effectiveSubjects.length +
    value.topicIds.length +
    value.subtopicIds.length +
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

  const handleToggleExamPortal = () => {
    const validPortalFormats = EXAM_PORTAL_FORMAT_IDS.filter((fid) => availableFormatIds.has(fid));
    if (isExamPortalEnabled) {
      onChange({
        ...value,
        targetFormatIds: value.targetFormatIds.filter((fid) => !EXAM_PORTAL_FORMAT_IDS.includes(fid)),
      });
    } else {
      const nextTypes: ('previous' | 'practice')[] = effectiveQuestionTypes.includes('practice')
        ? effectiveQuestionTypes
        : [...effectiveQuestionTypes, 'practice'];
      onChange({
        ...value,
        questionTypes: nextTypes,
        targetFormatIds: Array.from(new Set([...value.targetFormatIds, ...validPortalFormats])),
      });
    }
  };

  const handleToggleStudyRoomExtras = () => {
    const validExtras = STUDY_ROOM_EXTRA_FORMATS.filter((fid) => availableFormatIds.has(fid));
    if (isStudyRoomEnabled) {
      onChange({
        ...value,
        targetFormatIds: value.targetFormatIds.filter((fid) => !STUDY_ROOM_EXTRA_FORMATS.includes(fid)),
      });
    } else {
      onChange({
        ...value,
        targetFormatIds: Array.from(new Set([...value.targetFormatIds, ...validExtras])),
      });
    }
  };

  const handleToggleExamPreset = (presetId: string, presetValue: string) => {
    const isSelected = value.examCategories.some((c) => c.toLowerCase() === presetValue.toLowerCase());
    const nextCats = isSelected
      ? value.examCategories.filter((c) => c.toLowerCase() !== presetValue.toLowerCase())
      : [...value.examCategories, presetValue];

    const hubFormatId = PRESET_TO_HUB_FORMAT_ID[presetId];
    let nextFormatIds = [...value.targetFormatIds];
    if (hubFormatId && availableFormatIds.has(hubFormatId)) {
      if (!isSelected && !nextFormatIds.includes(hubFormatId)) {
        nextFormatIds.push(hubFormatId);
      } else if (isSelected && nextFormatIds.includes(hubFormatId)) {
        nextFormatIds = nextFormatIds.filter((f) => f !== hubFormatId);
      }
    }

    onChange({
      ...value,
      examCategories: nextCats,
      targetFormatIds: nextFormatIds,
    });
  };

  const handleAutoSuggest = () => {
    const suggestedFormats = questionRoutingService.suggestFormatIds({
      subjectIds: effectiveSubjects,
      examCategories: effectiveExamCategories,
      bcsYears: value.bcsYears,
      examYears: Array.from(new Set([...(primaryExamYear ? [primaryExamYear] : []), ...value.examYears])),
      includeExamPortal: effectiveQuestionTypes.includes('practice') || isExamPortalEnabled,
    });

    const mergedFormats = Array.from(new Set([...value.targetFormatIds, ...suggestedFormats]));
    onChange({
      ...value,
      subjectIds: effectiveSubjects,
      examCategories: effectiveExamCategories,
      questionTypes: effectiveQuestionTypes,
      targetFormatIds: mergedFormats,
    });

    const matchedGroupIds = destinationGroups
      .filter((g) => g.formats.some((f) => mergedFormats.includes(f.id)))
      .map((g) => g.id);
    if (matchedGroupIds.length > 0) {
      setOpenGroupIds((prev) => Array.from(new Set([...prev, ...matchedGroupIds])));
    }
    setIsExpanded(true);
    setActiveTab('destinations');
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
    <div className="rounded-2xl border border-teal-200 dark:border-teal-800/70 bg-gradient-to-br from-teal-50/75 via-white to-indigo-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950/25 overflow-hidden shadow-xs">
      {/* Header Bar */}
      <div className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-teal-100/90 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70">
        <div className="flex items-center gap-2 text-left min-w-0 flex-1">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-teal-600 to-indigo-600 text-white flex items-center justify-center shrink-0">
            <Layers className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11.5px] font-black text-slate-900 dark:text-white truncate">
                কোথায় কোথায় প্রশ্নটি যাবে (একসাথে একাধিক গন্তব্য)
              </span>
              <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-teal-600 text-white shrink-0 tabular-nums">
                {toBengaliDigits(totalPlacementsCount)}টি সক্রিয়
              </span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              বিসিএস, গণিত, জুডিশিয়াল, ব্যাংক, প্রাইমারি ও পরীক্ষার অপশনে একসাথে যুক্ত করুন
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleAutoSuggest}
            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
            title="নির্বাচিত বিষয়, পরীক্ষা ও সাল অনুযায়ী অ্যাপের সঠিক সেকশনগুলো স্বয়ংক্রিয়ভাবে সিলেক্ট করুন"
          >
            <Sparkles className="w-3 h-3" />
            <span>অটো-ম্যাচ</span>
          </button>
          <button
            type="button"
            onClick={() => setIsExpanded((v) => !v)}
            className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
          >
            <span>{isExpanded ? 'বিস্তারিত বন্ধ' : 'সব সেকশন/টপিক'}</span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* ALWAYS-VISIBLE MULTI-DESTINATION MATRIX */}
      <div className="p-2.5 sm:p-3 space-y-2.5 border-b border-teal-100/70 dark:border-slate-800/80">
        {/* 1. App Portals & Exam Modes */}
        <div className="space-y-1">
          <div className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
            <Target className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
            <span>পরীক্ষার অপশন ও প্রশ্নব্যাংক মোড:</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {/* Exam Hub / Model Test Portal 1-Tap Toggle */}
            <button
              type="button"
              onClick={handleToggleExamPortal}
              className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border flex items-center gap-1 transition-all cursor-pointer ${
                isExamPortalEnabled
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
              }`}
            >
              {isExamPortalEnabled && <Check className="w-2.5 h-2.5" />}
              <span>পরীক্ষার অপশন (মডেল টেস্ট ও এক্সাম হাব)</span>
            </button>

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
                  className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border flex items-center gap-1 transition-all cursor-pointer ${
                    checked
                      ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-400'
                  }`}
                >
                  {checked && <Check className="w-2.5 h-2.5" />}
                  <span>{opt.labelBn}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={handleToggleStudyRoomExtras}
              className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border flex items-center gap-1 transition-all cursor-pointer ${
                isStudyRoomEnabled
                  ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-amber-400'
              }`}
            >
              {isStudyRoomEnabled && <Check className="w-2.5 h-2.5" />}
              <span>ফ্ল্যাশকার্ড / কনফিউশন রুম</span>
            </button>
          </div>
        </div>

        {/* 2. Always-Visible Multi-Exam Hub Matrix (BCS, Primary, Judicial, Bank, NTRCA, etc.) */}
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
              <Award className="w-3 h-3 text-purple-600 dark:text-purple-400" />
              <span>যে যে পরীক্ষায় যাবে (একসাথে একাধিক নির্বাচন):</span>
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {EXAM_CATEGORY_PRESETS.map((preset) => {
              const isPrimary =
                Boolean(primaryExamCategory) &&
                (primaryExamCategory!.toLowerCase() === preset.value.toLowerCase() ||
                  primaryExamCategory!.toLowerCase() === preset.labelBn.toLowerCase() ||
                  preset.keywords.some((kw) => primaryExamCategory!.toLowerCase().includes(kw)));
              const checked =
                isPrimary ||
                value.examCategories.some(
                  (c) =>
                    c.toLowerCase() === preset.value.toLowerCase() ||
                    c.toLowerCase() === preset.labelBn.toLowerCase()
                );

              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleToggleExamPreset(preset.id, preset.value)}
                  className={`px-2 py-1 rounded-lg text-[10.5px] font-bold border flex items-center gap-1 transition-all cursor-pointer ${
                    checked
                      ? 'bg-purple-600 text-white border-purple-600 shadow-2xs'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-purple-400'
                  }`}
                >
                  {checked && <Check className="w-2.5 h-2.5" />}
                  <span>{preset.shortBn}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Always-Visible Multi-Subject Matrix (Math, Bangla, English, etc.) */}
        <div className="space-y-1">
          <span className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
            <BookOpen className="w-3 h-3 text-blue-600 dark:text-blue-400" />
            <span>যে যে বিষয়ে যাবে (একসাথে একাধিক বিষয়):</span>
          </span>
          <div className="flex flex-wrap gap-1">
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
                  className={`px-2 py-1 rounded-lg text-[10.5px] font-bold border flex items-center gap-1 transition-all cursor-pointer ${
                    checked
                      ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                  }`}
                >
                  {checked && <Check className="w-2.5 h-2.5" />}
                  <span>{sub.nameBn}</span>
                  {isPrimary && <span className="text-[9px] opacity-80">(মূল)</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Compact Live Selected Summary Bar */}
      {(value.topicIds.length > 0 ||
        value.subtopicIds.length > 0 ||
        effectiveYears.length > 0 ||
        value.targetFormatIds.length > 0 ||
        value.targetExamIds.length > 0) && (
        <div className="px-3 py-1.5 bg-white/75 dark:bg-slate-900/60 border-b border-teal-100/60 dark:border-slate-800/80 flex flex-wrap items-center gap-1">
          {value.topicIds.length > 0 && (
            <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800">
              +{toBengaliDigits(value.topicIds.length)} টপিক
            </span>
          )}
          {value.subtopicIds.length > 0 && (
            <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border border-cyan-200/80 dark:border-cyan-800">
              +{toBengaliDigits(value.subtopicIds.length)} সাবটপিক
            </span>
          )}
          {effectiveYears.map((yr) => (
            <span
              key={`yr_${yr}`}
              className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800"
            >
              {yr}
            </span>
          ))}
          {value.targetFormatIds.length > 0 && (
            <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800">
              {toBengaliDigits(value.targetFormatIds.length)}টি অ্যাপ সেকশন
            </span>
          )}
          {value.targetExamIds.length > 0 && (
            <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800">
              {toBengaliDigits(value.targetExamIds.length)}টি লাইভ/মডেল পরীক্ষা
            </span>
          )}
        </div>
      )}

      {/* Expandable Deep Routing Drawer */}
      {isExpanded && (
        <div className="p-2.5 sm:p-3 space-y-2.5">
          {/* 3 Compact Segmented Tabs */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setActiveTab('destinations')}
              className={`px-2 py-1.5 rounded-lg text-[10.5px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                activeTab === 'destinations'
                  ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3 h-3 shrink-0" />
              <span className="truncate">সব সেকশন/পরীক্ষা</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('hierarchy')}
              className={`px-2 py-1.5 rounded-lg text-[10.5px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                activeTab === 'hierarchy'
                  ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <FolderTree className="w-3 h-3 shrink-0" />
              <span className="truncate">টপিক ও সাবটপিক</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('exams')}
              className={`px-2 py-1.5 rounded-lg text-[10.5px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                activeTab === 'exams'
                  ? 'bg-white dark:bg-slate-900 text-purple-700 dark:text-purple-300 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Calendar className="w-3 h-3 shrink-0" />
              <span className="truncate">সাল ও ব্যাচ</span>
            </button>
          </div>

          {/* TAB 1: EXTRA TOPICS & SUBTOPICS */}
          {activeTab === 'hierarchy' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="p-2 rounded-xl bg-white dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                <div className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                  <FolderTree className="w-3 h-3 text-indigo-600" />
                  <span>অতিরিক্ত টপিক ({toBengaliDigits(effectiveTopics.length)}টি)</span>
                </div>
                <div className="max-h-32 overflow-y-auto flex flex-wrap gap-1 pr-1">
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
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-all cursor-pointer ${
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

              <div className="p-2 rounded-xl bg-white dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                <div className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                  <FileCheck2 className="w-3 h-3 text-teal-600" />
                  <span>অতিরিক্ত সাবটপিক ({toBengaliDigits(value.subtopicIds.length)}টি)</span>
                </div>
                {extraSubtopicsForSelectedTopics.length === 0 ? (
                  <p className="text-[10px] text-slate-400 py-2">আগে কোনো টপিক নির্বাচন করুন।</p>
                ) : (
                  <div className="max-h-32 overflow-y-auto flex flex-wrap gap-1 pr-1">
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
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-all cursor-pointer ${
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
                )}
              </div>
            </div>
          )}

          {/* TAB 2: BCS BATCHES, YEARS & CUSTOM EXAM */}
          {activeTab === 'exams' && (
            <div className="space-y-2.5">
              {value.examCategories.filter(
                (cat) =>
                  !EXAM_CATEGORY_PRESETS.some(
                    (p) => p.value.toLowerCase() === cat.toLowerCase() || p.labelBn.toLowerCase() === cat.toLowerCase()
                  )
              ).length > 0 && (
                <div className="flex flex-wrap gap-1">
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
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-bold bg-purple-600 text-white"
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
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </span>
                    ))}
                </div>
              )}

              {/* BCS Batches & Years */}
              <div className="space-y-1">
                <label className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-amber-600" />
                  <span>বিসিএস ব্যাচ ও সালসমূহ:</span>
                </label>
                <div className="flex flex-wrap gap-1">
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
                        className={`px-2 py-0.5 rounded-lg text-[10.5px] font-bold border flex items-center gap-1 transition-all cursor-pointer ${
                          checked
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-300'
                        }`}
                      >
                        {checked && <Check className="w-2.5 h-2.5" />}
                        <span>{bcs}</span>
                      </button>
                    );
                  })}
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
                        className={`px-2 py-0.5 rounded-lg text-[10.5px] font-bold border flex items-center gap-1 transition-all cursor-pointer ${
                          checked
                            ? 'bg-orange-600 text-white border-orange-600'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-orange-300'
                        }`}
                      >
                        {checked && <Check className="w-2.5 h-2.5" />}
                        <span>{yr}</span>
                      </button>
                    );
                  })}
                  {[...value.bcsYears, ...value.examYears]
                    .filter((item) => !BCS_BATCH_PRESETS.includes(item) && !EXAM_YEAR_PRESETS.includes(item))
                    .map((customYr) => (
                      <span
                        key={customYr}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-bold bg-amber-600 text-white"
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
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </span>
                    ))}
                </div>
              </div>

              {/* Compact 2-col custom exam & year input */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                <div className="flex items-center gap-1.5">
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
                    placeholder="অন্য পরীক্ষা (যেমন: দুদক, এনএসআই)..."
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-900 dark:text-white outline-none placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomExam}
                    className="px-2.5 py-1.5 rounded-lg bg-purple-600 text-white text-[11px] font-bold flex items-center gap-0.5 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3 h-3" />
                    <span>যোগ</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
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
                    placeholder="কাস্টম সাল/ব্যাচ (যেমন: ৪৭তম BCS)..."
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-900 dark:text-white outline-none placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomYear}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-600 text-white text-[11px] font-bold flex items-center gap-0.5 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3 h-3" />
                    <span>যোগ</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: ALL APP SECTIONS & LIVE EXAMS */}
          {activeTab === 'destinations' && (
            <div className="space-y-2.5">
              {/* App Section Hubs */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                    <Layers className="w-3 h-3 text-emerald-600" />
                    <span>অ্যাপের সকল সেকশন ও কার্ড ({toBengaliDigits(value.targetFormatIds.length)}টি নির্বাচিত)</span>
                  </label>
                  <div className="relative w-44 sm:w-56">
                    <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={formatSearch}
                      onChange={(e) => setFormatSearch(e.target.value)}
                      placeholder="সেকশন খুঁজুন..."
                      className="w-full pl-6.5 pr-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10.5px] text-slate-900 dark:text-white outline-none placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {filteredGroups.map((group) => {
                    const isGroupOpen = Boolean(formatSearch.trim()) || openGroupIds.includes(group.id);
                    const selectedInGroup = group.formats.filter((f) => value.targetFormatIds.includes(f.id)).length;
                    const allGroupSelected = group.formats.length > 0 && selectedInGroup === group.formats.length;

                    return (
                      <div
                        key={group.id}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 overflow-hidden"
                      >
                        <div className="px-2.5 py-1.5 flex items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-slate-800">
                          <button
                            type="button"
                            onClick={() => toggleGroup(group.id)}
                            className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <span className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                              {group.titleBn}
                            </span>
                            <span className="text-[9.5px] text-slate-400 shrink-0 tabular-nums">
                              ({toBengaliDigits(group.formats.length)})
                            </span>
                            {selectedInGroup > 0 && (
                              <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-emerald-600 text-white font-bold shrink-0">
                                {toBengaliDigits(selectedInGroup)}টি
                              </span>
                            )}
                          </button>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                const groupIds = group.formats.map((f) => f.id);
                                onChange({
                                  ...value,
                                  targetFormatIds: allGroupSelected
                                    ? value.targetFormatIds.filter((id) => !groupIds.includes(id))
                                    : Array.from(new Set([...value.targetFormatIds, ...groupIds])),
                                });
                              }}
                              className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer"
                            >
                              {allGroupSelected ? 'বাদ দিন' : 'সবগুলো'}
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleGroup(group.id)}
                              className="p-0.5 text-slate-400 cursor-pointer"
                              aria-label="খুলুন/বন্ধ করুন"
                            >
                              {isGroupOpen ? (
                                <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                              )}
                            </button>
                          </div>
                        </div>

                        {isGroupOpen && (
                          <div className="p-2 pt-1 border-t border-slate-100 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 gap-1 max-h-36 overflow-y-auto">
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
                                  className={`px-2 py-1 rounded-md border text-left flex items-center gap-1.5 transition-all cursor-pointer ${
                                    checked
                                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200'
                                      : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-300'
                                  }`}
                                >
                                  <div
                                    className={`w-3 h-3 rounded flex items-center justify-center shrink-0 border ${
                                      checked
                                        ? 'bg-emerald-600 border-emerald-600 text-white'
                                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                                    }`}
                                  >
                                    {checked && <Check className="w-2 h-2" />}
                                  </div>
                                  <span className="text-[10.5px] font-semibold truncate">{fmt.titleBn}</span>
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

              {/* Direct Live Exams */}
              {allExams.length > 0 && (
                <div className="space-y-1.5 pt-1 border-t border-slate-200/70 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                      <FileCheck2 className="w-3 h-3 text-rose-600" />
                      <span>চলমান পরীক্ষা / মডেল টেস্ট ({toBengaliDigits(value.targetExamIds.length)}টি)</span>
                    </label>
                    {allExams.length > 5 && (
                      <input
                        type="text"
                        value={examSearch}
                        onChange={(e) => setExamSearch(e.target.value)}
                        placeholder="পরীক্ষা খুঁজুন..."
                        className="w-36 sm:w-48 px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10.5px] text-slate-900 dark:text-white outline-none placeholder:opacity-50"
                      />
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 max-h-28 overflow-y-auto pr-1">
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
                          className={`px-2 py-1 rounded-md border text-left flex items-center gap-1.5 transition-all cursor-pointer ${
                            checked
                              ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-900 dark:text-rose-200'
                              : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-rose-300'
                          }`}
                        >
                          <div
                            className={`w-3 h-3 rounded flex items-center justify-center shrink-0 border ${
                              checked
                                ? 'bg-rose-600 border-rose-600 text-white'
                                : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                            }`}
                          >
                            {checked && <Check className="w-2 h-2" />}
                          </div>
                          <span className="text-[10.5px] font-semibold truncate">{ex.titleBn}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
