import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BookOpen,
  HelpCircle,
  FileText,
  Play,
  ChevronDown,
  Sparkles,
  ArrowLeft,
  ListTree,
  Layers,
  Search,
  Calculator,
  Compass,
  Sigma,
  Trophy,
  Zap,
  Edit2,
  Plus,
} from 'lucide-react';
import { Subject, Topic, Subtopic, Exam, ScreenType } from '../../types';
import { hierarchyService } from '../../services/hierarchyService';
import { questionBankService } from '../../services/questionBankService';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
import { cmsService } from '../../services/cmsService';
import { GlobalExamCard } from '../common/GlobalExamCard';
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';
import { useAdminEdit } from '../../context/AdminEditContext';

interface ChapterListScreenProps {
  subject: Subject;
  onStartChapterQuiz: (chapterOrTopic: any) => void;
  onViewNotes: (subjectId: string, chapterOrTopicId: string) => void;
  onNavigate: (screen: ScreenType) => void;
  onSelectSubtopicForPractice?: (subtopic: Subtopic) => void;
  onBack?: () => void;
}

export const ChapterListScreen: React.FC<ChapterListScreenProps> = ({
  subject,
  onStartChapterQuiz,
  onViewNotes,
  onNavigate,
  onSelectSubtopicForPractice,
  onBack,
}) => {
  const { isAdmin, openEditor, openAddModal } = useAdminEdit();
  const { isEditModeActive } = useEditablePage(
    {
      pageKey: `chapters_${subject.id}`,
      pageTitleBn: `${subject.nameBn} - অধ্যায়সমূহ`,
      pageType: 'chapters',
      subjectId: subject.id,
    },
    {
      pageTitleBn: `${subject.nameBn} - অধ্যায়সমূহ`,
      pageType: 'chapters',
    }
  );

  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedDivision, setSelectedDivision] = useState<string>('all');
  const [expandedTopicId, setExpandedTopicId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const isMathSubject = subject.id === 'math';

  useEffect(() => {
    const loadData = () => {
      const topList = hierarchyService.getTopics(subject.id, true);
      setTopics(topList);
      if (topList.length > 0 && !expandedTopicId) {
        setExpandedTopicId(topList[0].id);
      }
    };

    loadData();
    const unsub = hierarchyService.subscribe(loadData);
    return () => unsub();
  }, [subject.id]);

  const toggleExpand = (id: string) => {
    setExpandedTopicId(expandedTopicId === id ? null : id);
  };

  const handleSubtopicQuiz = (sub: Subtopic) => {
    const questions = questionBankService.getQuestions({ subtopicId: sub.id, status: 'published' });
    const exam: Exam = {
      id: `exam_sub_${sub.id}_${Date.now()}`,
      titleBn: `${sub.nameBn} - সাবটপিক কুইজ`,
      category: 'subtopic_test',
      subjectId: subject.id,
      topicId: sub.topicId,
      subtopicId: sub.id,
      durationMinutes: Math.max(Math.ceil((questions.length || 1) * 1.2), 5),
      totalQuestions: questions.length,
      totalMarks: questions.length,
      passMarks: Math.ceil(questions.length * 0.5),
      negativeMarking: 0.25,
      questions,
      tagBn: 'সাবটপিক কুইজ',
    };

    onStartChapterQuiz({
      id: sub.id,
      titleBn: sub.nameBn,
      subjectId: subject.id,
      exam,
      mcqsCount: questions.length,
    });
  };

  const handlePracticePartExam = (titleBn: string, division?: string, count: number = 20) => {
    const questions = questionBankService.getRandomQuestions(count, subject.id);
    const exam: Exam = {
      id: `exam_practice_${Date.now()}`,
      titleBn: `${titleBn}`,
      category: 'model_test',
      subjectId: subject.id,
      durationMinutes: Math.max(Math.ceil(count * 1.2), 15),
      totalQuestions: count,
      totalMarks: count,
      passMarks: Math.ceil(count * 0.5),
      negativeMarking: 0.25,
      questions: questions.length > 0 ? questions : questionBankService.getRandomQuestions(count),
      tagBn: 'Practice Part',
    };

    onStartChapterQuiz({
      id: `practice_${division || 'full'}`,
      titleBn,
      subjectId: subject.id,
      exam,
      mcqsCount: count,
    });
  };

  const mergedTopics = cmsService.mergeContentList(`chapters_${subject.id}`, topics, {
    isAdmin: isEditModeActive,
    itemMapper: (elem) =>
      ({
        id: elem.id,
        subjectId: subject.id,
        nameBn: elem.titleBn,
        nameEn: elem.titleEn || elem.titleBn,
        descriptionBn: elem.descriptionBn || '',
        icon: elem.icon || 'BookOpen',
        order: elem.order,
        division: elem.badgeText || 'পাটি গণিত',
        branchBn: elem.badgeText || 'পাটি গণিত',
      } as Topic),
  });

  const arithmeticTopics = mergedTopics.filter((t) => t.division === 'পাটি গণিত' || t.branchBn === 'পাটি গণিত');
  const algebraTopics = mergedTopics.filter((t) => t.division === 'বীজগণিত' || t.branchBn === 'বীজগণিত');
  const geometryTopics = mergedTopics.filter((t) => t.division === 'জ্যামিতি' || t.branchBn === 'জ্যামিতি');

  const filteredTopics = mergedTopics.filter((t) => {
    if (selectedDivision !== 'all' && selectedDivision !== 'practice') {
      if (t.division !== selectedDivision && t.branchBn !== selectedDivision) return false;
    }
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const matchesTopic = t.nameBn.toLowerCase().includes(q) || (t.nameEn && t.nameEn.toLowerCase().includes(q));
    const subtopics = hierarchyService.getSubtopics(t.id, true);
    const matchesSubtopic = subtopics.some((st) => st.nameBn.toLowerCase().includes(q));
    return matchesTopic || matchesSubtopic;
  });

  const allSubtopics = hierarchyService.getSubtopicsBySubject(subject.id, true);
  const totalSubtopicsCount = allSubtopics.length;
  const totalMCQs = subject.questionsCount || allSubtopics.reduce((acc, st) => acc + (st.questionsCount || 0), 0);

  return (
    <div className="flex-1 min-h-screen bg-[#F4F7FB] dark:bg-[#0B1120] pb-14 space-y-4 transition-colors">
      {/* Subject Header Banner */}
      <EditableElement
        elementKey={`chapters_header_${subject.id}`}
        titleBn={`${subject.nameBn} হেডার`}
        type="header"
        disableDirectClick
      >
        <div className="bg-gradient-to-br from-blue-800 via-indigo-900 to-slate-900 text-white px-5 pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+1.25rem)] pb-5 rounded-b-3xl shadow-md">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="w-10 h-10 rounded-xl bg-white/12 hover:bg-white/22 active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer border border-white/15 shrink-0"
                  aria-label="পেছনে যান"
                  title="পূর্ববর্তী স্ক্রিনে ফিরে যান"
                >
                  <ArrowLeft className="w-4.5 h-4.5 stroke-[2.3]" />
                </button>
              )}
              <span className="text-[11px] font-bold tracking-wider uppercase text-blue-200/90 font-english truncate">
                {subject.nameEn}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-xs text-blue-200/90 hidden sm:inline tabular-nums">
                {topics.length} অধ্যায় · {totalSubtopicsCount} সাবটপিক
              </span>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => openAddModal({ defaultType: 'structure' })}
                  className="h-8 px-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  title="নতুন অধ্যায় যোগ করুন"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span className="hidden xs:inline">অধ্যায়</span>
                </button>
              )}
              <FormatAdminManageButton formatKeyOrId={subject.id} formatTitle={subject.nameBn} variant="icon" />
              <AdminQuickEditToggle tone="dark" compact />
            </div>
          </div>

          <h2 className="text-2xl font-black mb-1 tracking-tight text-balance">{subject.nameBn}</h2>
          <p className="text-xs text-blue-100/85 mb-4 line-clamp-2 leading-relaxed">
            {subject.descriptionBn}
          </p>

          {/* Path Breadcrumb */}
          <div className="bg-black/25 backdrop-blur-md px-3.5 py-2.5 rounded-2xl border border-white/10 flex items-center justify-between gap-2 text-xs tabular-nums">
            <div className="flex items-center gap-2 text-slate-200 flex-wrap min-w-0">
              <span className="font-bold text-white">{subject.nameBn}</span>
              <span className="text-slate-400">·</span>
              <span className="text-blue-300 font-semibold">
                {selectedDivision === 'all' ? 'সকল বিভাগ' : selectedDivision}
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-amber-300 font-semibold">অধ্যায় ও সাবটপিক</span>
            </div>
            <span className="text-emerald-300 font-extrabold shrink-0">{totalMCQs} MCQ</span>
          </div>
        </div>
      </EditableElement>

      {/* Main Divisions Selector (for Mathematics) */}
      {isMathSubject && (
        <div className="px-4 max-w-4xl mx-auto">
          <EditableElement
            elementKey={`chapters_divisions_${subject.id}`}
            titleBn="বিভাগসমূহ বার"
            type="structure"
            disableDirectClick
          >
            <div className="bg-white dark:bg-[#131C31] p-1.5 rounded-2xl border border-slate-200/85 dark:border-[#27354F] shadow-2xs flex items-center gap-1.5 overflow-x-auto no-scrollbar tabular-nums">
              {[
                { id: 'all', label: `সকল অধ্যায় (${topics.length})`, icon: Layers, active: 'bg-blue-600 text-white shadow-xs' },
                { id: 'পাটি গণিত', label: `পাটি গণিত (${arithmeticTopics.length})`, icon: Calculator, active: 'bg-amber-600 text-white shadow-xs' },
                { id: 'বীজগণিত', label: `বীজগণিত (${algebraTopics.length})`, icon: Sigma, active: 'bg-indigo-600 text-white shadow-xs' },
                { id: 'জ্যামিতি', label: `জ্যামিতি (${geometryTopics.length})`, icon: Compass, active: 'bg-emerald-600 text-white shadow-xs' },
                { id: 'practice', label: 'Practice Part', icon: Zap, active: 'bg-rose-600 text-white shadow-xs' },
              ].map((div) => {
                const Icon = div.icon;
                const isSelected = selectedDivision === div.id;
                return (
                  <button
                    key={div.id}
                    type="button"
                    onClick={() => setSelectedDivision(div.id)}
                    className={`min-h-[38px] px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? div.active
                        : div.id === 'practice'
                        ? 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/45 hover:bg-rose-100 dark:hover:bg-rose-950/75'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1E2B45]'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${div.id === 'practice' ? 'fill-current' : ''}`} />
                    <span>{div.label}</span>
                  </button>
                );
              })}
            </div>
          </EditableElement>
        </div>
      )}

      {/* Search within Subject */}
      {selectedDivision !== 'practice' && (
        <div className="px-4 max-w-4xl mx-auto">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="যেমন: শতকরা, পিথাগোরাস বা ফাংশন খুঁজুন..."
              className="w-full bg-white dark:bg-[#131C31] pl-10 pr-4 py-2.5 rounded-xl border border-slate-200/90 dark:border-[#27354F] text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 shadow-2xs transition-colors"
            />
          </div>
        </div>
      )}

      {/* Topics / Chapters List */}
      {selectedDivision !== 'practice' && (
        <div className="px-4 space-y-3 max-w-4xl mx-auto">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 tabular-nums">
                {selectedDivision === 'all'
                  ? `সকল অধ্যায়সমূহ (${filteredTopics.length})`
                  : `${selectedDivision} অধ্যায়সমূহ (${filteredTopics.length})`}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onViewNotes(subject.id, '')}
              className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>সকল হ্যান্ডনোট</span>
            </button>
          </div>

          {filteredTopics.map((topic, index) => {
            const isExpanded = expandedTopicId === topic.id;
            const subtopics = hierarchyService.getSubtopics(topic.id, true);
            const topicMCQs = subtopics.reduce((acc, st) => acc + (st.questionsCount || 0), 0);

            const divisionToneText =
              topic.division === 'পাটি গণিত'
                ? 'text-amber-600 dark:text-amber-400'
                : topic.division === 'বীজগণিত'
                ? 'text-indigo-600 dark:text-indigo-400'
                : topic.division === 'জ্যামিতি'
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-blue-600 dark:text-blue-400';

            return (
              <EditableElement
                key={topic.id}
                elementKey={topic.id}
                titleBn={topic.nameBn}
                type="structure"
                initialData={{
                  id: topic.id,
                  titleBn: topic.nameBn,
                  titleEn: topic.nameEn,
                  descriptionBn: topic.descriptionBn,
                  icon: (topic as any).icon || 'BookOpen',
                  badgeText: topic.division || topic.branchBn,
                  visibility: !(topic as any)._isHidden,
                }}
              >
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: Math.min(index * 0.025, 0.2) }}
                  className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                    isExpanded
                      ? 'bg-white dark:bg-[#131C31] border-blue-400/70 dark:border-blue-500/60 shadow-md ring-2 ring-blue-500/10'
                      : 'bg-white dark:bg-[#131C31] border-slate-200/85 dark:border-[#27354F] hover:border-slate-300 dark:hover:border-slate-600 shadow-2xs'
                  }`}
                >
                  {/* Topic Header Row */}
                  <div
                    onClick={() => toggleExpand(topic.id)}
                    className="p-4 flex items-center justify-between gap-3 cursor-pointer select-none"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-sm shrink-0 tabular-nums transition-colors ${
                          isExpanded
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'bg-slate-100 dark:bg-[#1D2842] text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {index + 1}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-0.5">
                          <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                            {topic.nameBn}
                          </h4>
                          {topic.division && (
                            <span className={`text-[11px] font-bold ${divisionToneText}`}>
                              · {topic.division}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate tabular-nums">
                          {subtopics.length > 0 ? `${subtopics.length} টি সাবটপিক` : 'অধ্যায় কন্টেন্ট'} ·{' '}
                          {topicMCQs || topic.questionsCount || 0} টি MCQ
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() =>
                            openEditor({
                              id: topic.id,
                              pageKey: `chapters_${subject.id}`,
                              elementKey: topic.id,
                              type: 'structure',
                              titleBn: topic.nameBn,
                              titleEn: topic.nameEn,
                              descriptionBn: topic.descriptionBn,
                              badgeText: topic.division || topic.branchBn,
                              visibility: !(topic as any)._isHidden,
                            })
                          }
                          className="p-1.5 rounded-xl bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800 hover:bg-blue-50 cursor-pointer"
                          title="অধ্যায় এডিট করুন"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <FormatAdminManageButton formatId={topic.id} formatTitle={topic.nameBn} variant="icon" />
                      <span
                        onClick={() => toggleExpand(topic.id)}
                        className="text-xs font-bold text-blue-600 dark:text-blue-400 tabular-nums hidden sm:inline cursor-pointer"
                      >
                        {subtopics.length} সাবটপিক
                      </span>
                      <ChevronDown
                        className={`w-4.5 h-4.5 text-slate-400 dark:text-slate-500 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''
                        }`}
                      />
                    </div>
                  </div>

                  {/* Animated Subtopics Drawer */}
                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 pb-4 pt-3 border-t border-slate-100 dark:border-[#212D46] bg-slate-50/70 dark:bg-[#0D1426]/80 space-y-2.5">
                          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 font-bold px-0.5">
                            <span className="flex items-center gap-1.5">
                              <ListTree className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                              নির্দিষ্ট সাবটপিকসমূহ
                            </span>
                            <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                              ক্লিক করে অনুশীলন করুন
                            </span>
                          </div>

                          <div className="space-y-2">
                            {subtopics.map((sub, sIdx) => {
                              const qCount = questionBankService.getQuestions({
                                subtopicId: sub.id,
                                status: 'published',
                              }).length;

                              return (
                                <div
                                  key={sub.id}
                                  className="p-3 bg-white dark:bg-[#152036] rounded-xl border border-slate-200/90 dark:border-[#27354F] hover:border-blue-400/70 dark:hover:border-blue-500/60 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                                >
                                  <div className="flex items-start gap-2.5 min-w-0">
                                    <span className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                                      {sIdx + 1}
                                    </span>
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <h5 className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                                          {sub.nameBn}
                                        </h5>
                                        {sub.partBn && (
                                          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold">
                                            · {sub.partBn}
                                          </span>
                                        )}
                                      </div>
                                      {sub.descriptionBn && sub.descriptionBn !== sub.nameBn && (
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                                          {sub.descriptionBn}
                                        </p>
                                      )}
                                      <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                                        <span className="text-blue-600 dark:text-blue-400 font-bold">
                                          {qCount || sub.questionsCount || 0} টি প্রশ্ন
                                        </span>
                                        <span>·</span>
                                        <span>{sub.notesCount || 0} নোট</span>
                                        <span>·</span>
                                        <span>{sub.classesCount || 0} ক্লাস</span>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => onViewNotes(subject.id, sub.id)}
                                      className="min-h-[36px] px-2.5 py-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-[#1E2B45] hover:bg-slate-200 dark:hover:bg-[#273859] rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                                      title="নোট ও লেকচার"
                                    >
                                      <FileText className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                                      নোট
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (onSelectSubtopicForPractice) {
                                          onSelectSubtopicForPractice(sub);
                                        }
                                        onNavigate('question_bank');
                                      }}
                                      className="min-h-[36px] px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-950/80 border border-emerald-200/80 dark:border-emerald-800/60 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                                      title="বিগত প্রশ্নব্যাংক দেখুন"
                                    >
                                      <HelpCircle className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                      প্রশ্নব্যাংক
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleSubtopicQuiz(sub)}
                                      className="min-h-[36px] px-3 py-1.5 text-[11px] font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors flex items-center gap-1 cursor-pointer"
                                      title="সাবটপিক কুইজ শুরু করুন"
                                    >
                                      <Play className="w-3 h-3 fill-current" />
                                      কুইজ
                                    </button>
                                  </div>
                                </div>
                              );
                            })}

                            {subtopics.length === 0 && (
                              <div className="p-4 text-center bg-white dark:bg-[#152036] rounded-xl border border-dashed border-slate-200 dark:border-[#27354F] text-xs text-slate-400 dark:text-slate-500">
                                এই অধ্যায়ের সরাসরি বিগত পরীক্ষাভিত্তিক পূর্ণাঙ্গ প্রশ্নব্যাংক ও নোট উপলব্ধ রয়েছে
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => onNavigate('notes')}
                            className="w-full min-h-[40px] flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-blue-50/90 dark:bg-blue-950/45 hover:bg-blue-100 dark:hover:bg-blue-950/75 border border-blue-200/80 dark:border-blue-800/60 text-blue-700 dark:text-blue-300 text-xs font-bold transition-colors mt-2 cursor-pointer"
                          >
                            <BookOpen className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                            <span>এই অধ্যায়ের গুরুত্বপূর্ণ সূত্র ও হ্যান্ডনোট পড়ুন</span>
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              </EditableElement>
            );
          })}

          {filteredTopics.length === 0 && (
            <div className="p-8 text-center bg-white dark:bg-[#131C31] rounded-2xl border border-slate-200 dark:border-[#27354F] my-4 space-y-1.5">
              <Sparkles className="w-8 h-8 text-emerald-500 mx-auto" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                শিগগিরই নতুন অধ্যায় ও প্রশ্ন যুক্ত হচ্ছে!
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                আমাদের অভিজ্ঞ শিক্ষকমণ্ডলী এই বিষয়ের অধ্যায়ভিত্তিক প্রশ্ন ও সূত্র প্রস্তুত করছেন। অন্য কী-ওয়ার্ড দিয়ে খুঁজে দেখুন।
              </p>
            </div>
          )}
        </div>
      )}

      {/* PRACTICE PART SECTION */}
      {(selectedDivision === 'all' || selectedDivision === 'practice') && isMathSubject && (
        <div className="px-4 pt-4 max-w-4xl mx-auto">
          <EditableElement
            elementKey={`chapters_practice_part_${subject.id}`}
            titleBn="Mathematics Practice Part সেকশন"
            type="section"
            disableDirectClick
          >
            <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-950 text-white rounded-3xl p-5 border border-indigo-900/50 shadow-md space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
                    <Trophy className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-black text-white">Mathematics — Practice Part</h3>
                    <p className="text-xs text-indigo-200/90">
                      সকল অধ্যায়ভিত্তিক অনুশীলন, স্পিড টেস্ট ও স্পেশাল পূর্ণাঙ্গ মডেল টেস্ট
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-amber-300 shrink-0">Global Practice</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-2">
                {[
                  {
                    id: 'math_full_model',
                    subtitle: 'ফুল সিলেবাস',
                    title: 'গণিত স্পেশাল ফুল মডেল টেস্ট',
                    description: 'পাটি গণিত, বীজগণিত ও জ্যামিতি মিলিয়ে ২০টি নির্বাচিত স্ট্যান্ডার্ড প্রশ্ন',
                    totalQuestions: 20,
                    durationMinutes: 25,
                    topicFilter: 'all',
                    ctaLabel: 'মডেল টেস্ট শুরু করুন',
                    tone: 'amber' as const,
                  },
                  {
                    id: 'math_arithmetic',
                    subtitle: 'পাটি গণিত',
                    title: 'পাটি গণিত স্পিড প্র্যাকটিস',
                    description: 'শতকরা, লাভ-ক্ষতি, ঐকিক ও সুদকষা সংক্রান্ত শর্টকাট টেস্ট',
                    totalQuestions: 15,
                    durationMinutes: 15,
                    topicFilter: 'পাটি গণিত',
                    ctaLabel: 'অনুশীলন শুরু',
                    tone: 'blue' as const,
                  },
                  {
                    id: 'math_algebra',
                    subtitle: 'বীজগণিত',
                    title: 'বীজগণিত সূত্র ও সমাধান টেস্ট',
                    description: 'মান নির্ণয়, ধারা, লগারিদম, বিন্যাস ও সমাবেশ স্পেশাল',
                    totalQuestions: 15,
                    durationMinutes: 15,
                    topicFilter: 'বীজগণিত',
                    ctaLabel: 'অনুশীলন শুরু',
                    tone: 'blue' as const,
                  },
                  {
                    id: 'math_geometry',
                    subtitle: 'জ্যামিতি',
                    title: 'জ্যামিতি ও ত্রিকোণমিতি টেস্ট',
                    description: 'ত্রিভুজ, বৃত্ত, কোণ, স্থানাঙ্ক জ্যামিতি ও পরিমিতির সমস্যা',
                    totalQuestions: 15,
                    durationMinutes: 15,
                    topicFilter: 'জ্যামিতি',
                    ctaLabel: 'অনুশীলন শুরু',
                    tone: 'emerald' as const,
                  },
                ].map((practiceCard, idx) => (
                  <GlobalExamCard
                    key={practiceCard.id}
                    serial={idx + 1}
                    categorySubtitle="উচ্চতর গণিত • প্র্যাকটিস"
                    title={practiceCard.title}
                    description={practiceCard.description}
                    badges={[{ label: practiceCard.subtitle, tone: practiceCard.tone }]}
                    fullMarks={practiceCard.totalQuestions}
                    durationMinutes={practiceCard.durationMinutes}
                    statsMode="exam"
                    totalQuestions={practiceCard.totalQuestions}
                    onStartExam={() =>
                      handlePracticePartExam(
                        practiceCard.title,
                        practiceCard.topicFilter,
                        practiceCard.totalQuestions
                      )
                    }
                    primaryActionLabel={practiceCard.ctaLabel}
                  />
                ))}
              </div>
            </div>
          </EditableElement>
        </div>
      )}
    </div>
  );
};
