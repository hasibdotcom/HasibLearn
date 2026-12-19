import React, { useState, useRef, useEffect } from 'react';
import {
  BookOpen,
  Search,
  ArrowRight,
  ChevronRight,
  TrendingUp,
  Target,
  Edit2,
} from 'lucide-react';
import { syllabusService } from '../../services/syllabusService';
import { studyTrackerService } from '../../services/studyTrackerService';
import { Subject, SyllabusSearchResult, ScreenType, UserProfile } from '../../types';
import { EditableElement } from '../cms/EditableElement';
import { AutoPositionPopover } from '../common/AutoPositionPopover';
import { useAdminEdit } from '../../context/AdminEditContext';
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';

interface SyllabusHomeSectionProps {
  onOpenSyllabus: (filterCategoryId?: string) => void;
  onSelectSearchResult?: (result: SyllabusSearchResult) => void;
  onContinueLearning?: () => void;
  onSelectSubject?: (subject: Subject) => void;
  onNavigate?: (screen: ScreenType) => void;
  user?: UserProfile | null;
}

export const SyllabusHomeSection: React.FC<SyllabusHomeSectionProps> = ({
  onOpenSyllabus,
  onSelectSearchResult,
  onContinueLearning,
  onSelectSubject,
  onNavigate,
  user,
}) => {
  const { isAdmin, openEditor } = useAdminEdit();
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'my' | 'ongoing' | 'progress'>('all');
  const [completionPct, setCompletionPct] = useState(0);
  const [ongoingTitle, setOngoingTitle] = useState('এখনো শুরু হয়নি');
  const searchAnchorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const refresh = () => {
      if (!user) {
        setCompletionPct(0);
        setOngoingTitle('এখনো শুরু হয়নি');
        return;
      }
      const items = studyTrackerService.getAllStudyItems(user);
      const stats = studyTrackerService.getSummaryStats(items, user);
      setCompletionPct(stats.overallPercentage || 0);
      setOngoingTitle(stats.continueItem?.titleBn || 'এখনো শুরু হয়নি');
    };
    refresh();
    return studyTrackerService.subscribe(refresh);
  }, [user]);

  const searchResults = searchQuery.trim() ? syllabusService.search(searchQuery) : [];

  const handleResultClick = (res: SyllabusSearchResult) => {
    setSearchQuery('');
    setIsSearching(false);
    if (onSelectSearchResult) {
      onSelectSearchResult(res);
    } else {
      onOpenSyllabus();
    }
  };

  return (
    <EditableElement
      elementKey="home_syllabus_section"
      titleBn="হোম সিলেবাস ও অগ্রগতি সেকশন"
      type="section"
    >
      <section className="space-y-3.5 my-1">
        {/* 1. Header Bar with Clean Typography */}
        <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2">
          {/* Minimal Education Icon (Open Book) — soft, clean, non-competing with top Header logo */}
          <div className="w-7 h-7 rounded-lg bg-[#E6F7F1] dark:bg-emerald-950/60 border border-[#A7F3D0] dark:border-emerald-700/60 text-[#059669] dark:text-emerald-400 flex items-center justify-center shadow-xs">
            <BookOpen className="w-3.5 h-3.5 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="text-[15px] font-extrabold text-[#1F2937] dark:text-slate-100 tracking-tight">
                সিলেবাস
              </h2>
              <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#ECFDF5] dark:bg-emerald-950/60 text-[#059669] dark:text-emerald-300 border border-[#A7F3D0] dark:border-emerald-700/60 rounded-md">
                সম্পূর্ণ গাইড
              </span>
            </div>
            <p className="text-[11px] text-[#64748B] dark:text-slate-400 font-medium leading-none mt-0.5">
              ক্লাস, বিষয় ও প্রতিযোগিতামূলক সম্পূর্ণ প্রস্তুতি
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isAdmin && (
            <>
              <FormatAdminManageButton formatKeyOrId="academic" formatTitle="সিলেবাস" />
              <button
                type="button"
                onClick={() =>
                  openEditor({
                    id: 'elem_home_syllabus_section',
                    pageKey: 'home',
                    elementKey: 'home_syllabus_section',
                    type: 'section',
                    titleBn: 'সিলেবাস',
                    subtitleBn: 'ক্লাস, বিষয় ও প্রতিযোগিতামূলক সম্পূর্ণ প্রস্তুতি',
                  })
                }
                className="w-7 h-7 rounded-lg bg-white hover:bg-emerald-50 dark:bg-slate-800 dark:hover:bg-slate-700 border border-emerald-200 dark:border-emerald-700/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center cursor-pointer shadow-2xs"
                title="সিলেবাস সেকশন এডিট করুন"
              >
                <Edit2 className="w-3 h-3" />
              </button>
            </>
          )}
          <button
            onClick={() => (onNavigate ? onNavigate('progress') : onOpenSyllabus())}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white hover:bg-[#F2FBF8] dark:bg-slate-800/90 dark:hover:bg-slate-800 border border-[#E1E7EE] dark:border-slate-700 text-[#059669] dark:text-emerald-400 text-[11px] font-bold transition-all shadow-xs hover:border-[#A7F3D0] dark:hover:border-emerald-500/60 active:scale-95 cursor-pointer shrink-0"
            title="আপনার লক্ষ্য ও সার্বিক অগ্রগতি দেখুন"
            aria-label="টার্গেট অগ্রগতি"
          >
            <Target className="w-3 h-3 text-[#059669] dark:text-emerald-400 shrink-0" />
            <span className="font-bold">টার্গেট ও অগ্রগতি</span>
            <ChevronRight className="w-3 h-3 text-[#059669] dark:text-emerald-400 shrink-0" />
          </button>
        </div>
      </div>

      {/* 2. Interactive Real-Time Search Bar */}
      <div className="relative" ref={searchAnchorRef}>
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsSearching(true);
            }}
            onFocus={() => setIsSearching(true)}
            placeholder="সিলেবাস, বিষয় বা অধ্যায় খুঁজুন..."
            className="w-full pl-9 pr-8 py-2 bg-white dark:bg-slate-900/90 border border-[#E1E7EE] dark:border-slate-700 rounded-xl text-xs font-medium text-[#475569] dark:text-slate-100 placeholder-[#A0AAB8] dark:placeholder-slate-400 focus:outline-none focus:border-[#10B981] focus:ring-2 focus:ring-emerald-500/15 shadow-[0_1px_2px_rgba(30,41,59,0.04)] transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setIsSearching(false);
              }}
              className="absolute right-3 text-[#64748B] dark:text-slate-300 hover:text-[#1F2937] dark:hover:text-white text-xs font-bold w-4 h-4 rounded-full bg-[#FAFBFD] dark:bg-slate-800 border border-[#E1E7EE] dark:border-slate-700 flex items-center justify-center"
            >
              ✕
            </button>
          )}
        </div>

        {/* Live Search Dropdown (Auto-Positioned Up/Down Inside Viewport) */}
        <AutoPositionPopover
          isOpen={isSearching && searchQuery.trim().length > 0}
          onClose={() => setIsSearching(false)}
          anchorRef={searchAnchorRef}
          preferredPlacement="bottom"
          matchAnchorWidth
          maxHeight={288}
          className="bg-white dark:bg-[#131C31] border border-[#E1E7EE] dark:border-slate-700 rounded-2xl shadow-[0_8px_24px_rgba(30,41,59,0.14)]"
          role="listbox"
          ariaLabel="সিলেবাস অনুসন্ধান ফলাফল"
        >
          <div className="p-2 overflow-y-auto overscroll-contain space-y-1 flex-1 min-h-0">
            {searchResults.length > 0 ? (
              searchResults.map((res, idx) => (
                <div
                  key={idx}
                  onClick={() => handleResultClick(res)}
                  className="p-2.5 rounded-xl hover:bg-[#FAFBFD] dark:hover:bg-slate-800/80 border border-transparent hover:border-[#E1E7EE] dark:hover:border-slate-700 transition-all cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#FAFBFD] dark:bg-slate-800 text-[#334155] dark:text-slate-200 border border-[#E1E7EE] dark:border-slate-700 shrink-0">
                      {res.type === 'class' ? 'ক্লাস/পরীক্ষা' : res.type === 'subject' ? 'বিষয়' : res.type === 'chapter' ? 'অধ্যায়' : 'টপিক'}
                    </span>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-[#1F2937] dark:text-slate-100 truncate">{res.titleBn}</h4>
                      <p className="text-[10px] text-[#64748B] dark:text-slate-400 truncate">{res.subtitleBn}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                </div>
              ))
            ) : (
              <div className="py-4 text-center text-xs text-[#64748B] dark:text-slate-400">
                কোনো সিলেবাস বা অধ্যায় খুঁজে পাওয়া যায়নি
              </div>
            )}
          </div>
        </AutoPositionPopover>
      </div>

      {/* 3. Main Focal Hero Card — "📖 সকল পাঠ্যবিষয়" (Deep Teal -> Emerald -> Jade Gradient) */}
      <div
        onClick={() => onOpenSyllabus()}
        style={{ '--hl-stagger': 0 } as React.CSSProperties}
        className="hl-premier-stagger hl-premier-card relative overflow-hidden p-3 sm:p-3.5 rounded-2xl bg-gradient-to-r from-[#0A5363] via-[#059669] to-[#0D9488] text-white shadow-md shadow-emerald-600/20 cursor-pointer group hover:brightness-[1.03] hover:shadow-lg hover:shadow-emerald-600/25 active:scale-[0.99] border border-emerald-400/25"
      >
        {/* Subtle emerald-teal specular sheen matching Brain-Leaf logo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/15 to-transparent skew-x-[-20deg] animate-shimmer"
        />
        {/* Subtle background graphics */}
        <div className="absolute -right-8 -bottom-8 w-32 h-32 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute right-3 top-3 text-white/20 group-hover:text-white/30 group-hover:scale-105 transition-all duration-200">
          <BookOpen className="w-16 h-16" />
        </div>
        {isAdmin && (
          <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() =>
                openEditor({
                  id: 'elem_home_syllabus_hero',
                  pageKey: 'home',
                  elementKey: 'home_syllabus_hero',
                  type: 'card',
                  titleBn: 'সকল পাঠ্যবিষয়',
                  subtitleBn: 'প্রাথমিক থেকে উচ্চশিক্ষা ও প্রতিযোগিতামূলক পরীক্ষার সকল বিষয়, অধ্যায় ও প্রশ্ন',
                })
              }
              className="p-1.5 rounded-xl bg-white/90 hover:bg-white text-emerald-700 shadow-xs cursor-pointer"
              title="কার্ড এডিট করুন"
            >
              <Edit2 className="w-3 h-3" />
            </button>
            <FormatAdminManageButton formatKeyOrId="academic" formatTitle="সকল পাঠ্যবিষয়" />
          </div>
        )}

        <div className="relative z-10 space-y-2">
          {/* Interactive Level filter chips */}
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-white">
            {[
              { label: 'প্রাথমিক', levelId: 'level_primary' },
              { label: 'মাধ্যমিক', levelId: 'level_secondary' },
              { label: 'SSC', levelId: 'level_ssc' },
              { label: 'HSC', levelId: 'level_hsc' },
              { label: 'ভর্তি', levelId: 'level_admission' },
              { label: 'চাকরি', levelId: 'level_job' },
            ].map((chip, idx, arr) => (
              <React.Fragment key={chip.levelId}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenSyllabus(chip.levelId);
                  }}
                  className="bg-white/[0.16] hover:bg-white/[0.28] active:scale-95 px-2 py-0.5 rounded-md border border-white/25 transition-all cursor-pointer"
                >
                  {chip.label}
                </button>
                {idx < arr.length - 1 && <span className="text-white/40">•</span>}
              </React.Fragment>
            ))}
          </div>

          <div>
            <h3 className="text-base sm:text-lg font-black tracking-tight text-white flex items-center gap-1.5">
              📖 সকল পাঠ্যবিষয়
            </h3>
            <p className="text-[11px] text-white/90 font-medium leading-snug max-w-[90%] mt-0.5">
              প্রাথমিক থেকে উচ্চশিক্ষা ও প্রতিযোগিতামূলক পরীক্ষার সকল বিষয়, অধ্যায় ও প্রশ্ন
            </p>
          </div>

          <div className="pt-0.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold !bg-white !text-[#0A5363] px-3 py-1 rounded-lg shadow-xs hover:!bg-emerald-50 transition-colors">
              সকল বিষয় দেখুন
              <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </span>
            <span className="text-[10.5px] font-semibold text-white/90">
              শ্রেণি, বিষয় ও অধ্যায়ভিত্তিক সিলেবাস
            </span>
          </div>
        </div>
      </div>

      {/* 4. Quick Access Row (3 Spacious Interactive Summary Cards — Distinct Premier Color Accents) */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3 pt-0.5">
        {/* Card 1: আমার সিলেবাস (Sapphire Blue Accent) */}
        <div
          onClick={() => {
            setActiveTab('my');
            onOpenSyllabus('academic');
          }}
          style={{ '--hl-stagger': 1 } as React.CSSProperties}
          className={`relative hl-premier-stagger hl-premier-card p-3 sm:p-3.5 min-h-[104px] rounded-2xl border cursor-pointer flex flex-col justify-between bg-gradient-to-br from-blue-50/90 via-white to-sky-50/90 dark:from-blue-950/60 dark:via-[#111D33] dark:to-sky-950/50 shadow-[0_3px_10px_rgba(37,99,235,0.08)] ${
            activeTab === 'my'
              ? 'border-blue-500 ring-1 ring-blue-500/25'
              : 'border-blue-200/85 dark:border-blue-800/50 hover:border-blue-400'
          }`}
        >
          <div className="flex items-start justify-between gap-1 mb-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-sky-500 text-white flex items-center justify-center shrink-0 shadow-xs shadow-blue-500/25">
              <BookOpen className="w-4 h-4" />
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openEditor({
                    id: 'elem_home_quick_my_syllabus',
                    pageKey: 'home',
                    elementKey: 'home_quick_my_syllabus',
                    type: 'card',
                    titleBn: 'আমার সিলেবাস',
                    subtitleBn: 'নির্বাচিত বিষয়',
                  });
                }}
                className="w-6 h-6 rounded-lg bg-white/95 dark:bg-slate-800/90 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-700/60 flex items-center justify-center shrink-0 cursor-pointer"
                title="এডিট করুন"
              >
                <Edit2 className="w-3 h-3" />
              </button>
            )}
          </div>
          <div className="min-w-0">
            <h4 className="text-[11.5px] sm:text-xs font-extrabold text-slate-900 dark:text-slate-100 leading-[1.35]">আমার সিলেবাস</h4>
            <p className="text-[10px] sm:text-[10.5px] text-blue-700/85 dark:text-blue-300/90 font-semibold mt-1 line-clamp-2 leading-[1.3]">নির্বাচিত বিষয়</p>
          </div>
        </div>

        {/* Card 2: চলমান অধ্যায় (Warm Amber Gold Accent) */}
        <div
          onClick={() => {
            setActiveTab('ongoing');
            if (onContinueLearning) onContinueLearning();
            else onOpenSyllabus();
          }}
          style={{ '--hl-stagger': 2 } as React.CSSProperties}
          className={`relative hl-premier-stagger hl-premier-card p-3 sm:p-3.5 min-h-[104px] rounded-2xl border cursor-pointer flex flex-col justify-between bg-gradient-to-br from-amber-50/90 via-white to-orange-50/90 dark:from-amber-950/55 dark:via-[#211914] dark:to-orange-950/45 shadow-[0_3px_10px_rgba(217,119,6,0.08)] ${
            activeTab === 'ongoing'
              ? 'border-amber-500 ring-1 ring-amber-500/25'
              : 'border-amber-200/85 dark:border-amber-800/50 hover:border-amber-400'
          }`}
        >
          <div className="flex items-start justify-between gap-1 mb-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shrink-0 shadow-xs shadow-amber-500/25">
              <Target className="w-4 h-4" />
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openEditor({
                    id: 'elem_home_quick_ongoing',
                    pageKey: 'home',
                    elementKey: 'home_quick_ongoing',
                    type: 'card',
                    titleBn: 'চলমান অধ্যায়',
                    subtitleBn: ongoingTitle,
                  });
                }}
                className="w-6 h-6 rounded-lg bg-white/95 dark:bg-slate-800/90 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-700/60 flex items-center justify-center shrink-0 cursor-pointer"
                title="এডিট করুন"
              >
                <Edit2 className="w-3 h-3" />
              </button>
            )}
          </div>
          <div className="min-w-0">
            <h4 className="text-[11.5px] sm:text-xs font-extrabold text-slate-900 dark:text-slate-100 leading-[1.35]">চলমান অধ্যায়</h4>
            <p className="text-[10px] sm:text-[10.5px] text-amber-800/85 dark:text-amber-300/90 font-semibold mt-1 line-clamp-2 leading-[1.3]">{ongoingTitle}</p>
          </div>
        </div>

        {/* Card 3: আমার অগ্রগতি (Emerald Jade Accent) */}
        <div
          onClick={() => {
            setActiveTab('progress');
            onNavigate ? onNavigate('progress') : onOpenSyllabus();
          }}
          style={{ '--hl-stagger': 3 } as React.CSSProperties}
          className={`relative hl-premier-stagger hl-premier-card p-3 sm:p-3.5 min-h-[104px] rounded-2xl border cursor-pointer flex flex-col justify-between bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/90 dark:from-emerald-950/55 dark:via-[#102124] dark:to-teal-950/45 shadow-[0_3px_10px_rgba(16,185,129,0.08)] ${
            activeTab === 'progress'
              ? 'border-emerald-500 ring-1 ring-emerald-500/25'
              : 'border-emerald-200/85 dark:border-emerald-800/50 hover:border-emerald-400'
          }`}
        >
          <div className="flex items-start justify-between gap-1 mb-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs shadow-emerald-500/25">
              <TrendingUp className="w-4 h-4" />
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openEditor({
                    id: 'elem_home_quick_progress',
                    pageKey: 'home',
                    elementKey: 'home_quick_progress',
                    type: 'card',
                    titleBn: 'আমার অগ্রগতি',
                    subtitleBn: `${completionPct}% সম্পন্ন`,
                  });
                }}
                className="w-6 h-6 rounded-lg bg-white/95 dark:bg-slate-800/90 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-700/60 flex items-center justify-center shrink-0 cursor-pointer"
                title="এডিট করুন"
              >
                <Edit2 className="w-3 h-3" />
              </button>
            )}
          </div>
          <div className="min-w-0">
            <h4 className="text-[11.5px] sm:text-xs font-extrabold text-slate-900 dark:text-slate-100 leading-[1.35]">আমার অগ্রগতি</h4>
            <p className="text-[10px] sm:text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300 mt-1 line-clamp-2 leading-[1.3] tabular-nums">{completionPct}% সম্পন্ন</p>
          </div>
        </div>
      </div>
      </section>
    </EditableElement>
  );
};

