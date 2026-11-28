import React, { useState, useEffect, useMemo, useRef, useId } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Search,
  Check,
  ChevronRight,
  Layers,
  Sparkles,
} from 'lucide-react';
import { modalService, useModalRegistration } from '../../services/modalService';
import { useVisualViewport } from '../../hooks/useVisualViewport';

export interface SelectionOption<T = string | number> {
  value: T;
  label: string;
  labelEn?: string;
  sublabel?: string;
  description?: string;
  icon?: React.ReactNode;
  badge?: string;
  badgeColor?: 'blue' | 'emerald' | 'amber' | 'purple' | 'rose' | 'slate';
  disabled?: boolean;
  category?: string;
}

export interface PremiumSelectionSheetProps<T = string | number> {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  options: SelectionOption<T>[];
  selectedValue?: T;
  onSelect: (value: T, option: SelectionOption<T>) => void;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyText?: string;
  headerIcon?: React.ReactNode;
  closeOnSelect?: boolean;
  showCategoryTabs?: boolean;
}

export function PremiumSelectionSheet<T = string | number>({
  isOpen,
  onClose,
  title,
  subtitle,
  options,
  selectedValue,
  onSelect,
  searchable = true,
  searchPlaceholder = 'অনুসন্ধান করুন (Search)...',
  emptyText = 'কোনো অপশন পাওয়া যায়নি',
  headerIcon,
  closeOnSelect = true,
  showCategoryTabs = true,
}: PremiumSelectionSheetProps<T>) {
  const sheetId = useId();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listContainerRef = useRef<HTMLDivElement>(null);
  const vp = useVisualViewport(isOpen);

  useModalRegistration(isOpen, onClose, 130);

  // Extract unique categories if any
  const categories = useMemo(() => {
    const cats = new Set<string>();
    options.forEach((opt) => {
      if (opt.category) cats.add(opt.category);
    });
    return Array.from(cats);
  }, [options]);

  // Reset search when opened
  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setActiveCategory('all');
      // Delay focus slightly so sheet animation finishes smoothly
      const timer = setTimeout(() => {
        if (options.length > 6) {
          searchInputRef.current?.focus();
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isOpen, options.length]);

  // Bengali and English bilingual normalization search
  const filteredOptions = useMemo(() => {
    let list = options;

    if (activeCategory !== 'all') {
      list = list.filter((opt) => opt.category === activeCategory);
    }

    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;

    return list.filter((opt) => {
      const labelMatch = opt.label.toLowerCase().includes(q);
      const labelEnMatch = opt.labelEn?.toLowerCase().includes(q) ?? false;
      const sublabelMatch = opt.sublabel?.toLowerCase().includes(q) ?? false;
      const descMatch = opt.description?.toLowerCase().includes(q) ?? false;
      const badgeMatch = opt.badge?.toLowerCase().includes(q) ?? false;
      const valStr = String(opt.value).toLowerCase();
      const valMatch = valStr.includes(q);

      return labelMatch || labelEnMatch || sublabelMatch || descMatch || badgeMatch || valMatch;
    });
  }, [options, searchQuery, activeCategory]);

  if (!isOpen || typeof document === 'undefined') return null;

  const shouldShowSearch = searchable && options.length > 4;
  const resolvedZIndex = modalService.getDynamicZIndex(sheetId, 130);
  const sheetMaxHeight = Math.min(
    Math.round(vp.height * (vp.width < 640 ? 0.88 : 0.84)),
    Math.max(240, vp.height - 16)
  );

  const getBadgeClass = (color?: SelectionOption<T>['badgeColor']) => {
    switch (color) {
      case 'emerald':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800';
      case 'amber':
        return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800';
      case 'purple':
        return 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800';
      case 'rose':
        return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800';
      case 'slate':
        return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
      case 'blue':
      default:
        return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800';
    }
  };

  const handleSelectOption = (opt: SelectionOption<T>) => {
    if (opt.disabled) return;
    onSelect(opt.value, opt);
    if (closeOnSelect) {
      onClose();
    }
  };

  const sheetNode = (
    <div
      className="fixed flex flex-col justify-end sm:justify-center items-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs transition-opacity duration-200 overflow-hidden"
      style={{
        top: `${vp.offsetTop}px`,
        left: `${vp.offsetLeft}px`,
        width: `${vp.width}px`,
        height: `${vp.height}px`,
        zIndex: resolvedZIndex,
        paddingTop: 'max(0.5rem, env(safe-area-inset-top, 0.5rem))',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
      onClick={onClose}
      aria-modal="true"
      role="dialog"
    >
      <div
        className="w-full sm:max-w-lg bg-white dark:bg-[#131C31] rounded-t-3xl sm:rounded-3xl border-t sm:border border-slate-200/90 dark:border-[#27354F] shadow-2xl flex flex-col overflow-hidden transition-all transform animate-in slide-in-from-bottom duration-250"
        style={{ maxHeight: `${sheetMaxHeight}px` }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Swipe / Drag Indicator */}
        <div className="pt-2.5 pb-1 flex justify-center sm:hidden">
          <div className="w-12 h-1 bg-slate-300 dark:bg-slate-600 rounded-full" />
        </div>

        {/* Sheet Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-[#27354F] flex items-center justify-between gap-3 shrink-0 bg-white/80 dark:bg-[#131C31]/80 backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0">
            {headerIcon ? (
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200/80 dark:border-blue-800/80 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 shadow-2xs">
                {headerIcon}
              </div>
            ) : (
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200/80 dark:border-blue-800/80 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 shadow-2xs">
                <Layers className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                {title}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {subtitle || `${options.length}টি অপশন উপলব্ধ`}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            aria-label="বন্ধ করুন"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Bar (if searchable) */}
        {shouldShowSearch && (
          <div className="px-4 sm:px-5 py-2.5 border-b border-slate-100 dark:border-[#27354F]/70 bg-slate-50/50 dark:bg-[#182238]/40 shrink-0">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-9 pr-8 py-2 bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#27354F] rounded-xl text-xs sm:text-sm font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="ক্লিয়ার করুন"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Optional Category Pills */}
            {showCategoryTabs && categories.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2">
                <button
                  onClick={() => setActiveCategory('all')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 transition-all ${
                    activeCategory === 'all'
                      ? 'bg-blue-600 text-white shadow-2xs'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#27354F]'
                  }`}
                >
                  সবগুলো
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 transition-all ${
                      activeCategory === cat
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#27354F]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Options List Container */}
        <div
          ref={listContainerRef}
          className="overflow-y-auto overscroll-contain p-3 sm:p-4 space-y-1.5 flex-1 min-h-0 divide-y-0"
        >
          {filteredOptions.length === 0 ? (
            <div className="py-10 px-4 text-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto mb-2.5">
                <Search className="w-5 h-5" />
              </div>
              <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300">
                {emptyText}
              </p>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="mt-2 text-xs text-blue-600 dark:text-blue-400 hover:underline font-bold"
                >
                  সার্চ ক্লিয়ার করুন
                </button>
              )}
            </div>
          ) : (
            filteredOptions.map((opt) => {
              const isSelected = selectedValue === opt.value;
              return (
                <div
                  key={String(opt.value)}
                  onClick={() => handleSelectOption(opt)}
                  className={`group w-full flex items-center justify-between p-3 rounded-2xl border transition-all cursor-pointer select-none text-left ${
                    opt.disabled
                      ? 'opacity-40 cursor-not-allowed bg-slate-50 dark:bg-slate-900 border-transparent'
                      : isSelected
                      ? 'bg-blue-50/90 dark:bg-blue-950/40 border-blue-500/80 dark:border-blue-500/80 shadow-xs'
                      : 'bg-white dark:bg-[#182238]/60 border-slate-200/80 dark:border-[#27354F]/70 hover:border-blue-300 dark:hover:border-blue-600 hover:bg-slate-50/90 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
                    {/* Optional Item Icon */}
                    {opt.icon && (
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-blue-600 text-white shadow-2xs'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:bg-blue-50 dark:group-hover:bg-blue-950/50 group-hover:text-blue-600'
                        }`}
                      >
                        {opt.icon}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-xs sm:text-sm tracking-tight truncate ${
                            isSelected
                              ? 'font-bold text-blue-900 dark:text-blue-200'
                              : 'font-semibold text-slate-800 dark:text-slate-200 group-hover:text-blue-600 dark:group-hover:text-blue-400'
                          }`}
                        >
                          {opt.label}
                        </span>
                        {opt.labelEn && (
                          <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 truncate">
                            ({opt.labelEn})
                          </span>
                        )}
                        {opt.badge && (
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md border shrink-0 ${getBadgeClass(
                              opt.badgeColor
                            )}`}
                          >
                            {opt.badge}
                          </span>
                        )}
                      </div>

                      {(opt.sublabel || opt.description) && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {opt.sublabel || opt.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right Selection Indicator: Modern Check Ring, NO native radio button */}
                  <div className="shrink-0 flex items-center pl-1">
                    {isSelected ? (
                      <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-xs ring-2 ring-blue-500/20">
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      </div>
                    ) : (
                      <div className="w-5 h-5 rounded-full border border-slate-300 dark:border-slate-600 group-hover:border-blue-400 transition-colors" />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer (Compact and clean) */}
        <div
          className="px-4 sm:px-5 py-2.5 border-t border-slate-100 dark:border-[#27354F] bg-slate-50/80 dark:bg-[#182238]/60 flex items-center justify-between text-xs shrink-0"
          style={{ paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom, 0.625rem))' }}
        >
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {filteredOptions.length}টি বিষয়বস্তু দেখানো হচ্ছে
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700/60 transition-colors cursor-pointer"
          >
            বন্ধ করুন
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(sheetNode, document.body);
}
