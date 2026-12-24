import React, { useState, useEffect } from 'react';
import {
  ChevronRight,
  ChevronDown,
  Briefcase,
  BookOpen,
  Bookmark,
  Sparkles,
  Users,
  CreditCard,
  HelpCircle,
  RotateCw,
  X,
  Search,
  FileText,
  LayoutGrid,
  CheckSquare,
  Minimize2,
  Shuffle,
  Check,
  RotateCcw,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  Plus,
  Edit2,
  Trash2,
  ArrowUp,
  ArrowDown,
  ExternalLink,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  jobSolutionCategories,
  subjectPrepFormat2Data,
  chapterPrepFormat4Data,
  recentAffairsFormat5Data,
  studyRoomFormat6Data,
  allFeaturesFormatGData,
  CategoryCardData,
  SectionFeatureItem,
  FormatGFeatureItem,
} from '../../data/hasibLearnExamSectionsData';
import { ScreenType, Subject } from '../../types';
import { subjectsData } from '../../data/mockData';
import { CategoryHubContext } from '../pages/DynamicCategoryHubScreen';
import { UniversalModal } from '../common/UniversalModal';
import { useAdminEdit } from '../../context/AdminEditContext';
import { cmsService } from '../../services/cmsService';
import { EditableElement } from '../cms/EditableElement';
import { DynamicCmsIcon } from '../cms/DynamicCmsIcon';
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';
import { UniversalFormatEditorModal } from '../admin/universal/UniversalFormatEditorModal';
import { flashcardService, FlashcardSet, FlashcardItem } from '../../services/flashcardService';
import { AdminFlashcardEditorModal } from '../admin/flashcard/AdminFlashcardEditorModal';
import { Settings } from 'lucide-react';
import { authService } from '../../services/authService';
import { universalFormatService } from '../../services/universalFormatService';
import { toBengaliDigits } from '../../services/bcsPreliminaryService';
import { getQuestionDedupKey } from '../../utils/questionDedup';
import { DEFAULT_CONFUSION_FORMAT_SEED } from '../../data/subjectPrepSeed';
import {
  boardBooksService,
  ManagedBoardClass,
  ManagedBoardBook,
  ManagedBoardChapter,
} from '../../services/boardBooksService';
import {
  AdminBoardBookModal,
  BoardBookEditorTarget,
} from '../admin/boardbooks/AdminBoardBookModal';
import { HomeSectionItemModal, HomeSectionCardTarget } from './HomeSectionItemModal';
import { CmsElementConfig } from '../../types/cms';

interface HasibLearnHomeSectionsProps {
  onNavigate: (screen: ScreenType) => void;
  onSelectSubject?: (subject: Subject) => void;
  onOpenCategoryHub?: (ctx: CategoryHubContext) => void;
}

export const HasibLearnHomeSections: React.FC<HasibLearnHomeSectionsProps> = ({
  onNavigate,
  onSelectSubject,
  onOpenCategoryHub,
}) => {
  // Expand / Collapse state for each format - persisted across Back navigation until toggled via আরো / সংক্ষেপ
  const EXPANDED_STORAGE_KEY = 'hasiblearn_home_expanded_sections_v1';
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>(() => {
    const defaults: Record<string, boolean> = {
      board_books: false,
      job_solution: false,
      format_2: false,
      format_4: false,
      format_5: false,
      format_6: false,
      all_features: false,
    };
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(EXPANDED_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            return { ...defaults, ...parsed };
          }
        }
      }
    } catch {}
    return defaults;
  });

  const toggleSection = (key: string) => {
    setExpandedSections((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(EXPANDED_STORAGE_KEY, JSON.stringify(next));
        }
      } catch {}
      return next;
    });
  };

  const { isAdmin, isPreviewMode, isEditModeActive } = useAdminEdit();
  const [, setFormatSyncTick] = useState(0);
  const [boardClasses, setBoardClasses] = useState<ManagedBoardClass[]>(() =>
    boardBooksService.getClasses(isAdmin || isEditModeActive)
  );

  useEffect(() => {
    setBoardClasses(boardBooksService.getClasses(isAdmin || isEditModeActive));
    const unsubBoard = boardBooksService.subscribe(() => {
      setBoardClasses(boardBooksService.getClasses(isAdmin || isEditModeActive));
    });
    const unsubFormats = universalFormatService.subscribe(() => {
      setFormatSyncTick((v) => v + 1);
    });
    const unsubCms = cmsService.subscribe(() => {
      setFormatSyncTick((v) => v + 1);
    });
    [
      'home_job_solution',
      'home_subject_prep',
      'home_chapter_prep',
      'home_recent_affairs',
      'home_study_room',
      'home_all_features',
    ].forEach((pk) => {
      cmsService.getPageConfig(pk).catch(() => {});
    });
    return () => {
      unsubBoard();
      unsubFormats();
      unsubCms();
    };
  }, [isAdmin, isEditModeActive]);

  const [sectionItemTarget, setSectionItemTarget] = useState<HomeSectionCardTarget | null>(null);
  const [sectionDeleteTarget, setSectionDeleteTarget] = useState<{
    pageKey: string;
    sectionTitleBn: string;
    id: string;
    titleBn: string;
  } | null>(null);

  const handleToggleHomeSectionItemHidden = async (
    pageKey: string,
    sectionTitleBn: string,
    item: any
  ) => {
    const currentlyHidden = Boolean(item._isHidden);
    const elem: CmsElementConfig = {
      id: item.id,
      pageKey,
      elementKey: item.id,
      type: 'structure',
      titleBn: item.titleBn,
      subtitleBn: item.subtitleBn || item.questionCountBn || '',
      icon: item.iconName || 'Sparkles',
      badgeText: item.badge || item.badgeText,
      visibility: currentlyHidden,
      order: item._order,
    };
    const ok = await cmsService.saveElement(elem, {
      pageKey,
      pageTitleBn: sectionTitleBn,
      pageType: 'home',
    });
    if (ok) {
      showBoardToast(
        currentlyHidden
          ? `"${item.titleBn}" দৃশ্যমান করা হয়েছে।`
          : `"${item.titleBn}" লুকানো হয়েছে।`
      );
      setFormatSyncTick((v) => v + 1);
    }
  };

  const handleMoveHomeSectionItem = async (
    pageKey: string,
    sectionTitleBn: string,
    list: any[],
    idx: number,
    delta: -1 | 1
  ) => {
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const reordered = [...list];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, moved);

    // Atomically upsert & reorder all items in a single request so parallel writes never clobber each other
    const orderedIds = reordered.map((entry) => entry.id);
    const fullElements = reordered.map((entry, orderIdx) => ({
      id: entry.id,
      pageKey,
      elementKey: entry.id,
      type: 'structure' as const,
      titleBn: entry.titleBn,
      subtitleBn: entry.subtitleBn || entry.questionCountBn || '',
      icon: entry.iconName || 'Sparkles',
      badgeText: entry.badge || entry.badgeText,
      visibility: !entry._isHidden,
      order: orderIdx + 1,
    }));

    const ok = await cmsService.reorderElements(pageKey, orderedIds, fullElements, {
      pageKey,
      pageTitleBn: sectionTitleBn,
      pageType: 'home',
    });
    setFormatSyncTick((v) => v + 1);
    if (ok) {
      showBoardToast('ক্রম সফলভাবে সংরক্ষিত হয়েছে।');
    } else {
      showBoardToast('ক্রম সংরক্ষণ করা যায়নি! পুনরায় চেষ্টা করুন।');
    }
  };

  const handleConfirmDeleteSectionItem = async () => {
    if (!sectionDeleteTarget) return;
    const ok = await cmsService.deleteElement(
      sectionDeleteTarget.id,
      sectionDeleteTarget.pageKey,
      sectionDeleteTarget.sectionTitleBn
    );
    setSectionDeleteTarget(null);
    if (ok) {
      setFormatSyncTick((v) => v + 1);
      showBoardToast(`"${sectionDeleteTarget.titleBn}" মুছে ফেলা হয়েছে।`);
    }
  };

  const getDynamicJobQuestionCountLabel = (cardId: string): string => {
    const allJobFormats = universalFormatService.getAllFormats(isAdmin, 'job_solution');
    const seenKeys = new Set<string>();
    const matchesCard = (f: typeof allJobFormats[number]): boolean => {
      if (cardId === 'job_bcs_preli') {
        return f.id === 'fmt_job_bcs_preli' || f.id.startsWith('bcs_') || f.metadata?.section === 'bcs_preli';
      }
      if (cardId === 'job_teacher_recruit') {
        return f.id === 'fmt_job_teacher_recruit' || f.id.startsWith('tr_') || f.metadata?.section === 'teacher_recruitment';
      }
      if (cardId === 'job_bank_jobs') {
        return f.id === 'fmt_job_bank_jobs' || f.id.startsWith('bank_') || f.metadata?.section === 'bank_jobs';
      }
      if (cardId === 'job_ministries') {
        return f.id === 'fmt_job_ministries' || f.id.startsWith('min_') || f.metadata?.section === 'ministries';
      }
      if (cardId === 'job_edu_officer') {
        return f.id === 'fmt_job_edu_officer' || f.id.startsWith('edu_') || f.metadata?.section === 'edu_officer';
      }
      if (cardId === 'job_judicial') {
        return f.id === 'fmt_job_judicial' || f.id.startsWith('jud_') || f.metadata?.section === 'judicial';
      }
      if (cardId === 'job_admission') {
        return f.id === 'fmt_job_admission' || f.id.startsWith('adm_') || f.metadata?.section === 'admission';
      }
      return f.id === cardId || f.key === cardId;
    };

    allJobFormats.filter(matchesCard).forEach((fmt) => {
      (fmt.questions || []).forEach((q) => {
        if (q && !q.isDeleted && (isAdmin || (q.status || 'published') === 'published')) {
          seenKeys.add(getQuestionDedupKey(q));
        }
      });
    });

    return `মোট প্রশ্ন: ${toBengaliDigits(seenKeys.size)} টি`;
  };

  const SUBJECT_FILTER_TO_KEYS: Record<string, { subjectKey: string; prefixes: string[]; exactIds: string[] }> = {
    bangla: { subjectKey: 'subj_prep_bangla', prefixes: ['sp_bangla_'], exactIds: ['bcs_subj_bangla'] },
    english: { subjectKey: 'subj_prep_english', prefixes: ['sp_english_'], exactIds: ['bcs_subj_english'] },
    math: { subjectKey: 'subj_prep_math', prefixes: ['sp_math_'], exactIds: ['bcs_subj_math'] },
    bangladesh: { subjectKey: 'subj_prep_bangladesh', prefixes: ['sp_bd_', 'sp_bangladesh_'], exactIds: ['bcs_subj_bangladesh'] },
    international: { subjectKey: 'subj_prep_international', prefixes: ['sp_intl_', 'sp_international_'], exactIds: ['bcs_subj_international'] },
    science: { subjectKey: 'subj_prep_science', prefixes: ['sp_science_'], exactIds: ['bcs_subj_science'] },
    ict: { subjectKey: 'subj_prep_ict', prefixes: ['sp_ict_'], exactIds: ['bcs_subj_ict'] },
    ethics: { subjectKey: 'subj_prep_ethics', prefixes: ['sp_ethics_'], exactIds: ['bcs_subj_ethics'] },
    geography: { subjectKey: 'subj_prep_geography', prefixes: ['sp_geo_', 'sp_geography_'], exactIds: ['bcs_subj_geography'] },
    general_knowledge: { subjectKey: 'subj_prep_gk', prefixes: ['sp_gk_'], exactIds: ['bcs_subj_gk'] },
    mental_ability: { subjectKey: 'subj_prep_mental', prefixes: ['sp_mental_'], exactIds: ['bcs_subj_mental'] },
    law: { subjectKey: 'subj_prep_law', prefixes: ['sp_law_'], exactIds: ['bcs_subj_law'] },
    recent: { subjectKey: 'subj_prep_recent', prefixes: ['sp_recent_', 'recent_'], exactIds: ['bcs_subj_recent'] },
  };

  const CARD_ID_TO_FILTER: Record<string, string> = {
    f2_bangla: 'bangla',
    f4_bangla: 'bangla',
    f2_english: 'english',
    f4_english: 'english',
    f2_math: 'math',
    f4_math: 'math',
    f2_bd_affairs: 'bangladesh',
    f4_bd_affairs: 'bangladesh',
    f2_intl_affairs: 'international',
    f4_intl_affairs: 'international',
    f2_general_science: 'science',
    f4_general_science: 'science',
    f2_ict: 'ict',
    f4_ict: 'ict',
    f2_ethics: 'ethics',
    f4_ethics: 'ethics',
    f2_geography: 'geography',
    f4_geography: 'geography',
    f2_gk: 'general_knowledge',
    f4_gk: 'general_knowledge',
    f2_mental_ability: 'mental_ability',
    f4_mental_ability: 'mental_ability',
    f2_law: 'law',
    f4_current_affairs: 'recent',
  };

  const getDynamicFormatQuestionCountLabel = (cardId: string, filterParam?: string): string => {
    const allFormats = universalFormatService.getAllFormats(isAdmin);
    const resolvedFilter = filterParam || CARD_ID_TO_FILTER[cardId];
    const mapped = resolvedFilter ? SUBJECT_FILTER_TO_KEYS[resolvedFilter] : undefined;
    const seenKeys = new Set<string>();

    allFormats.forEach((fmt) => {
      const meta = fmt.metadata || {};
      const fmtId = String(fmt.id || '');
      const fmtKey = String(fmt.key || '');
      const matches =
        fmtId === cardId ||
        fmtKey === cardId ||
        fmtId === `fmt_${cardId}` ||
        meta.categoryId === cardId ||
        meta.section === cardId ||
        (resolvedFilter && meta.subjectId === resolvedFilter) ||
        (mapped &&
          (meta.subjectKey === mapped.subjectKey ||
            mapped.exactIds.includes(fmtId) ||
            mapped.exactIds.includes(fmtKey) ||
            mapped.prefixes.some((p) => fmtId.startsWith(p) || fmtKey.startsWith(p))));

      if (matches) {
        (fmt.questions || []).forEach((q) => {
          if (q && !q.isDeleted && (isAdmin || (q.status || 'published') === 'published')) {
            seenKeys.add(getQuestionDedupKey(q));
          }
        });
      }
    });

    return `প্রশ্ন ${toBengaliDigits(seenKeys.size)} টি`;
  };

  const liveJobSolution = cmsService
    .mergeContentList('home_job_solution', jobSolutionCategories, {
      isAdmin,
      typeFilter: 'structure',
      itemMapper: (elem) => ({
        id: elem.id,
        titleBn: elem.titleBn,
        questionCountBn: elem.subtitleBn || 'মোট প্রশ্ন: ০ টি',
        icon: Briefcase,
        iconName: elem.icon || 'Briefcase',
        categoryKey: elem.elementKey,
      } as any),
    })
    .map((item) => ({
      ...item,
      questionCountBn: getDynamicJobQuestionCountLabel(item.id),
    }));

  const liveSubjectPrep = cmsService
    .mergeContentList('home_subject_prep', subjectPrepFormat2Data, {
      isAdmin,
      typeFilter: 'structure',
      itemMapper: (elem) => ({
        id: elem.id,
        titleBn: elem.titleBn,
        subtitleBn: elem.subtitleBn || 'প্রশ্ন ০ টি',
        icon: BookOpen,
        iconName: elem.icon || 'BookOpen',
        badge: elem.badgeText,
        filterParam: CARD_ID_TO_FILTER[elem.id],
      } as any),
    })
    .map((item) => ({
      ...item,
      questionCountBn: getDynamicFormatQuestionCountLabel(item.id, item.filterParam),
    }));

  const liveChapterPrep = cmsService
    .mergeContentList('home_chapter_prep', chapterPrepFormat4Data, {
      isAdmin,
      typeFilter: 'structure',
      itemMapper: (elem) => ({
        id: elem.id,
        titleBn: elem.titleBn,
        subtitleBn: elem.subtitleBn || 'প্রশ্ন ০ টি',
        icon: Bookmark,
        iconName: elem.icon || 'Bookmark',
        badge: elem.badgeText,
        filterParam: CARD_ID_TO_FILTER[elem.id],
      } as any),
    })
    .map((item) => ({
      ...item,
      questionCountBn: getDynamicFormatQuestionCountLabel(item.id, item.filterParam),
    }));

  const liveRecentAffairs = cmsService.mergeContentList('home_recent_affairs', recentAffairsFormat5Data, {
    isAdmin,
    typeFilter: 'structure',
    itemMapper: (elem) => ({
      id: elem.id,
      titleBn: elem.titleBn,
      subtitleBn: elem.subtitleBn || 'সাম্প্রতিক আপডেট',
      icon: Sparkles,
      iconName: elem.icon || 'Sparkles',
      badge: elem.badgeText,
    } as any),
  });

  const liveStudyRoom = cmsService.mergeContentList('home_study_room', studyRoomFormat6Data, {
    isAdmin,
    typeFilter: 'structure',
    itemMapper: (elem) => ({
      id: elem.id,
      titleBn: elem.titleBn,
      subtitleBn: elem.subtitleBn || 'লাইভ ও আলোচনা',
      icon: Users,
      iconName: elem.icon || 'Users',
      badge: elem.badgeText,
    } as any),
  });

  const liveAllFeatures = cmsService.mergeContentList('home_all_features', allFeaturesFormatGData, {
    isAdmin,
    typeFilter: 'structure',
    itemMapper: (elem) => ({
      id: elem.id,
      titleBn: elem.titleBn,
      subtitleBn: elem.subtitleBn || 'স্মার্ট টুলস',
      icon: Sparkles,
      iconName: elem.icon || 'LayoutGrid',
      iconBgColor: '#EEF2FF',
      iconColor: '#4F46E5',
    } as any),
  });

  const rawConfusionQuestions = universalFormatService
    .getAllFormats(isAdmin)
    .filter(
      (f) =>
        f.id.includes('confusion') ||
        (f.key || '').includes('confusion') ||
        f.metadata?.subjectKey === 'f6_confusion'
    )
    .flatMap((f) =>
      (f.questions || [])
        .filter((q) => q && !q.isDeleted && (isAdmin || (q.status || 'published') === 'published'))
        .map((q) => ({ ...q, formatTitle: f.titleBn }))
    );

  const confusionQuestions =
    rawConfusionQuestions.length > 0
      ? rawConfusionQuestions
      : DEFAULT_CONFUSION_FORMAT_SEED.questions.map((q) => ({
          ...q,
          formatTitle: DEFAULT_CONFUSION_FORMAT_SEED.titleBn,
        }));

  // Board Books Interactive Modal & Admin State
  const [selectedBoardClassId, setSelectedBoardClassId] = useState<string | null>(null);
  const selectedBoardClass = selectedBoardClassId
    ? boardClasses.find((c) => c.id === selectedBoardClassId) || null
    : null;
  const [boardBookSearch, setBoardBookSearch] = useState<string>('');
  const [expandedBookId, setExpandedBookId] = useState<string | null>(null);
  const [boardEditorTarget, setBoardEditorTarget] = useState<BoardBookEditorTarget | null>(null);
  const [boardDeleteTarget, setBoardDeleteTarget] = useState<
    | { kind: 'class'; classId: string; titleBn: string }
    | { kind: 'book'; classId: string; bookId: string; titleBn: string }
    | { kind: 'chapter'; classId: string; bookId: string; chapterId: string; titleBn: string }
    | null
  >(null);
  const [selectedBoardChapterDetail, setSelectedBoardChapterDetail] = useState<{
    classItem: ManagedBoardClass;
    book: ManagedBoardBook;
    chapter: ManagedBoardChapter;
  } | null>(null);
  const [boardToast, setBoardToast] = useState<string | null>(null);
  const showBoardToast = (msg: string) => {
    setBoardToast(msg);
    setTimeout(() => setBoardToast(null), 2600);
  };

  // Interactive Modals State
  const [activeModal, setActiveModal] = useState<'flashcards' | 'confusion' | null>(null);
  const [isConfusionEditorOpen, setIsConfusionEditorOpen] = useState(false);

  // Confusion modal interactive state
  const [confusionSearch, setConfusionSearch] = useState('');
  const [confusionSubjectFilter, setConfusionSubjectFilter] = useState<string>('all');
  const [confusionQuizMode, setConfusionQuizMode] = useState<boolean>(false);
  const [confusionSelectedOpts, setConfusionSelectedOpts] = useState<Record<string, number>>({});
  const [confusionRevealedMap, setConfusionRevealedMap] = useState<Record<string, boolean>>({});

  // Dynamic Flashcards state
  const [currentFlashcardIdx, setCurrentFlashcardIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isAdminFlashcardOpen, setIsAdminFlashcardOpen] = useState(false);
  const [activeSetId, setActiveSetId] = useState<string>('');
  const [flashcardSets, setFlashcardSets] = useState<FlashcardSet[]>([]);
  const [flashcardsData, setFlashcardsData] = useState<FlashcardItem[]>([]);

  const MASTERY_KEY = 'hl_flashcard_mastery_v1';
  const [flashcardMastery, setFlashcardMastery] = useState<{ known: string[]; review: string[] }>(() => {
    try {
      const raw = localStorage.getItem(MASTERY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.known) && Array.isArray(parsed.review)) {
          return parsed;
        }
      }
    } catch {}
    return { known: [], review: [] };
  });

  const markFlashcardStatus = (cardId: string, status: 'known' | 'review') => {
    setFlashcardMastery((prev) => {
      const known = prev.known.filter((id) => id !== cardId);
      const review = prev.review.filter((id) => id !== cardId);
      if (status === 'known') known.push(cardId);
      else review.push(cardId);
      const next = { known, review };
      try {
        localStorage.setItem(MASTERY_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const shuffleFlashcards = () => {
    setFlashcardsData((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    });
    setCurrentFlashcardIdx(0);
    setIsFlipped(false);
  };

  const loadHomeFlashcards = () => {
    const sets = flashcardService.getAllSets(false);
    setFlashcardSets(sets);
    const selected = activeSetId && sets.some((s) => s.id === activeSetId) ? activeSetId : sets[0]?.id || '';
    setActiveSetId(selected);
    if (selected) {
      setFlashcardsData(flashcardService.getCardsBySet(selected, false));
    }
  };

  useEffect(() => {
    loadHomeFlashcards();
    const unsub = flashcardService.subscribe(() => {
      loadHomeFlashcards();
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (activeSetId) {
      setFlashcardsData(flashcardService.getCardsBySet(activeSetId, false));
      setCurrentFlashcardIdx(0);
      setIsFlipped(false);
    }
  }, [activeSetId]);

  // Helper to match and select subject if available
  const handleSubjectSelection = (item: CategoryCardData, targetScreen: ScreenType = 'chapters') => {
    const rawKey = String(item.filterParam || '').trim().toLowerCase();
    const matched = rawKey
      ? subjectsData.find(
          (s) =>
            s &&
            (s.id?.toLowerCase() === rawKey ||
              s.nameEn?.toLowerCase() === rawKey ||
              s.nameBn === item.filterParam)
        )
      : undefined;
    const resolved = matched || subjectsData[0];
    if (resolved && onSelectSubject) {
      onSelectSubject(resolved);
    }
    onNavigate(targetScreen);
  };

  // Click handler for Format 1 (জব সমাধান — সকল নিবেদিত সেকশন)
  const handleJobSolutionClick = (cat: CategoryCardData) => {
    if (cat.id === 'job_bcs_preli') {
      onNavigate('bcs_preli');
      return;
    }
    if (cat.id === 'job_teacher_recruit') {
      onNavigate('teacher_recruitment');
      return;
    }
    if (cat.id === 'job_bank_jobs') {
      onNavigate('bank_jobs');
      return;
    }
    if (cat.id === 'job_ministries') {
      onNavigate('ministries');
      return;
    }
    if (cat.id === 'job_edu_officer') {
      onNavigate('edu_officer');
      return;
    }
    if (cat.id === 'job_judicial') {
      onNavigate('judicial');
      return;
    }
    if (cat.id === 'job_admission') {
      onNavigate('admission');
      return;
    }
    if (onOpenCategoryHub) {
      onOpenCategoryHub({
        sectionType: 'job_solution',
        categoryId: cat.id,
        categoryTitle: cat.titleBn,
      });
    } else {
      onNavigate('category_hub');
    }
  };

  // Click handler for Format 2 (বিষয়ভিত্তিক প্রস্তুতি)
  const handleFormat2Click = (item: CategoryCardData) => {
    if (onOpenCategoryHub) {
      onOpenCategoryHub({
        sectionType: 'subject_prep',
        categoryId: item.id,
        categoryTitle: item.titleBn,
      });
    } else {
      handleSubjectSelection(item, 'chapters');
    }
  };

  // Click handler for Format 4 (অধ্যায় ভিত্তিক প্রস্তুতি)
  const handleFormat4Click = (item: CategoryCardData) => {
    if (onOpenCategoryHub) {
      onOpenCategoryHub({
        sectionType: 'chapter_prep',
        categoryId: item.id,
        categoryTitle: item.titleBn,
      });
    } else if (item.id === 'f4_current_affairs') {
      onNavigate('notes');
    } else {
      handleSubjectSelection(item, 'syllabus');
    }
  };

  // Click handler for Format 5 (স্পেশাল ফিচার)
  const handleFormat5Click = (item: SectionFeatureItem) => {
    if (onOpenCategoryHub) {
      onOpenCategoryHub({
        sectionType: 'recent_affairs',
        categoryId: item.id,
        categoryTitle: item.titleBn,
      });
    } else if (item.id === 'f5_recent_qa') {
      onNavigate('question_bank');
    } else if (item.id === 'f5_chapter_details') {
      onNavigate('syllabus');
    } else {
      onNavigate('notes');
    }
  };

  // Click handler for Format 6 (অনলাইন স্টাডি রুম)
  const handleFormat6Click = (item: SectionFeatureItem) => {
    if (item.id === 'f6_flashcards') {
      setCurrentFlashcardIdx(0);
      setIsFlipped(false);
      setActiveModal('flashcards');
    } else if (item.id === 'f6_confusion') {
      setActiveModal('confusion');
    } else if (item.id === 'f6_live_qa') {
      onNavigate('live_class');
    } else if (item.id === 'f6_create_mock') {
      onNavigate('custom_exam_creator');
    } else if (item.id === 'f6_combined_mock') {
      onNavigate('exam_hub');
    }
  };

  // Click handler for Format G (যাবতীয় ফিচার সমূহ)
  const handleFormatGClick = (item: FormatGFeatureItem) => {
    const canManageQuestions =
      (isAdmin || authService.isVerifiedTeacher(authService.getCurrentUserSync())) && !isPreviewMode;

    if (item.id === 'g_recent') {
      if (onOpenCategoryHub) {
        onOpenCategoryHub({
          sectionType: 'recent_affairs',
          categoryId: 'f5_current_affairs',
          categoryTitle: 'সাম্প্রতিক বিষয়াবলি',
        });
      } else {
        onNavigate('notes');
      }
    } else if (item.id === 'g_special_topics') {
      if (onOpenCategoryHub) {
        onOpenCategoryHub({
          sectionType: 'recent_affairs',
          categoryId: 'f5_special_topics',
          categoryTitle: 'স্পেশাল টপিক্স',
        });
      } else {
        onNavigate('notes');
      }
    } else if (item.id === 'g_create_test') {
      onNavigate('custom_exam_creator');
    } else if (item.id === 'g_with_explanation') {
      try {
        sessionStorage.setItem('hl_qbank_preset', 'with_explanation');
      } catch {}
      onNavigate('question_bank');
    } else if (item.id === 'g_correction') {
      try {
        sessionStorage.setItem('hl_qbank_preset', 'correction');
      } catch {}
      onNavigate('question_bank');
    } else if (item.id === 'g_question_edit') {
      if (canManageQuestions) {
        try {
          sessionStorage.setItem('hl_qcreator_preset', 'edit_mode');
        } catch {}
        onNavigate('question_creator');
      } else {
        try {
          sessionStorage.setItem('hl_qbank_preset', 'correction');
        } catch {}
        onNavigate('question_bank');
      }
    } else if (item.id === 'g_add_option') {
      if (canManageQuestions) {
        try {
          sessionStorage.setItem('hl_qcreator_preset', 'add_option');
        } catch {}
        onNavigate('question_creator');
      } else {
        try {
          sessionStorage.setItem('hl_qbank_preset', 'add_option_practice');
        } catch {}
        onNavigate('question_bank');
      }
    } else if (item.id === 'g_dynamic_qa') {
      try {
        sessionStorage.setItem('hl_qbank_preset', 'dynamic_qa');
      } catch {}
      onNavigate('question_bank');
    } else if (item.id === 'g_live_test') {
      onNavigate('exam_hub');
    } else if (item.id === 'g_live_qa') {
      onNavigate('live_class');
    } else if (item.id === 'g_confusion') {
      setActiveModal('confusion');
    } else if (item.id === 'g_job_notice') {
      try {
        sessionStorage.setItem('hl_notif_initial_filter', 'job_notice');
      } catch {}
      onNavigate('notifications');
    }
  };

  // Filtered books for selected class modal
  const filteredClassBooks = selectedBoardClass
    ? selectedBoardClass.books.filter((b) =>
        b.titleBn.toLowerCase().includes(boardBookSearch.toLowerCase()) ||
        b.subjectBn.toLowerCase().includes(boardBookSearch.toLowerCase())
      )
    : [];

  const formatGAccents = [
    { bg: 'linear-gradient(135deg, #DBEAFE, #E0F2FE)', color: '#1D4ED8', ring: 'rgba(59,130,246,0.3)' },
    { bg: 'linear-gradient(135deg, #FEF3C7, #FFEDD5)', color: '#D97706', ring: 'rgba(245,158,11,0.35)' },
    { bg: 'linear-gradient(135deg, #EDE9FE, #FAE8FF)', color: '#7C3AED', ring: 'rgba(139,92,246,0.3)' },
    { bg: 'linear-gradient(135deg, #D1FAE5, #CCFBF1)', color: '#059669', ring: 'rgba(16,185,129,0.3)' },
    { bg: 'linear-gradient(135deg, #FFE4E6, #FCE7F3)', color: '#E11D48', ring: 'rgba(244,63,94,0.3)' },
    { bg: 'linear-gradient(135deg, #E0E7FF, #DBEAFE)', color: '#4338CA', ring: 'rgba(99,102,241,0.3)' },
    { bg: 'linear-gradient(135deg, #CFFAFE, #E0F2FE)', color: '#0891B2', ring: 'rgba(6,182,212,0.3)' },
    { bg: 'linear-gradient(135deg, #FCE7F3, #EDE9FE)', color: '#C026D3', ring: 'rgba(192,38,211,0.3)' },
    { bg: 'linear-gradient(135deg, #FFEDD5, #FEF3C7)', color: '#EA580C', ring: 'rgba(234,88,12,0.3)' },
    { bg: 'linear-gradient(135deg, #ECFCCB, #D1FAE5)', color: '#15803D', ring: 'rgba(34,197,94,0.3)' },
    { bg: 'linear-gradient(135deg, #FEE2E2, #FFE4E6)', color: '#DC2626', ring: 'rgba(239,68,68,0.3)' },
    { bg: 'linear-gradient(135deg, #E0F2FE, #E0E7FF)', color: '#0284C7', ring: 'rgba(14,165,233,0.3)' },
  ];

  return (
    <div className="space-y-3 pt-0.5">
      {/* ========================================================================= */}
      {/* FORMAT A: 📚 বোর্ড বই (Premier Emerald & Forest Teal Theme) */}
      {/* ========================================================================= */}
      <EditableElement elementKey="home_board_books_section" titleBn="বোর্ড বই সেকশন" type="section" disableDirectClick>
      <section className="rounded-2xl bg-gradient-to-br from-[#DCFCE7] via-[#F2FFF8] to-[#CCFBF1] dark:from-[#08241D] dark:via-[#0D1E22] dark:to-[#08282B] border border-emerald-400/70 dark:border-emerald-600/50 p-2 sm:p-2.5 shadow-[0_6px_22px_rgba(5,150,105,0.14)]">
        <div className="rounded-xl bg-gradient-to-r from-emerald-600/15 via-teal-500/10 to-emerald-600/15 dark:from-emerald-800/50 dark:via-emerald-950/60 dark:to-teal-800/50 border border-emerald-300/80 dark:border-emerald-600/45 px-2 py-1.5 mb-2">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1">
            <div className="flex items-center justify-start gap-1 min-w-0">
              <FormatAdminManageButton formatKeyOrId="board_books" formatTitle="বোর্ড বই" />
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setBoardEditorTarget({ mode: 'class', editing: null })}
                  className="h-6 px-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold inline-flex items-center gap-0.5 shadow-2xs cursor-pointer shrink-0"
                  title="নতুন শ্রেণি যোগ করুন"
                >
                  <Plus className="w-3 h-3" />
                  <span className="hidden xs:inline">শ্রেণি</span>
                </button>
              )}
            </div>

            <div className="inline-flex items-center justify-center gap-1.5 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs shadow-emerald-500/30">
                <BookOpen className="w-3.5 h-3.5 stroke-[2.3]" />
              </div>
              <h3 className="text-[13.5px] sm:text-[15px] font-extrabold text-emerald-950 dark:text-emerald-50 tracking-tight leading-tight whitespace-nowrap">
                বোর্ড বই
              </h3>
            </div>

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => toggleSection('board_books')}
                className={`h-7 px-2 rounded-lg border inline-flex items-center gap-1 text-[10.5px] font-bold transition-all active:scale-95 cursor-pointer whitespace-nowrap shadow-[0_1px_4px_rgba(16,185,129,0.12)] ${
                  expandedSections.board_books
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 border-emerald-600 text-white'
                    : 'bg-gradient-to-r from-white to-emerald-50 hover:to-emerald-100 dark:from-[#132C26] dark:to-[#0F2421] border-emerald-300/90 dark:border-emerald-700/60 text-emerald-700 dark:text-emerald-300'
                }`}
                title={expandedSections.board_books ? 'সংক্ষেপ করুন' : `সব দেখুন (${boardClasses.length})`}
                aria-expanded={expandedSections.board_books}
              >
                <span>{expandedSections.board_books ? 'সংক্ষেপ' : `আরও ${toBengaliDigits(Math.max(0, boardClasses.length - 3))}`}</span>
                {expandedSections.board_books ? (
                  <Minimize2 className="w-3 h-3" />
                ) : (
                  <LayoutGrid className="w-3 h-3" />
                )}
              </button>
            </div>
          </div>

          <p className="mt-1 text-center text-[11px] sm:text-xs text-emerald-800/85 dark:text-emerald-300/90 font-semibold leading-snug truncate px-1">
            ১ম - ১০ম শ্রেণি (NCTB) · {toBengaliDigits(boardClasses.length)}টি শ্রেণি
          </p>
        </div>

        {boardToast && (
          <div className="mb-2 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-[11px] font-bold text-center shadow-xs">
            {boardToast}
          </div>
        )}

        <motion.div
          layout
          className="grid grid-cols-3 gap-1.5 sm:gap-2"
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          {(expandedSections.board_books ? boardClasses : boardClasses.slice(0, 3)).map(
            (cls, clsIdx) => {
              const Icon = cls.icon;
              return (
                <EditableElement
                  key={cls.id}
                  elementKey={`board_class_${cls.id}`}
                  titleBn={cls.titleBn}
                  type="card"
                  disableDirectClick
                  onCustomEdit={() => setBoardEditorTarget({ mode: 'class', editing: cls })}
                  onCustomDelete={() =>
                    setBoardDeleteTarget({ kind: 'class', classId: cls.id, titleBn: cls.titleBn })
                  }
                >
                  <motion.div
                    layout
                    onClick={() => {
                      setSelectedBoardClassId(cls.id);
                      setBoardBookSearch('');
                      setExpandedBookId(null);
                    }}
                    className={`group relative px-1.5 py-2 sm:px-2.5 sm:py-2.5 rounded-xl bg-gradient-to-b from-white via-[#FCFFFE] to-emerald-50/85 dark:from-[#142D28] dark:via-[#102521] dark:to-[#0C1D1A] border border-emerald-200/80 dark:border-emerald-700/45 shadow-[0_2px_8px_rgba(16,185,129,0.08)] hover:border-emerald-400 hover:shadow-[0_6px_14px_rgba(16,185,129,0.18)] transition-all duration-150 cursor-pointer active:scale-[0.97] flex flex-col items-center justify-center text-center min-h-[82px] sm:min-h-[90px] h-full ${
                      cls.isHidden ? 'opacity-65 border-dashed border-amber-400' : ''
                    }`}
                  >
                    <div className="absolute top-1 right-1 z-10 flex items-center gap-0.5">
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setBoardEditorTarget({ mode: 'class', editing: cls });
                          }}
                          className="p-1 rounded-md bg-white/90 dark:bg-slate-800/90 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-700/60 hover:bg-emerald-50 cursor-pointer"
                          title="শ্রেণি এডিট করুন"
                        >
                          <Edit2 className="w-2.5 h-2.5" />
                        </button>
                      )}
                      <FormatAdminManageButton formatKeyOrId={cls.id} formatTitle={cls.titleBn} />
                    </div>
                    {isAdmin && cls.isHidden && (
                      <span className="absolute top-1 left-1 text-[9px] font-bold px-1 rounded bg-amber-500 text-white">
                        লুকানো
                      </span>
                    )}
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-900/70 dark:to-teal-900/70 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-300/70 dark:ring-emerald-600/50 flex items-center justify-center mb-1 transition-transform duration-150 group-hover:scale-105 shrink-0">
                      <Icon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                    </div>
                    <h4 className="text-[11px] sm:text-[12px] font-bold text-slate-900 dark:text-slate-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors leading-tight line-clamp-2 break-words">
                      {cls.titleBn}
                    </h4>
                    <p className="mt-0.5 inline-flex items-center justify-center gap-0.5 text-[9.5px] sm:text-[10.5px] font-semibold text-emerald-700/85 dark:text-emerald-300/85 leading-tight max-w-full">
                      <CheckSquare className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="truncate">{cls.booksCountBn}</span>
                    </p>
                    {isAdmin && expandedSections.board_books && (
                      <div
                        className="mt-1.5 flex items-center justify-center gap-1 pt-1 border-t border-emerald-200/60 dark:border-emerald-800/50 w-full"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          disabled={clsIdx === 0}
                          onClick={() => boardBooksService.moveClass(cls.id, -1)}
                          className="p-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                          title="আগে নিন"
                        >
                          <ArrowUp className="w-2.5 h-2.5" />
                        </button>
                        <button
                          type="button"
                          disabled={clsIdx === boardClasses.length - 1}
                          onClick={() => boardBooksService.moveClass(cls.id, 1)}
                          className="p-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                          title="পরে নিন"
                        >
                          <ArrowDown className="w-2.5 h-2.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => boardBooksService.toggleClassHidden(cls.id)}
                          className="p-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 cursor-pointer"
                          title={cls.isHidden ? 'দৃশ্যমান করুন' : 'লুকান'}
                        >
                          {cls.isHidden ? <Eye className="w-2.5 h-2.5" /> : <EyeOff className="w-2.5 h-2.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setBoardDeleteTarget({ kind: 'class', classId: cls.id, titleBn: cls.titleBn })
                          }
                          className="p-0.5 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 cursor-pointer"
                          title="শ্রেণি মুছুন"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    )}
                  </motion.div>
                </EditableElement>
              );
            }
          )}
        </motion.div>
      </section>
      </EditableElement>

      {/* ========================================================================= */}
      {/* FORMAT B: 💼 জব সমাধান (Premier Royal Sapphire & Azure Blue Theme) */}
      {/* ========================================================================= */}
      <EditableElement elementKey="home_job_solution_section" titleBn="জব সমাধান সেকশন" type="section">
      <section className="rounded-2xl bg-gradient-to-br from-[#DBEAFE] via-[#F0F7FF] to-[#E0F2FE] dark:from-[#0A1A36] dark:via-[#0E182B] dark:to-[#0A223D] border border-blue-400/70 dark:border-blue-600/50 p-2 sm:p-2.5 shadow-[0_6px_22px_rgba(37,99,235,0.14)]">
        <div className="rounded-xl bg-gradient-to-r from-blue-600/15 via-sky-500/10 to-blue-600/15 dark:from-blue-800/50 dark:via-blue-950/60 dark:to-sky-800/50 border border-blue-300/80 dark:border-blue-600/45 px-2 py-1.5 mb-2">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1">
            <div className="flex items-center justify-start gap-1 min-w-0">
              <FormatAdminManageButton formatKeyOrId="job_solution" formatTitle="জব সমাধান" />
              {isAdmin && (
                <button
                  type="button"
                  onClick={() =>
                    setSectionItemTarget({
                      sectionPageKey: 'home_job_solution',
                      sectionTitleBn: 'জব সমাধান',
                      item: null,
                    })
                  }
                  className="h-6 px-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold inline-flex items-center gap-0.5 shadow-2xs cursor-pointer shrink-0"
                  title="নতুন বিভাগ যোগ করুন"
                >
                  <Plus className="w-3 h-3" />
                  <span className="hidden xs:inline">বিভাগ</span>
                </button>
              )}
            </div>

            <div className="inline-flex items-center justify-center gap-1.5 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-blue-600 to-sky-500 text-white flex items-center justify-center shrink-0 shadow-xs shadow-blue-500/30">
                <Briefcase className="w-3.5 h-3.5 stroke-[2.3]" />
              </div>
              <h3 className="text-[13.5px] sm:text-[15px] font-extrabold text-blue-950 dark:text-blue-50 tracking-tight leading-tight whitespace-nowrap">
                জব সমাধান
              </h3>
            </div>

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => toggleSection('job_solution')}
                className={`h-7 px-2 rounded-lg border inline-flex items-center gap-1 text-[10.5px] font-bold transition-all active:scale-95 cursor-pointer whitespace-nowrap shadow-[0_1px_4px_rgba(37,99,235,0.12)] ${
                  expandedSections.job_solution
                    ? 'bg-gradient-to-r from-blue-600 to-sky-500 border-blue-600 text-white'
                    : 'bg-gradient-to-r from-white to-blue-50 hover:to-blue-100 dark:from-[#152440] dark:to-[#101D34] border-blue-300/90 dark:border-blue-700/60 text-blue-700 dark:text-blue-300'
                }`}
                title={expandedSections.job_solution ? 'সংক্ষেপ করুন' : `সব দেখুন (${liveJobSolution.length})`}
                aria-expanded={expandedSections.job_solution}
              >
                <span>{expandedSections.job_solution ? 'সংক্ষেপ' : `আরও ${toBengaliDigits(Math.max(0, liveJobSolution.length - 3))}`}</span>
                {expandedSections.job_solution ? (
                  <Minimize2 className="w-3 h-3" />
                ) : (
                  <LayoutGrid className="w-3 h-3" />
                )}
              </button>
            </div>
          </div>

          <p className="mt-0.5 text-center text-[10px] sm:text-[10.5px] text-blue-800/80 dark:text-blue-300/90 font-semibold leading-tight truncate px-1">
            বিসিএস, ব্যাংক, প্রাথমিক শিক্ষক ও নিয়োগ · {toBengaliDigits(liveJobSolution.length)}টি বিভাগ
          </p>
        </div>

        <motion.div
          layout
          className="grid grid-cols-3 gap-1.5 sm:gap-2"
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          {(expandedSections.job_solution ? liveJobSolution : liveJobSolution.slice(0, 3)).map(
            (item, itemIdx) => {
              const Icon = item.icon;
              const isHiddenItem = Boolean((item as any)._isHidden);
              return (
                <EditableElement
                  key={item.id}
                  elementKey={item.id}
                  titleBn={item.titleBn}
                  type="structure"
                  disableDirectClick
                  onCustomEdit={() =>
                    setSectionItemTarget({
                      sectionPageKey: 'home_job_solution',
                      sectionTitleBn: 'জব সমাধান',
                      item: {
                        id: item.id,
                        titleBn: item.titleBn,
                        subtitleBn: (item as any).subtitleBn || item.questionCountBn,
                        iconName: (item as any).iconName || 'Briefcase',
                        badgeText: (item as any).badge,
                        isHidden: isHiddenItem,
                        order: (item as any)._order,
                      },
                    })
                  }
                  onCustomDelete={() =>
                    setSectionDeleteTarget({
                      pageKey: 'home_job_solution',
                      sectionTitleBn: 'জব সমাধান',
                      id: item.id,
                      titleBn: item.titleBn,
                    })
                  }
                  initialData={{
                    id: item.id,
                    titleBn: item.titleBn,
                    subtitleBn: item.questionCountBn,
                    icon: (item as any).iconName || 'Briefcase',
                    visibility: !isHiddenItem,
                  }}
                >
                  <motion.div
                    layout
                    onClick={() => handleJobSolutionClick(item)}
                    className={`group relative px-1 pb-2 ${isAdmin ? 'pt-6' : 'pt-2'} sm:px-2 sm:py-2 rounded-xl bg-gradient-to-b from-white via-[#FCFDFE] to-blue-50/85 dark:from-[#152542] dark:via-[#121F38] dark:to-[#0E192E] border border-blue-200/80 dark:border-blue-700/45 shadow-[0_2px_6px_rgba(37,99,235,0.06)] hover:border-blue-400 hover:shadow-[0_4px_12px_rgba(37,99,235,0.16)] transition-all duration-150 cursor-pointer active:scale-[0.97] flex flex-col items-center justify-center text-center min-h-[72px] sm:min-h-[80px] h-full ${
                      isHiddenItem ? 'opacity-65 border-dashed border-amber-400' : ''
                    }`}
                  >
                    <div className="absolute top-0.5 right-0.5 z-10 flex items-center gap-0.5">
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSectionItemTarget({
                              sectionPageKey: 'home_job_solution',
                              sectionTitleBn: 'জব সমাধান',
                              item: {
                                id: item.id,
                                titleBn: item.titleBn,
                                subtitleBn: (item as any).subtitleBn || item.questionCountBn,
                                iconName: (item as any).iconName || 'Briefcase',
                                badgeText: (item as any).badge,
                                isHidden: isHiddenItem,
                                order: (item as any)._order,
                              },
                            });
                          }}
                          className="p-0.5 rounded bg-white/95 dark:bg-slate-800/95 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-700/60 hover:bg-blue-50 cursor-pointer"
                          title="এডিট করুন"
                        >
                          <Edit2 className="w-2.5 h-2.5" />
                        </button>
                      )}
                      <FormatAdminManageButton formatKeyOrId={item.id} formatTitle={item.titleBn} />
                    </div>
                    {isAdmin && isHiddenItem && (
                      <span className="absolute top-0.5 left-0.5 text-[8.5px] font-bold px-1 rounded bg-amber-500 text-white">
                        লুকানো
                      </span>
                    )}
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-blue-100 to-sky-100 dark:from-blue-900/70 dark:to-sky-900/70 text-blue-700 dark:text-blue-300 ring-1 ring-blue-300/70 dark:ring-blue-600/50 flex items-center justify-center mb-1 transition-transform duration-150 group-hover:scale-105 shrink-0">
                      <DynamicCmsIcon iconName={(item as any).iconName} defaultIcon={Icon} className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-700 dark:text-blue-300" />
                    </div>
                    <h4 className="text-[10.5px] sm:text-[11.5px] font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-blue-300 transition-colors leading-tight line-clamp-2 break-words">
                      {item.titleBn}
                    </h4>
                    <p className="mt-0.5 inline-flex items-center justify-center gap-0.5 text-[9px] sm:text-[10px] font-semibold text-blue-700/85 dark:text-blue-300/85 leading-tight max-w-full tabular-nums">
                      <CheckSquare className="w-2.5 h-2.5 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span className="truncate">{item.questionCountBn}</span>
                    </p>
                    {isAdmin && expandedSections.job_solution && (
                      <div
                        className="mt-1.5 flex items-center justify-center gap-1 pt-1 border-t border-blue-200/60 dark:border-blue-800/50 w-full"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button type="button" disabled={itemIdx === 0} onClick={() => handleMoveHomeSectionItem('home_job_solution', 'জব সমাধান', liveJobSolution, itemIdx, -1)} className="p-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer" title="আগে নিন"><ArrowUp className="w-2.5 h-2.5" /></button>
                        <button type="button" disabled={itemIdx === liveJobSolution.length - 1} onClick={() => handleMoveHomeSectionItem('home_job_solution', 'জব সমাধান', liveJobSolution, itemIdx, 1)} className="p-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer" title="পরে নিন"><ArrowDown className="w-2.5 h-2.5" /></button>
                        <button type="button" onClick={() => handleToggleHomeSectionItemHidden('home_job_solution', 'জব সমাধান', item)} className="p-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 cursor-pointer" title={isHiddenItem ? 'দৃশ্যমান করুন' : 'লুকান'}>{isHiddenItem ? <Eye className="w-2.5 h-2.5" /> : <EyeOff className="w-2.5 h-2.5" />}</button>
                        <button type="button" onClick={() => setSectionDeleteTarget({ pageKey: 'home_job_solution', sectionTitleBn: 'জব সমাধান', id: item.id, titleBn: item.titleBn })} className="p-0.5 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 cursor-pointer" title="মুছুন"><Trash2 className="w-2.5 h-2.5" /></button>
                      </div>
                    )}
                  </motion.div>
                </EditableElement>
              );
            }
          )}
        </motion.div>
      </section>
      </EditableElement>

      {/* ========================================================================= */}
      {/* FORMAT C: বিষয়ভিত্তিক প্রস্তুতি (Premier Warm Amber Gold & Tangerine Theme) */}
      {/* ========================================================================= */}
      <EditableElement elementKey="home_subject_prep_section" titleBn="বিষয় ভিত্তিক প্রস্তুতি সেকশন" type="section">
      <section className="rounded-2xl bg-gradient-to-br from-[#FEF3C7] via-[#FFFBF0] to-[#FED7AA] dark:from-[#2A1907] dark:via-[#1E150F] dark:to-[#2B170A] border border-amber-400/75 dark:border-amber-600/50 p-2 sm:p-2.5 shadow-[0_6px_22px_rgba(217,119,6,0.14)]">
        <div className="rounded-xl bg-gradient-to-r from-amber-500/18 via-orange-400/10 to-amber-500/18 dark:from-amber-800/50 dark:via-amber-950/60 dark:to-orange-800/50 border border-amber-300/85 dark:border-amber-600/45 px-2 py-1.5 mb-2">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1">
            <div className="flex items-center justify-start gap-1 min-w-0">
              <FormatAdminManageButton formatKeyOrId="subject_prep" formatTitle="বিষয় ভিত্তিক প্রস্তুতি" />
              {isAdmin && (
                <button
                  type="button"
                  onClick={() =>
                    setSectionItemTarget({
                      sectionPageKey: 'home_subject_prep',
                      sectionTitleBn: 'বিষয় ভিত্তিক প্রস্তুতি',
                      item: null,
                    })
                  }
                  className="h-6 px-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold inline-flex items-center gap-0.5 shadow-2xs cursor-pointer shrink-0"
                  title="নতুন বিষয় যোগ করুন"
                >
                  <Plus className="w-3 h-3" />
                  <span className="hidden xs:inline">বিষয়</span>
                </button>
              )}
            </div>

            <div className="inline-flex items-center justify-center gap-1.5 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shrink-0 shadow-xs shadow-amber-500/30">
                <BookOpen className="w-3.5 h-3.5 stroke-[2.3]" />
              </div>
              <h3 className="text-[13.5px] sm:text-[15px] font-extrabold text-amber-950 dark:text-amber-50 tracking-tight leading-tight whitespace-nowrap">
                বিষয় ভিত্তিক প্রস্তুতি
              </h3>
            </div>

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => toggleSection('format_2')}
                className={`h-7 px-2 rounded-lg border inline-flex items-center gap-1 text-[10.5px] font-bold transition-all active:scale-95 cursor-pointer whitespace-nowrap shadow-[0_1px_4px_rgba(217,119,6,0.12)] ${
                  expandedSections.format_2
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 border-amber-600 text-white'
                    : 'bg-gradient-to-r from-white to-amber-50 hover:to-amber-100 dark:from-[#2C1F14] dark:to-[#22170F] border-amber-300/90 dark:border-amber-700/60 text-amber-700 dark:text-amber-300'
                }`}
                title={expandedSections.format_2 ? 'সংক্ষেপ করুন' : `সব দেখুন (${liveSubjectPrep.length})`}
                aria-expanded={expandedSections.format_2}
              >
                <span>{expandedSections.format_2 ? 'সংক্ষেপ' : `আরও ${toBengaliDigits(Math.max(0, liveSubjectPrep.length - 3))}`}</span>
                {expandedSections.format_2 ? (
                  <Minimize2 className="w-3 h-3" />
                ) : (
                  <LayoutGrid className="w-3 h-3" />
                )}
              </button>
            </div>
          </div>

          <p className="mt-0.5 text-center text-[10px] sm:text-[10.5px] text-amber-800/85 dark:text-amber-300/90 font-semibold leading-tight truncate px-1">
            মৌলিক বিষয় ভিত্তিক প্রস্তুতি · {toBengaliDigits(liveSubjectPrep.length)}টি বিষয়
          </p>
        </div>

        <motion.div
          layout
          className="grid grid-cols-3 gap-1.5 sm:gap-2"
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          {(expandedSections.format_2 ? liveSubjectPrep : liveSubjectPrep.slice(0, 3)).map(
            (item, itemIdx) => {
              const Icon = item.icon;
              const isHiddenItem = Boolean((item as any)._isHidden);
              return (
                <EditableElement
                  key={item.id}
                  elementKey={item.id}
                  titleBn={item.titleBn}
                  type="structure"
                  disableDirectClick
                  onCustomEdit={() =>
                    setSectionItemTarget({
                      sectionPageKey: 'home_subject_prep',
                      sectionTitleBn: 'বিষয় ভিত্তিক প্রস্তুতি',
                      item: {
                        id: item.id,
                        titleBn: item.titleBn,
                        subtitleBn: item.subtitleBn || item.questionCountBn,
                        iconName: (item as any).iconName || 'BookOpen',
                        badgeText: (item as any).badge,
                        isHidden: isHiddenItem,
                        order: (item as any)._order,
                      },
                    })
                  }
                  onCustomDelete={() =>
                    setSectionDeleteTarget({
                      pageKey: 'home_subject_prep',
                      sectionTitleBn: 'বিষয় ভিত্তিক প্রস্তুতি',
                      id: item.id,
                      titleBn: item.titleBn,
                    })
                  }
                  initialData={{
                    id: item.id,
                    titleBn: item.titleBn,
                    subtitleBn: item.subtitleBn || item.questionCountBn,
                    icon: (item as any).iconName || 'BookOpen',
                    visibility: !isHiddenItem,
                  }}
                >
                  <motion.div
                    layout
                    onClick={() => handleFormat2Click(item)}
                    className={`group relative px-1 pb-2 ${isAdmin ? 'pt-6' : 'pt-2'} sm:px-2 sm:py-2 rounded-xl bg-gradient-to-b from-white via-[#FFFDF9] to-amber-50/85 dark:from-[#291E14] dark:via-[#221911] dark:to-[#1A130D] border border-amber-200/85 dark:border-amber-700/45 shadow-[0_2px_6px_rgba(217,119,6,0.06)] hover:border-amber-400 hover:shadow-[0_4px_12px_rgba(217,119,6,0.16)] transition-all duration-150 cursor-pointer active:scale-[0.97] flex flex-col items-center justify-center text-center min-h-[72px] sm:min-h-[80px] h-full ${
                      isHiddenItem ? 'opacity-65 border-dashed border-amber-500' : ''
                    }`}
                  >
                    <div className="absolute top-0.5 right-0.5 z-10 flex items-center gap-0.5">
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSectionItemTarget({
                              sectionPageKey: 'home_subject_prep',
                              sectionTitleBn: 'বিষয় ভিত্তিক প্রস্তুতি',
                              item: {
                                id: item.id,
                                titleBn: item.titleBn,
                                subtitleBn: item.subtitleBn || item.questionCountBn,
                                iconName: (item as any).iconName || 'BookOpen',
                                badgeText: (item as any).badge,
                                isHidden: isHiddenItem,
                                order: (item as any)._order,
                              },
                            });
                          }}
                          className="p-0.5 rounded bg-white/95 dark:bg-slate-800/95 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-700/60 hover:bg-amber-50 cursor-pointer"
                          title="এডিট করুন"
                        >
                          <Edit2 className="w-2.5 h-2.5" />
                        </button>
                      )}
                      <FormatAdminManageButton formatKeyOrId={item.id} formatTitle={item.titleBn} />
                    </div>
                    {isAdmin && isHiddenItem && (
                      <span className="absolute top-0.5 left-0.5 text-[8.5px] font-bold px-1 rounded bg-amber-500 text-white">
                        লুকানো
                      </span>
                    )}
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900/70 dark:to-orange-900/70 text-amber-700 dark:text-amber-300 ring-1 ring-amber-300/75 dark:ring-amber-600/50 flex items-center justify-center mb-1 transition-transform duration-150 group-hover:scale-105 shrink-0">
                      <DynamicCmsIcon iconName={(item as any).iconName} defaultIcon={Icon} className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-700 dark:text-amber-300" />
                    </div>
                    <h4 className="text-[10.5px] sm:text-[11.5px] font-bold text-slate-900 dark:text-slate-100 group-hover:text-amber-700 dark:group-hover:text-amber-300 transition-colors leading-tight line-clamp-2 break-words">
                      {item.titleBn}
                    </h4>
                    <p className="mt-0.5 inline-flex items-center justify-center gap-0.5 text-[9px] sm:text-[10px] font-semibold text-amber-800/80 dark:text-amber-300/85 leading-tight max-w-full tabular-nums">
                      <CheckSquare className="w-2.5 h-2.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span className="truncate">{item.questionCountBn}</span>
                    </p>
                    {isAdmin && expandedSections.format_2 && (
                      <div
                        className="mt-1.5 flex items-center justify-center gap-1 pt-1 border-t border-amber-200/60 dark:border-amber-800/50 w-full"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button type="button" disabled={itemIdx === 0} onClick={() => handleMoveHomeSectionItem('home_subject_prep', 'বিষয় ভিত্তিক প্রস্তুতি', liveSubjectPrep, itemIdx, -1)} className="p-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer" title="আগে নিন"><ArrowUp className="w-2.5 h-2.5" /></button>
                        <button type="button" disabled={itemIdx === liveSubjectPrep.length - 1} onClick={() => handleMoveHomeSectionItem('home_subject_prep', 'বিষয় ভিত্তিক প্রস্তুতি', liveSubjectPrep, itemIdx, 1)} className="p-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer" title="পরে নিন"><ArrowDown className="w-2.5 h-2.5" /></button>
                        <button type="button" onClick={() => handleToggleHomeSectionItemHidden('home_subject_prep', 'বিষয় ভিত্তিক প্রস্তুতি', item)} className="p-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 cursor-pointer" title={isHiddenItem ? 'দৃশ্যমান করুন' : 'লুকান'}>{isHiddenItem ? <Eye className="w-2.5 h-2.5" /> : <EyeOff className="w-2.5 h-2.5" />}</button>
                        <button type="button" onClick={() => setSectionDeleteTarget({ pageKey: 'home_subject_prep', sectionTitleBn: 'বিষয় ভিত্তিক প্রস্তুতি', id: item.id, titleBn: item.titleBn })} className="p-0.5 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 cursor-pointer" title="মুছুন"><Trash2 className="w-2.5 h-2.5" /></button>
                      </div>
                    )}
                  </motion.div>
                </EditableElement>
              );
            }
          )}
        </motion.div>
      </section>
      </EditableElement>

      {/* ========================================================================= */}
      {/* FORMAT D: অধ্যায় ভিত্তিক প্রস্তুতি (Premier Ruby Rose & Berry Pink Theme) */}
      {/* ========================================================================= */}
      <EditableElement elementKey="home_chapter_prep_section" titleBn="অধ্যায় ভিত্তিক প্রস্তুতি সেকশন" type="section">
      <section className="rounded-2xl bg-gradient-to-br from-[#FFE4E6] via-[#FFF5F6] to-[#FBCFE8] dark:from-[#2C0F1C] dark:via-[#1F111B] dark:to-[#2A0E23] border border-rose-400/70 dark:border-rose-600/50 p-2 sm:p-2.5 shadow-[0_6px_22px_rgba(225,29,72,0.14)]">
        <div className="rounded-xl bg-gradient-to-r from-rose-500/15 via-pink-500/10 to-rose-500/15 dark:from-rose-800/50 dark:via-rose-950/60 dark:to-pink-800/50 border border-rose-300/80 dark:border-rose-600/45 px-2 py-1.5 mb-2">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1">
            <div className="flex items-center justify-start gap-1 min-w-0">
              <FormatAdminManageButton formatKeyOrId="chapter_prep" formatTitle="অধ্যায় ভিত্তিক প্রস্তুতি" />
              {isAdmin && (
                <button
                  type="button"
                  onClick={() =>
                    setSectionItemTarget({
                      sectionPageKey: 'home_chapter_prep',
                      sectionTitleBn: 'অধ্যায় ভিত্তিক প্রস্তুতি',
                      item: null,
                    })
                  }
                  className="h-6 px-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold inline-flex items-center gap-0.5 shadow-2xs cursor-pointer shrink-0"
                  title="নতুন বিষয় যোগ করুন"
                >
                  <Plus className="w-3 h-3" />
                  <span className="hidden xs:inline">বিষয়</span>
                </button>
              )}
            </div>

            <div className="inline-flex items-center justify-center gap-1.5 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-rose-500 to-pink-600 text-white flex items-center justify-center shrink-0 shadow-xs shadow-rose-500/30">
                <Bookmark className="w-3.5 h-3.5 stroke-[2.3]" />
              </div>
              <h3 className="text-[13.5px] sm:text-[15px] font-extrabold text-rose-950 dark:text-rose-50 tracking-tight leading-tight whitespace-nowrap">
                অধ্যায় ভিত্তিক প্রস্তুতি
              </h3>
            </div>

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => toggleSection('format_4')}
                className={`h-7 px-2 rounded-lg border inline-flex items-center gap-1 text-[10.5px] font-bold transition-all active:scale-95 cursor-pointer whitespace-nowrap shadow-[0_1px_4px_rgba(225,29,72,0.12)] ${
                  expandedSections.format_4
                    ? 'bg-gradient-to-r from-rose-600 to-pink-600 border-rose-600 text-white'
                    : 'bg-gradient-to-r from-white to-rose-50 hover:to-rose-100 dark:from-[#2D1624] dark:to-[#23121C] border-rose-300/90 dark:border-rose-700/60 text-rose-700 dark:text-rose-300'
                }`}
                title={expandedSections.format_4 ? 'সংক্ষেপ করুন' : `সব দেখুন (${liveChapterPrep.length})`}
                aria-expanded={expandedSections.format_4}
              >
                <span>{expandedSections.format_4 ? 'সংক্ষেপ' : `আরও ${toBengaliDigits(Math.max(0, liveChapterPrep.length - 3))}`}</span>
                {expandedSections.format_4 ? (
                  <Minimize2 className="w-3 h-3" />
                ) : (
                  <LayoutGrid className="w-3 h-3" />
                )}
              </button>
            </div>
          </div>

          <p className="mt-0.5 text-center text-[10px] sm:text-[10.5px] text-rose-800/80 dark:text-rose-300/90 font-semibold leading-tight truncate px-1">
            অধ্যায়ের গুরুত্বপূর্ণ তথ্য ও অনুশীলন · {toBengaliDigits(liveChapterPrep.length)}টি বিষয়
          </p>
        </div>

        <motion.div
          layout
          className="grid grid-cols-3 gap-1.5 sm:gap-2"
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          {(expandedSections.format_4 ? liveChapterPrep : liveChapterPrep.slice(0, 3)).map(
            (item, itemIdx) => {
              const Icon = item.icon;
              const isHiddenItem = Boolean((item as any)._isHidden);
              return (
                <EditableElement
                  key={item.id}
                  elementKey={item.id}
                  titleBn={item.titleBn}
                  type="structure"
                  disableDirectClick
                  onCustomEdit={() =>
                    setSectionItemTarget({
                      sectionPageKey: 'home_chapter_prep',
                      sectionTitleBn: 'অধ্যায় ভিত্তিক প্রস্তুতি',
                      item: {
                        id: item.id,
                        titleBn: item.titleBn,
                        subtitleBn: item.subtitleBn || item.questionCountBn,
                        iconName: (item as any).iconName || 'Bookmark',
                        badgeText: (item as any).badge,
                        isHidden: isHiddenItem,
                        order: (item as any)._order,
                      },
                    })
                  }
                  onCustomDelete={() =>
                    setSectionDeleteTarget({
                      pageKey: 'home_chapter_prep',
                      sectionTitleBn: 'অধ্যায় ভিত্তিক প্রস্তুতি',
                      id: item.id,
                      titleBn: item.titleBn,
                    })
                  }
                  initialData={{
                    id: item.id,
                    titleBn: item.titleBn,
                    subtitleBn: item.subtitleBn || item.questionCountBn,
                    icon: (item as any).iconName || 'Bookmark',
                    visibility: !isHiddenItem,
                  }}
                >
                  <motion.div
                    layout
                    onClick={() => handleFormat4Click(item)}
                    className={`group relative px-1 pb-2 ${isAdmin ? 'pt-6' : 'pt-2'} sm:px-2 sm:py-2 rounded-xl bg-gradient-to-b from-white via-[#FFFAFB] to-rose-50/85 dark:from-[#2B1623] dark:via-[#23121D] dark:to-[#1B0D16] border border-rose-200/80 dark:border-rose-700/45 shadow-[0_2px_6px_rgba(225,29,72,0.06)] hover:border-rose-400 hover:shadow-[0_4px_12px_rgba(225,29,72,0.16)] transition-all duration-150 cursor-pointer active:scale-[0.97] flex flex-col items-center justify-center text-center min-h-[72px] sm:min-h-[80px] h-full ${
                      isHiddenItem ? 'opacity-65 border-dashed border-amber-400' : ''
                    }`}
                  >
                    <div className="absolute top-0.5 right-0.5 z-10 flex items-center gap-0.5">
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSectionItemTarget({
                              sectionPageKey: 'home_chapter_prep',
                              sectionTitleBn: 'অধ্যায় ভিত্তিক প্রস্তুতি',
                              item: {
                                id: item.id,
                                titleBn: item.titleBn,
                                subtitleBn: item.subtitleBn || item.questionCountBn,
                                iconName: (item as any).iconName || 'Bookmark',
                                badgeText: (item as any).badge,
                                isHidden: isHiddenItem,
                                order: (item as any)._order,
                              },
                            });
                          }}
                          className="p-0.5 rounded bg-white/95 dark:bg-slate-800/95 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-700/60 hover:bg-rose-50 cursor-pointer"
                          title="এডিট করুন"
                        >
                          <Edit2 className="w-2.5 h-2.5" />
                        </button>
                      )}
                      <FormatAdminManageButton formatKeyOrId={item.id} formatTitle={item.titleBn} />
                    </div>
                    {isAdmin && isHiddenItem && (
                      <span className="absolute top-0.5 left-0.5 text-[8.5px] font-bold px-1 rounded bg-amber-500 text-white">
                        লুকানো
                      </span>
                    )}
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-rose-100 to-pink-100 dark:from-rose-900/70 dark:to-pink-900/70 text-rose-700 dark:text-rose-300 ring-1 ring-rose-300/70 dark:ring-rose-600/50 flex items-center justify-center mb-1 transition-transform duration-150 group-hover:scale-105 shrink-0">
                      <DynamicCmsIcon iconName={(item as any).iconName} defaultIcon={Icon} className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-700 dark:text-rose-300" />
                    </div>
                    <h4 className="text-[10.5px] sm:text-[11.5px] font-bold text-slate-900 dark:text-slate-100 group-hover:text-rose-700 dark:group-hover:text-rose-300 transition-colors leading-tight line-clamp-2 break-words">
                      {item.titleBn}
                    </h4>
                    <p className="mt-0.5 inline-flex items-center justify-center gap-0.5 text-[9px] sm:text-[10px] font-semibold text-rose-800/80 dark:text-rose-300/85 leading-tight max-w-full tabular-nums">
                      <CheckSquare className="w-2.5 h-2.5 text-rose-600 dark:text-rose-400 shrink-0" />
                      <span className="truncate">{item.questionCountBn}</span>
                    </p>
                    {isAdmin && expandedSections.format_4 && (
                      <div
                        className="mt-1.5 flex items-center justify-center gap-1 pt-1 border-t border-rose-200/60 dark:border-rose-800/50 w-full"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button type="button" disabled={itemIdx === 0} onClick={() => handleMoveHomeSectionItem('home_chapter_prep', 'অধ্যায় ভিত্তিক প্রস্তুতি', liveChapterPrep, itemIdx, -1)} className="p-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer" title="আগে নিন"><ArrowUp className="w-2.5 h-2.5" /></button>
                        <button type="button" disabled={itemIdx === liveChapterPrep.length - 1} onClick={() => handleMoveHomeSectionItem('home_chapter_prep', 'অধ্যায় ভিত্তিক প্রস্তুতি', liveChapterPrep, itemIdx, 1)} className="p-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer" title="পরে নিন"><ArrowDown className="w-2.5 h-2.5" /></button>
                        <button type="button" onClick={() => handleToggleHomeSectionItemHidden('home_chapter_prep', 'অধ্যায় ভিত্তিক প্রস্তুতি', item)} className="p-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 cursor-pointer" title={isHiddenItem ? 'দৃশ্যমান করুন' : 'লুকান'}>{isHiddenItem ? <Eye className="w-2.5 h-2.5" /> : <EyeOff className="w-2.5 h-2.5" />}</button>
                        <button type="button" onClick={() => setSectionDeleteTarget({ pageKey: 'home_chapter_prep', sectionTitleBn: 'অধ্যায় ভিত্তিক প্রস্তুতি', id: item.id, titleBn: item.titleBn })} className="p-0.5 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 cursor-pointer" title="মুছুন"><Trash2 className="w-2.5 h-2.5" /></button>
                      </div>
                    )}
                  </motion.div>
                </EditableElement>
              );
            }
          )}
        </motion.div>
      </section>
      </EditableElement>

      {/* ========================================================================= */}
      {/* FORMAT E: স্পেশাল ফিচার (Premier Royal Amethyst & Fuchsia Orchid Theme) */}
      {/* ========================================================================= */}
      <EditableElement elementKey="home_special_features_section" titleBn="স্পেশাল ফিচার সেকশন" type="section">
      <section className="rounded-2xl bg-gradient-to-br from-[#EDE9FE] via-[#F7F3FF] to-[#F5D0FE] dark:from-[#1E1038] dark:via-[#161129] dark:to-[#250F38] border border-violet-400/70 dark:border-violet-600/50 p-2 sm:p-2.5 shadow-[0_6px_22px_rgba(124,58,237,0.14)]">
        <div className="rounded-xl bg-gradient-to-r from-violet-600/15 via-fuchsia-500/10 to-violet-600/15 dark:from-violet-800/50 dark:via-violet-950/60 dark:to-fuchsia-800/50 border border-violet-300/80 dark:border-violet-600/45 px-2 py-1.5 mb-2">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1">
            <div className="flex items-center justify-start gap-1 min-w-0">
              <FormatAdminManageButton formatKeyOrId="recent_affairs" formatTitle="স্পেশাল ফিচার" />
              {isAdmin && (
                <button
                  type="button"
                  onClick={() =>
                    setSectionItemTarget({
                      sectionPageKey: 'home_recent_affairs',
                      sectionTitleBn: 'স্পেশাল ফিচার',
                      item: null,
                    })
                  }
                  className="h-6 px-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-[10px] font-bold inline-flex items-center gap-0.5 shadow-2xs cursor-pointer shrink-0"
                  title="নতুন ফিচার যোগ করুন"
                >
                  <Plus className="w-3 h-3" />
                  <span className="hidden xs:inline">যোগ</span>
                </button>
              )}
            </div>

            <div className="inline-flex items-center justify-center gap-1.5 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white flex items-center justify-center shrink-0 shadow-xs shadow-violet-500/30">
                <Sparkles className="w-3.5 h-3.5 stroke-[2.3]" />
              </div>
              <h3 className="text-[13.5px] sm:text-[15px] font-extrabold text-violet-950 dark:text-violet-50 tracking-tight leading-tight whitespace-nowrap">
                স্পেশাল ফিচার
              </h3>
            </div>

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => toggleSection('format_5')}
                className={`h-7 px-2 rounded-lg border inline-flex items-center gap-1 text-[10.5px] font-bold transition-all active:scale-95 cursor-pointer whitespace-nowrap shadow-[0_1px_4px_rgba(124,58,237,0.12)] ${
                  expandedSections.format_5
                    ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 border-violet-600 text-white'
                    : 'bg-gradient-to-r from-white to-violet-50 hover:to-violet-100 dark:from-[#21193D] dark:to-[#191330] border-violet-300/90 dark:border-violet-700/60 text-violet-700 dark:text-violet-300'
                }`}
                title={expandedSections.format_5 ? 'সংক্ষেপ করুন' : `সব দেখুন (${liveRecentAffairs.length})`}
                aria-expanded={expandedSections.format_5}
              >
                <span>{expandedSections.format_5 ? 'সংক্ষেপ' : `আরও ${toBengaliDigits(Math.max(0, liveRecentAffairs.length - 3))}`}</span>
                {expandedSections.format_5 ? (
                  <Minimize2 className="w-3 h-3" />
                ) : (
                  <LayoutGrid className="w-3 h-3" />
                )}
              </button>
            </div>
          </div>

          <p className="mt-0.5 text-center text-[10px] sm:text-[10.5px] text-violet-800/80 dark:text-violet-300/90 font-semibold leading-tight truncate px-1">
            স্পেশাল টপিক্স, সাম্প্রতিক বিষয়াবলি · {toBengaliDigits(liveRecentAffairs.length)}টি অংশ
          </p>
        </div>

        <motion.div
          layout
          className="grid grid-cols-3 gap-1.5 sm:gap-2"
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          {(expandedSections.format_5 ? liveRecentAffairs : liveRecentAffairs.slice(0, 3)).map(
            (item, itemIdx) => {
              const Icon = item.icon;
              const isHiddenItem = Boolean((item as any)._isHidden);
              return (
                <EditableElement
                  key={item.id}
                  elementKey={item.id}
                  titleBn={item.titleBn}
                  type="structure"
                  disableDirectClick
                  onCustomEdit={() =>
                    setSectionItemTarget({
                      sectionPageKey: 'home_recent_affairs',
                      sectionTitleBn: 'স্পেশাল ফিচার',
                      item: {
                        id: item.id,
                        titleBn: item.titleBn,
                        subtitleBn: item.subtitleBn,
                        iconName: (item as any).iconName || 'Sparkles',
                        badgeText: (item as any).badge,
                        isHidden: isHiddenItem,
                        order: (item as any)._order,
                      },
                    })
                  }
                  onCustomDelete={() =>
                    setSectionDeleteTarget({
                      pageKey: 'home_recent_affairs',
                      sectionTitleBn: 'স্পেশাল ফিচার',
                      id: item.id,
                      titleBn: item.titleBn,
                    })
                  }
                  initialData={{
                    id: item.id,
                    titleBn: item.titleBn,
                    subtitleBn: item.subtitleBn,
                    icon: (item as any).iconName || 'Sparkles',
                    visibility: !isHiddenItem,
                  }}
                >
                  <motion.div
                    layout
                    onClick={() => handleFormat5Click(item)}
                    className={`group relative px-1.5 py-2 sm:px-2.5 sm:py-2.5 rounded-xl bg-gradient-to-b from-white via-[#FCFAFF] to-violet-50/85 dark:from-[#221A40] dark:via-[#1C1535] dark:to-[#151029] border border-violet-200/80 dark:border-violet-700/45 shadow-[0_2px_8px_rgba(124,58,237,0.08)] hover:border-violet-400 hover:shadow-[0_6px_14px_rgba(124,58,237,0.18)] transition-all duration-150 cursor-pointer active:scale-[0.97] flex flex-col items-center justify-center text-center min-h-[80px] sm:min-h-[88px] h-full ${
                      isHiddenItem ? 'opacity-65 border-dashed border-amber-400' : ''
                    }`}
                  >
                    <div className="absolute top-1 right-1 z-10 flex items-center gap-0.5">
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSectionItemTarget({
                              sectionPageKey: 'home_recent_affairs',
                              sectionTitleBn: 'স্পেশাল ফিচার',
                              item: {
                                id: item.id,
                                titleBn: item.titleBn,
                                subtitleBn: item.subtitleBn,
                                iconName: (item as any).iconName || 'Sparkles',
                                badgeText: (item as any).badge,
                                isHidden: isHiddenItem,
                                order: (item as any)._order,
                              },
                            });
                          }}
                          className="p-1 rounded-md bg-white/90 dark:bg-slate-800/90 text-violet-700 dark:text-violet-300 border border-violet-200/80 dark:border-violet-700/60 hover:bg-violet-50 cursor-pointer"
                          title="এডিট করুন"
                        >
                          <Edit2 className="w-2.5 h-2.5" />
                        </button>
                      )}
                      <FormatAdminManageButton formatKeyOrId={item.id} formatTitle={item.titleBn} />
                    </div>
                    {isAdmin && isHiddenItem && (
                      <span className="absolute top-1 left-1 text-[9px] font-bold px-1 rounded bg-amber-500 text-white">
                        লুকানো
                      </span>
                    )}
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br from-violet-100 to-fuchsia-100 dark:from-violet-900/70 dark:to-fuchsia-900/70 text-violet-700 dark:text-violet-300 ring-1 ring-violet-300/70 dark:ring-violet-600/50 flex items-center justify-center mb-1 transition-transform duration-150 group-hover:scale-105 shrink-0">
                      <DynamicCmsIcon iconName={(item as any).iconName} defaultIcon={Icon} className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-violet-700 dark:text-violet-300" />
                    </div>
                    <h4 className="text-[11px] sm:text-[12px] font-bold text-slate-900 dark:text-slate-100 group-hover:text-violet-700 dark:group-hover:text-violet-300 transition-colors leading-tight line-clamp-2 break-words">
                      {item.titleBn}
                    </h4>
                    <p className="mt-0.5 inline-flex items-center justify-center gap-0.5 text-[9.5px] sm:text-[10.5px] font-semibold text-violet-800/80 dark:text-violet-300/85 leading-tight max-w-full">
                      <CheckSquare className="w-2.5 h-2.5 text-violet-600 dark:text-violet-400 shrink-0" />
                      <span className="truncate">{item.subtitleBn}</span>
                    </p>
                    {isAdmin && expandedSections.format_5 && (
                      <div
                        className="mt-1.5 flex items-center justify-center gap-1 pt-1 border-t border-violet-200/60 dark:border-violet-800/50 w-full"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button type="button" disabled={itemIdx === 0} onClick={() => handleMoveHomeSectionItem('home_recent_affairs', 'স্পেশাল ফিচার', liveRecentAffairs, itemIdx, -1)} className="p-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer" title="আগে নিন"><ArrowUp className="w-2.5 h-2.5" /></button>
                        <button type="button" disabled={itemIdx === liveRecentAffairs.length - 1} onClick={() => handleMoveHomeSectionItem('home_recent_affairs', 'স্পেশাল ফিচার', liveRecentAffairs, itemIdx, 1)} className="p-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer" title="পরে নিন"><ArrowDown className="w-2.5 h-2.5" /></button>
                        <button type="button" onClick={() => handleToggleHomeSectionItemHidden('home_recent_affairs', 'স্পেশাল ফিচার', item)} className="p-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 cursor-pointer" title={isHiddenItem ? 'দৃশ্যমান করুন' : 'লুকান'}>{isHiddenItem ? <Eye className="w-2.5 h-2.5" /> : <EyeOff className="w-2.5 h-2.5" />}</button>
                        <button type="button" onClick={() => setSectionDeleteTarget({ pageKey: 'home_recent_affairs', sectionTitleBn: 'স্পেশাল ফিচার', id: item.id, titleBn: item.titleBn })} className="p-0.5 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 cursor-pointer" title="মুছুন"><Trash2 className="w-2.5 h-2.5" /></button>
                      </div>
                    )}
                  </motion.div>
                </EditableElement>
              );
            }
          )}
        </motion.div>
      </section>
      </EditableElement>

      {/* ========================================================================= */}
      {/* FORMAT F: অনলাইন স্টাডি রুম (Premier Ocean Cyan & Lagoon Aqua Theme) */}
      {/* ========================================================================= */}
      <EditableElement elementKey="home_study_room_section" titleBn="অনলাইন স্টাডি রুম সেকশন" type="section">
      <section className="rounded-2xl bg-gradient-to-br from-[#CFFAFE] via-[#EFFDFF] to-[#CCFBF1] dark:from-[#082430] dark:via-[#0D1D28] dark:to-[#082730] border border-cyan-400/75 dark:border-cyan-600/50 p-2 sm:p-2.5 shadow-[0_6px_22px_rgba(8,145,178,0.14)]">
        <div className="rounded-xl bg-gradient-to-r from-cyan-600/15 via-teal-500/10 to-cyan-600/15 dark:from-cyan-800/50 dark:via-cyan-950/60 dark:to-teal-800/50 border border-cyan-300/80 dark:border-cyan-600/45 px-2 py-1.5 mb-2">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1">
            <div className="flex items-center justify-start gap-1 min-w-0">
              <FormatAdminManageButton formatKeyOrId="study_room" formatTitle="অনলাইন স্টাডি রুম" />
              {isAdmin && (
                <button
                  type="button"
                  onClick={() =>
                    setSectionItemTarget({
                      sectionPageKey: 'home_study_room',
                      sectionTitleBn: 'অনলাইন স্টাডি রুম',
                      item: null,
                    })
                  }
                  className="h-6 px-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-[10px] font-bold inline-flex items-center gap-0.5 shadow-2xs cursor-pointer shrink-0"
                  title="নতুন রুম যোগ করুন"
                >
                  <Plus className="w-3 h-3" />
                  <span className="hidden xs:inline">রুম</span>
                </button>
              )}
            </div>

            <div className="inline-flex items-center justify-center gap-1.5 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-cyan-600 to-teal-500 text-white flex items-center justify-center shrink-0 shadow-xs shadow-cyan-500/30">
                <Users className="w-3.5 h-3.5 stroke-[2.3]" />
              </div>
              <h3 className="text-[13.5px] sm:text-[15px] font-extrabold text-cyan-950 dark:text-cyan-50 tracking-tight leading-tight whitespace-nowrap">
                অনলাইন স্টাডি রুম
              </h3>
            </div>

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => toggleSection('format_6')}
                className={`h-7 px-2 rounded-lg border inline-flex items-center gap-1 text-[10.5px] font-bold transition-all active:scale-95 cursor-pointer whitespace-nowrap shadow-[0_1px_4px_rgba(6,182,212,0.12)] ${
                  expandedSections.format_6
                    ? 'bg-gradient-to-r from-cyan-600 to-teal-500 border-cyan-600 text-white'
                    : 'bg-gradient-to-r from-white to-cyan-50 hover:to-cyan-100 dark:from-[#122836] dark:to-[#0E202B] border-cyan-300/90 dark:border-cyan-700/60 text-cyan-700 dark:text-cyan-300'
                }`}
                title={expandedSections.format_6 ? 'সংক্ষেপ করুন' : `সব দেখুন (${liveStudyRoom.length})`}
                aria-expanded={expandedSections.format_6}
              >
                <span>{expandedSections.format_6 ? 'সংক্ষেপ' : `আরও ${toBengaliDigits(Math.max(0, liveStudyRoom.length - 3))}`}</span>
                {expandedSections.format_6 ? (
                  <Minimize2 className="w-3 h-3" />
                ) : (
                  <LayoutGrid className="w-3 h-3" />
                )}
              </button>
            </div>
          </div>

          <p className="mt-0.5 text-center text-[10px] sm:text-[10.5px] text-cyan-800/80 dark:text-cyan-300/90 font-semibold leading-tight truncate px-1">
            ফ্ল্যাশ কার্ড, কনফিউশন ও লাইভ স্টাডি · {toBengaliDigits(liveStudyRoom.length)}টি রুম
          </p>
        </div>

        <motion.div
          layout
          className="grid grid-cols-3 gap-1.5 sm:gap-2"
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          {(expandedSections.format_6 ? liveStudyRoom : liveStudyRoom.slice(0, 3)).map(
            (item, itemIdx) => {
              const Icon = item.icon;
              const isHiddenItem = Boolean((item as any)._isHidden);
              return (
                <EditableElement
                  key={item.id}
                  elementKey={item.id}
                  titleBn={item.titleBn}
                  type="structure"
                  disableDirectClick
                  onCustomEdit={() =>
                    setSectionItemTarget({
                      sectionPageKey: 'home_study_room',
                      sectionTitleBn: 'অনলাইন স্টাডি রুম',
                      item: {
                        id: item.id,
                        titleBn: item.titleBn,
                        subtitleBn: item.subtitleBn,
                        iconName: (item as any).iconName || 'Users',
                        badgeText: (item as any).badge,
                        isHidden: isHiddenItem,
                        order: (item as any)._order,
                      },
                    })
                  }
                  onCustomDelete={() =>
                    setSectionDeleteTarget({
                      pageKey: 'home_study_room',
                      sectionTitleBn: 'অনলাইন স্টাডি রুম',
                      id: item.id,
                      titleBn: item.titleBn,
                    })
                  }
                  initialData={{
                    id: item.id,
                    titleBn: item.titleBn,
                    subtitleBn: item.subtitleBn,
                    icon: (item as any).iconName || 'Users',
                    visibility: !isHiddenItem,
                  }}
                >
                  <motion.div
                    layout
                    onClick={() => handleFormat6Click(item)}
                    className={`group relative px-1.5 py-2 sm:px-2.5 sm:py-2.5 rounded-xl bg-gradient-to-b from-white via-[#F9FEFF] to-cyan-50/85 dark:from-[#122838] dark:via-[#0F212E] dark:to-[#0B1924] border border-cyan-200/80 dark:border-cyan-700/45 shadow-[0_2px_8px_rgba(6,182,212,0.08)] hover:border-cyan-400 hover:shadow-[0_6px_14px_rgba(6,182,212,0.18)] transition-all duration-150 cursor-pointer active:scale-[0.97] flex flex-col items-center justify-center text-center min-h-[80px] sm:min-h-[88px] h-full ${
                      isHiddenItem ? 'opacity-65 border-dashed border-amber-400' : ''
                    }`}
                  >
                    <div className="absolute top-1 right-1 z-10 flex items-center gap-0.5">
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSectionItemTarget({
                              sectionPageKey: 'home_study_room',
                              sectionTitleBn: 'অনলাইন স্টাডি রুম',
                              item: {
                                id: item.id,
                                titleBn: item.titleBn,
                                subtitleBn: item.subtitleBn,
                                iconName: (item as any).iconName || 'Users',
                                badgeText: (item as any).badge,
                                isHidden: isHiddenItem,
                                order: (item as any)._order,
                              },
                            });
                          }}
                          className="p-1 rounded-md bg-white/90 dark:bg-slate-800/90 text-cyan-700 dark:text-cyan-300 border border-cyan-200/80 dark:border-cyan-700/60 hover:bg-cyan-50 cursor-pointer"
                          title="এডিট করুন"
                        >
                          <Edit2 className="w-2.5 h-2.5" />
                        </button>
                      )}
                      <FormatAdminManageButton formatKeyOrId={item.id} formatTitle={item.titleBn} />
                    </div>
                    {isAdmin && isHiddenItem && (
                      <span className="absolute top-1 left-1 text-[9px] font-bold px-1 rounded bg-amber-500 text-white">
                        লুকানো
                      </span>
                    )}
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br from-cyan-100 to-sky-100 dark:from-cyan-900/70 dark:to-sky-900/70 text-cyan-700 dark:text-cyan-300 ring-1 ring-cyan-300/70 dark:ring-cyan-600/50 flex items-center justify-center mb-1 transition-transform duration-150 group-hover:scale-105 shrink-0">
                      <DynamicCmsIcon iconName={(item as any).iconName} defaultIcon={Icon} className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-cyan-700 dark:text-cyan-300" />
                    </div>
                    <h4 className="text-[11px] sm:text-[12px] font-bold text-slate-900 dark:text-slate-100 group-hover:text-cyan-700 dark:group-hover:text-cyan-300 transition-colors leading-tight line-clamp-2 break-words">
                      {item.titleBn}
                    </h4>
                    <p className="mt-0.5 inline-flex items-center justify-center gap-0.5 text-[9.5px] sm:text-[10.5px] font-semibold text-cyan-800/80 dark:text-cyan-300/85 leading-tight max-w-full">
                      <CheckSquare className="w-2.5 h-2.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                      <span className="truncate">{item.subtitleBn}</span>
                    </p>
                    {isAdmin && expandedSections.format_6 && (
                      <div
                        className="mt-1.5 flex items-center justify-center gap-1 pt-1 border-t border-cyan-200/60 dark:border-cyan-800/50 w-full"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button type="button" disabled={itemIdx === 0} onClick={() => handleMoveHomeSectionItem('home_study_room', 'অনলাইন স্টাডি রুম', liveStudyRoom, itemIdx, -1)} className="p-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer" title="আগে নিন"><ArrowUp className="w-2.5 h-2.5" /></button>
                        <button type="button" disabled={itemIdx === liveStudyRoom.length - 1} onClick={() => handleMoveHomeSectionItem('home_study_room', 'অনলাইন স্টাডি রুম', liveStudyRoom, itemIdx, 1)} className="p-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer" title="পরে নিন"><ArrowDown className="w-2.5 h-2.5" /></button>
                        <button type="button" onClick={() => handleToggleHomeSectionItemHidden('home_study_room', 'অনলাইন স্টাডি রুম', item)} className="p-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 cursor-pointer" title={isHiddenItem ? 'দৃশ্যমান করুন' : 'লুকান'}>{isHiddenItem ? <Eye className="w-2.5 h-2.5" /> : <EyeOff className="w-2.5 h-2.5" />}</button>
                        <button type="button" onClick={() => setSectionDeleteTarget({ pageKey: 'home_study_room', sectionTitleBn: 'অনলাইন স্টাডি রুম', id: item.id, titleBn: item.titleBn })} className="p-0.5 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 cursor-pointer" title="মুছুন"><Trash2 className="w-2.5 h-2.5" /></button>
                      </div>
                    )}
                  </motion.div>
                </EditableElement>
              );
            }
          )}
        </motion.div>
      </section>
      </EditableElement>

      {/* ========================================================================= */}
      {/* FORMAT G: যাবতীয় ফিচার সমূহ (Premier Deep Indigo & Multi-Jewel Prism Theme) */}
      {/* ========================================================================= */}
      <EditableElement elementKey="home_all_features_section" titleBn="যাবতীয় ফিচার সমূহ সেকশন" type="section">
      <section className="rounded-2xl bg-gradient-to-br from-[#E0E7FF] via-[#F2F4FF] to-[#C7D2FE] dark:from-[#121738] dark:via-[#11152E] dark:to-[#171A3E] border border-indigo-400/70 dark:border-indigo-600/50 p-2 sm:p-2.5 shadow-[0_6px_22px_rgba(79,70,229,0.14)]">
        <div className="rounded-xl bg-gradient-to-r from-indigo-600/15 via-blue-500/10 to-indigo-600/15 dark:from-indigo-800/50 dark:via-indigo-950/60 dark:to-blue-800/50 border border-indigo-300/80 dark:border-indigo-600/45 px-2 py-1.5 mb-2">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1">
            <div className="flex items-center justify-start gap-1 min-w-0">
              <FormatAdminManageButton formatKeyOrId="all_features" formatTitle="যাবতীয় ফিচার সমূহ" />
              {isAdmin && (
                <button
                  type="button"
                  onClick={() =>
                    setSectionItemTarget({
                      sectionPageKey: 'home_all_features',
                      sectionTitleBn: 'যাবতীয় ফিচার সমূহ',
                      item: null,
                    })
                  }
                  className="h-6 px-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold inline-flex items-center gap-0.5 shadow-2xs cursor-pointer shrink-0"
                  title="নতুন ফিচার যোগ করুন"
                >
                  <Plus className="w-3 h-3" />
                  <span className="hidden xs:inline">ফিচার</span>
                </button>
              )}
            </div>

            <div className="inline-flex items-center justify-center gap-1.5 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs shadow-indigo-500/30">
                <LayoutGrid className="w-3.5 h-3.5 stroke-[2.3]" />
              </div>
              <h3 className="text-[13.5px] sm:text-[15px] font-extrabold text-indigo-950 dark:text-indigo-50 tracking-tight leading-tight whitespace-nowrap">
                যাবতীয় ফিচার সমূহ
              </h3>
            </div>

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => toggleSection('all_features')}
                className={`h-7 px-2 rounded-lg border inline-flex items-center gap-1 text-[10.5px] font-bold transition-all active:scale-95 cursor-pointer whitespace-nowrap shadow-[0_1px_4px_rgba(79,70,229,0.12)] ${
                  expandedSections.all_features
                    ? 'bg-gradient-to-r from-indigo-600 to-blue-600 border-indigo-600 text-white'
                    : 'bg-gradient-to-r from-white to-indigo-50 hover:to-indigo-100 dark:from-[#182044] dark:to-[#131936] border-indigo-300/90 dark:border-indigo-700/60 text-indigo-700 dark:text-indigo-300'
                }`}
                title={expandedSections.all_features ? 'সংক্ষেপ করুন' : `সব দেখুন (${liveAllFeatures.length})`}
                aria-expanded={expandedSections.all_features}
              >
                <span>{expandedSections.all_features ? 'সংক্ষেপ' : `আরও ${toBengaliDigits(Math.max(0, liveAllFeatures.length - 3))}`}</span>
                {expandedSections.all_features ? (
                  <Minimize2 className="w-3 h-3" />
                ) : (
                  <LayoutGrid className="w-3 h-3" />
                )}
              </button>
            </div>
          </div>

          <p className="mt-0.5 text-center text-[10px] sm:text-[10.5px] text-indigo-800/80 dark:text-indigo-300/90 font-semibold leading-tight truncate px-1">
            Hasib Learn-এর বিশেষ ফিচার · {toBengaliDigits(liveAllFeatures.length)}টি ফিচার
          </p>
        </div>

        <motion.div
          layout
          className="grid grid-cols-3 gap-1.5 sm:gap-2"
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          {(expandedSections.all_features ? liveAllFeatures : liveAllFeatures.slice(0, 3)).map(
            (item, idx) => {
              const Icon = item.icon;
              const jewel = formatGAccents[idx % formatGAccents.length];
              const isHiddenItem = Boolean((item as any)._isHidden);
              return (
                <EditableElement
                  key={item.id}
                  elementKey={item.id}
                  titleBn={item.titleBn}
                  type="structure"
                  disableDirectClick
                  onCustomEdit={() =>
                    setSectionItemTarget({
                      sectionPageKey: 'home_all_features',
                      sectionTitleBn: 'যাবতীয় ফিচার সমূহ',
                      item: {
                        id: item.id,
                        titleBn: item.titleBn,
                        subtitleBn: item.subtitleBn,
                        iconName: (item as any).iconName || 'LayoutGrid',
                        badgeText: (item as any).badge,
                        isHidden: isHiddenItem,
                        order: (item as any)._order,
                      },
                    })
                  }
                  onCustomDelete={() =>
                    setSectionDeleteTarget({
                      pageKey: 'home_all_features',
                      sectionTitleBn: 'যাবতীয় ফিচার সমূহ',
                      id: item.id,
                      titleBn: item.titleBn,
                    })
                  }
                  initialData={{
                    id: item.id,
                    titleBn: item.titleBn,
                    subtitleBn: item.subtitleBn,
                    icon: (item as any).iconName || 'Sparkles',
                    visibility: !isHiddenItem,
                  }}
                >
                  <motion.div
                    layout
                    onClick={() => handleFormatGClick(item)}
                    className={`group relative px-1.5 py-2 sm:px-2.5 sm:py-2.5 rounded-xl bg-gradient-to-b from-white via-[#FAFBFD] to-indigo-50/75 dark:from-[#1B2242] dark:via-[#161C38] dark:to-[#11162C] border border-indigo-200/80 dark:border-indigo-700/45 shadow-[0_2px_8px_rgba(79,70,229,0.08)] hover:border-indigo-400 hover:shadow-[0_6px_14px_rgba(79,70,229,0.18)] transition-all duration-150 cursor-pointer active:scale-[0.97] flex flex-col items-center justify-center text-center min-h-[80px] sm:min-h-[88px] h-full ${
                      isHiddenItem ? 'opacity-65 border-dashed border-amber-400' : ''
                    }`}
                  >
                    <div className="absolute top-1 right-1 z-10 flex items-center gap-0.5">
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSectionItemTarget({
                              sectionPageKey: 'home_all_features',
                              sectionTitleBn: 'যাবতীয় ফিচার সমূহ',
                              item: {
                                id: item.id,
                                titleBn: item.titleBn,
                                subtitleBn: item.subtitleBn,
                                iconName: (item as any).iconName || 'LayoutGrid',
                                badgeText: (item as any).badge,
                                isHidden: isHiddenItem,
                                order: (item as any)._order,
                              },
                            });
                          }}
                          className="p-1 rounded-md bg-white/90 dark:bg-slate-800/90 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-700/60 hover:bg-indigo-50 cursor-pointer"
                          title="এডিট করুন"
                        >
                          <Edit2 className="w-2.5 h-2.5" />
                        </button>
                      )}
                      <FormatAdminManageButton formatKeyOrId={item.id} formatTitle={item.titleBn} />
                    </div>
                    {isAdmin && isHiddenItem && (
                      <span className="absolute top-1 left-1 text-[9px] font-bold px-1 rounded bg-amber-500 text-white">
                        লুকানো
                      </span>
                    )}
                    <div
                      className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center mb-1 transition-transform duration-150 group-hover:scale-105 shrink-0"
                      style={{
                        background: jewel.bg,
                        color: jewel.color,
                        boxShadow: `0 0 0 1px ${jewel.ring}`,
                      }}
                    >
                      <DynamicCmsIcon
                        iconName={(item as any).iconName}
                        defaultIcon={Icon}
                        className="w-4 h-4 sm:w-[18px] sm:h-[18px]"
                      />
                    </div>
                    <h4 className="text-[11px] sm:text-[12px] font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors leading-tight line-clamp-2 break-words">
                      {item.titleBn}
                    </h4>
                    <p className="mt-0.5 inline-flex items-center justify-center gap-0.5 text-[9.5px] sm:text-[10.5px] font-semibold text-indigo-800/80 dark:text-indigo-300/85 leading-tight max-w-full">
                      <CheckSquare className="w-2.5 h-2.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      <span className="truncate">{item.subtitleBn}</span>
                    </p>
                    {isAdmin && expandedSections.all_features && (
                      <div
                        className="mt-1.5 flex items-center justify-center gap-1 pt-1 border-t border-indigo-200/60 dark:border-indigo-800/50 w-full"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button type="button" disabled={idx === 0} onClick={() => handleMoveHomeSectionItem('home_all_features', 'যাবতীয় ফিচার সমূহ', liveAllFeatures, idx, -1)} className="p-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer" title="আগে নিন"><ArrowUp className="w-2.5 h-2.5" /></button>
                        <button type="button" disabled={idx === liveAllFeatures.length - 1} onClick={() => handleMoveHomeSectionItem('home_all_features', 'যাবতীয় ফিচার সমূহ', liveAllFeatures, idx, 1)} className="p-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer" title="পরে নিন"><ArrowDown className="w-2.5 h-2.5" /></button>
                        <button type="button" onClick={() => handleToggleHomeSectionItemHidden('home_all_features', 'যাবতীয় ফিচার সমূহ', item)} className="p-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 cursor-pointer" title={isHiddenItem ? 'দৃশ্যমান করুন' : 'লুকান'}>{isHiddenItem ? <Eye className="w-2.5 h-2.5" /> : <EyeOff className="w-2.5 h-2.5" />}</button>
                        <button type="button" onClick={() => setSectionDeleteTarget({ pageKey: 'home_all_features', sectionTitleBn: 'যাবতীয় ফিচার সমূহ', id: item.id, titleBn: item.titleBn })} className="p-0.5 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 cursor-pointer" title="মুছুন"><Trash2 className="w-2.5 h-2.5" /></button>
                      </div>
                    )}
                  </motion.div>
                </EditableElement>
              );
            }
          )}
        </motion.div>
      </section>
      </EditableElement>

      {/* ========================================================================= */}
      {/* CLASS BOARD BOOKS INTERACTIVE UNIVERSAL MODAL (FULL ADMIN EDITABLE)        */}
      {/* ========================================================================= */}
      <UniversalModal
        isOpen={Boolean(selectedBoardClass)}
        onClose={() => {
          setSelectedBoardClassId(null);
          setBoardBookSearch('');
        }}
        title={selectedBoardClass ? `${selectedBoardClass.titleBn} - সকল বোর্ড বই` : ''}
        subtitle={
          selectedBoardClass
            ? `জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ড (NCTB) অনুমোদিত • ${selectedBoardClass.booksCountBn}`
            : undefined
        }
        badge={selectedBoardClass?.categoryTagBn}
        themeColor="emerald"
        icon={<BookOpen className="w-5 h-5 text-emerald-600" />}
        maxWidth="xl"
        footer={
          <div className="flex items-center justify-between w-full gap-2 flex-wrap">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium tabular-nums">
              {toBengaliDigits(filteredClassBooks.length)}টি বই তালিকাভুক্ত
            </span>
            <div className="flex items-center gap-2">
              {isAdmin && selectedBoardClass && (
                <button
                  type="button"
                  onClick={() =>
                    setBoardEditorTarget({
                      mode: 'book',
                      classId: selectedBoardClass.id,
                      editing: null,
                    })
                  }
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>নতুন বই যোগ</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSelectedBoardClassId(null);
                  onNavigate('syllabus');
                }}
                className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
              >
                পূর্ণাঙ্গ সিলেবাস দেখুন
              </button>
            </div>
          </div>
        }
      >
        {selectedBoardClass && (
          <div className="space-y-3">
            {/* Admin Class Controls Bar */}
            {isAdmin && (
              <div className="p-2.5 rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() =>
                      setBoardEditorTarget({ mode: 'class', editing: selectedBoardClass })
                    }
                    className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>শ্রেণি এডিট</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setBoardEditorTarget({
                        mode: 'book',
                        classId: selectedBoardClass.id,
                        editing: null,
                      })
                    }
                    className="px-2.5 py-1 rounded-xl bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>বই যোগ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => boardBooksService.toggleClassHidden(selectedBoardClass.id)}
                    className="px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    {selectedBoardClass.isHidden ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    <span>{selectedBoardClass.isHidden ? 'দৃশ্যমান করুন' : 'লুকান'}</span>
                  </button>
                </div>
                <FormatAdminManageButton
                  formatKeyOrId={selectedBoardClass.id}
                  formatTitle={`${selectedBoardClass.titleBn} প্রশ্ন ও নোট`}
                  variant="inline"
                />
              </div>
            )}

            {/* Search Bar in Modal */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={boardBookSearch}
                onChange={(e) => setBoardBookSearch(e.target.value)}
                placeholder={`${selectedBoardClass.titleBn}-এর যেকোনো বই বা বিষয় খুঁজুন...`}
                className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
              />
              {boardBookSearch && (
                <button
                  type="button"
                  onClick={() => setBoardBookSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Book List Body */}
            <div className="space-y-2.5">
              {filteredClassBooks.length > 0 ? (
                filteredClassBooks.map((book, bookIdx) => {
                  const isChaptersOpen = expandedBookId === book.id;
                  return (
                    <div
                      key={book.id}
                      className={`p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/60 hover:bg-white dark:hover:bg-slate-800 hover:border-emerald-300 dark:hover:border-emerald-500/60 transition-all space-y-2.5 shadow-2xs ${
                        book.isHidden ? 'opacity-65 border-dashed border-amber-400' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <div className="w-8.5 h-8.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-100 dark:border-emerald-800/60 mt-0.5">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 break-words">
                                {book.titleBn}
                              </h4>
                              <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-200/60 dark:border-emerald-700/60">
                                {book.subjectBn}
                              </span>
                              {isAdmin && book.isHidden && (
                                <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 px-1.5 py-0.5 rounded">
                                  লুকানো
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-snug break-words">
                              {book.descriptionBn}
                            </p>
                            <div className="flex items-center gap-2 sm:gap-3 text-[10px] text-slate-400 font-medium mt-1 flex-wrap">
                              <span>{book.editionBn}</span>
                              <span>•</span>
                              <span>{book.pagesCountBn}</span>
                              <span>•</span>
                              <span>{book.chaptersCountBn}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Admin Book Editing Bar */}
                      {isAdmin && (
                        <div className="flex items-center justify-between gap-1.5 flex-wrap px-2 py-1.5 rounded-xl bg-white/90 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/70">
                          <div className="flex items-center gap-1 flex-wrap">
                            <button
                              type="button"
                              onClick={() =>
                                setBoardEditorTarget({
                                  mode: 'book',
                                  classId: selectedBoardClass.id,
                                  editing: book,
                                })
                              }
                              className="px-2 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit2 className="w-3 h-3" />
                              <span>এডিট</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setExpandedBookId(book.id);
                                setBoardEditorTarget({
                                  mode: 'chapter',
                                  classId: selectedBoardClass.id,
                                  bookId: book.id,
                                  editing: null,
                                });
                              }}
                              className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              <span>অধ্যায়</span>
                            </button>
                            <FormatAdminManageButton
                              formatKeyOrId={book.id}
                              formatTitle={book.titleBn}
                              variant="inline"
                            />
                          </div>
                          <div className="flex items-center gap-1">
                            {!boardBookSearch.trim() && (
                              <>
                                <button
                                  type="button"
                                  disabled={bookIdx === 0}
                                  onClick={() => boardBooksService.moveBook(selectedBoardClass.id, book.id, -1)}
                                  className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                                  title="উপরে নিন"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={bookIdx === filteredClassBooks.length - 1}
                                  onClick={() => boardBooksService.moveBook(selectedBoardClass.id, book.id, 1)}
                                  className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                                  title="নিচে নিন"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => boardBooksService.toggleBookHidden(selectedBoardClass.id, book.id)}
                              className="p-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 cursor-pointer"
                              title={book.isHidden ? 'দৃশ্যমান করুন' : 'লুকান'}
                            >
                              {book.isHidden ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setBoardDeleteTarget({
                                  kind: 'book',
                                  classId: selectedBoardClass.id,
                                  bookId: book.id,
                                  titleBn: book.titleBn,
                                })
                              }
                              className="p-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 cursor-pointer"
                              title="বই মুছুন"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-slate-700/70 flex-wrap">
                        <button
                          type="button"
                          onClick={() => setExpandedBookId(isChaptersOpen ? null : book.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <span>{isChaptersOpen ? 'সূচিপত্র বন্ধ করুন' : `সূচিপত্র ও পাঠ্যক্রম (${toBengaliDigits(book.chapters.length)})`}</span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform duration-200 ${
                              isChaptersOpen ? 'rotate-180' : 'rotate-0'
                            }`}
                          />
                        </button>

                        <div className="flex items-center gap-1.5">
                          {book.pdfUrl && (
                            <a
                              href={book.pdfUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-[11px] font-bold text-white shadow-2xs transition-colors"
                            >
                              <span>PDF পড়ুন</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedBoardClassId(null);
                              onNavigate('syllabus');
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-[11px] font-bold text-white shadow-2xs transition-colors cursor-pointer"
                          >
                            <span>সিলেবাসে পড়ুন</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Chapters Accordion */}
                      {isChaptersOpen && (
                        <div className="pt-2 pl-1 sm:pl-3 space-y-2 border-t border-dashed border-slate-200 dark:border-slate-700 animate-in fade-in duration-150">
                          <div className="flex items-center justify-between gap-2">
                            <h5 className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                              নির্বাচিত সূচিপত্র ({toBengaliDigits(book.chapters.length)}):
                            </h5>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() =>
                                  setBoardEditorTarget({
                                    mode: 'chapter',
                                    classId: selectedBoardClass.id,
                                    bookId: book.id,
                                    editing: null,
                                  })
                                }
                                className="px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                <span>নতুন অধ্যায়</span>
                              </button>
                            )}
                          </div>
                          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
                            {book.chapters.length === 0 ? (
                              <p className="text-[11px] text-slate-400 py-2 text-center">
                                এখনো কোনো অধ্যায় যোগ করা হয়নি।
                              </p>
                            ) : (
                              book.chapters.map((ch, chIdx) => (
                                <div
                                  key={ch.id}
                                  className={`flex items-center justify-between gap-2 text-[11px] text-slate-700 dark:text-slate-200 py-1.5 px-2.5 rounded-lg bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 ${
                                    ch.isHidden ? 'opacity-60 border-dashed border-amber-400' : ''
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSelectedBoardChapterDetail({
                                        classItem: selectedBoardClass,
                                        book,
                                        chapter: ch,
                                      })
                                    }
                                    className="flex-1 min-w-0 text-left hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
                                  >
                                    <span className="font-semibold break-words">
                                      অধ্যায় {toBengaliDigits(ch.number)}: {ch.titleBn}
                                    </span>
                                    {ch.pagesBn && (
                                      <span className="text-[10px] text-slate-400 ml-2">
                                        (পৃষ্ঠা {ch.pagesBn})
                                      </span>
                                    )}
                                  </button>

                                  {isAdmin ? (
                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        disabled={chIdx === 0}
                                        onClick={() =>
                                          boardBooksService.moveChapter(
                                            selectedBoardClass.id,
                                            book.id,
                                            ch.id,
                                            -1
                                          )
                                        }
                                        className="p-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                                        title="উপরে নিন"
                                      >
                                        <ArrowUp className="w-2.5 h-2.5" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={chIdx === book.chapters.length - 1}
                                        onClick={() =>
                                          boardBooksService.moveChapter(
                                            selectedBoardClass.id,
                                            book.id,
                                            ch.id,
                                            1
                                          )
                                        }
                                        className="p-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                                        title="নিচে নিন"
                                      >
                                        <ArrowDown className="w-2.5 h-2.5" />
                                      </button>
                                      <FormatAdminManageButton
                                        formatKeyOrId={ch.practiceFormatId || ch.id}
                                        formatTitle={ch.titleBn}
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setBoardEditorTarget({
                                            mode: 'chapter',
                                            classId: selectedBoardClass.id,
                                            bookId: book.id,
                                            editing: ch,
                                          })
                                        }
                                        className="p-1 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 cursor-pointer"
                                        title="অধ্যায় এডিট"
                                      >
                                        <Edit2 className="w-2.5 h-2.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setBoardDeleteTarget({
                                            kind: 'chapter',
                                            classId: selectedBoardClass.id,
                                            bookId: book.id,
                                            chapterId: ch.id,
                                            titleBn: ch.titleBn,
                                          })
                                        }
                                        className="p-1 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 cursor-pointer"
                                        title="অধ্যায় মুছুন"
                                      >
                                        <Trash2 className="w-2.5 h-2.5" />
                                      </button>
                                    </div>
                                  ) : (
                                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  )}
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-8 text-slate-400 text-xs space-y-2">
                  <p>কোনো বই পাওয়া যায়নি। অন্য অনুসন্ধান চেষ্টা করুন।</p>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() =>
                        setBoardEditorTarget({
                          mode: 'book',
                          classId: selectedBoardClass.id,
                          editing: null,
                        })
                      }
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>প্রথম বই যোগ করুন</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </UniversalModal>

      {/* Chapter Detail Reader Modal */}
      {selectedBoardChapterDetail && (
        <UniversalModal
          isOpen={Boolean(selectedBoardChapterDetail)}
          onClose={() => setSelectedBoardChapterDetail(null)}
          title={`অধ্যায় ${toBengaliDigits(selectedBoardChapterDetail.chapter.number)}: ${selectedBoardChapterDetail.chapter.titleBn}`}
          subtitle={`${selectedBoardChapterDetail.classItem.titleBn} • ${selectedBoardChapterDetail.book.titleBn}`}
          badge={
            selectedBoardChapterDetail.chapter.pagesBn
              ? `পৃষ্ঠা ${selectedBoardChapterDetail.chapter.pagesBn}`
              : selectedBoardChapterDetail.book.subjectBn
          }
          themeColor="emerald"
          maxWidth="md"
          zIndex={82}
          icon={<BookOpen className="w-5 h-5" />}
          footer={
            <div className="flex items-center justify-between gap-2 w-full flex-wrap">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    const ctx = selectedBoardChapterDetail;
                    setSelectedBoardChapterDetail(null);
                    setBoardEditorTarget({
                      mode: 'chapter',
                      classId: ctx.classItem.id,
                      bookId: ctx.book.id,
                      editing: ctx.chapter,
                    });
                  }}
                  className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>অধ্যায় এডিট</span>
                </button>
              )}
              <div className="flex items-center gap-2 ml-auto">
                {selectedBoardChapterDetail.chapter.pdfUrl && (
                  <a
                    href={selectedBoardChapterDetail.chapter.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1"
                  >
                    <span>PDF পড়ুন</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBoardChapterDetail(null);
                    setSelectedBoardClassId(null);
                    onNavigate('syllabus');
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  সিলেবাস ও অনুশীলনে যান
                </button>
              </div>
            </div>
          }
        >
          <div className="space-y-3 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/75 border border-slate-200 dark:border-slate-700 space-y-2">
              <p className="font-bold text-slate-900 dark:text-white">
                {selectedBoardChapterDetail.book.titleBn} — {selectedBoardChapterDetail.book.subjectBn}
              </p>
              <p className="leading-relaxed whitespace-pre-line break-words">
                {selectedBoardChapterDetail.chapter.summaryBn ||
                  'এই অধ্যায়ের বিস্তারিত পাঠ, নোট এবং অনুশীলন প্রশ্ন সিলেবাস ও প্রশ্নব্যাংক বিভাগে সংযুক্ত রয়েছে।'}
              </p>
            </div>
          </div>
        </UniversalModal>
      )}

      {/* Board Books Admin Delete Confirmation */}
      <UniversalModal
        isOpen={Boolean(boardDeleteTarget)}
        onClose={() => setBoardDeleteTarget(null)}
        title="মুছে ফেলার নিশ্চিতকরণ"
        themeColor="rose"
        maxWidth="sm"
        zIndex={90}
        icon={<Trash2 className="w-5 h-5" />}
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setBoardDeleteTarget(null)}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!boardDeleteTarget) return;
                if (boardDeleteTarget.kind === 'class') {
                  await boardBooksService.deleteClass(boardDeleteTarget.classId);
                  if (selectedBoardClassId === boardDeleteTarget.classId) {
                    setSelectedBoardClassId(null);
                  }
                } else if (boardDeleteTarget.kind === 'book') {
                  await boardBooksService.deleteBook(
                    boardDeleteTarget.classId,
                    boardDeleteTarget.bookId
                  );
                } else {
                  await boardBooksService.deleteChapter(
                    boardDeleteTarget.classId,
                    boardDeleteTarget.bookId,
                    boardDeleteTarget.chapterId
                  );
                }
                showBoardToast(`“${boardDeleteTarget.titleBn}” মুছে ফেলা হয়েছে`);
                setBoardDeleteTarget(null);
              }}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
            >
              মুছে ফেলুন
            </button>
          </div>
        }
      >
        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
          আপনি কি নিশ্চিতভাবে{' '}
          <strong className="text-slate-900 dark:text-white">“{boardDeleteTarget?.titleBn}”</strong>{' '}
          মুছে ফেলতে চান?
        </p>
      </UniversalModal>

      {/* Admin Board Book Class/Book/Chapter Add & Edit Modal */}
      <AdminBoardBookModal
        target={boardEditorTarget}
        onClose={() => setBoardEditorTarget(null)}
        onSaved={(msg) => showBoardToast(msg)}
      />

      {/* ========================================================================= */}
      {/* INTERACTIVE FLASHCARDS UNIVERSAL MODAL                                    */}
      {/* ========================================================================= */}
      <UniversalModal
        isOpen={activeModal === 'flashcards'}
        onClose={() => setActiveModal(null)}
        title="ডিজিটাল ফ্ল্যাশ কার্ড"
        subtitle={flashcardSets.find((s) => s.id === activeSetId)?.titleBn || 'কার্ডে স্পর্শ করে উত্তর ও ব্যাখ্যা দেখুন'}
        icon={<CreditCard className="w-5 h-5 text-teal-600" />}
        badge="ইন্টারেক্টিভ লার্নিং"
        themeColor="teal"
        maxWidth="md"
        footer={
          <div className="flex items-center justify-between w-full gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              {flashcardsData.length > 0
                ? `${toBengaliDigits(currentFlashcardIdx + 1)} / ${toBengaliDigits(flashcardsData.length)}`
                : '০ / ০'}
            </span>
            <div className="flex items-center gap-2">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setIsAdminFlashcardOpen(true)}
                  className="px-2.5 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900/60 text-teal-800 dark:text-teal-200 text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1"
                >
                  <Settings className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>ম্যানেজ</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setIsFlipped(false);
                  setCurrentFlashcardIdx((prev) => (prev > 0 ? prev - 1 : flashcardsData.length - 1));
                }}
                disabled={flashcardsData.length === 0}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer border border-slate-200 dark:border-slate-700 disabled:opacity-30"
              >
                পূর্ববর্তী
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsFlipped(false);
                  setCurrentFlashcardIdx((prev) => (prev < flashcardsData.length - 1 ? prev + 1 : 0));
                }}
                disabled={flashcardsData.length === 0}
                className="px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-xs font-bold text-white transition-colors cursor-pointer shadow-xs disabled:opacity-30"
              >
                পরবর্তী কার্ড
              </button>
            </div>
          </div>
        }
      >
        {(() => {
          const activeCard = flashcardsData[currentFlashcardIdx];
          const knownInSet = flashcardsData.filter((c) => flashcardMastery.known.includes(c.id)).length;
          const masteryPct = flashcardsData.length > 0 ? Math.round((knownInSet / flashcardsData.length) * 100) : 0;
          const isKnown = activeCard ? flashcardMastery.known.includes(activeCard.id) : false;
          const isReview = activeCard ? flashcardMastery.review.includes(activeCard.id) : false;

          return (
            <div className="py-2 space-y-3 font-hind">
              {/* Sets Carousel */}
              {flashcardSets.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
                  {flashcardSets.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveSetId(s.id)}
                      className={`px-3 py-1 rounded-xl font-bold whitespace-nowrap transition-all shrink-0 cursor-pointer ${
                        activeSetId === s.id
                          ? 'bg-teal-600 text-white shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {s.titleBn} ({toBengaliDigits(s.totalCards)})
                    </button>
                  ))}
                </div>
              )}

              {/* Mastery Bar + Shuffle Control */}
              {flashcardsData.length > 0 && (
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                      আয়ত্ত করা হয়েছে: {toBengaliDigits(knownInSet)}/{toBengaliDigits(flashcardsData.length)} ({toBengaliDigits(masteryPct)}%)
                    </span>
                    <button
                      type="button"
                      onClick={shuffleFlashcards}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-teal-700 dark:text-teal-300 font-bold hover:border-teal-400 cursor-pointer active:scale-95 transition-all"
                    >
                      <Shuffle className="w-3 h-3" />
                      <span>শাফেল</span>
                    </button>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-[width] duration-300"
                      style={{ width: `${masteryPct}%` }}
                    />
                  </div>
                </div>
              )}

              {flashcardsData.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
                  এই সেটে বর্তমানে কোনো কার্ড নেই।
                </div>
              ) : (
                <div
                  onClick={() => setIsFlipped(!isFlipped)}
                  className="min-h-[185px] sm:min-h-[205px] p-5 rounded-2xl bg-gradient-to-br from-teal-50/40 to-cyan-50/20 dark:from-teal-950/50 dark:to-cyan-950/30 border-2 border-dashed border-teal-200 dark:border-teal-700/60 flex flex-col justify-between cursor-pointer hover:border-teal-400 transition-all select-none"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-teal-700 dark:text-teal-300">
                        {activeCard?.subject}
                      </span>
                      {(isKnown || isReview) && (
                        <span
                          className={`text-[10.5px] font-bold ${
                            isKnown ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {isKnown ? '✓ জানা আছে' : '↻ পুনরায় দেখব'}
                        </span>
                      )}
                    </div>
                    <div className="mt-2.5">
                      <p className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100 leading-snug">
                        {activeCard?.question}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-slate-700/70">
                    {isFlipped ? (
                      <div className="space-y-2.5 animate-in fade-in duration-150">
                        <p className="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-400">
                          উত্তর: {activeCard?.answer}
                        </p>
                        {activeCard?.tip && (
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 italic">
                            টিপ: {activeCard?.tip}
                          </p>
                        )}
                        <div className="flex items-center gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => {
                              if (activeCard) markFlashcardStatus(activeCard.id, 'known');
                              setIsFlipped(false);
                              setCurrentFlashcardIdx((prev) => (prev < flashcardsData.length - 1 ? prev + 1 : 0));
                            }}
                            className={`flex-1 py-1.5 px-2.5 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                              isKnown
                                ? 'bg-emerald-600 text-white'
                                : 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>জানা আছে</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (activeCard) markFlashcardStatus(activeCard.id, 'review');
                              setIsFlipped(false);
                              setCurrentFlashcardIdx((prev) => (prev < flashcardsData.length - 1 ? prev + 1 : 0));
                            }}
                            className={`flex-1 py-1.5 px-2.5 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                              isReview
                                ? 'bg-amber-600 text-white'
                                : 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                            }`}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>আবার দেখব</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-600 dark:text-teal-400">
                        <RotateCw className="w-3.5 h-3.5" />
                        <span>উত্তর দেখতে ট্যাপ করুন</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </UniversalModal>

      {/* Admin Flashcard Management Modal */}
      <AdminFlashcardEditorModal
        isOpen={isAdminFlashcardOpen}
        onClose={() => setIsAdminFlashcardOpen(false)}
        initialSetId={activeSetId}
        currentUser={authService.getCurrentUserSync() || undefined}
      />

      {/* ========================================================================= */}
      {/* CONFUSION QUESTIONS & ANSWERS UNIVERSAL MODAL                             */}
      {/* ========================================================================= */}
      <UniversalModal
        isOpen={activeModal === 'confusion'}
        onClose={() => setActiveModal(null)}
        title="কনফিউশন প্রশ্নোত্তর"
        subtitle="সচরাচর ভুল হওয়া ও দ্বিমতপূর্ণ প্রশ্নের সঠিক সমাধান"
        icon={<HelpCircle className="w-5 h-5 text-rose-600" />}
        badge="ব্যাখ্যাসহ সমাধান"
        themeColor="rose"
        maxWidth="md"
        footer={
          <div className="flex items-center justify-between w-full gap-2 flex-wrap">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              মোট {toBengaliDigits(confusionQuestions.length)}টি কনফিউশন প্রশ্ন
            </span>
            <div className="flex items-center gap-2">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setIsConfusionEditorOpen(true)}
                  className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-800 dark:text-rose-200 text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1"
                >
                  <Settings className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                  <span>ম্যানেজ / প্রশ্ন যোগ</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setActiveModal(null);
                  try {
                    sessionStorage.setItem('hl_qbank_preset', 'with_explanation');
                  } catch {}
                  onNavigate('question_bank');
                }}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-xs font-bold text-white transition-colors cursor-pointer shadow-xs"
              >
                প্রশ্নব্যাংকে আরও দেখুন
              </button>
            </div>
          </div>
        }
      >
        {(() => {
          const allTags = Array.from(
            new Set(
              confusionQuestions.flatMap((q) => (Array.isArray(q.tags) ? q.tags : [])).filter(Boolean)
            )
          );
          const filteredConfusion = confusionQuestions.filter((q) => {
            const qText = `${q.questionBn} ${q.explanationBn || ''} ${q.correctAnswerBn || ''}`.toLowerCase();
            const matchSearch = !confusionSearch.trim() || qText.includes(confusionSearch.trim().toLowerCase());
            const matchTag =
              confusionSubjectFilter === 'all' ||
              (Array.isArray(q.tags) && q.tags.includes(confusionSubjectFilter));
            return matchSearch && matchTag;
          });

          return (
            <div className="space-y-3 py-1 font-hind">
              {/* Search + Quiz Toggle Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={confusionSearch}
                    onChange={(e) => setConfusionSearch(e.target.value)}
                    placeholder="কনফিউশন প্রশ্ন বা বিষয় খুঁজুন..."
                    className="w-full pl-8 pr-7 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-rose-400"
                  />
                  {confusionSearch && (
                    <button
                      type="button"
                      onClick={() => setConfusionSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setConfusionQuizMode((m) => !m);
                    setConfusionSelectedOpts({});
                    setConfusionRevealedMap({});
                  }}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                    confusionQuizMode
                      ? 'bg-rose-600 border-rose-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-rose-400'
                  }`}
                >
                  {confusionQuizMode ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{confusionQuizMode ? 'সমাধান মোড' : 'উত্তর লুকিয়ে কুইজ'}</span>
                </button>
              </div>

              {/* Subject Tag Filter Chips */}
              {allTags.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setConfusionSubjectFilter('all')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                      confusionSubjectFilter === 'all'
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    সব ({toBengaliDigits(confusionQuestions.length)})
                  </button>
                  {allTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setConfusionSubjectFilter(tag)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                        confusionSubjectFilter === tag
                          ? 'bg-rose-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              )}

              {filteredConfusion.length === 0 ? (
                <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center space-y-2">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200">কোনো কনফিউশন প্রশ্ন পাওয়া যায়নি</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    অনুগ্রহ করে অনুসন্ধান বা ফিল্টার পরিবর্তন করে চেষ্টা করুন।
                  </p>
                </div>
              ) : (
                filteredConfusion.map((cq, qIdx) => {
                  const pickedIdx = confusionSelectedOpts[cq.id];
                  const showSolution = !confusionQuizMode || Boolean(confusionRevealedMap[cq.id]) || pickedIdx !== undefined;
                  const options = Array.isArray(cq.optionsBn) ? cq.optionsBn : [];
                  const correctIdx = typeof cq.correctIndex === 'number' ? cq.correctIndex : -1;
                  const correctText =
                    cq.correctAnswerBn || (correctIdx >= 0 && options[correctIdx] ? options[correctIdx] : '');

                  return (
                    <div
                      key={cq.id}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10.5px] text-slate-500 dark:text-slate-400">
                        <span className="font-bold text-amber-700 dark:text-amber-300">
                          প্রশ্ন {toBengaliDigits(qIdx + 1)}
                          {Array.isArray(cq.tags) && cq.tags[0] ? ` · ${cq.tags[0]}` : ''}
                        </span>
                        {confusionQuizMode && !showSolution && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfusionRevealedMap((prev) => ({ ...prev, [cq.id]: true }))
                            }
                            className="text-[10.5px] font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                          >
                            উত্তর দেখুন
                          </button>
                        )}
                      </div>

                      <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-snug">
                        {cq.questionBn}
                      </p>

                      {options.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-0.5">
                          {options.map((opt, oi) => {
                            const isPicked = pickedIdx === oi;
                            const isRight = oi === correctIdx;
                            let optStyle =
                              'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-rose-400';
                            if (showSolution) {
                              if (isRight) {
                                optStyle =
                                  'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-800 dark:text-emerald-200 font-bold';
                              } else if (isPicked) {
                                optStyle =
                                  'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-800 dark:text-rose-200 font-bold';
                              }
                            }
                            return (
                              <button
                                key={oi}
                                type="button"
                                onClick={() => {
                                  setConfusionSelectedOpts((prev) => ({ ...prev, [cq.id]: oi }));
                                  setConfusionRevealedMap((prev) => ({ ...prev, [cq.id]: true }));
                                }}
                                className={`px-2.5 py-2 rounded-lg border text-left text-[11px] flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${optStyle}`}
                              >
                                <span className="leading-snug">
                                  <strong className="mr-1">{['ক', 'খ', 'গ', 'ঘ'][oi] || oi + 1}.</strong>
                                  {opt}
                                </span>
                                {showSolution && isRight && (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                )}
                                {showSolution && isPicked && !isRight && (
                                  <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {showSolution && (
                        <div className="space-y-1.5 pt-1">
                          {correctText && (
                            <div className="text-xs text-emerald-800 dark:text-emerald-200 font-semibold bg-emerald-50 dark:bg-emerald-950/40 p-2 rounded-lg border border-emerald-200 dark:border-emerald-800/60">
                              সঠিক উত্তর: {correctText}
                            </div>
                          )}
                          {cq.explanationBn && (
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                              <strong>ব্যাখ্যা:</strong> {cq.explanationBn}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          );
        })()}
      </UniversalModal>

      {/* Confusion Q&A Universal Format Admin Editor */}
      {isAdmin && (
        <UniversalFormatEditorModal
          isOpen={isConfusionEditorOpen}
          onClose={() => setIsConfusionEditorOpen(false)}
          formatId="f6_confusion"
          initialTab="questions"
          onSaved={() => setFormatSyncTick((v) => v + 1)}
        />
      )}

      {/* Board-Books-Parity Home Section Item Add/Edit Modal */}
      {isAdmin && (
        <HomeSectionItemModal
          target={sectionItemTarget}
          onClose={() => setSectionItemTarget(null)}
          onSaved={(msg) => {
            setFormatSyncTick((v) => v + 1);
            showBoardToast(msg);
          }}
        />
      )}

      {/* Home Section Item Delete Confirmation Modal */}
      {isAdmin && sectionDeleteTarget && (
        <UniversalModal
          isOpen={Boolean(sectionDeleteTarget)}
          onClose={() => setSectionDeleteTarget(null)}
          title="আইটেম মুছে ফেলবেন?"
          subtitle={sectionDeleteTarget.sectionTitleBn}
          themeColor="emerald"
          maxWidth="sm"
          zIndex={110}
          icon={<Trash2 className="w-5 h-5 text-rose-600" />}
          footer={
            <div className="flex items-center justify-end gap-2 w-full">
              <button
                type="button"
                onClick={() => setSectionDeleteTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteSectionItem}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                মুছে ফেলুন
              </button>
            </div>
          }
        >
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            আপনি কি নিশ্চিত যে <strong>&ldquo;{sectionDeleteTarget.titleBn}&rdquo;</strong> কার্ডটি{' '}
            {sectionDeleteTarget.sectionTitleBn} সেকশন থেকে মুছে ফেলতে চান?
          </p>
        </UniversalModal>
      )}
    </div>
  );
};
