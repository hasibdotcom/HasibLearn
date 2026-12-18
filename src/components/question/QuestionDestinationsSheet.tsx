import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Layers,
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
      label: `${currentFormatTitle} (বর্তমান)`,
      remove: (p) => p,
    });
  }
  if (sel.includeQuestionBankPrevious) {
    items.push({
      key: 'qb_prev',
      label: 'প্রশ্নব্যাংক (বিগত)',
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
    'categories',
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
    <motion.button
      key={key}
      type="button"
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`w-full min-w-0 min-h-[38px] px-2.5 py-1.5 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
        checked
          ? 'bg-gradient-to-r from-emerald-50 to-teal-50/70 dark:from-emerald-950/45 dark:to-teal-950/35 border-teal-500 text-teal-950 dark:text-teal-100 shadow-2xs'
          : 'bg-white dark:bg-[#122033] border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-200 hover:border-teal-400/70'
      }`}
    >
      <span
        className={`w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 transition-all ${
          checked
            ? 'bg-gradient-to-br from-emerald-500 to-teal-600 border-emerald-500 text-white shadow-2xs'
            : 'border-slate-300 dark:border-slate-600 bg-transparent'
        }`}
      >
        {checked && <Check className="w-3 h-3 stroke-[2.8]" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-semibold truncate">{label}</span>
        {sublabel && (
          <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate">
            {sublabel}
          </span>
        )}
      </span>
    </motion.button>
  );

  return (
    <AdaptiveModalPortal
      isOpen={isOpen}
      onClose={onClose}
      containerClassName="p-2.5 sm:p-4"
      backdropClassName="bg-slate-950/65 backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 14, scale: 0.96 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-lg max-h-[88dvh] flex flex-col rounded-2xl bg-white dark:bg-[#0D1726] border border-slate-200/80 dark:border-slate-700/80 shadow-[0_24px_60px_-14px_rgba(10,77,104,0.45)] overflow-hidden"
      >
        {/* Premier Gradient Header */}
        <div className="relative overflow-hidden px-4 py-3 bg-gradient-to-r from-[#0A4D68] via-[#0F766E] to-[#059669] text-white flex items-center justify-between gap-2.5 shrink-0">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-8 -right-6 w-28 h-28 rounded-full bg-cyan-300/20 blur-xl"
          />
          <div className="relative flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4 text-emerald-100" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[14.5px] font-bold truncate">কোথায় কোথায় অ্যাড করবেন</h3>
              <p className="text-[11px] text-emerald-100/90 tabular-nums truncate">
                {totalCount > 0
                  ? `${toBengaliDigits(totalCount)}টি জায়গা নির্বাচিত — একসাথে যুক্ত হবে`
                  : 'একাধিক জায়গা একসাথে নির্বাচন করুন'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="relative w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search */}
        <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800/80 shrink-0 bg-slate-50/70 dark:bg-[#09111E]/70">
          <div className="relative">
            <Search className="w-4 h-4 text-teal-600/70 dark:text-teal-400/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="খুঁজুন (বিসিএস, গণিত, ব্যাংক, প্রাইমারি...)"
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-white dark:bg-[#122033] border border-slate-200 dark:border-slate-700 text-xs sm:text-[13px] text-slate-900 dark:text-white outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 placeholder:text-slate-400/50 dark:placeholder:text-slate-500/45"
            />
          </div>
        </div>

        {/* Scrollable Destinations List */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3.5 py-3 space-y-3">
          {/* 1. Question Bank */}
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => toggleSection('qbank')}
              className="w-full flex items-center justify-between text-left py-0.5 cursor-pointer"
            >
              <span className="text-[11.5px] font-bold text-[#0A4D68] dark:text-teal-300">
                প্রশ্নব্যাংক
              </span>
              {openSections.includes('qbank') || q ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>
            {(openSections.includes('qbank') || q) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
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

          {/* 2. Exam Categories */}
          {filteredCategories.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
              <button
                type="button"
                onClick={() => toggleSection('categories')}
                className="w-full flex items-center justify-between text-left py-0.5 cursor-pointer"
              >
                <span className="text-[11.5px] font-bold text-indigo-700 dark:text-indigo-300">
                  পরীক্ষার বিভাগ ({toBengaliDigits(filteredCategories.length)})
                </span>
                {openSections.includes('categories') || q ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </button>
              {(openSections.includes('categories') || q) && (
                <div className="grid grid-cols-2 gap-1.5">
                  {filteredCategories.map((cat) =>
                    renderCheckRow(
                      cat.id,
                      cat.shortBn,
                      value.examCategories.includes(cat.value),
                      () =>
                        onChange({
                          ...value,
                          examCategories: toggleItem(value.examCategories, cat.value),
                        }),
                      cat.labelBn
                    )
                  )}
                </div>
              )}
            </div>
          )}

          {/* 3. Subjects & Topics */}
          {filteredSubjects.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
              <button
                type="button"
                onClick={() => toggleSection('subjects')}
                className="w-full flex items-center justify-between text-left py-0.5 cursor-pointer"
              >
                <span className="text-[11.5px] font-bold text-emerald-700 dark:text-emerald-300">
                  পড়ালেখা ও বিষয়সমূহ ({toBengaliDigits(filteredSubjects.length)})
                </span>
                {openSections.includes('subjects') || q ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </button>
              {(openSections.includes('subjects') || q) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {filteredSubjects.map((sub) => {
                    const checked = value.subjectIds.includes(sub.id);
                    const subTopics = checked ? hierarchyService.getTopics(sub.id, true) : [];
                    return (
                      <div key={sub.id} className="space-y-1 min-w-0">
                        {renderCheckRow(sub.id, sub.nameBn, checked, () =>
                          onChange({
                            ...value,
                            subjectIds: toggleItem(value.subjectIds, sub.id),
                          })
                        )}
                        {subTopics.length > 0 && (
                          <div className="pl-3 flex flex-wrap gap-1">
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
                                  className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold border cursor-pointer transition-colors ${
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

          {/* 4. Exams */}
          {filteredExams.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
              <button
                type="button"
                onClick={() => toggleSection('exams')}
                className="w-full flex items-center justify-between text-left py-0.5 cursor-pointer"
              >
                <span className="text-[11.5px] font-bold text-amber-700 dark:text-amber-300">
                  পরীক্ষা ও মডেল টেস্ট ({toBengaliDigits(filteredExams.length)})
                </span>
                {openSections.includes('exams') || q ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </button>
              {(openSections.includes('exams') || q) && (
                <div className="space-y-1">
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

          {/* 5. All Universal Formats */}
          {filteredFormatGroups.map((group) => {
            const isOpenGroup = Boolean(q) || openSections.includes(group.id);
            const selectedInGroup = group.formats.filter((f) =>
              value.targetFormatIds.includes(f.id)
            ).length;
            return (
              <div
                key={group.id}
                className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800/80"
              >
                <button
                  type="button"
                  onClick={() => toggleSection(group.id)}
                  className="w-full flex items-center justify-between text-left py-0.5 cursor-pointer"
                >
                  <span className="text-[11.5px] font-bold text-slate-900 dark:text-slate-100 truncate pr-2">
                    {group.titleBn}{' '}
                    <span className="font-normal text-slate-500 dark:text-slate-400 tabular-nums">
                      ({toBengaliDigits(group.formats.length)})
                      {selectedInGroup > 0
                        ? ` · ${toBengaliDigits(selectedInGroup)}টি নির্বাচিত`
                        : ''}
                    </span>
                  </span>
                  {isOpenGroup ? (
                    <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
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
        <div className="px-4 py-2.5 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/90 dark:bg-[#09111E]/95 flex items-center justify-between gap-2 shrink-0">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
            নির্বাচিত: {toBengaliDigits(totalCount)}টি
          </span>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={onClose}
            className="h-9 px-5 rounded-xl bg-gradient-to-r from-[#0A4D68] via-[#0F766E] to-[#059669] text-white text-xs font-bold cursor-pointer shadow-sm shadow-teal-700/25 hover:brightness-110 transition-all"
          >
            সম্পন্ন
          </motion.button>
        </div>
      </motion.div>
    </AdaptiveModalPortal>
  );
};
