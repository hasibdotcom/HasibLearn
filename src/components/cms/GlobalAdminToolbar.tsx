import React from 'react';
import { createPortal } from 'react-dom';
import {
  Edit3,
  Plus,
  Palette,
  Navigation,
  Layers,
  History,
  X,
  Sliders,
  ChevronUp,
  ChevronDown,
  Sparkles,
} from 'lucide-react';
import { useAdminEdit } from '../../context/AdminEditContext';

export const GlobalAdminToolbar: React.FC = () => {
  const {
    isAdmin,
    isEditModeActive,
    toggleEditMode,
    isEditToolbarExpanded: isExpanded,
    setIsEditToolbarExpanded: setIsExpanded,
    currentPageContext,
    openAddModal,
    openThemeModal,
    openHeaderNavModal,
    openHistoryModal,
    openFormatModal,
    activeEditingElement,
    isAddModalOpen,
    activeDeletingElement,
    isReorderModalOpen,
    isHistoryModalOpen,
    isFormatModalOpen,
    isUniversalFormatEditorOpen,
    isThemeModalOpen,
    isHeaderNavModalOpen,
  } = useAdminEdit();

  // Strictly return null if the user is not an authenticated Admin or DOM is unavailable
  if (!isAdmin || typeof document === 'undefined') {
    return null;
  }

  const isAnyAdminModalOpen = Boolean(
    activeEditingElement ||
      isAddModalOpen ||
      activeDeletingElement ||
      isReorderModalOpen ||
      isHistoryModalOpen ||
      isFormatModalOpen ||
      isUniversalFormatEditorOpen ||
      isThemeModalOpen ||
      isHeaderNavModalOpen
  );

  // If Edit Mode is OFF, keep the sleek Edit Mode toggle permanently above every page & modal
  if (!isEditModeActive) {
    return createPortal(
      <aside
        aria-label="Admin Controls"
        className="fixed bottom-[76px] right-3 sm:bottom-5 sm:right-5 z-[99985]"
        style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <button
          type="button"
          onClick={toggleEditMode}
          className="flex items-center gap-1.5 h-9 px-3 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white rounded-full font-bold text-[11px] shadow-lg shadow-blue-600/30 border border-blue-400/45 hover:scale-105 active:scale-95 transition-all cursor-pointer group"
          title="অ্যাডমিন এডিট মোড চালু করুন"
        >
          <Edit3 className="w-3.5 h-3.5 group-hover:rotate-12 transition-transform" />
          <span className="font-bangla font-semibold">এডিট মোড</span>
        </button>
      </aside>,
      document.body
    );
  }

  // Edit Mode is ACTIVE: Show sticky floating Admin Toolbar above content modals (steps back behind open editor modals)
  return createPortal(
    <aside
      aria-label="Admin Edit Toolbar"
      className={`fixed bottom-16 sm:bottom-4 left-2 right-2 sm:left-1/2 sm:-translate-x-1/2 sm:w-auto sm:max-w-4xl max-w-[calc(100vw-1rem)] animate-in fade-in slide-in-from-bottom-4 duration-200 font-hind select-none ${
        isAnyAdminModalOpen ? 'z-40' : 'z-[99985]'
      }`}
      style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="bg-[#0F172A]/95 text-white backdrop-blur-md rounded-2xl border border-blue-500/50 p-2 sm:p-2.5 shadow-2xl shadow-slate-950/60 ring-1 ring-blue-500/20">
        {/* Main Toolbar Row */}
        <div className="flex items-center justify-between gap-1.5 sm:gap-2.5">
          {/* Left: Active Edit Mode Badge & Current Page */}
          <div className="flex items-center gap-1.5 sm:gap-2 pl-1 min-w-0">
            <div className="flex items-center gap-1.5 px-2 py-1 bg-blue-500/25 text-blue-300 rounded-xl text-[11px] sm:text-xs font-bold border border-blue-500/40 shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>এডিট মোড</span>
            </div>
            <div className="hidden xs:flex flex-col min-w-0">
              <span className="text-[10px] text-slate-400 leading-none">বর্তমান পেজ</span>
              <span className="text-xs font-bold text-cyan-300 truncate max-w-[110px] sm:max-w-[180px]">
                {currentPageContext.pageTitleBn || 'পেজ'}
              </span>
            </div>
          </div>

          {/* Center: Core Action Buttons */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            {/* 1. Add Element Button */}
            <button
              type="button"
              onClick={() => openAddModal()}
              className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-900/30 transition-all cursor-pointer active:scale-95 shrink-0"
              title="এই পেজে নতুন উপাদান বা সেকশন যুক্ত করুন"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>যোগ</span>
            </button>

            {/* 2. Global Theme & Color Editor */}
            <button
              type="button"
              onClick={openThemeModal}
              className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 bg-gradient-to-r from-purple-600/30 to-indigo-600/30 hover:from-purple-600/40 hover:to-indigo-600/40 text-purple-200 border border-purple-500/40 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95 shrink-0"
              title="পুরো অ্যাপের থিম, রং ও ডিজাইন টোকেন পরিবর্তন করুন"
            >
              <Palette className="w-3.5 h-3.5 text-purple-300" />
              <span className="hidden sm:inline">থিম ও রং</span>
            </button>

            {/* 3. Global Header & Navigation Editor */}
            <button
              type="button"
              onClick={openHeaderNavModal}
              className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 bg-gradient-to-r from-cyan-600/30 to-blue-600/30 hover:from-cyan-600/40 hover:to-blue-600/40 text-cyan-200 border border-cyan-500/40 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95 shrink-0"
              title="অ্যাপের হেডার, লোগো ও বটম ন্যাভিগেশন পরিবর্তন করুন"
            >
              <Navigation className="w-3.5 h-3.5 text-cyan-300" />
              <span className="hidden sm:inline">হেডার ও মেনু</span>
            </button>

            {/* 4. Dynamic Formats (Visible on larger or expandable) */}
            <button
              type="button"
              onClick={() => openFormatModal()}
              className="hidden md:flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 transition-all cursor-pointer active:scale-95"
              title="MCQ, লিখিত, কুইজ ও অন্যান্য কনটেন্ট ফরম্যাট পরিচালনা"
            >
              <Layers className="w-3.5 h-3.5 text-indigo-400" />
              <span>ফরম্যাট</span>
            </button>

            {/* 5. Version History */}
            <button
              type="button"
              onClick={openHistoryModal}
              className="hidden lg:flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 transition-all cursor-pointer active:scale-95"
              title="ইতিহাস ও এক-ক্লিকে পূর্বের অবস্থায় রোলব্যাক"
            >
              <History className="w-3.5 h-3.5 text-amber-400" />
              <span>ইতিহাস</span>
            </button>

            {/* Mobile Expand More Button */}
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="md:hidden flex items-center p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
              title="আরও অপশন দেখুন"
            >
              {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Right: Exit Edit Mode Button */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={toggleEditMode}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95"
              title="এডিট মোড বন্ধ করুন"
            >
              <X className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">বন্ধ</span>
            </button>
          </div>
        </div>

        {/* Expandable Mobile Tray */}
        {isExpanded && (
          <div className="md:hidden pt-2 mt-2 border-t border-slate-800 flex items-center justify-around gap-1">
            <button
              type="button"
              onClick={() => {
                openThemeModal();
                setIsExpanded(false);
              }}
              className="flex flex-col items-center gap-1 px-2 py-1 text-[10px] text-purple-300 hover:bg-slate-800 rounded-lg"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>থিম</span>
            </button>

            <button
              type="button"
              onClick={() => {
                openHeaderNavModal();
                setIsExpanded(false);
              }}
              className="flex flex-col items-center gap-1 px-2 py-1 text-[10px] text-cyan-300 hover:bg-slate-800 rounded-lg"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>হেডার</span>
            </button>

            <button
              type="button"
              onClick={() => {
                openFormatModal();
                setIsExpanded(false);
              }}
              className="flex flex-col items-center gap-1 px-2 py-1 text-[10px] text-indigo-300 hover:bg-slate-800 rounded-lg"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>ফরম্যাট</span>
            </button>

            <button
              type="button"
              onClick={() => {
                openHistoryModal();
                setIsExpanded(false);
              }}
              className="flex flex-col items-center gap-1 px-2 py-1 text-[10px] text-amber-300 hover:bg-slate-800 rounded-lg"
            >
              <History className="w-3.5 h-3.5" />
              <span>ইতিহাস</span>
            </button>
          </div>
        )}
      </div>
    </aside>,
    document.body
  );
};
