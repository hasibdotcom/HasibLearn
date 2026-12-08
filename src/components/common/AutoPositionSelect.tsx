import React, { useState, useRef, useMemo } from 'react';
import { ChevronDown, Check, Search, X } from 'lucide-react';
import { AutoPositionPopover } from './AutoPositionPopover';

export interface AutoSelectOption<T extends string | number = string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface AutoPositionSelectProps<T extends string | number = string> {
  value: T;
  onChange: (value: T) => void;
  options: AutoSelectOption<T>[];
  disabled?: boolean;
  className?: string;
  placeholder?: string;
  leftIcon?: React.ReactNode;
  hideChevron?: boolean;
  dropdownTheme?: 'auto' | 'light' | 'dark';
  searchable?: boolean;
  preferredPlacement?: 'bottom' | 'top';
  ariaLabel?: string;
  searchPlaceholder?: string;
  emptyText?: string;
}

/**
 * Drop-in replacement for native <select> that preserves exact trigger styling
 * while rendering an auto-positioning (up/down flip, viewport-clamped) portal dropdown.
 */
export function AutoPositionSelect<T extends string | number = string>({
  value,
  onChange,
  options,
  disabled = false,
  className = '',
  placeholder = 'নির্বাচন করুন...',
  leftIcon,
  hideChevron = false,
  dropdownTheme = 'auto',
  searchable,
  preferredPlacement = 'bottom',
  ariaLabel,
  searchPlaceholder = 'খুঁজুন...',
  emptyText = 'কোনো অপশন পাওয়া যায়নি',
}: AutoPositionSelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const triggerRef = useRef<HTMLButtonElement>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => String(opt.value) === String(value)),
    [options, value]
  );

  const shouldSearch = searchable ?? options.length > 10;

  const filteredOptions = useMemo(() => {
    if (!shouldSearch || !searchQuery.trim()) return options;
    const q = searchQuery.trim().toLowerCase();
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        String(opt.value).toLowerCase().includes(q)
    );
  }, [options, shouldSearch, searchQuery]);

  const handleToggle = () => {
    if (disabled) return;
    setIsOpen((prev) => {
      if (!prev) setSearchQuery('');
      return !prev;
    });
  };

  const handleSelect = (opt: AutoSelectOption<T>) => {
    if (opt.disabled) return;
    onChange(opt.value);
    setIsOpen(false);
    setSearchQuery('');
  };

  const popoverSurfaceClass =
    dropdownTheme === 'dark'
      ? 'bg-slate-900 border border-emerald-500/30 text-white shadow-2xl rounded-2xl'
      : dropdownTheme === 'light'
      ? 'bg-white border border-slate-200 text-slate-900 shadow-2xl rounded-2xl'
      : 'bg-white dark:bg-[#131C31] border border-slate-200 dark:border-[#27354F] text-slate-900 dark:text-slate-100 shadow-2xl rounded-2xl';

  return (
    <div className="relative w-full">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
        className={`flex items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      >
        <span className="flex items-center gap-2 min-w-0 flex-1">
          {leftIcon && <span className="shrink-0">{leftIcon}</span>}
          <span className="truncate block">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        {!hideChevron && (
          <ChevronDown
            className={`w-3.5 h-3.5 shrink-0 opacity-65 transition-transform duration-150 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        )}
      </button>

      <AutoPositionPopover
        isOpen={isOpen}
        onClose={() => {
          setIsOpen(false);
          setSearchQuery('');
        }}
        anchorRef={triggerRef}
        preferredPlacement={preferredPlacement}
        align="match-anchor"
        matchAnchorWidth
        minWidth={170}
        maxHeight={300}
        className={popoverSurfaceClass}
        ariaLabel={ariaLabel || placeholder}
      >
        {shouldSearch && (
          <div
            className={`p-2 border-b shrink-0 ${
              dropdownTheme === 'dark'
                ? 'border-slate-800 bg-slate-900/95'
                : 'border-slate-100 dark:border-[#27354F] bg-slate-50/80 dark:bg-[#182238]/60'
            }`}
          >
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className={`w-full pl-8 pr-7 py-1.5 rounded-xl text-xs outline-none border ${
                  dropdownTheme === 'dark'
                    ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-400 focus:border-emerald-400'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500'
                }`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        )}

        <div className="overflow-y-auto overscroll-contain p-1.5 space-y-0.5 flex-1">
          {filteredOptions.length === 0 ? (
            <div className="py-4 text-center text-xs text-slate-400">
              {emptyText}
            </div>
          ) : (
            filteredOptions.map((opt) => {
              const isSelected = String(opt.value) === String(value);
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={opt.disabled}
                  onClick={() => handleSelect(opt)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    isSelected
                      ? dropdownTheme === 'dark'
                        ? 'bg-emerald-500/20 text-emerald-300 font-bold'
                        : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold'
                      : dropdownTheme === 'dark'
                      ? 'text-slate-200 hover:bg-slate-800'
                      : 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      </AutoPositionPopover>
    </div>
  );
}
