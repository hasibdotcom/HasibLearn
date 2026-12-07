import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  HelpCircle,
  FileText,
  Play,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  ListTree,
  FolderOpen,
  CheckSquare,
  GraduationCap,
  Layers,
  Search,
  Calculator,
  Compass,
  Sigma,
  PieChart,
  Trophy,
  Zap,
  Target,
} from 'lucide-react';
import { Subject, Topic, Subtopic, Chapter, Exam, ScreenType } from '../../types';
import { hierarchyService } from '../../services/hierarchyService';
import { questionBankService } from '../../services/questionBankService';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { cmsService } from '../../services/cmsService';
import { GlobalExamCard } from '../common/GlobalExamCard';
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';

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

  // Launch Practice Part Model Test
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
    itemMapper: (elem) => ({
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

  // Division counts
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
    <div className="flex-1 bg-slate-50 pb-12 space-y-4">
      {/* Subject Header Banner */}
      <div className="bg-gradient-to-r from-blue-800 via-indigo-900 to-slate-900 text-white px-5 pt-[calc(var(--hl-safe-top,env(safe-area-inset-top,0px))+1.25rem)] pb-5 rounded-b-3xl shadow-sm">
        <div className="flex items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-2">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="w-8.5 h-8.5 rounded-xl bg-white/15 hover:bg-white/25 active:scale-90 text-white flex items-center justify-center transition-all cursor-pointer border border-white/20 shrink-0 shadow-2xs"
                aria-label="পেছনে যান"
                title="পূর্ববর্তী স্ক্রিনে ফিরে যান"
              >
                <ArrowLeft className="w-4.5 h-4.5 stroke-[2.3]" />
              </button>
            )}
            <Badge variant="slate" size="sm" className="bg-white/20 text-white border-white/30 font-english">
              {subject.nameEn}
            </Badge>
          </div>
          <span className="text-xs text-blue-200">
            {topics.length} টি অধ্যায় / টপিক • {totalSubtopicsCount} টি সাবটপিক
          </span>
        </div>

        <h2 className="text-2xl font-black mb-1">{subject.nameBn}</h2>
        <p className="text-xs text-blue-100/90 mb-4 line-clamp-2 leading-relaxed">
          {subject.descriptionBn}
        </p>

        {/* Path Breadcrumb representation */}
        <div className="bg-black/25 backdrop-blur-md p-3 rounded-2xl border border-white/10 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-slate-200 flex-wrap">
            <span className="font-bold text-white">{subject.nameBn}</span>
            <span className="text-slate-400">➔</span>
            <span className="text-blue-300">
              {selectedDivision === 'all' ? 'সকল বিভাগ' : selectedDivision}
            </span>
            <span className="text-slate-400">➔</span>
            <span className="text-amber-300">অধ্যায় ও সাবটপিক কন্টেন্ট</span>
          </div>
          <span className="text-emerald-300 font-bold shrink-0">{totalMCQs} MCQ</span>
        </div>
      </div>

      {/* Main Divisions Selector (for Mathematics / General) */}
      {isMathSubject && (
        <div className="px-4">
          <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setSelectedDivision('all')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                selectedDivision === 'all'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>সকল অধ্যায় ({topics.length})</span>
            </button>

            <button
              onClick={() => setSelectedDivision('পাটি গণিত')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                selectedDivision === 'পাটি গণিত'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>পাটি গণিত ({arithmeticTopics.length})</span>
            </button>

            <button
              onClick={() => setSelectedDivision('বীজগণিত')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                selectedDivision === 'বীজগণিত'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Sigma className="w-3.5 h-3.5" />
              <span>বীজগণিত ({algebraTopics.length})</span>
            </button>

            <button
              onClick={() => setSelectedDivision('জ্যামিতি')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                selectedDivision === 'জ্যামিতি'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>জ্যামিতি ({geometryTopics.length})</span>
            </button>

            <button
              onClick={() => setSelectedDivision('practice')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                selectedDivision === 'practice'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-950/80'
              }`}
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>Practice Part (অনুশীলন)</span>
            </button>
          </div>
        </div>
      )}

      {/* Search within Subject */}
      {selectedDivision !== 'practice' && (
        <div className="px-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="অধ্যায় বা সাবটপিক খুঁজুন (যেমন: শতকরা, পিথাগোরাস, ফাংশন)..."
              className="w-full bg-white pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 shadow-xs"
            />
          </div>
        </div>
      )}

      {/* Topics / Chapters List */}
      {selectedDivision !== 'practice' && (
        <div className="px-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-800">
                {selectedDivision === 'all'
                  ? `সকল অধ্যায়সমূহ (${filteredTopics.length})`
                  : `${selectedDivision} অধ্যায়সমূহ (${filteredTopics.length})`}
              </h3>
            </div>
            <button
              onClick={() => onViewNotes(subject.id, '')}
              className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>সকল হ্যান্ডনোট</span>
            </button>
          </div>

          {filteredTopics.map((topic, index) => {
            const isExpanded = expandedTopicId === topic.id;
            const subtopics = hierarchyService.getSubtopics(topic.id, true);
            const topicMCQs = subtopics.reduce((acc, st) => acc + (st.questionsCount || 0), 0);

            const divisionBadgeColor =
              topic.division === 'পাটি গণিত'
                ? 'bg-amber-50 dark:bg-amber-950/55 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/60'
                : topic.division === 'বীজগণিত'
                ? 'bg-indigo-50 dark:bg-indigo-950/55 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/60'
                : topic.division === 'জ্যামিতি'
                ? 'bg-emerald-50 dark:bg-emerald-950/55 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
                : 'bg-blue-50 dark:bg-blue-950/55 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800/60';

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
                <div
                  className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                    isExpanded
                      ? 'bg-white border-blue-300 shadow-md ring-2 ring-blue-500/10'
                      : 'bg-white border-slate-200/90 hover:border-slate-300 shadow-xs'
                  }`}
                >
                {/* Topic Header Row */}
                <div
                  onClick={() => toggleExpand(topic.id)}
                  className="p-4 flex items-center justify-between gap-3 cursor-pointer select-none"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${
                        isExpanded ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700'
                      }`}
                    >
                      {index + 1}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-0.5">
                        <h4 className="text-sm font-bold text-slate-900 truncate">{topic.nameBn}</h4>
                        {topic.division && (
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${divisionBadgeColor}`}
                          >
                            {topic.division}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 font-medium truncate">
                        {subtopics.length > 0 ? `${subtopics.length} টি সাবটপিক` : 'অধ্যায় কন্টেন্ট'} •{' '}
                        {topicMCQs || topic.questionsCount || 0} টি MCQ
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <FormatAdminManageButton formatId={topic.id} formatTitle={topic.nameBn} variant="icon" />
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                      {subtopics.length} সাবটপিক
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </div>

                {/* Subtopics List (Hierarchy Child Node) */}
                {isExpanded && (
                  <div className="px-4 pb-4 pt-2 border-t border-slate-100 bg-slate-50/70 dark:bg-slate-900/60 space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-600 font-bold px-1">
                      <span className="flex items-center gap-1.5">
                        <ListTree className="w-3.5 h-3.5 text-indigo-600" />
                        নির্দিষ্ট সাবটপিকসমূহ (Subtopics):
                      </span>
                      <span className="text-[11px] text-slate-400">ক্লিক করে কন্টেন্ট পড়ুন</span>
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
                            className="p-3 bg-white rounded-xl border border-slate-200 hover:border-blue-400 hover:shadow-xs transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                          >
                            <div className="flex items-start gap-2.5">
                              <span className="w-5 h-5 rounded-md bg-indigo-50 text-indigo-700 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                                {sIdx + 1}
                              </span>
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h5 className="text-xs font-bold text-slate-900">{sub.nameBn}</h5>
                                  {sub.partBn && (
                                    <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-medium">
                                      {sub.partBn}
                                    </span>
                                  )}
                                </div>
                                {sub.descriptionBn && sub.descriptionBn !== sub.nameBn && (
                                  <p className="text-[11px] text-slate-500 line-clamp-1">
                                    {sub.descriptionBn}
                                  </p>
                                )}
                                <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400">
                                  <span className="text-blue-600 font-semibold">
                                    {qCount || sub.questionsCount || 0} টি প্রশ্ন
                                  </span>
                                  <span>•</span>
                                  <span>{sub.notesCount || 0} টি নোট</span>
                                  <span>•</span>
                                  <span>{sub.classesCount || 0} টি ক্লাস</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                              <button
                                onClick={() => onViewNotes(subject.id, sub.id)}
                                className="px-2.5 py-1 text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1"
                                title="নোট ও লেকচার"
                              >
                                <FileText className="w-3 h-3 text-slate-500" />
                                নোট
                              </button>

                              <button
                                onClick={() => {
                                  if (onSelectSubtopicForPractice) {
                                    onSelectSubtopicForPractice(sub);
                                  }
                                  onNavigate('question_bank');
                                }}
                                className="px-2.5 py-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors flex items-center gap-1"
                                title="বিগত প্রশ্নব্যাংক দেখুন"
                              >
                                <HelpCircle className="w-3 h-3 text-emerald-600" />
                                প্রশ্নব্যাংক
                              </button>

                              <button
                                onClick={() => handleSubtopicQuiz(sub)}
                                className="px-3 py-1 text-[11px] font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors flex items-center gap-1"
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
                        <div className="p-4 text-center bg-white rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
                          এই অধ্যায়ের সরাসরি বিগত পরীক্ষাভিত্তিক পূর্ণাঙ্গ প্রশ্নব্যাংক ও নোট উপলব্ধ রয়েছে
                        </div>
                      )}
                    </div>

                    {/* Chapter Notes & Resource button */}
                    <button
                      onClick={() => onNavigate('notes')}
                      className="w-full flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-blue-50/90 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs font-bold transition-colors mt-2"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                      <span>এই অধ্যায়ের গুরুত্বপূর্ণ সূত্র ও হ্যান্ডনোট পড়ুন</span>
                    </button>
                  </div>
                )}
              </div>
            </EditableElement>
          );
        })}

          {filteredTopics.length === 0 && (
            <div className="p-8 text-center bg-white rounded-2xl border border-emerald-100 my-4 space-y-1.5">
              <Sparkles className="w-8 h-8 text-emerald-500 mx-auto" />
              <p className="text-sm font-bold text-slate-700">শিগগিরই নতুন অধ্যায় ও প্রশ্ন যুক্ত হচ্ছে!</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                আমাদের অভিজ্ঞ শিক্ষকমণ্ডলী এই বিষয়ের অধ্যায়ভিত্তিক প্রশ্ন ও সূত্র প্রস্তুত করছেন। হতাশ হবেন না, খুব শিগগিরই এখানে পেয়ে যাবেন—অথবা অন্য কী-ওয়ার্ড দিয়ে খুঁজে দেখুন।
              </p>
            </div>
          )}
        </div>
      )}

      {/* PRACTICE PART SECTION (Global Single-Source Practice Hub for Mathematics) */}
      {(selectedDivision === 'all' || selectedDivision === 'practice') && isMathSubject && (
        <div className="px-4 pt-4">
          <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-950 text-white rounded-3xl p-5 border border-indigo-900/50 shadow-md space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center">
                  <Trophy className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Mathematics — Practice Part</h3>
                  <p className="text-xs text-indigo-200">
                    সকল অধ্যায়ভিত্তিক অনুশীলন, স্পিড টেস্ট ও স্পেশাল পূর্ণাঙ্গ মডেল টেস্ট
                  </p>
                </div>
              </div>
              <Badge variant="amber" size="sm">
                Global Practice
              </Badge>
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
        </div>
      )}
    </div>
  );
};
