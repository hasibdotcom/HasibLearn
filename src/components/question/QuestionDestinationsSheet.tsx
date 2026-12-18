import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Search,
  X,
} from 'lucide-react';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';
import { hierarchyService } from '../../services/hierarchyService';
import { examService } from '../../services/examService';
import { questionRoutingService, EXAM_CATEGORY_PRESETS } from '../../services/questionRoutingService';
import { toBengaliDigits } from '../../utils/bengali';

export interface QuestionDestinationsSelection {
  includeQuestionBankPrevious: boolean;
  includeQuestionBankPractice: boolean;
  subjectIds: string[];
  topicIds: string[];
  subtopicIds: string[];
  examCategories: string[];
  targetFormatIds: string[];
  targetExamIds: string[];
}

export const EMPTY_DESTINATIONS_SELECTION: QuestionDestinationsSelection = {
  includeQuestionBankPrevious: true,
  includeQuestionBankPractice: false,
  subjectIds: [],
  topicIds: [],
  subtopicIds: [],
  examCategories: [],
  targetFormatIds: [],
  targetExamIds: [],
};

export function countSelectedDestinations(sel: QuestionDestinationsSelection): number {
  return (
    (sel.includeQuestionBankPrevious ? 1 : 0) +
    (sel.includeQuestionBankPractice ? 1 : 0) +
    sel.subjectIds.length +
    sel.topicIds.length +
    sel.subtopicIds.length +
    sel.examCategories.length +
    sel.targetFormatIds.length +
    sel.targetExamIds.length
  );
}

export function getSelectedDestinationLabels(
  sel: QuestionDestinationsSelection,
  currentFormatTitle?: string
): Array<{ key: string; label: string; remove: (prev: QuestionDestinationsSelection) => QuestionDestinationsSelection }> {
  const items: Array<{
    key: string;
    label: string;
    remove: (prev: QuestionDestinationsSelection) => QuestionDestinationsSelection;
  }> = [];

  if (currentFormatTitle) {
    items.push({
      key: 'current_fmt',
      label: `${currentFormatTitle} (বর্তমান জায়গা)`,
      remove: (p) => p,
    });
  }
  if (sel.includeQuestionBankPrevious) {
    items.push({
      key: 'qb_prev',
      label: 'প্রশ্নব্যাংক (বিগত পরীক্ষা)',
      remove: (p) => ({ ...p, includeQuestionBankPrevious: false }),
    });
  }
  if (sel.includeQuestionBankPractice) {
    items.push({
      key: 'qb_prac',
      label: 'প্রশ্নব্যাংক (অনুশীলন)',
      remove: (p) => ({ ...p, includeQuestionBankPractice: false }),
    });
  }

  const allSubjects = hierarchyService.getSubjects(undefined, true);
  sel.subjectIds.forEach((sid) => {
    const sub = allSubjects.find((s) => s.id === sid);
    items.push({
      key: `sub_${sid}`,
      label: sub?.nameBn || sid,
      remove: (p) => ({ ...p, subjectIds: p.subjectIds.filter((x) => x !== sid) }),
    });
  });

  sel.topicIds.forEach((tid) => {
    const tp = hierarchyService.getTopicById(tid);
    items.push({
      key: `top_${tid}`,
      label: tp?.nameBn || tid,
      remove: (p) => ({ ...p, topicIds: p.topicIds.filter((x) => x !== tid) }),
    });
  });

  sel.examCategories.forEach((cat) => {
    const preset = EXAM_CATEGORY_PRESETS.find((p) => p.value === cat || p.labelBn === cat);
    items.push({
      key: `cat_${cat}`,
      label: preset?.shortBn || cat,
      remove: (p) => ({ ...p, examCategories: p.examCategories.filter((x) => x !== cat) }),
    });
  });

  const allGroups = questionRoutingService.getGroupedFormatDestinations();
  const flatFormats = allGroups.flatMap((g) => g.formats);
  sel.targetFormatIds.forEach((fid) => {
    const fmt = flatFormats.find((f) => f.id === fid);
    items.push({
      key: `fmt_${fid}`,
      label: fmt?.titleBn || fid,
      remove: (p) => ({ ...p, targetFormatIds: p.targetFormatIds.filter((x) => x !== fid) }),
    });
  });

  const allExams = examService.getAllExams('admin');
  sel.targetExamIds.forEach((eid) => {
    const ex = allExams.find((e) => e.id === eid);
    items.push({
      key: `ex_${eid}`,
      label: ex?.titleBn || eid,
      remove: (p) => ({ ...p, targetExamIds: p.targetExamIds.filter((x) => x !== eid) }),
    });
  });

  return items;
}

interface QuestionDestinationsSheetProps {
  isOpen: boolean;
  onClose: () => void;
  value: QuestionDestinationsSelection;
  onChange: (next: QuestionDestinationsSelection) => void;
  lockedFormatId?: string;
}

function toggleItem(list: string[], item: string): string[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export const QuestionDestinationsSheet: React.FC<QuestionDestinationsSheetProps> = ({
  isOpen,
  onClose,
  value,
  onChange,
  lockedFormatId,
}) => {
  const [search, setSearch] = useState('');
  const [openSections, setOpenSections] = useState<string[]>([
    'qbank',
    'subjects',
    'exams',
    'bcs',
    'job_solution',
  ]);

  const allSubjects = useMemo(() => hierarchyService.getSubjects(undefined, true), []);
  const allExams = useMemo(() => examService.getAllExams('admin'), []);
  const formatGroups = useMemo(() => questionRoutingService.getGroupedFormatDestinations(), []);

  const q = search.trim().toLowerCase();

  const toggleSection = (id: string) => {
    setOpenSections((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const filteredSubjects = useMemo(() => {
    if (!q) return allSubjects;
    return allSubjects.filter(
      (s) => s.nameBn.toLowerCase().includes(q) || (s.nameEn || '').toLowerCase().includes(q)
    );
  }, [allSubjects, q]);

  const filteredExams = useMemo(() => {
    if (!q) return allExams;
    return allExams.filter(
      (e) =>
        e.titleBn.toLowerCase().includes(q) ||
        (e.subjectNameBn || '').toLowerCase().includes(q) ||
        (e.tagBn || '').toLowerCase().includes(q)
    );
  }, [allExams, q]);

  const filteredFormatGroups = useMemo(() => {
    return formatGroups
      .map((g) => ({
        ...g,
        formats: g.formats.filter((f) => {
          if (lockedFormatId && f.id === lockedFormatId) return false;
          if (!q) return true;
          return (
            f.titleBn.toLowerCase().includes(q) ||
            (f.subtitleBn || '').toLowerCase().includes(q) ||
            g.titleBn.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((g) => g.formats.length > 0);
  }, [formatGroups, q, lockedFormatId]);

  const filteredCategories = useMemo(() => {
    if (!q) return EXAM_CATEGORY_PRESETS;
    return EXAM_CATEGORY_PRESETS.filter(
      (c) =>
        c.labelBn.toLowerCase().includes(q) ||
        c.shortBn.toLowerCase().includes(q) ||
        c.value.toLowerCase().includes(q)
    );
  }, [q]);

  const totalCount = countSelectedDestinations(value);

  const renderCheckRow = (
    key: string,
    label: string,
    checked: boolean,
    onClick: () => void,
    sublabel?: string
  ) => (
    <button
      key={key}
      type="button"
      onClick={onClick}
      className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
        checked
          ? 'bg-teal-50 dark:bg-teal-950/40 border-teal-500 text-teal-950 dark:text-teal-100'
          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700'
      }`}
    >
      <span
        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
          checked
            ? 'bg-teal-600 border-teal-600 text-white'
            : 'border-slate-300 dark:border-slate-600 bg-transparent'
        }`}
      >
        {checked && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold truncate">{label}</span>
        {sublabel && (
          <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {sublabel}
          </span>
        )}
      </span>
    </button>
  );

  return (
    <AdaptiveModalPortal isOpen={isOpen} onClose={onClose} backdropClassName="bg-slate-950/60 backdrop-blur-sm">
      <div className="w-full max-w-xl max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
              কোথায় কোথায় অ্যাড করবেন
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {totalCount > 0
                ? `${toBengaliDigits(totalCount)}টি জায়গা নির্বাচিত — এক সাথে সব জায়গায় যুক্ত হবে`
                : 'যতগুলো জায়গা দরকার নির্বাচন করুন'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-10 h-10 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search */}
        <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800/80 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="খুঁজুন (বিসিএস, গণিত, ব্যাংক, প্রাইমারি, পরীক্ষা...)"
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white outline-none focus:border-teal-500 placeholder:text-slate-400/45 dark:placeholder:text-slate-500/40"
            />
          </div>
        </div>

        {/* Scrollable Destinations List */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* 1. Question Bank */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => toggleSection('qbank')}
              className="w-full flex items-center justify-between text-left py-1 cursor-pointer"
            >
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                প্রশ্নব্যাংক
              </span>
              {openSections.includes('qbank') || q ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>
            {(openSections.includes('qbank') || q) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {renderCheckRow(
                  'qb_prev',
                  'বিগত পরীক্ষার প্রশ্নব্যাংক',
                  value.includeQuestionBankPrevious,
                  () =>
                    onChange({
                      ...value,
                      includeQuestionBankPrevious: !value.includeQuestionBankPrevious,
                    })
                )}
                {renderCheckRow(
                  'qb_prac',
                  'অনুশীলন প্রশ্নব্যাংক',
                  value.includeQuestionBankPractice,
                  () =>
                    onChange({
                      ...value,
                      includeQuestionBankPractice: !value.includeQuestionBankPractice,
                    })
                )}
              </div>
            )}
          </div>

          {/* 2. Exam Categories (BCS, Bank, Judicial, Primary, etc.) */}
          {filteredCategories.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => toggleSection('categories')}
                className="w-full flex items-center justify-between text-left py-1 cursor-pointer"
              >
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  পরীক্ষার বিভাগ ({toBengaliDigits(filteredCategories.length)})
                </span>
                {openSections.includes('categories') || q ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </button>
              {(openSections.includes('categories') || q) && (
                <div className="grid grid-cols-2 gap-2">
                  {filteredCategories.map((cat) =>
                    renderCheckRow(
                      cat.id,
                      cat.labelBn,
                      value.examCategories.includes(cat.value),
                      () =>
                        onChange({
                          ...value,
                          examCategories: toggleItem(value.examCategories, cat.value),
                        })
                    )
                  )}
                </div>
              )}
            </div>
          )}

          {/* 3. Subjects & Expandable Topics */}
          {filteredSubjects.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => toggleSection('subjects')}
                className="w-full flex items-center justify-between text-left py-1 cursor-pointer"
              >
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  পড়ালেখা ও বিষয়সমূহ ({toBengaliDigits(filteredSubjects.length)})
                </span>
                {openSections.includes('subjects') || q ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </button>
              {(openSections.includes('subjects') || q) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {filteredSubjects.map((sub) => {
                    const checked = value.subjectIds.includes(sub.id);
                    const subTopics = checked ? hierarchyService.getTopics(sub.id, true) : [];
                    return (
                      <div key={sub.id} className="space-y-1.5">
                        {renderCheckRow(sub.id, sub.nameBn, checked, () =>
                          onChange({
                            ...value,
                            subjectIds: toggleItem(value.subjectIds, sub.id),
                          })
                        )}
                        {subTopics.length > 0 && (
                          <div className="pl-4 flex flex-wrap gap-1.5">
                            {subTopics.slice(0, 12).map((tp) => {
                              const tpChecked = value.topicIds.includes(tp.id);
                              return (
                                <button
                                  key={tp.id}
                                  type="button"
                                  onClick={() =>
                                    onChange({
                                      ...value,
                                      topicIds: toggleItem(value.topicIds, tp.id),
                                    })
                                  }
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer transition-colors ${
                                    tpChecked
                                      ? 'bg-teal-600 text-white border-teal-600'
                                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                  }`}
                                >
                                  {tp.nameBn}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 4. All Live / Model Exams */}
          {filteredExams.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => toggleSection('exams')}
                className="w-full flex items-center justify-between text-left py-1 cursor-pointer"
              >
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  পরীক্ষা ও মডেল টেস্ট ({toBengaliDigits(filteredExams.length)})
                </span>
                {openSections.includes('exams') || q ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </button>
              {(openSections.includes('exams') || q) && (
                <div className="space-y-1.5">
                  {filteredExams.map((ex) =>
                    renderCheckRow(
                      ex.id,
                      ex.titleBn,
                      value.targetExamIds.includes(ex.id),
                      () =>
                        onChange({
                          ...value,
                          targetExamIds: toggleItem(value.targetExamIds, ex.id),
                        }),
                      ex.subjectNameBn || ex.tagBn
                    )
                  )}
                </div>
              )}
            </div>
          )}

          {/* 5. All Universal Format Hubs across the entire app */}
          {filteredFormatGroups.map((group) => {
            const isOpenGroup = Boolean(q) || openSections.includes(group.id);
            const selectedInGroup = group.formats.filter((f) =>
              value.targetFormatIds.includes(f.id)
            ).length;
            return (
              <div
                key={group.id}
                className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800"
              >
                <button
                  type="button"
                  onClick={() => toggleSection(group.id)}
                  className="w-full flex items-center justify-between text-left py-1 cursor-pointer"
                >
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {group.titleBn}{' '}
                    <span className="font-normal text-slate-500 dark:text-slate-400 tabular-nums">
                      ({toBengaliDigits(group.formats.length)})
                      {selectedInGroup > 0
                        ? ` · ${toBengaliDigits(selectedInGroup)}টি নির্বাচিত`
                        : ''}
                    </span>
                  </span>
                  {isOpenGroup ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </button>
                {isOpenGroup && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {group.formats.map((fmt) =>
                      renderCheckRow(
                        fmt.id,
                        fmt.titleBn,
                        value.targetFormatIds.includes(fmt.id),
                        () =>
                          onChange({
                            ...value,
                            targetFormatIds: toggleItem(value.targetFormatIds, fmt.id),
                          }),
                        fmt.subtitleBn
                      )
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 flex items-center justify-between gap-3 shrink-0">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums">
            মোট নির্বাচিত: {toBengaliDigits(totalCount)}টি
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-6 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            সম্পন্ন
          </button>
        </div>
      </div>
    </AdaptiveModalPortal>
  );
};
