import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  BookOpen,
  Search,
  ChevronRight,
  ChevronDown,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  FileText,
  Sparkles,
  Video,
  GraduationCap,
  Trophy,
  Briefcase,
  Layers,
  CheckSquare,
  Sliders,
  RefreshCw,
  AlertCircle,
  Clock,
  Check,
  Circle,
  Plus,
  Edit2,
  Trash2,
  Save,
  Compass,
  FolderPlus,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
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
import { syllabusService, SyllabusEntityKind } from '../../services/syllabusService';
import { subjectsData } from '../../data/mockData';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';
import { AutoPositionPopover } from '../common/AutoPositionPopover';
import { AutoPositionSelect } from '../common/AutoPositionSelect';
import { UniversalModal } from '../common/UniversalModal';
import { useAdminEdit } from '../../context/AdminEditContext';
import { liveUpdateService } from '../../services/liveUpdateService';
import { toBengaliDigits } from '../../services/bcsPreliminaryService';

interface SyllabusScreenProps {
  onNavigate: (screen: ScreenType) => void;
  onSelectSubject?: (subject: Subject) => void;
  onStartExam?: (exam: any) => void;
  initialLevelId?: string;
}

interface HierarchyEditorState {
  open: boolean;
  kind: SyllabusEntityKind;
  editing: any | null;
  parentTopicId?: string;
}

const KIND_LABELS: Record<SyllabusEntityKind, { single: string; placeholderBn: string; placeholderEn: string }> = {
  level: {
    single: 'এডুকেশন লেভেল',
    placeholderBn: 'যেমন: উচ্চমাধ্যমিক শিক্ষা',
    placeholderEn: 'e.g. Higher Secondary',
  },
  program: {
    single: 'শ্রেণি / পরীক্ষা',
    placeholderBn: 'যেমন: এইচএসসি ২০২৬ (বোর্ড পরীক্ষা)',
    placeholderEn: 'e.g. HSC 2026',
  },
  group: {
    single: 'বিভাগ / পর্যায়',
    placeholderBn: 'যেমন: বিজ্ঞান বিভাগ',
    placeholderEn: 'e.g. Science Group',
  },
  subject: {
    single: 'পাঠ্যবিষয়',
    placeholderBn: 'যেমন: উচ্চতর গণিত ১ম পত্র',
    placeholderEn: 'e.g. Higher Math 1st Paper',
  },
  chapter: {
    single: 'অধ্যায়',
    placeholderBn: 'যেমন: ম্যাট্রিক্স ও নির্ণায়ক',
    placeholderEn: 'e.g. Matrix and Determinants',
  },
  topic: {
    single: 'টপিক',
    placeholderBn: 'যেমন: নির্ণায়কের ধর্ম ও প্রয়োগ',
    placeholderEn: 'e.g. Properties of Determinants',
  },
  subtopic: {
    single: 'সাবটপিক',
    placeholderBn: 'যেমন: ক্রেমারের সূত্রের সমাধান',
    placeholderEn: 'e.g. Cramer Rule',
  },
};

export const SyllabusScreen: React.FC<SyllabusScreenProps> = ({
  onNavigate,
  onSelectSubject,
  initialLevelId,
}) => {
  useEditablePage({
    pageKey: 'syllabus',
    pageTitleBn: 'পূর্ণাঙ্গ সিলেবাস',
    pageType: 'syllabus',
  });

  const { isAdmin } = useAdminEdit();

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
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Admin Hierarchy CRUD Modal state
  const [editorState, setEditorState] = useState<HierarchyEditorState>({
    open: false,
    kind: 'program',
    editing: null,
  });
  const [formNameBn, setFormNameBn] = useState('');
  const [formNameEn, setFormNameEn] = useState('');
  const [formDescBn, setFormDescBn] = useState('');
  const [formBadgeOrTag, setFormBadgeOrTag] = useState('');
  const [formOrder, setFormOrder] = useState<string>('1');
  const [formExtraNum, setFormExtraNum] = useState<string>('25');
  const [formTypeOrCat, setFormTypeOrCat] = useState<string>('academic');
  const [savingEntity, setSavingEntity] = useState(false);

  const [deleteConfirm, setDeleteConfirm] = useState<{
    kind: SyllabusEntityKind;
    id: string;
    titleBn: string;
  } | null>(null);
  const [deletingEntity, setDeletingEntity] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2800);
  };

  // 1. Initial Load: Education Levels
  const loadEducationLevels = useCallback(
    async (forceRefresh = false) => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const levels = await syllabusService.getEducationLevels(forceRefresh);
        setEducationLevels(levels);
        setSelectedLevel((prev) => {
          if (initialLevelId) {
            const matchedInitial = levels.find((l) => l.id === initialLevelId);
            if (matchedInitial) return matchedInitial;
          }
          if (prev) {
            const updatedPrev = levels.find((l) => l.id === prev.id);
            if (updatedPrev) return updatedPrev;
          }
          return levels.find((l) => l.id === 'level_ssc') || levels[0] || null;
        });
      } catch (err) {
        console.error('Failed to load education levels:', err);
        setErrorMessage('সিলেবাস লোড করতে সমস্যা হয়েছে। দয়া করে আবার চেষ্টা করুন।');
      } finally {
        setIsLoading(false);
      }
    },
    [initialLevelId]
  );

  const refreshActiveBranch = useCallback(async () => {
    const levels = await syllabusService.getEducationLevels();
    setEducationLevels(levels);
    if (selectedLevel) {
      const updatedLvl = levels.find((l) => l.id === selectedLevel.id) || levels[0] || null;
      setSelectedLevel(updatedLvl);
      if (updatedLvl) {
        const progs = await syllabusService.getPrograms(updatedLvl.id);
        setPrograms(progs);
      }
    }
    if (selectedProgram) {
      const [grps, subjs] = await Promise.all([
        syllabusService.getGroups(selectedProgram.id),
        syllabusService.getSubjects(selectedProgram.id, selectedGroup?.id),
      ]);
      setGroups(grps);
      setSubjects(subjs);
    }
    if (selectedSubject) {
      const chs = await syllabusService.getChapters(selectedSubject.id);
      setChapters(chs);
    }
    if (selectedChapter) {
      const tops = await syllabusService.getTopics(selectedChapter.id);
      setTopics(tops);
    }
    if (expandedTopicId) {
      const subs = await syllabusService.getSubtopics(expandedTopicId);
      setTopicSubtopics((prev) => ({ ...prev, [expandedTopicId]: subs }));
    }
  }, [selectedLevel, selectedProgram, selectedGroup, selectedSubject, selectedChapter, expandedTopicId]);

  useEffect(() => {
    loadEducationLevels();
  }, [loadEducationLevels]);

  useEffect(() => {
    const unsubSyllabus = syllabusService.subscribe(() => {
      refreshActiveBranch().catch(() => {});
    });
    const unsubLive = liveUpdateService.subscribeToContentUpdates((evt) => {
      if (evt?.payload?.pageKey === 'syllabus_hierarchy_overrides') {
        syllabusService.clearCaches();
        refreshActiveBranch().catch(() => {});
      }
    });
    return () => {
      unsubSyllabus();
      unsubLive();
    };
  }, [refreshActiveBranch]);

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
      } catch (err) {
        console.error('Failed to load programs:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchPrograms();
  }, [selectedLevel?.id]);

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
        const nextGroup = grps.length > 0 ? grps[0] : null;
        setSelectedGroup(nextGroup);
        const filteredSubjs = nextGroup
          ? await syllabusService.getSubjects(selectedProgram.id, nextGroup.id)
          : subjs;
        setSubjects(filteredSubjs);
        setSelectedSubject(null);
        setSelectedChapter(null);
      } catch (err) {
        console.error('Failed to load groups/subjects:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchGroupsAndSubjects();
  }, [selectedProgram?.id]);

  // 4. Filter Subjects when Group changes
  useEffect(() => {
    if (!selectedProgram) return;
    const filterSubjs = async () => {
      const subjs = await syllabusService.getSubjects(selectedProgram.id, selectedGroup?.id);
      setSubjects(subjs);
    };
    filterSubjs();
  }, [selectedGroup?.id, selectedProgram?.id]);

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
  }, [selectedSubject?.id]);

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
  }, [selectedChapter?.id]);

  // 7. Load Subtopics on demand when topic is expanded
  const toggleTopicExpand = async (topicId: string) => {
    if (expandedTopicId === topicId) {
      setExpandedTopicId(null);
      return;
    }
    setExpandedTopicId(topicId);
    try {
      const subs = await syllabusService.getSubtopics(topicId);
      setTopicSubtopics((prev) => ({ ...prev, [topicId]: subs }));
    } catch (err) {
      console.error('Failed to load subtopics:', err);
    }
  };

  // Search handling
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      const res = await syllabusService.searchDeep(searchQuery);
      setSearchResults(res);
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleToggleTopicComplete = (topicId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCompletedTopicIds((prev) => {
      const next = new Set(prev);
      if (next.has(topicId)) next.delete(topicId);
      else next.add(topicId);
      return next;
    });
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
    if (res.topicId) {
      setExpandedTopicId(res.topicId);
      const subs = await syllabusService.getSubtopics(res.topicId);
      setTopicSubtopics((prev) => ({ ...prev, [res.topicId!]: subs }));
    }
  };

  // =========================================================================
  // ADMIN CRUD HANDLERS (ALL 7 HIERARCHY LEVELS)
  // =========================================================================

  const openEntityEditor = (
    kind: SyllabusEntityKind,
    editing: any | null,
    parentTopicId?: string
  ) => {
    if (!isAdmin) return;
    setFormNameBn(editing?.nameBn || editing?.titleBn || '');
    setFormNameEn(editing?.nameEn || editing?.titleEn || '');
    setFormDescBn(editing?.descriptionBn || '');
    setFormBadgeOrTag(
      editing?.badgeBn || editing?.tagBn || editing?.code || editing?.partBn || ''
    );
    const defaultOrder =
      kind === 'level'
        ? educationLevels.length + 1
        : kind === 'program'
        ? programs.length + 1
        : kind === 'group'
        ? groups.length + 1
        : kind === 'subject'
        ? subjects.length + 1
        : kind === 'chapter'
        ? chapters.length + 1
        : kind === 'topic'
        ? topics.length + 1
        : (topicSubtopics[parentTopicId || ''] || []).length + 1;
    setFormOrder(String(editing?.order ?? editing?.chapterNumber ?? defaultOrder));
    setFormExtraNum(
      String(
        editing?.estimatedMinutes ??
          editing?.questionsCount ??
          editing?.topicsCount ??
          (kind === 'topic' ? 25 : 20)
      )
    );
    setFormTypeOrCat(
      editing?.type || editing?.programType || editing?.category || 'academic'
    );
    setEditorState({ open: true, kind, editing, parentTopicId });
  };

  const handleSaveEntity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !formNameBn.trim()) return;
    setSavingEntity(true);
    try {
      const { kind, editing, parentTopicId } = editorState;
      const isNew = !editing;
      const orderNum = Math.max(1, parseInt(formOrder, 10) || 1);
      const extraNum = Math.max(0, parseInt(formExtraNum, 10) || 0);
      const baseId = editing?.id || `syl_${kind}_${Date.now()}`;

      let payload: any = {
        id: baseId,
        nameBn: formNameBn.trim(),
        nameEn: formNameEn.trim() || formNameBn.trim(),
        descriptionBn: formDescBn.trim(),
        order: orderNum,
        isActive: true,
      };

      if (kind === 'level') {
        payload = {
          ...payload,
          type: formTypeOrCat || 'academic',
          icon: editing?.icon || 'GraduationCap',
          badgeBn: formBadgeOrTag.trim() || undefined,
        };
      } else if (kind === 'program') {
        payload = {
          ...payload,
          educationLevelId: editing?.educationLevelId || selectedLevel?.id || 'level_ssc',
          programType: formTypeOrCat || 'class',
          tagBn: formBadgeOrTag.trim() || undefined,
        };
      } else if (kind === 'group') {
        payload = {
          ...payload,
          programId: editing?.programId || selectedProgram?.id || '',
        };
      } else if (kind === 'subject') {
        payload = {
          ...payload,
          programId: editing?.programId || selectedProgram?.id,
          groupId: editing?.groupId || selectedGroup?.id,
          educationLevelId: editing?.educationLevelId || selectedLevel?.id,
          code: formBadgeOrTag.trim() || undefined,
          category: (formTypeOrCat as any) || 'academic',
          questionsCount: extraNum,
          color: editing?.color || 'bg-blue-600',
        };
      } else if (kind === 'chapter') {
        payload = {
          ...payload,
          subjectId: editing?.subjectId || selectedSubject?.id || '',
          titleBn: formNameBn.trim(),
          chapterNumber: orderNum,
          topicsCount: extraNum || editing?.topicsCount || 0,
        };
      } else if (kind === 'topic') {
        payload = {
          ...payload,
          chapterId: editing?.chapterId || selectedChapter?.id || '',
          subjectId: editing?.subjectId || selectedSubject?.id || '',
          titleBn: formNameBn.trim(),
          estimatedMinutes: extraNum || 25,
        };
      } else if (kind === 'subtopic') {
        payload = {
          ...payload,
          topicId: editing?.topicId || parentTopicId || '',
          chapterId: editing?.chapterId || selectedChapter?.id || '',
          subjectId: editing?.subjectId || selectedSubject?.id || '',
          partBn: formBadgeOrTag.trim() || undefined,
          questionsCount: extraNum,
        };
      }

      const ok = await syllabusService.saveEntity(kind, payload, isNew);
      await refreshActiveBranch();
      setEditorState((prev) => ({ ...prev, open: false }));
      showToast(
        ok
          ? `${KIND_LABELS[kind].single} সফলভাবে সংরক্ষিত হয়েছে`
          : 'লোকাল ডিভাইসে সংরক্ষিত হয়েছে'
      );
    } finally {
      setSavingEntity(false);
    }
  };

  const handleMoveSyllabusOrder = async <T extends { id: string; order?: number }>(
    kind: SyllabusEntityKind,
    list: T[],
    idx: number,
    delta: -1 | 1,
    setter: React.Dispatch<React.SetStateAction<T[]>>
  ) => {
    const targetIdx = idx + delta;
    if (!isAdmin || targetIdx < 0 || targetIdx >= list.length) return;
    const prev = [...list];
    const next = [...list];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    const normalized = next.map((item, i) => ({ ...item, order: i + 1 }));
    setter(normalized);
    try {
      await syllabusService.saveEntity(kind, normalized[idx] as any, false);
      await syllabusService.saveEntity(kind, normalized[targetIdx] as any, false);
      showToast('ক্রম সফলভাবে আপডেট হয়েছে');
    } catch {
      setter(prev);
      showToast('ক্রম পরিবর্তন সংরক্ষণ করা যায়নি');
    }
  };

  const handleConfirmDeleteEntity = async () => {
    if (!isAdmin || !deleteConfirm) return;
    setDeletingEntity(true);
    try {
      await syllabusService.deleteEntity(deleteConfirm.kind, deleteConfirm.id);
      if (deleteConfirm.kind === 'level' && selectedLevel?.id === deleteConfirm.id) {
        setSelectedLevel(null);
        setSelectedProgram(null);
        setSelectedGroup(null);
        setSelectedSubject(null);
        setSelectedChapter(null);
      } else if (deleteConfirm.kind === 'program' && selectedProgram?.id === deleteConfirm.id) {
        setSelectedProgram(null);
        setSelectedGroup(null);
        setSelectedSubject(null);
        setSelectedChapter(null);
      } else if (deleteConfirm.kind === 'group' && selectedGroup?.id === deleteConfirm.id) {
        setSelectedGroup(null);
      } else if (deleteConfirm.kind === 'subject' && selectedSubject?.id === deleteConfirm.id) {
        setSelectedSubject(null);
        setSelectedChapter(null);
      } else if (deleteConfirm.kind === 'chapter' && selectedChapter?.id === deleteConfirm.id) {
        setSelectedChapter(null);
      }
      await refreshActiveBranch();
      showToast(`“${deleteConfirm.titleBn}” মুছে ফেলা হয়েছে`);
      setDeleteConfirm(null);
    } finally {
      setDeletingEntity(false);
    }
  };

  // Current view identifier for AnimatePresence transitions
  const activeViewKey = selectedChapter
    ? `chapter_${selectedChapter.id}`
    : selectedSubject
    ? `subject_${selectedSubject.id}`
    : selectedProgram
    ? `program_${selectedProgram.id}`
    : `level_${selectedLevel?.id || 'root'}`;

  const renderBreadcrumb = () => (
    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto no-scrollbar pt-1">
      <button
        type="button"
        onClick={() => {
          setSelectedProgram(null);
          setSelectedGroup(null);
          setSelectedSubject(null);
          setSelectedChapter(null);
        }}
        className="hover:text-blue-600 dark:hover:text-blue-400 font-bold whitespace-nowrap cursor-pointer transition-colors"
      >
        {selectedLevel?.nameBn || 'সিলেবাস'}
      </button>

      {selectedProgram && (
        <>
          <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400 dark:text-slate-600" />
          <button
            type="button"
            onClick={() => {
              setSelectedSubject(null);
              setSelectedChapter(null);
            }}
            className={`font-bold whitespace-nowrap cursor-pointer transition-colors ${
              !selectedSubject
                ? 'text-blue-600 dark:text-blue-400'
                : 'hover:text-blue-600 dark:hover:text-blue-400'
            }`}
          >
            {selectedProgram.nameBn}
          </button>
        </>
      )}

      {selectedGroup && selectedProgram && (
        <>
          <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400 dark:text-slate-600" />
          <span className="font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
            {selectedGroup.nameBn}
          </span>
        </>
      )}

      {selectedSubject && (
        <>
          <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400 dark:text-slate-600" />
          <button
            type="button"
            onClick={() => setSelectedChapter(null)}
            className={`font-bold whitespace-nowrap cursor-pointer transition-colors ${
              !selectedChapter
                ? 'text-blue-600 dark:text-blue-400'
                : 'hover:text-blue-600 dark:hover:text-blue-400'
            }`}
          >
            {selectedSubject.nameBn}
          </button>
        </>
      )}

      {selectedChapter && (
        <>
          <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400 dark:text-slate-600" />
          <span className="font-bold text-slate-900 dark:text-white whitespace-nowrap truncate max-w-[160px]">
            {selectedChapter.nameBn || selectedChapter.titleBn}
          </span>
        </>
      )}
    </div>
  );

  return (
    <div className="flex-1 bg-slate-50 dark:bg-[#0B1120] min-h-screen pb-24 space-y-4 font-hind transition-colors">
      {/* 1. Premier Header & Search */}
      <EditableElement
        elementKey="syllabus_header_banner"
        titleBn="সিলেবাস হেডার ও অনুসন্ধান"
        type="header"
        disableDirectClick
      >
        <div className="bg-gradient-to-b from-[#0F172A] via-[#0F2F31] to-[#0F4C4C] text-white border-b border-teal-800/40 px-4 pt-3.5 pb-4 space-y-3 shadow-sm">
          <div className="max-w-3xl mx-auto space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <p className="text-[10.5px] font-bold tracking-wide text-teal-300 flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 shrink-0" />
                  <span>পাঠ্যক্রম নির্দেশিকা · ৭-স্তরের সিলেবাস</span>
                </p>
                <h1 className="text-lg sm:text-2xl font-black text-white tracking-tight text-balance leading-snug">
                  সকল পাঠ্যবিষয় ও সিলেবাস
                </h1>
                <p className="text-[11px] text-teal-100/80 font-medium leading-relaxed">
                  লেভেল · শ্রেণি/পরীক্ষা · বিভাগ · বিষয় · অধ্যায় · টপিক · সাবটপিক
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <FormatAdminManageButton
                  formatKeyOrId="syllabus"
                  formatTitle="পূর্ণাঙ্গ সিলেবাস"
                  variant="icon"
                />
                <AdminQuickEditToggle tone="dark" compact />
                <button
                  type="button"
                  onClick={() => {
                    syllabusService.clearCaches();
                    loadEducationLevels(true);
                  }}
                  disabled={isLoading}
                  className="w-8.5 h-8.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-teal-100 hover:text-white transition-all flex items-center justify-center shrink-0 cursor-pointer"
                  title="রিফ্রেশ করুন"
                >
                  <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-teal-300' : ''}`} />
                </button>
              </div>
            </div>

            {/* Real-time Search Bar */}
            <div ref={searchAnchorRef} className="relative">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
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
                className="w-full pl-10 pr-9 py-2 bg-white/95 dark:bg-[#0F172A] border border-white/20 dark:border-slate-700 rounded-xl text-xs sm:text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-400/40 transition-all shadow-xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setIsSearchOpen(false);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold w-5 h-5 rounded-full bg-slate-200/80 dark:bg-slate-700 flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              )}

              <AutoPositionPopover
                isOpen={isSearchOpen && searchQuery.trim().length > 0}
                onClose={() => setIsSearchOpen(false)}
                anchorRef={searchAnchorRef}
                preferredPlacement="bottom"
                align="match-anchor"
                matchAnchorWidth
                maxHeight={320}
                className="bg-white dark:bg-[#131C31] border border-slate-200 dark:border-[#27354F] rounded-2xl shadow-xl"
                ariaLabel="সিলেবাস অনুসন্ধানের ফলাফল"
              >
                <div className="p-2 overflow-y-auto overscroll-contain space-y-1">
                  {searchResults.length > 0 ? (
                    searchResults.map((res, idx) => (
                      <div
                        key={idx}
                        onClick={() => handleSelectSearchResult(res)}
                        className="p-2.5 rounded-xl hover:bg-blue-50/80 dark:hover:bg-blue-950/50 border border-transparent hover:border-blue-200/70 dark:hover:border-blue-800/60 transition-all cursor-pointer flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 shrink-0">
                              {res.type === 'level'
                                ? 'লেভেল'
                                : res.type === 'program'
                                ? 'শ্রেণি'
                                : res.type === 'subject'
                                ? 'বিষয়'
                                : res.type === 'chapter'
                                ? 'অধ্যায়'
                                : res.type === 'subtopic'
                                ? 'সাবটপিক'
                                : 'টপিক'}
                            </span>
                            <span className="text-slate-300 dark:text-slate-600">·</span>
                            <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {res.titleBn}
                            </h4>
                          </div>
                          {res.hierarchyPathBn && res.hierarchyPathBn.length > 0 && (
                            <p className="text-[10px] text-blue-600 dark:text-blue-400 font-medium truncate">
                              {res.hierarchyPathBn.join(' › ')}
                            </p>
                          )}
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {res.subtitleBn}
                          </p>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </div>
                    ))
                  ) : (
                    <div className="py-5 text-center text-xs text-slate-500 dark:text-slate-400">
                      কোনো ফলাফল পাওয়া যায়নি
                    </div>
                  )}
                </div>
              </AutoPositionPopover>
            </div>

            {/* Education Level Selector Bar */}
            {!selectedProgram && !selectedSubject && !selectedChapter && (
              <div className="space-y-2 pt-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-bold text-teal-100">
                    এডুকেশন লেভেল নির্বাচন করুন
                  </span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => openEntityEditor('level', null)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 text-teal-200 border border-teal-400/30 text-[11px] font-bold cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>নতুন লেভেল</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {educationLevels.map((lvl, lvlIdx) => {
                    const isActive = selectedLevel?.id === lvl.id;
                    return (
                      <div key={lvl.id} className="inline-flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setSelectedLevel(lvl)}
                          className={`min-h-[36px] px-3 py-1.5 rounded-xl text-[11.5px] font-bold transition-all shrink-0 flex items-center gap-1.5 cursor-pointer active:scale-[0.98] ${
                            isActive
                              ? 'bg-teal-400 text-slate-950 shadow-sm'
                              : 'bg-white/10 text-teal-50 border border-white/15 hover:bg-white/20'
                          }`}
                        >
                          {lvl.type === 'academic' ? (
                            <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                          ) : lvl.type === 'admission' ? (
                            <Trophy className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <Briefcase className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span className="whitespace-nowrap">
                            {lvl.nameBn}
                            {lvl.badgeBn ? ` · ${lvl.badgeBn}` : ''}
                          </span>
                        </button>

                        {isAdmin && isActive && (
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              disabled={lvlIdx === 0}
                              onClick={() => handleMoveSyllabusOrder('level', educationLevels, lvlIdx, -1, setEducationLevels)}
                              className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 disabled:opacity-35 text-teal-100 border border-white/20 flex items-center justify-center cursor-pointer"
                              title="আগে নিন"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={lvlIdx === educationLevels.length - 1}
                              onClick={() => handleMoveSyllabusOrder('level', educationLevels, lvlIdx, 1, setEducationLevels)}
                              className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 disabled:opacity-35 text-teal-100 border border-white/20 flex items-center justify-center cursor-pointer"
                              title="পরে নিন"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEntityEditor('level', lvl)}
                              className="w-7.5 h-7.5 rounded-lg bg-white/15 hover:bg-white/25 text-teal-100 border border-white/20 flex items-center justify-center cursor-pointer"
                              title="লেভেল সম্পাদনা"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteConfirm({ kind: 'level', id: lvl.id, titleBn: lvl.nameBn })
                              }
                              className="w-7.5 h-7.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 border border-rose-400/30 flex items-center justify-center cursor-pointer"
                              title="লেভেল মুছুন"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Breadcrumb Navigation */}
            {(selectedProgram || selectedSubject || selectedChapter) && renderBreadcrumb()}
          </div>
        </div>
      </EditableElement>

      {/* Error State */}
      {errorMessage && (
        <div className="max-w-3xl mx-auto px-4">
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
              <p className="text-xs font-semibold">{errorMessage}</p>
            </div>
            <button
              type="button"
              onClick={() => loadEducationLevels(true)}
              className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold shrink-0 hover:bg-rose-700 transition-all cursor-pointer"
            >
              আবার চেষ্টা করুন
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="max-w-3xl mx-auto px-4 space-y-4">
        {isLoading && (
          <div className="space-y-3 animate-pulse">
            <div className="h-20 bg-slate-200/80 dark:bg-slate-800/60 rounded-2xl" />
            <div className="h-20 bg-slate-200/80 dark:bg-slate-800/60 rounded-2xl" />
            <div className="h-20 bg-slate-200/80 dark:bg-slate-800/60 rounded-2xl" />
          </div>
        )}

        {!isLoading && (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeViewKey}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-4"
            >
              {/* ================= VIEW 4: CHAPTER TOPICS & 8-STEP LEARNING JOURNEY ================= */}
              {selectedChapter && selectedSubject ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedChapter(null)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      অধ্যায় তালিকায় ফিরে যান
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => openEntityEditor('topic', null)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>নতুন টপিক</span>
                      </button>
                    )}
                  </div>

                  {/* Chapter Banner Card */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-white via-white to-blue-50/60 dark:from-[#131C31] dark:via-[#131C31] dark:to-[#17233D] border border-slate-200/90 dark:border-[#27354F] shadow-sm space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <p className="text-[11px] font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                          অধ্যায় {toBengaliDigits(selectedChapter.chapterNumber || selectedChapter.order || 1)} · {selectedSubject.nameBn}
                        </p>
                        <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug">
                          {selectedChapter.nameBn || selectedChapter.titleBn}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium tabular-nums">
                          মোট {toBengaliDigits(topics.length || selectedChapter.topicsCount || 0)} টি বিষয়ভিত্তিক টপিক
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => openEntityEditor('chapter', selectedChapter)}
                            className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/60 flex items-center justify-center cursor-pointer"
                            title="অধ্যায় এডিট"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleChapterTestAction(selectedChapter)}
                          className="min-h-[38px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold shadow-xs active:scale-95 transition-all shrink-0 flex items-center gap-1.5 cursor-pointer"
                        >
                          <CheckSquare className="w-3.5 h-3.5" />
                          <span>অধ্যায় টেস্ট</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                        <span>অধ্যায় প্রস্তুতি অগ্রগতি</span>
                        <span className="text-blue-600 dark:text-blue-400">
                          {toBengaliDigits(selectedChapter.progressPercentage || 0)}% সম্পন্ন
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-600 to-indigo-500 rounded-full transition-[width] duration-500"
                          style={{ width: `${selectedChapter.progressPercentage || 0}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* 8-Step Learning Journey Bar */}
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-blue-50/80 via-indigo-50/70 to-emerald-50/80 dark:from-[#121D35] dark:via-[#15203A] dark:to-[#102626] border border-blue-200/70 dark:border-[#27354F] space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-black text-slate-800 dark:text-slate-100">
                      <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      <span>৮-ধাপ শিখন পথ</span>
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      {['বই ও নোট', 'ভিডিও ক্লাস', 'AI শিক্ষক', 'অনুশীলন', 'টেস্ট', 'ফলাফল', 'রিভিশন'].map(
                        (stepLabel) => (
                          <React.Fragment key={stepLabel}>
                            <span className="px-2.5 py-1 bg-white/90 dark:bg-[#0F172A] rounded-lg border border-slate-200/80 dark:border-slate-700 shrink-0">
                              {stepLabel}
                            </span>
                            <span className="text-slate-400 dark:text-slate-600">→</span>
                          </React.Fragment>
                        )
                      )}
                      <span className="px-2.5 py-1 bg-blue-600 text-white rounded-lg shrink-0">
                        মাস্টারি
                      </span>
                    </div>
                  </div>

                  {/* Topics List */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider tabular-nums">
                      টপিক ও শিখন কার্যক্রম ({toBengaliDigits(topics.length)} টি)
                    </h3>

                    {topics.length > 0 ? (
                      topics.map((topic, idx) => {
                        const isCompleted = completedTopicIds.has(topic.id);
                        const isExpanded = expandedTopicId === topic.id;
                        const subtopicsList = topicSubtopics[topic.id] || [];

                        return (
                          <motion.div
                            key={topic.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.24) }}
                            className="p-4 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200/90 dark:border-[#27354F] shadow-2xs space-y-3 hover:border-blue-300 dark:hover:border-blue-600/60 transition-colors"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <button
                                  type="button"
                                  onClick={(e) => handleToggleTopicComplete(topic.id, e)}
                                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 transition-colors cursor-pointer ${
                                    isCompleted
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                                  }`}
                                  title={isCompleted ? 'সম্পন্ন হিসেবে চিহ্নিত' : 'সম্পন্ন করুন'}
                                >
                                  {isCompleted ? (
                                    <Check className="w-3.5 h-3.5" />
                                  ) : (
                                    <Circle className="w-3.5 h-3.5" />
                                  )}
                                </button>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 tabular-nums">
                                      #{toBengaliDigits(idx + 1)}
                                    </span>
                                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                                      {topic.nameBn || topic.titleBn}
                                    </h4>
                                  </div>
                                  {topic.descriptionBn && (
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                                      {topic.descriptionBn}
                                    </p>
                                  )}
                                  <div className="flex items-center gap-2 mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                                    <span className="inline-flex items-center gap-1">
                                      <Clock className="w-3 h-3" />{' '}
                                      {toBengaliDigits(topic.estimatedMinutes || 25)} মিনিট
                                    </span>
                                    {topic.accuracy && (
                                      <>
                                        <span>·</span>
                                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                                          সঠিকতা {toBengaliDigits(topic.accuracy)}%
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                {isAdmin && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={idx === 0}
                                      onClick={() => handleMoveSyllabusOrder('topic', topics, idx, -1, setTopics)}
                                      className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                                      title="উপরে নিন"
                                    >
                                      <ArrowUp className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={idx === topics.length - 1}
                                      onClick={() => handleMoveSyllabusOrder('topic', topics, idx, 1, setTopics)}
                                      className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                                      title="নিচে নিন"
                                    >
                                      <ArrowDown className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openEntityEditor('topic', topic)}
                                      className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 flex items-center justify-center cursor-pointer"
                                      title="টপিক এডিট"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDeleteConfirm({
                                          kind: 'topic',
                                          id: topic.id,
                                          titleBn: topic.nameBn || topic.titleBn || 'টপিক',
                                        })
                                      }
                                      className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                                      title="টপিক মুছুন"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={() => toggleTopicExpand(topic.id)}
                                  className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold shrink-0 flex items-center gap-1 cursor-pointer"
                                >
                                  <span>সাবটপিক</span>
                                  {isExpanded ? (
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  ) : (
                                    <ChevronRight className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            </div>

                            {/* Action Tiles Row */}
                            <div className="grid grid-cols-5 gap-1.5 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                              <button
                                type="button"
                                onClick={() => onNavigate('notes')}
                                className="min-h-[44px] py-1.5 px-1 rounded-xl bg-blue-50/80 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-[10px] font-extrabold flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>নোট</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onNavigate('courses')}
                                className="min-h-[44px] py-1.5 px-1 rounded-xl bg-purple-50/80 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/50 text-[10px] font-extrabold flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
                              >
                                <Video className="w-3.5 h-3.5" />
                                <span>ক্লাস</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onNavigate('custom_exam_creator')}
                                className="min-h-[44px] py-1.5 px-1 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-[10px] font-extrabold flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
                              >
                                <Sliders className="w-3.5 h-3.5" />
                                <span>কুইজ</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onNavigate('question_bank')}
                                className="min-h-[44px] py-1.5 px-1 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-[10px] font-extrabold flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
                              >
                                <CheckSquare className="w-3.5 h-3.5" />
                                <span>অনুশীলন</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleChapterTestAction(selectedChapter)}
                                className="min-h-[44px] py-1.5 px-1 rounded-xl bg-rose-50/80 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-[10px] font-extrabold flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
                              >
                                <Trophy className="w-3.5 h-3.5" />
                                <span>টেস্ট</span>
                              </button>
                            </div>

                            {/* Expandable Subtopics (Level 7) */}
                            <AnimatePresence>
                              {isExpanded && (
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  transition={{ duration: 0.2 }}
                                  className="overflow-hidden"
                                >
                                  <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2 bg-slate-50/80 dark:bg-[#0B1222] p-3 rounded-xl">
                                    <div className="flex items-center justify-between gap-2">
                                      <h5 className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                                        <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                                        <span>সাবটপিক তালিকা</span>
                                      </h5>
                                      {isAdmin && (
                                        <button
                                          type="button"
                                          onClick={() => openEntityEditor('subtopic', null, topic.id)}
                                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold cursor-pointer"
                                        >
                                          <Plus className="w-3 h-3" />
                                          <span>নতুন সাবটপিক</span>
                                        </button>
                                      )}
                                    </div>

                                    {subtopicsList.length > 0 ? (
                                      subtopicsList.map((sub, sIdx) => (
                                        <div
                                          key={sub.id}
                                          className="p-2.5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/80 dark:border-[#27354F] flex items-center justify-between gap-2 text-xs"
                                        >
                                          <div className="flex items-center gap-2 min-w-0">
                                            <span className="w-5 h-5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[10px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                                              {toBengaliDigits(sIdx + 1)}
                                            </span>
                                            <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                                              {sub.nameBn}
                                            </span>
                                          </div>
                                          <div className="flex items-center gap-1.5 shrink-0">
                                            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium tabular-nums">
                                              {sub.questionsCount
                                                ? `${toBengaliDigits(sub.questionsCount)} প্রশ্ন`
                                                : 'সিলেবাস অন্তর্ভুক্ত'}
                                            </span>
                                            {isAdmin && (
                                              <>
                                                <button
                                                  type="button"
                                                  onClick={() => openEntityEditor('subtopic', sub, topic.id)}
                                                  className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 cursor-pointer"
                                                  title="সাবটপিক এডিট"
                                                >
                                                  <Edit2 className="w-3 h-3" />
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    setDeleteConfirm({
                                                      kind: 'subtopic',
                                                      id: sub.id,
                                                      titleBn: sub.nameBn,
                                                    })
                                                  }
                                                  className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 cursor-pointer"
                                                  title="সাবটপিক মুছুন"
                                                >
                                                  <Trash2 className="w-3 h-3" />
                                                </button>
                                              </>
                                            )}
                                          </div>
                                        </div>
                                      ))
                                    ) : (
                                      <p className="text-[11px] text-slate-500 dark:text-slate-400 py-1">
                                        এই টপিকের জন্য বিস্তারিত সাবটপিক নোট সংযুক্ত রয়েছে।
                                      </p>
                                    )}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </motion.div>
                        );
                      })
                    ) : (
                      <div className="p-6 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-[#27354F] text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
                        <p className="font-bold text-slate-700 dark:text-slate-200">
                          কোনো টপিক পাওয়া যায়নি
                        </p>
                        <p>এই অধ্যায়ের টপিকসমূহ শীঘ্রই যুক্ত করা হবে।</p>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => openEntityEditor('topic', null)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>প্রথম টপিক যোগ করুন</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : selectedSubject ? (
                /* ================= VIEW 3: CHAPTERS LIST FOR SELECTED SUBJECT ================= */
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedSubject(null)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      বিষয় তালিকায় ফিরে যান
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => openEntityEditor('chapter', null)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>নতুন অধ্যায়</span>
                      </button>
                    )}
                  </div>

                  {/* Subject Banner Card */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200/90 dark:border-[#27354F] shadow-sm space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-12 h-12 rounded-2xl ${selectedSubject.color || 'bg-blue-600'} text-white flex items-center justify-center font-bold shadow-xs shrink-0`}
                        >
                          <BookOpen className="w-6 h-6" />
                        </div>
                        <div className="min-w-0">
                          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                            {selectedSubject.nameBn}
                          </h2>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium line-clamp-2">
                            {selectedSubject.descriptionBn}
                          </p>
                        </div>
                      </div>

                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => openEntityEditor('subject', selectedSubject)}
                          className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/60 flex items-center justify-center shrink-0 cursor-pointer"
                          title="বিষয় এডিট"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                        <span>
                          {toBengaliDigits(selectedSubject.completedChaptersCount || 0)} /{' '}
                          {toBengaliDigits(chapters.length || selectedSubject.chapterCount || 0)} অধ্যায় সম্পন্ন
                        </span>
                        <span className="text-blue-600 dark:text-blue-400">
                          {toBengaliDigits(selectedSubject.progressPercentage || 0)}%
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-600 to-indigo-500 rounded-full transition-[width] duration-500"
                          style={{ width: `${selectedSubject.progressPercentage || 0}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Chapters List */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider tabular-nums">
                      অধ্যায়সমূহ ({toBengaliDigits(chapters.length)} টি)
                    </h3>

                    {chapters.length > 0 ? (
                      chapters.map((ch, idx) => (
                        <motion.div
                          key={ch.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.24) }}
                          onClick={() => setSelectedChapter(ch)}
                          className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200/90 dark:border-[#27354F] hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-md transition-all cursor-pointer group flex items-center justify-between gap-3 active:scale-[0.99]"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs shrink-0 tabular-nums ${
                                ch.isCompleted
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                              }`}
                            >
                              {toBengaliDigits((ch.chapterNumber || ch.order || idx + 1).toString().padStart(2, '0'))}
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors truncate">
                                {ch.nameBn || ch.titleBn}
                              </h4>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5 tabular-nums">
                                {toBengaliDigits(ch.topicsCount || 0)} টি টপিক ·{' '}
                                {toBengaliDigits(ch.progressPercentage || 0)}% অগ্রগতি
                                {ch.isCompleted ? ' · সম্পন্ন' : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                            {isAdmin && (
                              <>
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => handleMoveSyllabusOrder('chapter', chapters, idx, -1, setChapters)}
                                  className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                                  title="উপরে নিন"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === chapters.length - 1}
                                  onClick={() => handleMoveSyllabusOrder('chapter', chapters, idx, 1, setChapters)}
                                  className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                                  title="নিচে নিন"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEntityEditor('chapter', ch)}
                                  className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 flex items-center justify-center cursor-pointer"
                                  title="অধ্যায় এডিট"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteConfirm({
                                      kind: 'chapter',
                                      id: ch.id,
                                      titleBn: ch.nameBn || ch.titleBn || 'অধ্যায়',
                                    })
                                  }
                                  className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                                  title="অধ্যায় মুছুন"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                            <ChevronRight
                              onClick={() => setSelectedChapter(ch)}
                              className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all"
                            />
                          </div>
                        </motion.div>
                      ))
                    ) : (
                      <div className="p-6 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-[#27354F] text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
                        <p className="font-bold text-slate-700 dark:text-slate-200">
                          এই বিষয়ের অধ্যায় এখনো যুক্ত করা হয়নি
                        </p>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => openEntityEditor('chapter', null)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>প্রথম অধ্যায় যোগ করুন</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : selectedProgram ? (
                /* ================= VIEW 2: GROUPS & SUBJECTS FOR SELECTED PROGRAM ================= */
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedProgram(null)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      সকল শ্রেণি ও পরীক্ষায় ফিরে যান
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => openEntityEditor('subject', null)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>নতুন বিষয়</span>
                      </button>
                    )}
                  </div>

                  {/* Premier Program Header Card */}
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-[#0F172A] via-[#0F3F3F] to-[#0F766E] text-white shadow-sm space-y-1 border border-teal-700/30">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-0.5 min-w-0">
                        <p className="text-[10.5px] font-bold text-teal-300">
                          {selectedProgram.tagBn || selectedLevel?.nameBn || 'পাঠ্যক্রম'}
                        </p>
                        <h2 className="text-base sm:text-lg font-black tracking-tight">{selectedProgram.nameBn}</h2>
                        <p className="text-[11.5px] text-teal-50/85 leading-relaxed">{selectedProgram.descriptionBn}</p>
                      </div>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => openEntityEditor('program', selectedProgram)}
                          className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 cursor-pointer"
                          title="পাঠ্যক্রম এডিট"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Group Selector Bar */}
                  {(groups.length > 0 || isAdmin) && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                          বিভাগ বা পর্যায়
                        </span>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => openEntityEditor('group', null)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60 text-[11px] font-bold cursor-pointer"
                          >
                            <FolderPlus className="w-3 h-3" />
                            <span>নতুন বিভাগ</span>
                          </button>
                        )}
                      </div>
                      {groups.length > 0 && (
                        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                          {groups.map((grp) => {
                            const isGrpActive = selectedGroup?.id === grp.id;
                            return (
                              <div key={grp.id} className="inline-flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setSelectedGroup(grp)}
                                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                                    isGrpActive
                                      ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20'
                                      : 'bg-white dark:bg-[#131C31] border border-slate-200 dark:border-[#27354F] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                                  }`}
                                >
                                  {grp.nameBn}
                                </button>
                                {isAdmin && isGrpActive && (
                                  <button
                                    type="button"
                                    onClick={() => openEntityEditor('group', grp)}
                                    className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 flex items-center justify-center cursor-pointer"
                                    title="বিভাগ এডিট"
                                  >
                                    <Edit2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Subjects List */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider tabular-nums">
                      পাঠ্যবিষয়সমূহ ({toBengaliDigits(subjects.length)} টি)
                    </h3>

                    {subjects.length > 0 ? (
                      subjects.map((sub, idx) => (
                        <motion.div
                          key={sub.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.24) }}
                          onClick={() => setSelectedSubject(sub)}
                          className="p-4 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200/90 dark:border-[#27354F] hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-md transition-all cursor-pointer group space-y-3 active:scale-[0.99]"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`w-11 h-11 rounded-2xl ${sub.color || 'bg-gradient-to-br from-blue-600 to-indigo-600'} text-white flex items-center justify-center shadow-xs shrink-0 group-hover:scale-105 transition-transform`}
                              >
                                <BookOpen className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors truncate">
                                  {sub.nameBn}
                                  {sub.code ? ` · ${sub.code}` : ''}
                                </h4>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                                  {sub.descriptionBn}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                              {isAdmin && (
                                <>
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => handleMoveSyllabusOrder('subject', subjects, idx, -1, setSubjects)}
                                    className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                                    title="উপরে নিন"
                                  >
                                    <ArrowUp className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === subjects.length - 1}
                                    onClick={() => handleMoveSyllabusOrder('subject', subjects, idx, 1, setSubjects)}
                                    className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                                    title="নিচে নিন"
                                  >
                                    <ArrowDown className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEntityEditor('subject', sub)}
                                    className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 flex items-center justify-center cursor-pointer"
                                    title="বিষয় এডিট"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDeleteConfirm({ kind: 'subject', id: sub.id, titleBn: sub.nameBn })
                                    }
                                    className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                                    title="বিষয় মুছুন"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                              <ChevronRight
                                onClick={() => setSelectedSubject(sub)}
                                className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all"
                              />
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                              <span>
                                {toBengaliDigits(sub.chapterCount || sub.chaptersCount || 0)} টি অধ্যায় ·{' '}
                                {toBengaliDigits(sub.questionsCount || 0)} টি প্রশ্ন
                              </span>
                              <span className="text-blue-600 dark:text-blue-400">
                                {toBengaliDigits(sub.progressPercentage || 0)}% সম্পন্ন
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-blue-600 to-indigo-500 rounded-full"
                                style={{ width: `${sub.progressPercentage || 0}%` }}
                              />
                            </div>
                          </div>
                        </motion.div>
                      ))
                    ) : (
                      <div className="p-6 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-[#27354F] text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
                        <p className="font-bold text-slate-700 dark:text-slate-200">
                          কোনো পাঠ্যবিষয় পাওয়া যায়নি
                        </p>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => openEntityEditor('subject', null)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>প্রথম বিষয় যোগ করুন</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* ================= VIEW 1: PROGRAMS / CLASSES LIST ================= */
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                        {selectedLevel?.nameBn || 'শ্রেণি ও পরীক্ষাসমূহ'}
                      </h2>
                      <p className="text-[11px] font-bold text-teal-700 dark:text-teal-400 tabular-nums">
                        {toBengaliDigits(programs.length)} টি পাঠ্যক্রম উপলব্ধ
                      </p>
                    </div>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => openEntityEditor('program', null)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white text-xs font-bold shadow-xs cursor-pointer shrink-0 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>নতুন পাঠ্যক্রম</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-2">
                    {programs.length > 0 ? (
                      programs.map((prog, idx) => (
                        <motion.div
                          key={prog.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.22, delay: Math.min(idx * 0.035, 0.25) }}
                          onClick={() => setSelectedProgram(prog)}
                          className="relative overflow-hidden p-3 sm:p-3.5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200/90 dark:border-slate-800 hover:border-teal-500/60 dark:hover:border-teal-500/60 hover:shadow-sm transition-all cursor-pointer group flex items-center justify-between gap-3 active:scale-[0.99]"
                        >
                          <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-[#0F766E] to-[#14B8A6]" />
                          <div className="flex items-center gap-3 min-w-0 pl-1">
                            <div className="w-10 h-10 rounded-xl bg-slate-900 dark:bg-teal-600/20 text-teal-300 border border-slate-800 dark:border-teal-500/30 flex items-center justify-center shrink-0 group-hover:bg-[#0F766E] group-hover:text-white transition-all shadow-2xs">
                              {prog.programType === 'class' ? (
                                <GraduationCap className="w-5 h-5" />
                              ) : prog.programType === 'admission' ? (
                                <Trophy className="w-5 h-5" />
                              ) : (
                                <Briefcase className="w-5 h-5" />
                              )}
                            </div>

                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h3 className="text-[13px] sm:text-sm font-extrabold text-slate-900 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors">
                                  {prog.nameBn}
                                </h3>
                                {prog.tagBn && (
                                  <span className="text-[10.5px] font-bold text-teal-700 dark:text-teal-400">
                                    · {prog.tagBn}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium line-clamp-1">
                                {prog.descriptionBn}
                              </p>
                            </div>
                          </div>

                          <div
                            className="flex items-center gap-1.5 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {isAdmin && (
                              <>
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => handleMoveSyllabusOrder('program', programs, idx, -1, setPrograms)}
                                  className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                                  title="উপরে নিন"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === programs.length - 1}
                                  onClick={() => handleMoveSyllabusOrder('program', programs, idx, 1, setPrograms)}
                                  className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                                  title="নিচে নিন"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEntityEditor('program', prog)}
                                  className="w-7.5 h-7.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-teal-50 hover:text-teal-700 flex items-center justify-center cursor-pointer"
                                  title="পাঠ্যক্রম এডিট"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteConfirm({
                                      kind: 'program',
                                      id: prog.id,
                                      titleBn: prog.nameBn,
                                    })
                                  }
                                  className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                                  title="পাঠ্যক্রম মুছুন"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => setSelectedProgram(prog)}
                              className="inline-flex items-center gap-1 text-slate-400 dark:text-slate-500 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors cursor-pointer"
                              aria-label="সিলেবাস দেখুন"
                            >
                              <span className="text-[11px] font-bold hidden sm:inline">সিলেবাস দেখুন</span>
                              <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                            </button>
                          </div>
                        </motion.div>
                      ))
                    ) : (
                      <div className="p-6 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-[#27354F] text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
                        <p className="font-bold text-slate-700 dark:text-slate-200">
                          এই বিভাগে এখনো কোনো পাঠ্যক্রম যোগ করা হয়নি।
                        </p>
                        {isAdmin ? (
                          <button
                            type="button"
                            onClick={() => openEntityEditor('program', null)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>নতুন পাঠ্যক্রম যোগ করুন</span>
                          </button>
                        ) : (
                          <p>অন্য একটি এডুকেশন লেভেল নির্বাচন করুন।</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {/* TOAST */}
      {toastMessage && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[90] bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2 border border-slate-700">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ADMIN HIERARCHY ADD/EDIT MODAL (ALL 7 TIERS) */}
      {isAdmin && (
        <UniversalModal
          isOpen={editorState.open}
          onClose={() => setEditorState((prev) => ({ ...prev, open: false }))}
          title={
            editorState.editing
              ? `${KIND_LABELS[editorState.kind].single} সম্পাদনা`
              : `নতুন ${KIND_LABELS[editorState.kind].single} যোগ`
          }
          subtitle="সিলেবাস হায়ারার্কি ম্যানেজার"
          badge="অ্যাডমিন"
          themeColor="blue"
          maxWidth="md"
          zIndex={85}
          icon={<Layers className="w-5 h-5" />}
          footer={
            <div className="flex items-center justify-end gap-2 w-full">
              <button
                type="button"
                onClick={() => setEditorState((prev) => ({ ...prev, open: false }))}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                form="syllabus-hierarchy-editor-form"
                disabled={savingEntity}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingEntity ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}</span>
              </button>
            </div>
          }
        >
          <form
            id="syllabus-hierarchy-editor-form"
            onSubmit={handleSaveEntity}
            className="space-y-3.5 font-hind"
          >
            {/* Primary Naming Group */}
            <div className="p-3 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2.5">
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  বাংলা নাম / শিরোনাম *
                </label>
                <input
                  type="text"
                  required
                  value={formNameBn}
                  onChange={(e) => setFormNameBn(e.target.value)}
                  placeholder={KIND_LABELS[editorState.kind].placeholderBn}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  ইংরেজি নাম (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={formNameEn}
                  onChange={(e) => setFormNameEn(e.target.value)}
                  placeholder={KIND_LABELS[editorState.kind].placeholderEn}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-english text-slate-900 dark:text-white placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Structured Attributes Group */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  {editorState.kind === 'chapter' ? 'অধ্যায় নম্বর' : 'ক্রম (Order)'}
                </label>
                <input
                  type="number"
                  min={1}
                  value={formOrder}
                  onChange={(e) => setFormOrder(e.target.value)}
                  placeholder="1"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400/35 outline-none focus:border-blue-500 tabular-nums"
                />
              </div>

              {(editorState.kind === 'level' ||
                editorState.kind === 'program' ||
                editorState.kind === 'subject' ||
                editorState.kind === 'subtopic') && (
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    {editorState.kind === 'subject'
                      ? 'বিষয় কোড'
                      : editorState.kind === 'subtopic'
                      ? 'অংশ / খণ্ড'
                      : 'সংক্ষিপ্ত ট্যাগ'}
                  </label>
                  <input
                    type="text"
                    value={formBadgeOrTag}
                    onChange={(e) => setFormBadgeOrTag(e.target.value)}
                    placeholder={
                      editorState.kind === 'subject'
                        ? 'যেমন: ১০১'
                        : editorState.kind === 'level'
                        ? 'যেমন: ১ম–৫ম'
                        : 'যেমন: বোর্ড পরীক্ষা'
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder:text-slate-400/35 outline-none focus:border-blue-500"
                  />
                </div>
              )}

              {(editorState.kind === 'topic' ||
                editorState.kind === 'subject' ||
                editorState.kind === 'subtopic') && (
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    {editorState.kind === 'topic' ? 'সময় (মিনিট)' : 'প্রশ্ন সংখ্যা'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formExtraNum}
                    onChange={(e) => setFormExtraNum(e.target.value)}
                    placeholder={editorState.kind === 'topic' ? '25' : '50'}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400/35 outline-none focus:border-blue-500 tabular-nums"
                  />
                </div>
              )}

              {(editorState.kind === 'level' ||
                editorState.kind === 'program' ||
                editorState.kind === 'subject') && (
                <div className={editorState.kind === 'subject' ? 'col-span-2' : ''}>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    ক্যাটাগরি ধরন
                  </label>
                  <AutoPositionSelect
                    value={formTypeOrCat}
                    onChange={(v) => setFormTypeOrCat(String(v))}
                    options={[
                      { value: 'academic', label: 'একাডেমিক (Academic)' },
                      { value: 'admission', label: 'ভর্তি পরীক্ষা (Admission)' },
                      { value: 'job', label: 'চাকরি ও বিসিএস (Job)' },
                      { value: 'class', label: 'শ্রেণি কার্যক্রম (Class)' },
                    ]}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                    ariaLabel="ক্যাটাগরি ধরন"
                  />
                </div>
              )}
            </div>

            {/* Description */}
            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                সংক্ষিপ্ত বিবরণ / নোট (ঐচ্ছিক)
              </label>
              <textarea
                rows={2}
                value={formDescBn}
                onChange={(e) => setFormDescBn(e.target.value)}
                placeholder="বিস্তারিত বিবরণ বা নির্দেশনা..."
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 outline-none focus:border-blue-500"
              />
            </div>
          </form>
        </UniversalModal>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {isAdmin && (
        <UniversalModal
          isOpen={Boolean(deleteConfirm)}
          onClose={() => setDeleteConfirm(null)}
          title="মুছে ফেলার নিশ্চিতকরণ"
          themeColor="rose"
          maxWidth="sm"
          zIndex={90}
          icon={<Trash2 className="w-5 h-5" />}
          footer={
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={deletingEntity}
                onClick={handleConfirmDeleteEntity}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {deletingEntity ? 'মুছছে...' : 'মুছে ফেলুন'}
              </button>
            </div>
          }
        >
          <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
            আপনি কি নিশ্চিতভাবে{' '}
            <strong className="text-slate-900 dark:text-white">
              “{deleteConfirm?.titleBn}”
            </strong>{' '}
            মুছে ফেলতে চান?
          </p>
        </UniversalModal>
      )}
    </div>
  );
};
