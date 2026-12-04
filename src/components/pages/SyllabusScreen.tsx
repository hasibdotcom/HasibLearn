import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  Search,
  ChevronRight,
  ChevronDown,
  ArrowLeft,
  CheckCircle2,
  Play,
  FileText,
  HelpCircle,
  Sparkles,
  Award,
  Video,
  GraduationCap,
  Trophy,
  Briefcase,
  Layers,
  ArrowRight,
  Calculator,
  Compass,
  CheckSquare,
  Sliders,
  RotateCcw,
  RefreshCw,
  AlertCircle,
  Clock,
  Check,
  Circle,
} from 'lucide-react';
import {
  EducationLevel,
  SyllabusProgram,
  SyllabusGroup,
  Subject,
  Chapter,
  Topic,
  Subtopic,
  ScreenType,
  SyllabusSearchResult,
} from '../../types';
import { syllabusService } from '../../services/syllabusService';
import { subjectsData } from '../../data/mockData';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';
import { AutoPositionPopover } from '../common/AutoPositionPopover';

interface SyllabusScreenProps {
  onNavigate: (screen: ScreenType) => void;
  onSelectSubject?: (subject: Subject) => void;
  onStartExam?: (exam: any) => void;
  initialLevelId?: string;
}

export const SyllabusScreen: React.FC<SyllabusScreenProps> = ({
  onNavigate,
  onSelectSubject,
  onStartExam,
  initialLevelId,
}) => {
  const { isEditModeActive } = useEditablePage({
    pageKey: 'syllabus',
    pageTitleBn: 'পূর্ণাঙ্গ সিলেবাস',
    pageType: 'syllabus',
  });

  // State for 7 Hierarchy Levels
  const [educationLevels, setEducationLevels] = useState<EducationLevel[]>([]);
  const [selectedLevel, setSelectedLevel] = useState<EducationLevel | null>(null);

  const [programs, setPrograms] = useState<SyllabusProgram[]>([]);
  const [selectedProgram, setSelectedProgram] = useState<SyllabusProgram | null>(null);

  const [groups, setGroups] = useState<SyllabusGroup[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<SyllabusGroup | null>(null);

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);

  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null);

  const [topics, setTopics] = useState<Topic[]>([]);
  const [expandedTopicId, setExpandedTopicId] = useState<string | null>(null);
  const [topicSubtopics, setTopicSubtopics] = useState<Record<string, Subtopic[]>>({});

  // UI state
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<SyllabusSearchResult[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const searchAnchorRef = useRef<HTMLDivElement>(null);
  const [completedTopicIds, setCompletedTopicIds] = useState<Set<string>>(new Set());

  // 1. Initial Load: Education Levels
  const loadEducationLevels = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const levels = await syllabusService.getEducationLevels();
      setEducationLevels(levels);
      if (levels.length > 0) {
        const matchedInitial = initialLevelId
          ? levels.find((l) => l.id === initialLevelId)
          : undefined;
        const ssc = matchedInitial || levels.find((l) => l.id === 'level_ssc') || levels[0];
        setSelectedLevel(ssc);
      }
    } catch (err) {
      console.error('Failed to load education levels:', err);
      setErrorMessage('সিলেবাস লোড করতে সমস্যা হয়েছে। দয়া করে আবার চেষ্টা করুন।');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadEducationLevels();
  }, []);

  useEffect(() => {
    if (!initialLevelId || educationLevels.length === 0) return;
    const matched = educationLevels.find((l) => l.id === initialLevelId);
    if (matched) {
      setSelectedLevel(matched);
      setSelectedProgram(null);
      setSelectedGroup(null);
      setSelectedSubject(null);
      setSelectedChapter(null);
    }
  }, [initialLevelId, educationLevels]);

  // 2. Load Programs when Education Level changes
  useEffect(() => {
    if (!selectedLevel) return;
    const fetchPrograms = async () => {
      setIsLoading(true);
      try {
        const progs = await syllabusService.getPrograms(selectedLevel.id);
        setPrograms(progs);
        // Reset lower hierarchy
        setSelectedProgram(null);
        setSelectedGroup(null);
        setSelectedSubject(null);
        setSelectedChapter(null);
      } catch (err) {
        console.error('Failed to load programs:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchPrograms();
  }, [selectedLevel]);

  // 3. Load Groups & Subjects when Program changes
  useEffect(() => {
    if (!selectedProgram) return;
    const fetchGroupsAndSubjects = async () => {
      setIsLoading(true);
      try {
        const [grps, subjs] = await Promise.all([
          syllabusService.getGroups(selectedProgram.id),
          syllabusService.getSubjects(selectedProgram.id),
        ]);
        setGroups(grps);
        setSelectedGroup(grps.length > 0 ? grps[0] : null);
        setSubjects(subjs);
        setSelectedSubject(null);
        setSelectedChapter(null);
      } catch (err) {
        console.error('Failed to load groups/subjects:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchGroupsAndSubjects();
  }, [selectedProgram]);

  // 4. Filter Subjects when Group changes
  useEffect(() => {
    if (!selectedProgram) return;
    const filterSubjs = async () => {
      const subjs = await syllabusService.getSubjects(selectedProgram.id, selectedGroup?.id);
      setSubjects(subjs);
    };
    filterSubjs();
  }, [selectedGroup, selectedProgram]);

  // 5. Load Chapters when Subject changes
  useEffect(() => {
    if (!selectedSubject) return;
    const fetchChapters = async () => {
      setIsLoading(true);
      try {
        const chs = await syllabusService.getChapters(selectedSubject.id);
        setChapters(chs);
        setSelectedChapter(null);
      } catch (err) {
        console.error('Failed to load chapters:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchChapters();
  }, [selectedSubject]);

  // 6. Load Topics when Chapter changes
  useEffect(() => {
    if (!selectedChapter) return;
    const fetchTopics = async () => {
      setIsLoading(true);
      try {
        const tops = await syllabusService.getTopics(selectedChapter.id);
        setTopics(tops);
      } catch (err) {
        console.error('Failed to load topics:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchTopics();
  }, [selectedChapter]);

  // 7. Load Subtopics on demand when topic is expanded
  const toggleTopicExpand = async (topicId: string) => {
    if (expandedTopicId === topicId) {
      setExpandedTopicId(null);
      return;
    }
    setExpandedTopicId(topicId);
    if (!topicSubtopics[topicId]) {
      try {
        const subs = await syllabusService.getSubtopics(topicId);
        setTopicSubtopics((prev) => ({ ...prev, [topicId]: subs }));
      } catch (err) {
        console.error('Failed to load subtopics:', err);
      }
    }
  };

  // Search handling
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const runSearch = async () => {
      const res = await syllabusService.searchDeep(searchQuery);
      setSearchResults(res);
    };
    const timer = setTimeout(runSearch, 200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Toggle Topic Completed status
  const handleToggleTopicComplete = (topicId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCompletedTopicIds((prev) => {
      const next = new Set(prev);
      if (next.has(topicId)) {
        next.delete(topicId);
      } else {
        next.add(topicId);
      }
      return next;
    });
  };

  // Action Triggers
  const handleLearnAction = (topic: Topic) => {
    onNavigate('notes');
  };

  const handleVideoAction = (topic: Topic) => {
    onNavigate('courses');
  };

  const handleQuizAction = (topic: Topic) => {
    onNavigate('custom_exam_creator');
  };

  const handlePracticeAction = (topic: Topic) => {
    onNavigate('question_bank');
  };

  const handleChapterTestAction = (chapter: Chapter) => {
    const matchingSubject = subjectsData.find(
      (s) => s.id === 'math' || s.nameBn.includes('গণিত') || s.id === selectedSubject?.id
    );
    if (matchingSubject && onSelectSubject) {
      onSelectSubject(matchingSubject);
    } else {
      onNavigate('exam_hub');
    }
  };

  // Handle Search Result Click
  const handleSelectSearchResult = async (res: SyllabusSearchResult) => {
    setSearchQuery('');
    setSearchResults([]);
    setIsSearchOpen(false);

    if (res.levelId) {
      const lvl = educationLevels.find((l) => l.id === res.levelId);
      if (lvl) setSelectedLevel(lvl);
    }

    if (res.programId) {
      const progs = await syllabusService.getPrograms(res.levelId);
      const prog = progs.find((p) => p.id === res.programId);
      if (prog) setSelectedProgram(prog);
    }

    if (res.subjectId) {
      const subjs = await syllabusService.getSubjects(res.programId);
      const subj = subjs.find((s) => s.id === res.subjectId);
      if (subj) setSelectedSubject(subj);
    }

    if (res.chapterId && res.subjectId) {
      const chs = await syllabusService.getChapters(res.subjectId);
      const ch = chs.find((c) => c.id === res.chapterId);
      if (ch) setSelectedChapter(ch);
    }
  };

  // Render Breadcrumb Navigation
  const renderBreadcrumb = () => {
    return (
      <div className="flex items-center gap-1.5 text-xs text-slate-500 overflow-x-auto no-scrollbar py-1">
        <button
          onClick={() => {
            setSelectedProgram(null);
            setSelectedGroup(null);
            setSelectedSubject(null);
            setSelectedChapter(null);
          }}
          className="hover:text-blue-600 font-bold whitespace-nowrap"
        >
          {selectedLevel?.nameBn || 'সিলেবাস'}
        </button>

        {selectedProgram && (
          <>
            <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            <button
              onClick={() => {
                setSelectedSubject(null);
                setSelectedChapter(null);
              }}
              className={`font-bold whitespace-nowrap ${
                !selectedSubject ? 'text-blue-600' : 'hover:text-blue-600'
              }`}
            >
              {selectedProgram.nameBn}
            </button>
          </>
        )}

        {selectedGroup && selectedProgram && (
          <>
            <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            <span className="font-semibold text-slate-600 whitespace-nowrap">
              {selectedGroup.nameBn}
            </span>
          </>
        )}

        {selectedSubject && (
          <>
            <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            <button
              onClick={() => setSelectedChapter(null)}
              className={`font-bold whitespace-nowrap ${
                !selectedChapter ? 'text-blue-600' : 'hover:text-blue-600'
              }`}
            >
              {selectedSubject.nameBn}
            </button>
          </>
        )}

        {selectedChapter && (
          <>
            <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            <span className="font-bold text-slate-800 whitespace-nowrap truncate max-w-[150px]">
              {selectedChapter.nameBn || selectedChapter.titleBn}
            </span>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="flex-1 bg-slate-50 pb-10 space-y-4">
      {/* 1. Header Banner & Search */}
      <div className="bg-white border-b border-slate-200/80 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60">
                📚 পাঠ্যক্রম নির্দেশিকা ও সিলেবাস আর্কিটেকচার
              </span>
            </div>
            <h1 className="text-xl font-black text-slate-900 tracking-tight">সকল পাঠ্যবিষয় ও সিলেবাস</h1>
            <p className="text-xs text-slate-500 font-medium">
              ৭-স্তরের পূর্ণাঙ্গ পাঠ্যক্রম: এডুকেশন লেভেল → ক্লাস/পরীক্ষা → গ্রুপ → বিষয় → অধ্যায় → টপিক → সাবটপিক
            </p>
          </div>

          <button
            onClick={loadEducationLevels}
            disabled={isLoading}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/60 text-slate-600 hover:text-blue-600 dark:hover:text-blue-300 transition-all text-xs font-bold flex items-center gap-1 shrink-0"
            title="রিফ্রেশ করুন"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-blue-600' : ''}`} />
          </button>
        </div>

        {/* Real-time search bar */}
        <div ref={searchAnchorRef} className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => {
              if (searchQuery.trim().length > 0) setIsSearchOpen(true);
            }}
            onChange={(e) => {
              const next = e.target.value;
              setSearchQuery(next);
              setIsSearchOpen(next.trim().length > 0);
            }}
            placeholder="বিষয়, অধ্যায়, টপিক বা সাবটপিক খুঁজুন..."
            className="w-full pl-10 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 transition-all shadow-xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setIsSearchOpen(false);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold w-4 h-4 rounded-full bg-slate-200/80 flex items-center justify-center"
            >
              ✕
            </button>
          )}

          {/* Auto-positioned search dropdown results */}
          <AutoPositionPopover
            isOpen={isSearchOpen && searchQuery.trim().length > 0}
            onClose={() => setIsSearchOpen(false)}
            anchorRef={searchAnchorRef}
            preferredPlacement="bottom"
            align="match-anchor"
            matchAnchorWidth
            maxHeight={320}
            className="bg-white border border-slate-200 rounded-2xl shadow-xl"
            ariaLabel="সিলেবাস অনুসন্ধানের ফলাফল"
          >
            <div className="p-2 overflow-y-auto overscroll-contain space-y-1">
              {searchResults.length > 0 ? (
                searchResults.map((res, idx) => (
                  <div
                    key={idx}
                    onClick={() => handleSelectSearchResult(res)}
                    className="p-2.5 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-950/40 border border-transparent hover:border-blue-100 dark:hover:border-blue-800/60 transition-all cursor-pointer flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 border border-slate-200 shrink-0">
                        {res.type === 'level' ? 'লেভেল' : res.type === 'program' ? 'ক্লাস/পরীক্ষা' : res.type === 'subject' ? 'বিষয়' : res.type === 'chapter' ? 'অধ্যায়' : 'টপিক'}
                      </span>
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-slate-900 truncate">{res.titleBn}</h4>
                        {res.hierarchyPathBn && res.hierarchyPathBn.length > 0 && (
                          <p className="text-[10px] text-blue-600 dark:text-blue-400 font-medium truncate">
                            {res.hierarchyPathBn.join(' › ')}
                          </p>
                        )}
                        <p className="text-[10px] text-slate-500 truncate">{res.subtitleBn}</p>
                      </div>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </div>
                ))
              ) : (
                <div className="py-4 text-center text-xs text-slate-500">
                  কোনো ফলাফল পাওয়া যায়নি
                </div>
              )}
            </div>
          </AutoPositionPopover>
        </div>

        {/* 1. Education Level Selector Tabs */}
        {!selectedProgram && !selectedSubject && !selectedChapter && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-extrabold text-slate-500">
              <span>এডুকেশন লেভেল নির্বাচন করুন:</span>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {educationLevels.map((lvl) => {
                const isActive = selectedLevel?.id === lvl.id;
                return (
                  <div key={lvl.id} className="inline-flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => setSelectedLevel(lvl)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-2 ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 hover:bg-slate-200/80 dark:hover:bg-slate-700'
                      }`}
                    >
                      {lvl.type === 'academic' ? <GraduationCap className="w-3.5 h-3.5" /> : lvl.type === 'admission' ? <Trophy className="w-3.5 h-3.5" /> : <Briefcase className="w-3.5 h-3.5" />}
                      <span>{lvl.nameBn}</span>
                      {lvl.badgeBn && (
                        <span className={`text-[10px] px-1.5 py-0.2 rounded-md ${isActive ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600'}`}>
                          {lvl.badgeBn}
                        </span>
                      )}
                    </button>
                    {isActive && (
                      <FormatAdminManageButton formatKeyOrId={lvl.id} formatTitle={lvl.nameBn} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Breadcrumb Navigation when inside hierarchy */}
        {(selectedProgram || selectedSubject || selectedChapter) && renderBreadcrumb()}
      </div>

      {/* Error state */}
      {errorMessage && (
        <div className="mx-4 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
            <p className="text-xs font-semibold">{errorMessage}</p>
          </div>
          <button
            onClick={loadEducationLevels}
            className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold shrink-0 hover:bg-rose-700 transition-all"
          >
            আবার চেষ্টা করুন
          </button>
        </div>
      )}

      {/* Main Content Area with Dynamic Views */}
      <div className="px-4 space-y-4">
        {/* Skeleton loading */}
        {isLoading && (
          <div className="space-y-3 animate-pulse">
            <div className="h-16 bg-slate-200/70 rounded-2xl" />
            <div className="h-20 bg-slate-200/70 rounded-2xl" />
            <div className="h-20 bg-slate-200/70 rounded-2xl" />
          </div>
        )}

        {!isLoading && (
          <>
            {/* ================= VIEW 4: CHAPTER TOPICS & 8-STEP LEARNING JOURNEY ================= */}
            {selectedChapter && selectedSubject ? (
              <div className="space-y-4">
                <button
                  onClick={() => setSelectedChapter(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  অধ্যায় তালিকায় ফিরে যান
                </button>

                {/* Chapter Header */}
                <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-blue-100 text-blue-700">
                        অধ্যায় {selectedChapter.chapterNumber || selectedChapter.order || 1}
                      </span>
                      <h2 className="text-base font-black text-slate-900">{selectedChapter.nameBn || selectedChapter.titleBn}</h2>
                      <p className="text-xs text-slate-500 font-medium">
                        {selectedSubject.nameBn} • {topics.length || selectedChapter.topicsCount || 0} টি বিষয়ভিত্তিক টপিক
                      </p>
                    </div>
                    <button
                      onClick={() => handleChapterTestAction(selectedChapter)}
                      className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-xs hover:bg-blue-700 active:scale-95 transition-all shrink-0 flex items-center gap-1"
                    >
                      <CheckSquare className="w-3.5 h-3.5" />
                      অধ্যায় টেস্ট
                    </button>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1 pt-1 border-t border-slate-100">
                    <div className="flex justify-between text-[11px] font-bold text-slate-600">
                      <span>অধ্যায় প্রস্তুতি অগ্রগতি</span>
                      <span className="text-blue-600">{selectedChapter.progressPercentage || 0}% সম্পন্ন</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full transition-all duration-500"
                        style={{ width: `${selectedChapter.progressPercentage || 0}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* 8-Step Complete Learning Journey Visualizer */}
                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-blue-50/70 via-indigo-50/70 to-emerald-50/70 border border-blue-100 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-black text-slate-800">
                    <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                    পূর্ণাঙ্গ ৮-ধাপ শিখন পথ (Complete Learning Journey)
                  </div>
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1 text-[10px] font-bold text-slate-700">
                    <span className="px-2 py-1 bg-white rounded-lg border border-slate-200 shrink-0">📖 বই/নোট</span>
                    <span>➔</span>
                    <span className="px-2 py-1 bg-white rounded-lg border border-slate-200 shrink-0">🎥 ভিডিও ক্লাস</span>
                    <span>➔</span>
                    <span className="px-2 py-1 bg-white rounded-lg border border-slate-200 shrink-0">🤖 AI শিক্ষক</span>
                    <span>➔</span>
                    <span className="px-2 py-1 bg-white rounded-lg border border-slate-200 shrink-0">📝 অনুশীলন</span>
                    <span>➔</span>
                    <span className="px-2 py-1 bg-white rounded-lg border border-slate-200 shrink-0">🧪 টেস্ট</span>
                    <span>➔</span>
                    <span className="px-2 py-1 bg-white rounded-lg border border-slate-200 shrink-0">📊 ফলাফল</span>
                    <span>➔</span>
                    <span className="px-2 py-1 bg-white rounded-lg border border-slate-200 shrink-0">🔄 রিভিশন</span>
                    <span>➔</span>
                    <span className="px-2 py-1 bg-blue-600 text-white rounded-lg shrink-0">🏆 মাস্টারি</span>
                  </div>
                </div>

                {/* Topic List with Action Buttons and Subtopics Breakdown */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                    টপিক ও শিখন কার্যক্রমসমূহ ({topics.length} টি)
                  </h3>

                  {topics.length > 0 ? (
                    topics.map((topic, idx) => {
                      const isCompleted = completedTopicIds.has(topic.id);
                      const isExpanded = expandedTopicId === topic.id;
                      const subtopicsList = topicSubtopics[topic.id] || [];

                      return (
                        <div
                          key={topic.id}
                          className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-3 hover:border-blue-300 transition-all"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <button
                                onClick={(e) => handleToggleTopicComplete(topic.id, e)}
                                className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                                  isCompleted
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                                }`}
                                title={isCompleted ? 'সম্পন্ন হিসেবে চিহ্নিত' : 'সম্পন্ন করুন'}
                              >
                                {isCompleted ? <Check className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                              </button>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-bold text-slate-400">#{idx + 1}</span>
                                  <h4 className="text-xs font-bold text-slate-900 truncate">
                                    {topic.nameBn || topic.titleBn}
                                  </h4>
                                </div>
                                {topic.descriptionBn && (
                                  <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                                    {topic.descriptionBn}
                                  </p>
                                )}
                                <div className="flex items-center gap-3 mt-1 text-[10px] font-semibold text-slate-400">
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-3 h-3" /> {topic.estimatedMinutes || 25} মিনিট
                                  </span>
                                  {topic.accuracy && (
                                    <span className="text-emerald-600 font-bold">
                                      সঠিকতা: {topic.accuracy}%
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Subtopics Expand Button */}
                            <button
                              onClick={() => toggleTopicExpand(topic.id)}
                              className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-bold shrink-0 flex items-center gap-1"
                            >
                              সাবটপিক
                              {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                            </button>
                          </div>

                          {/* Action Buttons Row */}
                          <div className="grid grid-cols-5 gap-1.5 pt-2 border-t border-slate-100">
                            <button
                              onClick={() => handleLearnAction(topic)}
                              className="py-1.5 px-1 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-[10px] font-extrabold flex flex-col items-center gap-1 transition-all"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>📖 পড়া/নোট</span>
                            </button>

                            <button
                              onClick={() => handleVideoAction(topic)}
                              className="py-1.5 px-1 rounded-xl bg-purple-50 text-purple-700 hover:bg-purple-100 text-[10px] font-extrabold flex flex-col items-center gap-1 transition-all"
                            >
                              <Video className="w-3.5 h-3.5" />
                              <span>🎥 ক্লাস</span>
                            </button>

                            <button
                              onClick={() => handleQuizAction(topic)}
                              className="py-1.5 px-1 rounded-xl bg-amber-50 text-amber-700 hover:bg-amber-100 text-[10px] font-extrabold flex flex-col items-center gap-1 transition-all"
                            >
                              <Sliders className="w-3.5 h-3.5" />
                              <span>🎯 কুইজ</span>
                            </button>

                            <button
                              onClick={() => handlePracticeAction(topic)}
                              className="py-1.5 px-1 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[10px] font-extrabold flex flex-col items-center gap-1 transition-all"
                            >
                              <CheckSquare className="w-3.5 h-3.5" />
                              <span>📝 অনুশীলন</span>
                            </button>

                            <button
                              onClick={() => handleChapterTestAction(selectedChapter)}
                              className="py-1.5 px-1 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 text-[10px] font-extrabold flex flex-col items-center gap-1 transition-all"
                            >
                              <Trophy className="w-3.5 h-3.5" />
                              <span>🏆 টেস্ট</span>
                            </button>
                          </div>

                          {/* Expandable Subtopics List (Level 7) */}
                          {isExpanded && (
                            <div className="pt-2 border-t border-slate-100 space-y-1.5 bg-slate-50/70 p-2.5 rounded-xl">
                              <h5 className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1">
                                <Layers className="w-3 h-3 text-blue-600" />
                                বিস্তারিত সাবটপিক ব্রেকডাউন:
                              </h5>
                              {subtopicsList.length > 0 ? (
                                subtopicsList.map((sub, sIdx) => (
                                  <div
                                    key={sub.id}
                                    className="p-2 rounded-lg bg-white border border-slate-200/80 flex items-center justify-between text-xs"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span className="w-4 h-4 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold flex items-center justify-center shrink-0">
                                        {sIdx + 1}
                                      </span>
                                      <span className="font-semibold text-slate-800 truncate">
                                        {sub.nameBn}
                                      </span>
                                    </div>
                                    <span className="text-[10px] text-slate-400 font-medium shrink-0">
                                      {sub.questionsCount ? `${sub.questionsCount} টি প্রশ্ন` : 'সিলেবাস অন্তর্ভুক্ত'}
                                    </span>
                                  </div>
                                ))
                              ) : (
                                <p className="text-[10px] text-slate-500 italic py-1">
                                  এই টপিকের জন্য বিস্তারিত সাবটপিক নোট সংযুক্ত রয়েছে।
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-6 rounded-2xl bg-white border border-slate-200 text-center text-xs text-slate-500 space-y-1">
                      <p className="font-bold text-slate-700">কোনো টপিক পাওয়া যায়নি</p>
                      <p>এই অধ্যায়ের টপিকসমূহ শীঘ্রই ডাটাবেজে যুক্ত করা হবে।</p>
                    </div>
                  )}
                </div>
              </div>
            ) : selectedSubject ? (
              /* ================= VIEW 3: CHAPTERS LIST FOR SELECTED SUBJECT ================= */
              <div className="space-y-4">
                <button
                  onClick={() => setSelectedSubject(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  বিষয় তালিকায় ফিরে যান
                </button>

                {/* Subject Banner */}
                <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-2xl ${selectedSubject.color || 'bg-blue-600'} text-white flex items-center justify-center font-bold text-lg shadow-xs shrink-0`}>
                        <BookOpen className="w-6 h-6" />
                      </div>
                      <div>
                        <h2 className="text-base font-black text-slate-900">{selectedSubject.nameBn}</h2>
                        <p className="text-xs text-slate-500 font-medium">{selectedSubject.descriptionBn}</p>
                      </div>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1 pt-1 border-t border-slate-100">
                    <div className="flex justify-between text-[11px] font-bold text-slate-600">
                      <span>
                        {selectedSubject.completedChaptersCount || 0} / {chapters.length || selectedSubject.chapterCount || 0} অধ্যায় সম্পন্ন
                      </span>
                      <span className="text-blue-600">{selectedSubject.progressPercentage || 0}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full transition-all duration-500"
                        style={{ width: `${selectedSubject.progressPercentage || 0}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Chapters List */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                      অধ্যায়সমূহ ({chapters.length} টি)
                    </h3>
                  </div>

                  {chapters.length > 0 ? (
                    chapters.map((ch) => (
                      <div
                        key={ch.id}
                        onClick={() => setSelectedChapter(ch)}
                        className="p-3.5 rounded-2xl bg-white border border-slate-200/90 hover:border-blue-300 hover:shadow-md transition-all cursor-pointer group flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                            ch.isCompleted ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {(ch.chapterNumber || ch.order || 1).toString().padStart(2, '0')}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <h4 className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                                {ch.nameBn || ch.titleBn}
                              </h4>
                              {ch.isCompleted && (
                                <span className="px-1.5 py-0.2 text-[9px] font-extrabold bg-emerald-100 text-emerald-700 rounded-md shrink-0">
                                  সম্পন্ন
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {ch.topicsCount || 0} টি টপিক • {ch.progressPercentage || 0}% অগ্রগতি
                            </p>
                          </div>
                        </div>

                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                      </div>
                    ))
                  ) : (
                    <div className="p-6 rounded-2xl bg-white border border-slate-200 text-center text-xs text-slate-500 space-y-2">
                      <p className="font-bold text-slate-700">এই বিষয়ের অধ্যায় লোড হচ্ছে</p>
                      <p>দয়া করে অপেক্ষা করুন অথবা সাধারণ বিষয় তালিকায় যান।</p>
                    </div>
                  )}
                </div>
              </div>
            ) : selectedProgram ? (
              /* ================= VIEW 2: GROUPS & SUBJECTS FOR SELECTED PROGRAM ================= */
              <div className="space-y-4">
                <button
                  onClick={() => setSelectedProgram(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  সকল শ্রেণি/পরীক্ষায় ফিরে যান
                </button>

                {/* Program Banner */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs space-y-1">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/20">
                    {selectedProgram.tagBn || 'পাঠ্যক্রম'}
                  </span>
                  <h2 className="text-lg font-black">{selectedProgram.nameBn}</h2>
                  <p className="text-xs text-blue-100">{selectedProgram.descriptionBn}</p>
                </div>

                {/* Group Selector Chips (e.g. Science, Humanities, Business, Stages) */}
                {groups.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-slate-600">বিভাগ / পর্যায় নির্বাচন করুন:</span>
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                      {groups.map((grp) => {
                        const isGrpActive = selectedGroup?.id === grp.id;
                        return (
                          <button
                            key={grp.id}
                            onClick={() => setSelectedGroup(grp)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                              isGrpActive
                                ? 'bg-indigo-600 text-white shadow-sm'
                                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {grp.nameBn}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Subjects Grid */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                    পাঠ্যবিষয়সমূহ ({subjects.length} টি)
                  </h3>

                  {subjects.length > 0 ? (
                    subjects.map((sub) => (
                      <div
                        key={sub.id}
                        onClick={() => setSelectedSubject(sub)}
                        className="p-4 rounded-2xl bg-white border border-slate-200/90 hover:border-blue-300 hover:shadow-md transition-all cursor-pointer group space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-xl ${sub.color || 'bg-blue-600'} text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0 group-hover:scale-105 transition-transform`}>
                              <BookOpen className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                                  {sub.nameBn}
                                </h4>
                                {sub.code && (
                                  <span className="px-1.5 py-0.5 text-[9px] font-bold bg-slate-100 text-slate-600 rounded-md">
                                    {sub.code}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 mt-0.5">{sub.descriptionBn}</p>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all shrink-0 mt-2" />
                        </div>

                        {/* Progress */}
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] font-bold text-slate-500">
                            <span>{sub.chapterCount || sub.chaptersCount || 0} টি অধ্যায় • {sub.questionsCount || 0} টি প্রশ্ন</span>
                            <span className="text-blue-600">{sub.progressPercentage || 0}% সম্পন্ন</span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-600 rounded-full"
                              style={{ width: `${sub.progressPercentage || 0}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-6 rounded-2xl bg-white border border-slate-200 text-center text-xs text-slate-500 space-y-1">
                      <p className="font-bold text-slate-700">কোনো পাঠ্যবিষয় পাওয়া যায়নি</p>
                      <p>এই বিভাগের সিলেবাস শীঘ্রই হালনাগাদ করা হবে।</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* ================= VIEW 1: PROGRAMS / CLASSES LIST ================= */
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                    {selectedLevel?.nameBn || 'শ্রেণি ও পরীক্ষাসমূহ'}
                  </h2>
                  <span className="text-xs font-bold text-blue-600">
                    {programs.length} টি পাঠ্যক্রম
                  </span>
                </div>

                <div className="space-y-2.5">
                  {programs.length > 0 ? (
                    programs.map((prog) => (
                      <div
                        key={prog.id}
                        onClick={() => setSelectedProgram(prog)}
                        className="p-4 rounded-2xl bg-white border border-slate-200/90 hover:border-blue-400 hover:shadow-md transition-all cursor-pointer group flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-50 to-indigo-50 text-blue-600 border border-blue-100 flex items-center justify-center font-black text-sm shrink-0 group-hover:scale-105 group-hover:bg-blue-600 group-hover:text-white transition-all shadow-xs">
                            {prog.programType === 'class' ? <GraduationCap className="w-5 h-5" /> : prog.programType === 'admission' ? <Trophy className="w-5 h-5" /> : <Briefcase className="w-5 h-5" />}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <h3 className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                                {prog.nameBn}
                              </h3>
                              {prog.tagBn && (
                                <span className="px-2 py-0.5 text-[9px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200/70 rounded-full">
                                  {prog.tagBn}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                              {prog.descriptionBn}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all shrink-0">
                          <span className="text-[10px] font-bold hidden sm:inline">সিলেবাস দেখুন</span>
                          <ChevronRight className="w-4 h-4" />
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-6 rounded-2xl bg-white border border-slate-200 text-center text-xs text-slate-500 space-y-1">
                      <p className="font-bold text-slate-700">এই বিভাগে এখনো কোনো সিলেবাস যোগ করা হয়নি।</p>
                      <p>অন্য একটি এডুকেশন লেভেল নির্বাচন করুন।</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
