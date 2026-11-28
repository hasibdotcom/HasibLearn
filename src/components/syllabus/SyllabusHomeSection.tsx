import React, { useState, useRef, useEffect } from 'react';
import {
  BookOpen,
  Search,
  ArrowRight,
  ChevronRight,
  TrendingUp,
  Target,
} from 'lucide-react';
import { syllabusService } from '../../services/syllabusService';
import { studyTrackerService } from '../../services/studyTrackerService';
import { Subject, SyllabusSearchResult, ScreenType, UserProfile } from '../../types';
import { EditableElement } from '../cms/EditableElement';
import { AutoPositionPopover } from '../common/AutoPositionPopover';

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
      <section className="space-y-3.5 my-2">
        {/* 1. Header Bar with Clean Typography */}
        <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2.5">
          {/* Minimal Education Icon (Open Book) — soft, clean, non-competing with top Header logo */}
          <div className="w-8 h-8 rounded-xl bg-[#E7F0FF] border border-[#C9DDFB] text-[#3478E5] flex items-center justify-center shadow-xs">
            <BookOpen className="w-4 h-4 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold text-[#1F2937] tracking-tight">
                সিলেবাস
              </h2>
              <span className="px-2 py-0.5 text-[10px] font-bold bg-[#EAF2FF] text-[#3478E5] border border-[#C9DDFB] rounded-full">
                সম্পূর্ণ গাইড
              </span>
            </div>
            <p className="text-xs text-[#64748B] font-medium leading-none mt-0.5">
              ক্লাস, বিষয় ও প্রতিযোগিতামূলক সম্পূর্ণ প্রস্তুতি
            </p>
          </div>
        </div>

        {/* Replaced 'সব দেখুন' with the essential Target / Progress Action Shortcut from the removed Welcome card */}
        <button
          onClick={() => (onNavigate ? onNavigate('progress') : onOpenSyllabus())}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white hover:bg-[#FAFBFD] border border-[#E1E7EE] text-[#3478E5] text-xs font-bold transition-all shadow-xs hover:border-[#C9DDFB] active:scale-95 cursor-pointer shrink-0"
          title="আপনার লক্ষ্য ও সার্বিক অগ্রগতি দেখুন"
          aria-label="টার্গেট অগ্রগতি"
        >
          <Target className="w-3.5 h-3.5 text-[#3478E5] shrink-0" />
          <span className="font-bold">টার্গেট ও অগ্রগতি</span>
          <ChevronRight className="w-3.5 h-3.5 text-[#3478E5] shrink-0" />
        </button>
      </div>

      {/* 2. Interactive Real-Time Search Bar */}
      <div className="relative" ref={searchAnchorRef}>
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsSearching(true);
            }}
            onFocus={() => setIsSearching(true)}
            placeholder="সিলেবাস, বিষয় বা অধ্যায় খুঁজুন..."
            className="w-full pl-10 pr-9 py-2.5 bg-white border border-[#E1E7EE] rounded-2xl text-xs font-medium text-[#475569] placeholder-[#A0AAB8] focus:outline-none focus:border-[#3478E5] focus:ring-2 focus:ring-blue-500/15 shadow-[0_1px_3px_rgba(30,41,59,0.04)] transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setIsSearching(false);
              }}
              className="absolute right-3 text-[#64748B] hover:text-[#1F2937] text-xs font-bold w-4 h-4 rounded-full bg-[#FAFBFD] border border-[#E1E7EE] flex items-center justify-center"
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
          className="bg-white border border-[#E1E7EE] rounded-2xl shadow-[0_8px_24px_rgba(30,41,59,0.14)]"
          role="listbox"
          ariaLabel="সিলেবাস অনুসন্ধান ফলাফল"
        >
          <div className="p-2 overflow-y-auto overscroll-contain space-y-1 flex-1 min-h-0">
            {searchResults.length > 0 ? (
              searchResults.map((res, idx) => (
                <div
                  key={idx}
                  onClick={() => handleResultClick(res)}
                  className="p-2.5 rounded-xl hover:bg-[#FAFBFD] border border-transparent hover:border-[#E1E7EE] transition-all cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#FAFBFD] text-[#334155] border border-[#E1E7EE] shrink-0">
                      {res.type === 'class' ? 'ক্লাস/পরীক্ষা' : res.type === 'subject' ? 'বিষয়' : res.type === 'chapter' ? 'অধ্যায়' : 'টপিক'}
                    </span>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-[#1F2937] truncate">{res.titleBn}</h4>
                      <p className="text-[10px] text-[#64748B] truncate">{res.subtitleBn}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                </div>
              ))
            ) : (
              <div className="py-4 text-center text-xs text-[#64748B]">
                কোনো সিলেবাস বা অধ্যায় খুঁজে পাওয়া যায়নি
              </div>
            )}
          </div>
        </AutoPositionPopover>
      </div>

      {/* 3. Main Focal Hero Card — "📖 সকল পাঠ্যবিষয়" (Smooth Blue -> Indigo -> Violet Gradient) */}
      <div
        onClick={() => onOpenSyllabus()}
        className="relative overflow-hidden p-4 rounded-2xl bg-gradient-to-r from-[#2F6DF6] via-[#4C46F5] to-[#4A3FEF] text-white shadow-lg shadow-indigo-500/20 cursor-pointer group hover:brightness-[1.03] active:scale-[0.99] transition-all border border-indigo-400/20"
      >
        {/* Subtle background graphics */}
        <div className="absolute -right-8 -bottom-8 w-36 h-36 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute right-4 top-4 text-white/20 group-hover:text-white/25 transition-opacity">
          <BookOpen className="w-20 h-20" />
        </div>

        <div className="relative z-10 space-y-2.5">
          {/* Level tags badge */}
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-white">
            <span className="bg-white/[0.14] backdrop-blur-xs px-2 py-0.5 rounded-md border border-white/20 shadow-2xs">
              প্রাথমিক
            </span>
            <span className="text-white/40">•</span>
            <span className="bg-white/[0.14] backdrop-blur-xs px-2 py-0.5 rounded-md border border-white/20 shadow-2xs">
              মাধ্যমিক
            </span>
            <span className="text-white/40">•</span>
            <span className="bg-white/[0.14] backdrop-blur-xs px-2 py-0.5 rounded-md border border-white/20 shadow-2xs">
              SSC
            </span>
            <span className="text-white/40">•</span>
            <span className="bg-white/[0.14] backdrop-blur-xs px-2 py-0.5 rounded-md border border-white/20 shadow-2xs">
              HSC
            </span>
            <span className="text-white/40">•</span>
            <span className="bg-white/[0.14] backdrop-blur-xs px-2 py-0.5 rounded-md border border-white/20 shadow-2xs">
              ভর্তি
            </span>
            <span className="text-white/40">•</span>
            <span className="bg-white/[0.14] backdrop-blur-xs px-2 py-0.5 rounded-md border border-white/20 shadow-2xs">
              চাকরি
            </span>
          </div>

          <div>
            <h3 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
              📖 সকল পাঠ্যবিষয়
            </h3>
            <p className="text-xs text-white/90 font-medium leading-relaxed max-w-[85%] mt-0.5">
              প্রাথমিক থেকে উচ্চশিক্ষা ও প্রতিযোগিতামূলক পরীক্ষা পর্যন্ত প্রয়োজনীয় সকল বিষয়, অধ্যায় ও গুরুত্বপূর্ণ প্রশ্ন
            </p>
          </div>

          <div className="pt-1 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-white text-[#2563EB] px-3.5 py-1.5 rounded-xl shadow-xs hover:bg-slate-50 transition-colors">
              সকল বিষয় দেখুন
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </span>
            <span className="text-[11px] font-semibold text-white/90">
              ৫০+ বিষয় ও ১০০০+ অধ্যায়
            </span>
          </div>
        </div>
      </div>

      {/* 4. Quick Access Row (3 Interactive Summary Cards — All Pure White Cards with Unique Accents) */}
      <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
        {/* Card 1: আমার সিলেবাস (Blue Accent) */}
        <div
          onClick={() => {
            setActiveTab('my');
            onOpenSyllabus('academic');
          }}
          className={`p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between bg-white shadow-[0_2px_8px_rgba(30,41,59,0.05)] ${
            activeTab === 'my'
              ? 'border-[#3478E5] ring-1 ring-[#3478E5]/20'
              : 'border-[#E1E7EE] hover:border-[#C9DDFB]'
          }`}
        >
          <div className="w-8 h-8 rounded-xl bg-[#E7F0FF] border border-[#C9DDFB] text-[#3478E5] flex items-center justify-center font-bold text-sm mb-2 shadow-2xs">
            <BookOpen className="w-4 h-4 text-[#3478E5]" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-[#1F2937] leading-tight">আমার সিলেবাস</h4>
            <p className="text-[10px] text-[#64748B] mt-0.5 line-clamp-1">নির্বাচিত বিষয়</p>
          </div>
        </div>

        {/* Card 2: চলমান অধ্যায় (Warm Amber Accent) */}
        <div
          onClick={() => {
            setActiveTab('ongoing');
            if (onContinueLearning) onContinueLearning();
            else onOpenSyllabus();
          }}
          className={`p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between bg-white shadow-[0_2px_8px_rgba(30,41,59,0.05)] ${
            activeTab === 'ongoing'
              ? 'border-[#D99016] ring-1 ring-[#D99016]/20'
              : 'border-[#E1E7EE] hover:border-[#F2DEA3]'
          }`}
        >
          <div className="w-8 h-8 rounded-xl bg-[#FFF3CF] border border-[#F2DEA3] text-[#D99016] flex items-center justify-center font-bold text-sm mb-2 shadow-2xs">
            <Target className="w-4 h-4 text-[#D99016]" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-[#1F2937] leading-tight">চলমান অধ্যায়</h4>
            <p className="text-[10px] text-[#64748B] mt-0.5 line-clamp-1">{ongoingTitle}</p>
          </div>
        </div>

        {/* Card 3: আমার অগ্রগতি (Fresh Green Accent) */}
        <div
          onClick={() => {
            setActiveTab('progress');
            onNavigate ? onNavigate('progress') : onOpenSyllabus();
          }}
          className={`p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between bg-white shadow-[0_2px_8px_rgba(30,41,59,0.05)] ${
            activeTab === 'progress'
              ? 'border-[#16A36F] ring-1 ring-[#16A36F]/20'
              : 'border-[#E1E7EE] hover:border-[#BFEBD8]'
          }`}
        >
          <div className="w-8 h-8 rounded-xl bg-[#DDF7EA] border border-[#BFEBD8] text-[#16A36F] flex items-center justify-center font-bold text-sm mb-2 shadow-2xs">
            <TrendingUp className="w-4 h-4 text-[#16A36F]" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-[#1F2937] leading-tight">আমার অগ্রগতি</h4>
            <p className="text-[10px] font-bold text-[#16A36F] mt-0.5 line-clamp-1 tabular-nums">{completionPct}% সম্পন্ন</p>
          </div>
        </div>
      </div>
      </section>
    </EditableElement>
  );
};

