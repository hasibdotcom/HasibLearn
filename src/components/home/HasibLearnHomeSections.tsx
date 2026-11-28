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
import { boardClassesData, BoardClassItem } from '../../data/boardBooksData';
import { ScreenType, Subject } from '../../types';
import { subjectsData } from '../../data/mockData';
import { CategoryHubContext } from '../pages/DynamicCategoryHubScreen';
import { UniversalModal } from '../common/UniversalModal';
import { useAdminEdit } from '../../context/AdminEditContext';
import { cmsService } from '../../services/cmsService';
import { EditableElement } from '../cms/EditableElement';
import { DynamicCmsIcon } from '../cms/DynamicCmsIcon';
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';
import { flashcardService, FlashcardSet, FlashcardItem } from '../../services/flashcardService';
import { AdminFlashcardEditorModal } from '../admin/flashcard/AdminFlashcardEditorModal';
import { Settings } from 'lucide-react';
import { authService } from '../../services/authService';
import { universalFormatService } from '../../services/universalFormatService';
import { toBengaliDigits } from '../../services/bcsPreliminaryService';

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
  // Expand / Collapse state for each format - default 2 items visible for all
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    board_books: false,
    job_solution: false,
    format_2: false,
    format_4: false,
    format_5: false,
    format_6: false,
    all_features: false,
  });

  const toggleSection = (key: string) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const { isAdmin } = useAdminEdit();
  const [, setFormatSyncTick] = useState(0);

  useEffect(() => {
    const unsub = universalFormatService.subscribe(() => {
      setFormatSyncTick((v) => v + 1);
    });
    return () => unsub();
  }, []);

  const getDynamicJobQuestionCountLabel = (cardId: string): string => {
    const allJobFormats = universalFormatService.getAllFormats(isAdmin, 'job_solution');
    const seenIds = new Set<string>();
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
          seenIds.add(q.id);
        }
      });
    });

    return `মোট প্রশ্ন: ${toBengaliDigits(seenIds.size)} টি`;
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

  const liveSubjectPrep = cmsService.mergeContentList('home_subject_prep', subjectPrepFormat2Data, {
    isAdmin,
    typeFilter: 'structure',
    itemMapper: (elem) => ({
      id: elem.id,
      titleBn: elem.titleBn,
      subtitleBn: elem.subtitleBn || 'প্রস্তুতি ও পরীক্ষা',
      icon: BookOpen,
      iconName: elem.icon || 'BookOpen',
      badge: elem.badgeText,
    } as any),
  });

  const liveChapterPrep = cmsService.mergeContentList('home_chapter_prep', chapterPrepFormat4Data, {
    isAdmin,
    typeFilter: 'structure',
    itemMapper: (elem) => ({
      id: elem.id,
      titleBn: elem.titleBn,
      subtitleBn: elem.subtitleBn || 'টপিক ও কুইজ',
      icon: Bookmark,
      iconName: elem.icon || 'Bookmark',
      badge: elem.badgeText,
    } as any),
  });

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

  // Board Books Interactive Modal State
  const [selectedBoardClass, setSelectedBoardClass] = useState<BoardClassItem | null>(null);
  const [boardBookSearch, setBoardBookSearch] = useState<string>('');
  const [expandedBookId, setExpandedBookId] = useState<string | null>(null);

  // Interactive Modals State
  const [activeModal, setActiveModal] = useState<'flashcards' | 'confusion' | null>(null);

  // Dynamic Flashcards state
  const [currentFlashcardIdx, setCurrentFlashcardIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isAdminFlashcardOpen, setIsAdminFlashcardOpen] = useState(false);
  const [activeSetId, setActiveSetId] = useState<string>('');
  const [flashcardSets, setFlashcardSets] = useState<FlashcardSet[]>([]);
  const [flashcardsData, setFlashcardsData] = useState<FlashcardItem[]>([]);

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
    if (item.filterParam && subjectsData[item.filterParam]) {
      if (onSelectSubject) {
        onSelectSubject(subjectsData[item.filterParam]);
      }
      onNavigate(targetScreen);
    } else {
      const sub = Object.values(subjectsData)[0];
      if (sub && onSelectSubject) {
        onSelectSubject(sub);
      }
      onNavigate(targetScreen);
    }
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
    if (item.id === 'g_recent') {
      onNavigate('notes');
    } else if (item.id === 'g_special_topics') {
      onNavigate('notes');
    } else if (item.id === 'g_create_test') {
      onNavigate('custom_exam_creator');
    } else if (item.id === 'g_with_explanation') {
      onNavigate('question_bank');
    } else if (item.id === 'g_correction') {
      onNavigate('question_bank');
    } else if (item.id === 'g_question_edit') {
      onNavigate('question_creator');
    } else if (item.id === 'g_add_option') {
      onNavigate('question_creator');
    } else if (item.id === 'g_dynamic_qa') {
      onNavigate('question_bank');
    } else if (item.id === 'g_live_test') {
      onNavigate('exam_hub');
    } else if (item.id === 'g_live_qa') {
      onNavigate('live_class');
    } else if (item.id === 'g_confusion') {
      setActiveModal('confusion');
    } else if (item.id === 'g_job_notice') {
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

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* ========================================================================= */}
      {/* FORMAT A: 📚 বোর্ড বই (Class 1 to 10 NCTB Board Books)                   */}
      {/* Accent Theme: GREEN                                                        */}
      {/* ========================================================================= */}
      <section className="rounded-2xl sm:rounded-3xl bg-[#F0FDF4] border border-[#86EFAC] hover:border-[#16A34A]/50 shadow-[0_2px_8px_rgba(22,163,74,0.06)] p-3.5 sm:p-4.5 space-y-3 sm:space-y-3.5 transition-all">
        <div className="flex items-center justify-between px-0.5 pb-0.5">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#DCFCE7] border border-[#86EFAC] text-[#15803D] flex items-center justify-center shrink-0 shadow-xs">
              <BookOpen className="w-4 h-4 stroke-[2.2] text-[#15803D]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-[#1F2937] tracking-tight">
                  বোর্ড বই
                </h3>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-[#DCFCE7] text-[#166534] rounded-full border border-[#86EFAC]">
                  ১ম - ১০ম শ্রেণি
                </span>
              </div>
              <p className="text-[11px] text-[#64748B] font-medium leading-none mt-0.5">
                স্কুল পর্যায়ের জাতীয় শিক্ষাক্রম (NCTB) অনুমোদিত পাঠ্যবই
              </p>
            </div>
          </div>

          {/* Top-Right Expand Icon / Button */}
          <button
            type="button"
            onClick={() => toggleSection('board_books')}
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-1 rounded-xl bg-[#DCFCE7] hover:bg-[#DCFCE7]/80 border border-[#86EFAC] text-[#166534] text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer shrink-0"
            title={expandedSections.board_books ? 'সংক্ষেপ করুন' : 'সকল শ্রেণি দেখুন'}
            aria-expanded={expandedSections.board_books}
          >
            <span>{expandedSections.board_books ? 'সংক্ষেপ' : `সব (${boardClassesData.length})`}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 text-[#166534] ${
                expandedSections.board_books ? 'rotate-180' : 'rotate-0'
              }`}
            />
          </button>
        </div>

        {/* 2 Items by default, expands to all 10 classes */}
        <motion.div
          layout
          className="grid grid-cols-2 gap-2.5 sm:gap-3"
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          {(expandedSections.board_books ? boardClassesData : boardClassesData.slice(0, 2)).map(
            (cls) => {
              const Icon = cls.icon;
              return (
                <motion.div
                  layout
                  key={cls.id}
                  onClick={() => {
                    setSelectedBoardClass(cls);
                    setBoardBookSearch('');
                    setExpandedBookId(null);
                  }}
                  className="group relative p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-white hover:bg-[#F0FDF4]/60 border border-[#86EFAC]/70 hover:border-[#16A34A] shadow-2xs hover:shadow-xs transition-all duration-150 cursor-pointer active:scale-[0.98] flex items-center justify-between gap-1.5 sm:gap-2 min-h-[58px] sm:min-h-[64px] overflow-hidden"
                >
                  <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                    <div className="w-8 h-8 sm:w-8.5 sm:h-8.5 rounded-xl border border-[#86EFAC] bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
                      <Icon className="w-4 h-4 text-[#15803D]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-xs sm:text-sm font-bold text-[#1F2937] group-hover:text-[#15803D] transition-colors leading-snug truncate">
                          {cls.titleBn}
                        </h4>
                        <span className="text-[9px] font-semibold text-[#166534] bg-[#DCFCE7] border border-[#86EFAC] px-1.5 py-0.5 rounded-md hidden sm:inline-block">
                          {cls.categoryTagBn}
                        </span>
                      </div>
                      <p className="text-[10px] sm:text-xs text-[#64748B] font-medium leading-tight mt-0.5 truncate">
                        {cls.booksCountBn}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 ml-0.5">
                    <FormatAdminManageButton formatKeyOrId={cls.id} formatTitle={cls.titleBn} />
                    <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#64748B] group-hover:text-[#15803D] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                </motion.div>
              );
            }
          )}
        </motion.div>
      </section>

      {/* ========================================================================= */}
      {/* FORMAT B: 💼 জব সমাধান (৭টি ক্যাটাগরি, ২-কলাম গ্রিড)                       */}
      {/* Accent Theme: BLUE                                                         */}
      {/* ========================================================================= */}
      <section className="rounded-2xl sm:rounded-3xl bg-[#EFF6FF] border border-[#93C5FD] hover:border-[#2563EB]/50 shadow-[0_2px_8px_rgba(37,99,235,0.06)] p-3.5 sm:p-4.5 space-y-3 sm:space-y-3.5 transition-all">
        <div className="flex items-center justify-between px-0.5 pb-0.5">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#DBEAFE] border border-[#93C5FD] text-[#1D4ED8] flex items-center justify-center shrink-0 shadow-xs">
              <Briefcase className="w-4 h-4 text-[#1D4ED8]" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#1F2937] tracking-tight leading-none">
                জব সমাধান
              </h3>
              <p className="text-[11px] text-[#64748B] font-medium leading-none mt-1">
                বিসিএস, ব্যাংক, প্রাথমিক শিক্ষক ও সরকারি নিয়োগ
              </p>
            </div>
          </div>

          {/* Top-Right Expand Icon / Button */}
          <button
            type="button"
            onClick={() => toggleSection('job_solution')}
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-1 rounded-xl bg-[#DBEAFE] hover:bg-[#DBEAFE]/80 border border-[#93C5FD] text-[#1E40AF] text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer shrink-0"
            title={expandedSections.job_solution ? 'সংক্ষেপ করুন' : 'সকল পরীক্ষা দেখুন'}
            aria-expanded={expandedSections.job_solution}
          >
            <span>{expandedSections.job_solution ? 'সংক্ষেপ' : `সব (${liveJobSolution.length})`}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 text-[#1E40AF] ${
                expandedSections.job_solution ? 'rotate-180' : 'rotate-0'
              }`}
            />
          </button>
        </div>

        <motion.div
          layout
          className="grid grid-cols-2 gap-2.5 sm:gap-3"
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          {(expandedSections.job_solution ? liveJobSolution : liveJobSolution.slice(0, 2)).map(
            (item) => {
              const Icon = item.icon;
              return (
                <EditableElement
                  key={item.id}
                  elementKey={item.id}
                  titleBn={item.titleBn}
                  type="structure"
                  initialData={{
                    id: item.id,
                    titleBn: item.titleBn,
                    subtitleBn: item.questionCountBn,
                    icon: (item as any).iconName || 'Briefcase',
                    visibility: !(item as any)._isHidden,
                  }}
                >
                  <motion.div
                    layout
                    onClick={() => handleJobSolutionClick(item)}
                    className="group relative p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-white hover:bg-[#EFF6FF]/60 border border-[#93C5FD]/70 hover:border-[#2563EB] shadow-2xs hover:shadow-xs transition-all duration-150 cursor-pointer active:scale-[0.98] flex items-center justify-between gap-1.5 sm:gap-2 min-h-[58px] sm:min-h-[64px] overflow-hidden h-full"
                  >
                    <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                      <div className="w-8 h-8 sm:w-8.5 sm:h-8.5 rounded-xl border border-[#93C5FD] bg-[#DBEAFE] text-[#1D4ED8] flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
                        <DynamicCmsIcon iconName={(item as any).iconName} defaultIcon={Icon} className="w-4 h-4 text-[#1D4ED8]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs sm:text-sm font-bold text-[#1F2937] group-hover:text-[#1D4ED8] transition-colors leading-snug break-words">
                          {item.titleBn}
                        </h4>
                        <p className="text-[10px] sm:text-xs text-[#64748B] font-medium leading-tight mt-0.5">
                          {item.questionCountBn}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0 ml-0.5">
                      <FormatAdminManageButton formatKeyOrId={item.id} formatTitle={item.titleBn} />
                      <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#64748B] group-hover:text-[#1D4ED8] group-hover:translate-x-0.5 transition-all shrink-0" />
                    </div>
                  </motion.div>
                </EditableElement>
              );
            }
          )}
        </motion.div>
      </section>

      {/* ========================================================================= */}
      {/* FORMAT C: বিষয়ভিত্তিক প্রস্তুতি (বাংলা, ইংরেজি, গণিত সহ ১২টি বিষয়)         */}
      {/* Accent Theme: ORANGE                                                      */}
      {/* ========================================================================= */}
      <section className="rounded-2xl sm:rounded-3xl bg-[#FFF7ED] border border-[#FDBA74] hover:border-[#F97316]/50 shadow-[0_2px_8px_rgba(249,115,22,0.06)] p-3.5 sm:p-4.5 space-y-3 sm:space-y-3.5 transition-all">
        <div className="flex items-center justify-between px-0.5 pb-0.5">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#FFEDD5] border border-[#FDBA74] text-[#EA580C] flex items-center justify-center shrink-0 shadow-xs">
              <BookOpen className="w-4 h-4 text-[#EA580C]" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#1F2937] tracking-tight leading-none">
                বিষয়ভিত্তিক প্রস্তুতি
              </h3>
              <p className="text-[11px] text-[#64748B] font-medium leading-none mt-1">
                মৌলিক বিষয়ভিত্তিক পূর্ণাঙ্গ প্রশ্নব্যাংক ও প্রস্তুতি
              </p>
            </div>
          </div>

          {/* Top-Right Expand Icon / Button */}
          <button
            type="button"
            onClick={() => toggleSection('format_2')}
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-1 rounded-xl bg-[#FFEDD5] hover:bg-[#FFEDD5]/80 border border-[#FDBA74] text-[#C2410C] text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer shrink-0"
            title={expandedSections.format_2 ? 'সংক্ষেপ করুন' : 'সকল বিষয় দেখুন'}
            aria-expanded={expandedSections.format_2}
          >
            <span>{expandedSections.format_2 ? 'সংক্ষেপ' : `সব (${liveSubjectPrep.length})`}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 text-[#C2410C] ${
                expandedSections.format_2 ? 'rotate-180' : 'rotate-0'
              }`}
            />
          </button>
        </div>

        <motion.div
          layout
          className="grid grid-cols-2 gap-2.5 sm:gap-3"
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          {(expandedSections.format_2 ? liveSubjectPrep : liveSubjectPrep.slice(0, 2)).map(
            (item) => {
              const Icon = item.icon;
              return (
                <EditableElement
                  key={item.id}
                  elementKey={item.id}
                  titleBn={item.titleBn}
                  type="structure"
                  initialData={{
                    id: item.id,
                    titleBn: item.titleBn,
                    subtitleBn: item.subtitleBn || item.questionCountBn,
                    icon: (item as any).iconName || 'BookOpen',
                    visibility: !(item as any)._isHidden,
                  }}
                >
                  <motion.div
                    layout
                    onClick={() => handleFormat2Click(item)}
                    className="group relative p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-white hover:bg-[#FFF7ED]/60 border border-[#FDBA74]/70 hover:border-[#F97316] shadow-2xs hover:shadow-xs transition-all duration-150 cursor-pointer active:scale-[0.98] flex items-center justify-between gap-1.5 sm:gap-2 min-h-[58px] sm:min-h-[64px] overflow-hidden h-full"
                  >
                    <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                      <div className="w-8 h-8 sm:w-8.5 sm:h-8.5 rounded-xl border border-[#FDBA74] bg-[#FFEDD5] text-[#EA580C] flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
                        <DynamicCmsIcon iconName={(item as any).iconName} defaultIcon={Icon} className="w-4 h-4 text-[#EA580C]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs sm:text-sm font-bold text-[#1F2937] group-hover:text-[#EA580C] transition-colors leading-snug break-words">
                          {item.titleBn}
                        </h4>
                        <p className="text-[10px] sm:text-xs text-[#64748B] font-medium leading-tight mt-0.5">
                          {item.questionCountBn || item.subtitleBn}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0 ml-0.5">
                      <FormatAdminManageButton formatKeyOrId={item.id} formatTitle={item.titleBn} />
                      <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#64748B] group-hover:text-[#EA580C] group-hover:translate-x-0.5 transition-all shrink-0" />
                    </div>
                  </motion.div>
                </EditableElement>
              );
            }
          )}
        </motion.div>
      </section>

      {/* ========================================================================= */}
      {/* FORMAT D: অধ্যায় ভিত্তিক প্রস্তুতি (১১টি বিষয়, ২-কলাম গ্রিড)                 */}
      {/* Accent Theme: PINK                                                         */}
      {/* ========================================================================= */}
      <section className="rounded-2xl sm:rounded-3xl bg-[#FDF2F8] border border-[#F9A8D4] hover:border-[#EC4899]/50 shadow-[0_2px_8px_rgba(236,72,153,0.06)] p-3.5 sm:p-4.5 space-y-3 sm:space-y-3.5 transition-all">
        <div className="flex items-center justify-between px-0.5 pb-0.5">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#FCE7F3] border border-[#F9A8D4] text-[#DB2777] flex items-center justify-center shrink-0 shadow-xs">
              <Bookmark className="w-4 h-4 text-[#DB2777]" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#1F2937] tracking-tight leading-none">
                অধ্যায় ভিত্তিক প্রস্তুতি
              </h3>
              <p className="text-[11px] text-[#64748B] font-medium leading-none mt-1">
                প্রতিটি অধ্যায়ের গুরুত্বপূর্ণ তথ্য ও অনুশীলন
              </p>
            </div>
          </div>

          {/* Top-Right Expand Icon / Button */}
          <button
            type="button"
            onClick={() => toggleSection('format_4')}
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-1 rounded-xl bg-[#FCE7F3] hover:bg-[#FCE7F3]/80 border border-[#F9A8D4] text-[#9D174D] text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer shrink-0"
            title={expandedSections.format_4 ? 'সংক্ষেপ করুন' : 'সকল অধ্যায় দেখুন'}
            aria-expanded={expandedSections.format_4}
          >
            <span>{expandedSections.format_4 ? 'সংক্ষেপ' : `সব (${liveChapterPrep.length})`}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 text-[#9D174D] ${
                expandedSections.format_4 ? 'rotate-180' : 'rotate-0'
              }`}
            />
          </button>
        </div>

        <motion.div
          layout
          className="grid grid-cols-2 gap-2.5 sm:gap-3"
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          {(expandedSections.format_4 ? liveChapterPrep : liveChapterPrep.slice(0, 2)).map(
            (item) => {
              const Icon = item.icon;
              return (
                <EditableElement
                  key={item.id}
                  elementKey={item.id}
                  titleBn={item.titleBn}
                  type="structure"
                  initialData={{
                    id: item.id,
                    titleBn: item.titleBn,
                    subtitleBn: item.subtitleBn || item.questionCountBn,
                    icon: (item as any).iconName || 'Bookmark',
                    visibility: !(item as any)._isHidden,
                  }}
                >
                  <motion.div
                    layout
                    onClick={() => handleFormat4Click(item)}
                    className="group relative p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-white hover:bg-[#FDF2F8]/60 border border-[#F9A8D4]/70 hover:border-[#EC4899] shadow-2xs hover:shadow-xs transition-all duration-150 cursor-pointer active:scale-[0.98] flex items-center justify-between gap-1.5 sm:gap-2 min-h-[58px] sm:min-h-[64px] overflow-hidden h-full"
                  >
                    <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                      <div className="w-8 h-8 sm:w-8.5 sm:h-8.5 rounded-xl border border-[#F9A8D4] bg-[#FCE7F3] text-[#DB2777] flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
                        <DynamicCmsIcon iconName={(item as any).iconName} defaultIcon={Icon} className="w-4 h-4 text-[#DB2777]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs sm:text-sm font-bold text-[#1F2937] group-hover:text-[#DB2777] transition-colors leading-snug break-words">
                          {item.titleBn}
                        </h4>
                        <p className="text-[10px] sm:text-xs text-[#64748B] font-medium leading-tight mt-0.5">
                          {item.questionCountBn || item.subtitleBn}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0 ml-0.5">
                      <FormatAdminManageButton formatKeyOrId={item.id} formatTitle={item.titleBn} />
                      <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#64748B] group-hover:text-[#DB2777] group-hover:translate-x-0.5 transition-all shrink-0 ml-0.5" />
                    </div>
                  </motion.div>
                </EditableElement>
              );
            }
          )}
        </motion.div>
      </section>

      {/* ========================================================================= */}
      {/* FORMAT E: স্পেশাল ফিচার (৪টি প্রিমিয়াম আইটেম)                            */}
      {/* Accent Theme: YELLOW                                                       */}
      {/* ========================================================================= */}
      <section className="rounded-2xl sm:rounded-3xl bg-[#FEFCE8] border border-[#FDE047] hover:border-[#EAB308]/50 shadow-[0_2px_8px_rgba(234,179,8,0.06)] p-3.5 sm:p-4.5 space-y-3 sm:space-y-3.5 transition-all">
        <div className="flex items-center justify-between px-0.5 pb-0.5">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#FEF3C7] border border-[#FDE047] text-[#CA8A04] flex items-center justify-center shrink-0 shadow-xs">
              <Sparkles className="w-4 h-4 text-[#CA8A04]" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#1F2937] tracking-tight leading-none">
                স্পেশাল ফিচার
              </h3>
              <p className="text-[11px] text-[#64748B] font-medium leading-none mt-1">
                স্পেশাল টপিক্স, সাম্প্রতিক বিষয়াবলি ও প্রশ্নোত্তর
              </p>
            </div>
          </div>

          {/* Top-Right Expand Icon / Button */}
          <button
            type="button"
            onClick={() => toggleSection('format_5')}
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-1 rounded-xl bg-[#FEF3C7] hover:bg-[#FEF3C7]/80 border border-[#FDE047] text-[#854D0E] text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer shrink-0"
            title={expandedSections.format_5 ? 'সংক্ষেপ করুন' : 'সকল স্পেশাল ফিচার দেখুন'}
            aria-expanded={expandedSections.format_5}
          >
            <span>{expandedSections.format_5 ? 'সংক্ষেপ' : `সব (${liveRecentAffairs.length})`}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 text-[#854D0E] ${
                expandedSections.format_5 ? 'rotate-180' : 'rotate-0'
              }`}
            />
          </button>
        </div>

        <motion.div
          layout
          className="grid grid-cols-2 gap-2.5 sm:gap-3"
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          {(expandedSections.format_5 ? liveRecentAffairs : liveRecentAffairs.slice(0, 2)).map(
            (item) => {
              const Icon = item.icon;
              return (
                <EditableElement
                  key={item.id}
                  elementKey={item.id}
                  titleBn={item.titleBn}
                  type="structure"
                  initialData={{
                    id: item.id,
                    titleBn: item.titleBn,
                    subtitleBn: item.subtitleBn,
                    icon: (item as any).iconName || 'Sparkles',
                    visibility: !(item as any)._isHidden,
                  }}
                >
                  <motion.div
                    layout
                    onClick={() => handleFormat5Click(item)}
                    className="group relative p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-white hover:bg-[#FEFCE8]/60 border border-[#FDE047]/70 hover:border-[#EAB308] shadow-2xs hover:shadow-xs transition-all duration-150 cursor-pointer active:scale-[0.98] flex items-center justify-between gap-1.5 sm:gap-2 min-h-[58px] sm:min-h-[64px] overflow-hidden h-full"
                  >
                    <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                      <div className="w-8 h-8 sm:w-8.5 sm:h-8.5 rounded-xl border border-[#FDE047] bg-[#FEF3C7] text-[#CA8A04] flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
                        <DynamicCmsIcon iconName={(item as any).iconName} defaultIcon={Icon} className="w-4 h-4 text-[#CA8A04]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs sm:text-sm font-bold text-[#1F2937] group-hover:text-[#CA8A04] transition-colors leading-snug break-words">
                          {item.titleBn}
                        </h4>
                        <p className="text-[10px] sm:text-xs text-[#64748B] font-medium leading-tight mt-0.5">
                          {item.subtitleBn}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0 ml-0.5">
                      <FormatAdminManageButton formatKeyOrId={item.id} formatTitle={item.titleBn} />
                      <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#64748B] group-hover:text-[#CA8A04] group-hover:translate-x-0.5 transition-all shrink-0 ml-0.5" />
                    </div>
                  </motion.div>
                </EditableElement>
              );
            }
          )}
        </motion.div>
      </section>

      {/* ========================================================================= */}
      {/* FORMAT F: অনলাইন স্টাডি রুম (৫টি আইটেম, ২-কলাম গ্রিড)                        */}
      {/* Accent Theme: CYAN                                                         */}
      {/* ========================================================================= */}
      <section className="rounded-2xl sm:rounded-3xl bg-[#ECFEFF] border border-[#67E8F9] hover:border-[#06B6D4]/50 shadow-[0_2px_8px_rgba(6,182,212,0.06)] p-3.5 sm:p-4.5 space-y-3 sm:space-y-3.5 transition-all">
        <div className="flex items-center justify-between px-0.5 pb-0.5">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#CFFAFE] border border-[#67E8F9] text-[#0891B2] flex items-center justify-center shrink-0 shadow-xs">
              <Users className="w-4 h-4 text-[#0891B2]" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#1F2937] tracking-tight leading-none">
                অনলাইন স্টাডি রুম
              </h3>
              <p className="text-[11px] text-[#64748B] font-medium leading-none mt-1">
                ফ্ল্যাশ কার্ড, কনফিউশন সমাধান ও লাইভ গ্রুপ স্টাডি
              </p>
            </div>
          </div>

          {/* Top-Right Expand Icon / Button */}
          <button
            type="button"
            onClick={() => toggleSection('format_6')}
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-1 rounded-xl bg-[#CFFAFE] hover:bg-[#CFFAFE]/80 border border-[#67E8F9] text-[#155E75] text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer shrink-0"
            title={expandedSections.format_6 ? 'সংক্ষেপ করুন' : 'সকল ফিচার দেখুন'}
            aria-expanded={expandedSections.format_6}
          >
            <span>{expandedSections.format_6 ? 'সংক্ষেপ' : `সব (${liveStudyRoom.length})`}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 text-[#155E75] ${
                expandedSections.format_6 ? 'rotate-180' : 'rotate-0'
              }`}
            />
          </button>
        </div>

        <motion.div
          layout
          className="grid grid-cols-2 gap-2.5 sm:gap-3"
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          {(expandedSections.format_6 ? liveStudyRoom : liveStudyRoom.slice(0, 2)).map(
            (item) => {
              const Icon = item.icon;
              return (
                <EditableElement
                  key={item.id}
                  elementKey={item.id}
                  titleBn={item.titleBn}
                  type="structure"
                  initialData={{
                    id: item.id,
                    titleBn: item.titleBn,
                    subtitleBn: item.subtitleBn,
                    icon: (item as any).iconName || 'Users',
                    visibility: !(item as any)._isHidden,
                  }}
                >
                  <motion.div
                    layout
                    onClick={() => handleFormat6Click(item)}
                    className="group relative p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-white hover:bg-[#ECFEFF]/60 border border-[#67E8F9]/70 hover:border-[#06B6D4] shadow-2xs hover:shadow-xs transition-all duration-150 cursor-pointer active:scale-[0.98] flex items-center justify-between gap-1.5 sm:gap-2 min-h-[58px] sm:min-h-[64px] overflow-hidden h-full"
                  >
                    <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                      <div className="w-8 h-8 sm:w-8.5 sm:h-8.5 rounded-xl border border-[#67E8F9] bg-[#CFFAFE] text-[#0891B2] flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
                        <DynamicCmsIcon iconName={(item as any).iconName} defaultIcon={Icon} className="w-4 h-4 text-[#0891B2]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs sm:text-sm font-bold text-[#1F2937] group-hover:text-[#0891B2] transition-colors leading-snug break-words">
                          {item.titleBn}
                        </h4>
                        <p className="text-[10px] sm:text-xs text-[#64748B] font-medium leading-tight mt-0.5 whitespace-pre-line">
                          {item.subtitleBn}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0 ml-0.5">
                      <FormatAdminManageButton formatKeyOrId={item.id} formatTitle={item.titleBn} />
                      <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#64748B] group-hover:text-[#0891B2] group-hover:translate-x-0.5 transition-all shrink-0 ml-0.5" />
                    </div>
                  </motion.div>
                </EditableElement>
              );
            }
          )}
        </motion.div>
      </section>

      {/* ========================================================================= */}
      {/* FORMAT G: যাবতীয় ফিচার সমূহ (১২টি ফিচার, ২-কলাম গ্রিড)                     */}
      {/* Accent Theme: PURPLE                                                       */}
      {/* ========================================================================= */}
      <section className="rounded-2xl sm:rounded-3xl bg-[#F5F3FF] border border-[#C4B5FD] hover:border-[#8B5CF6]/50 shadow-[0_2px_8px_rgba(139,92,246,0.06)] p-3.5 sm:p-4.5 space-y-3 sm:space-y-3.5 transition-all">
        <div className="flex items-center justify-between px-0.5 pb-0.5">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#EDE9FE] border border-[#C4B5FD] text-[#7C3AED] flex items-center justify-center shrink-0 shadow-xs">
              <Sparkles className="w-4 h-4 text-[#7C3AED]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-[#1E293B] tracking-tight leading-none">
                  যাবতীয় ফিচার সমূহ
                </h3>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-[#EDE9FE] text-[#5B21B6] rounded-full border border-[#C4B5FD]">
                  ১২টি ফিচার
                </span>
              </div>
              <p className="text-[11px] text-[#64748B] font-medium leading-none mt-1">
                HasibLearn-এর গুরুত্বপূর্ণ ও বিশেষ ফিচারসমূহ
              </p>
            </div>
          </div>

          {/* Top-Right Expand Icon / Button */}
          <button
            type="button"
            onClick={() => toggleSection('all_features')}
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-1 rounded-xl bg-[#EDE9FE] hover:bg-[#EDE9FE]/80 border border-[#C4B5FD] text-[#5B21B6] text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer shrink-0"
            title={expandedSections.all_features ? 'সংক্ষেপ করুন' : 'সকল ফিচার দেখুন'}
            aria-expanded={expandedSections.all_features}
          >
            <span>{expandedSections.all_features ? 'সংক্ষেপ' : `সব (${allFeaturesFormatGData.length})`}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 text-[#5B21B6] ${
                expandedSections.all_features ? 'rotate-180' : 'rotate-0'
              }`}
            />
          </button>
        </div>

        <motion.div
          layout
          className="grid grid-cols-2 gap-2.5 sm:gap-3"
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          {(expandedSections.all_features ? allFeaturesFormatGData : allFeaturesFormatGData.slice(0, 2)).map(
            (item) => {
              const Icon = item.icon;
              return (
                <motion.div
                  layout
                  key={item.id}
                  onClick={() => handleFormatGClick(item)}
                  className="group relative p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-white hover:bg-[#F5F3FF]/60 border border-[#C4B5FD]/70 hover:border-[#8B5CF6] shadow-2xs hover:shadow-xs transition-all duration-150 cursor-pointer active:scale-[0.98] flex items-center justify-between gap-1.5 sm:gap-2 min-h-[58px] sm:min-h-[64px] overflow-hidden"
                >
                  <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                    <div
                      className="w-8 h-8 sm:w-8.5 sm:h-8.5 rounded-xl border border-[#C4B5FD]/80 flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105"
                      style={{ backgroundColor: item.iconBgColor }}
                    >
                      <Icon className="w-4 h-4" style={{ color: item.iconColor }} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs sm:text-sm font-bold text-[#1F2937] group-hover:text-[#7C3AED] transition-colors leading-snug break-words">
                        {item.titleBn}
                      </h4>
                      <p className="text-[10px] sm:text-xs text-[#64748B] font-medium leading-tight mt-0.5 truncate">
                        {item.subtitleBn}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#64748B] group-hover:text-[#7C3AED] group-hover:translate-x-0.5 transition-all shrink-0 ml-0.5" />
                </motion.div>
              );
            }
          )}
        </motion.div>
      </section>

      {/* ========================================================================= */}
      {/* CLASS BOARD BOOKS INTERACTIVE UNIVERSAL MODAL                             */}
      {/* ========================================================================= */}
      <UniversalModal
        isOpen={Boolean(selectedBoardClass)}
        onClose={() => {
          setSelectedBoardClass(null);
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
          <div className="flex items-center justify-between w-full">
            <span className="text-[11px] text-slate-500 font-medium">
              {filteredClassBooks.length}টি বই তালিকাভুক্ত
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedBoardClass(null);
                onNavigate('syllabus');
              }}
              className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-bold text-slate-800 transition-colors cursor-pointer"
            >
              পূর্ণাঙ্গ সিলেবাস দেখুন
            </button>
          </div>
        }
      >
        {selectedBoardClass && (
          <div className="space-y-3">
            {/* Search Bar in Modal */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={boardBookSearch}
                onChange={(e) => setBoardBookSearch(e.target.value)}
                placeholder={`${selectedBoardClass.titleBn}-এর যেকোনো বই বা বিষয় খুঁজুন...`}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
              />
              {boardBookSearch && (
                <button
                  type="button"
                  onClick={() => setBoardBookSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Book List Body */}
            <div className="space-y-2.5">
              {filteredClassBooks.length > 0 ? (
                filteredClassBooks.map((book) => {
                  const isChaptersOpen = expandedBookId === book.id;
                  return (
                    <div
                      key={book.id}
                      className="p-3.5 rounded-2xl border border-slate-200/90 bg-slate-50/70 hover:bg-white hover:border-emerald-300 transition-all space-y-2.5 shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <div className="w-8.5 h-8.5 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100 mt-0.5">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                                {book.titleBn}
                              </h4>
                              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200/60">
                                {book.subjectBn}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 font-medium mt-0.5 leading-snug">
                              {book.descriptionBn}
                            </p>
                            <div className="flex items-center gap-3 text-[10px] text-slate-400 font-medium mt-1">
                              <span>{book.editionBn}</span>
                              <span>•</span>
                              <span>{book.pagesCountBn}</span>
                              <span>•</span>
                              <span>{book.chaptersCountBn}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                        <button
                          type="button"
                          onClick={() => setExpandedBookId(isChaptersOpen ? null : book.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                          <span>{isChaptersOpen ? 'সূচিপত্র বন্ধ করুন' : 'সূচিপত্র ও পাঠ্যক্রম'}</span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform duration-200 ${
                              isChaptersOpen ? 'rotate-180' : 'rotate-0'
                            }`}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedBoardClass(null);
                            onNavigate('syllabus');
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-[11px] font-bold text-white shadow-2xs transition-colors cursor-pointer"
                        >
                          <span>সিলেবাসে পড়ুন</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Chapters Accordion */}
                      {isChaptersOpen && (
                        <div className="pt-2 pl-2 sm:pl-4 space-y-1.5 border-t border-dashed border-slate-200 animate-in fade-in duration-150">
                          <h5 className="text-[11px] font-bold text-slate-700">নির্বাচিত সূচিপত্র:</h5>
                          <div className="space-y-1 max-h-36 overflow-y-auto">
                            {book.chapters.map((ch) => (
                              <div
                                key={ch.id}
                                className="flex items-center justify-between text-[11px] text-slate-700 py-1 px-2 rounded-md bg-white border border-slate-200"
                              >
                                <span className="font-medium truncate mr-2">
                                  অধ্যায় {ch.number}: {ch.titleBn}
                                </span>
                                {ch.pagesBn && (
                                  <span className="text-[10px] text-slate-400 shrink-0">
                                    পৃষ্ঠা {ch.pagesBn}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-8 text-slate-400 text-xs">
                  কোনো বই পাওয়া যায়নি। অন্য অনুসন্ধান চেষ্টা করুন।
                </div>
              )}
            </div>
          </div>
        )}
      </UniversalModal>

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
          <div className="flex items-center justify-between w-full">
            <span className="text-xs font-semibold text-slate-500">
              {flashcardsData.length > 0 ? `${currentFlashcardIdx + 1} / ${flashcardsData.length}` : '০/০'}
            </span>
            <div className="flex items-center gap-2">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setIsAdminFlashcardOpen(true)}
                  className="px-2.5 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1"
                >
                  <Settings className="w-3.5 h-3.5 text-teal-600" />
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
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition-colors cursor-pointer border border-slate-200 disabled:opacity-30"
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
        <div className="py-2 space-y-3 font-hind">
          {/* Sets Carousel */}
          {flashcardSets.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
              {flashcardSets.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveSetId(s.id)}
                  className={`px-3 py-1 rounded-xl font-bold whitespace-nowrap transition-all shrink-0 ${
                    activeSetId === s.id
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {s.titleBn} ({s.totalCards})
                </button>
              ))}
            </div>
          )}

          {flashcardsData.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-500">
              এই সেটে বর্তমানে কোনো কার্ড নেই।
            </div>
          ) : (
            <div
              onClick={() => setIsFlipped(!isFlipped)}
              className="min-h-[170px] sm:min-h-[190px] p-5 rounded-2xl bg-gradient-to-br from-teal-50/40 to-cyan-50/20 border-2 border-dashed border-teal-200 flex flex-col justify-between cursor-pointer hover:border-teal-400 transition-all select-none"
            >
              <div>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                  {flashcardsData[currentFlashcardIdx]?.subject}
                </span>
                <div className="mt-3">
                  <p className="text-sm sm:text-base font-bold text-slate-800 leading-snug">
                    {flashcardsData[currentFlashcardIdx]?.question}
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100">
                {isFlipped ? (
                  <div className="space-y-1.5 animate-in fade-in duration-150">
                    <p className="text-xs sm:text-sm font-bold text-emerald-600">
                      উত্তর: {flashcardsData[currentFlashcardIdx]?.answer}
                    </p>
                    {flashcardsData[currentFlashcardIdx]?.tip && (
                      <p className="text-[11px] text-slate-500 italic">
                        টিপ: {flashcardsData[currentFlashcardIdx]?.tip}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-xs font-semibold text-teal-600">
                    <RotateCw className="w-3.5 h-3.5 animate-spin-slow" />
                    <span>উত্তর দেখতে ট্যাপ করুন</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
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
          <div className="flex items-center justify-end w-full">
            <button
              type="button"
              onClick={() => {
                setActiveModal(null);
                onNavigate('question_bank');
              }}
              className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-xs font-bold text-white transition-colors cursor-pointer shadow-xs"
            >
              প্রশ্নব্যাংকে আরও দেখুন
            </button>
          </div>
        }
      >
        <div className="space-y-3 py-1">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
              বিসিএস ও শিক্ষক নিবন্ধন
            </span>
            <p className="text-xs sm:text-sm font-bold text-slate-800 mt-1.5">
              প্রশ্ন: 'কুসুমিত' শব্দের সঠিক প্রকৃতি ও প্রত্যয় কোনটি?
            </p>
            <div className="mt-2 text-xs text-emerald-800 font-semibold bg-emerald-50 p-2 rounded-lg border border-emerald-200">
              সঠিক উত্তর: কুসুম + ইত (তদ্ধিত প্রত্যয়)।
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              ব্যাখ্যা: অনেকে এটিকে কৃৎ প্রত্যয় মনে করেন, কিন্তু কুসুম বিশেষ্য পদ হওয়ায় এটি তদ্ধিত প্রত্যয়।
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
              বাংলাদেশ বিষয়াবলি
            </span>
            <p className="text-xs sm:text-sm font-bold text-slate-800 mt-1.5">
              প্রশ্ন: বাংলাদেশের সংবিধানের মূলনীতি কয়টি?
            </p>
            <div className="mt-2 text-xs text-emerald-800 font-semibold bg-emerald-50 p-2 rounded-lg border border-emerald-200">
              সঠিক উত্তর: ৪টি (জাতীয়তাবাদ, সমাজতন্ত্র, গণতন্ত্র ও ধর্মনিরপেক্ষতা)।
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              ব্যাখ্যা: অনুচ্ছেদ ৮(১) অনুযায়ী মূলনীতি চারটি।
            </p>
          </div>
        </div>
      </UniversalModal>
    </div>
  );
};
