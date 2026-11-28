import React, { useState, useMemo } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  PremiumSelectionSheet,
  SelectionOption,
} from './PremiumSelectionSheet';

export interface PremiumSelectProps<T = string | number> {
  label?: string;
  value: T;
  onChange: (value: T, option: SelectionOption<T>) => void;
  options: SelectionOption<T>[];
  title: string;
  subtitle?: string;
  placeholder?: string;
  disabled?: boolean;
  icon?: React.ReactNode;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  error?: string;
  searchable?: boolean;
  headerIcon?: React.ReactNode;
}

export function PremiumSelect<T = string | number>({
  label,
  value,
  onChange,
  options,
  title,
  subtitle,
  placeholder = 'নির্বাচন করুন...',
  disabled = false,
  icon,
  className = '',
  size = 'md',
  error,
  searchable = true,
  headerIcon,
}: PremiumSelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false);

  const selectedOption = useMemo(() => {
    return options.find((opt) => opt.value === value);
  }, [options, value]);

  const sizeClasses = {
    sm: 'p-2 text-xs rounded-xl min-h-[36px]',
    md: 'p-2.5 sm:p-3 text-xs sm:text-sm rounded-xl min-h-[42px]',
    lg: 'p-3.5 text-sm sm:text-base rounded-2xl min-h-[48px]',
  }[size];

  return (
    <div className={`space-y-1.5 w-full ${className}`}>
      {label && (
        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
          {label}
        </label>
      )}

      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(true)}
        className={`w-full flex items-center justify-between gap-2 border text-left font-semibold transition-all select-none cursor-pointer outline-none focus:ring-2 focus:ring-blue-500/40 ${sizeClasses} ${
          disabled
            ? 'opacity-50 cursor-not-allowed bg-slate-100 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 text-slate-400'
            : selectedOption
            ? 'bg-slate-50/80 dark:bg-[#182238] border-slate-200 dark:border-[#27354F] hover:border-blue-400 text-slate-900 dark:text-white shadow-2xs'
            : 'bg-slate-50 dark:bg-[#182238] border-slate-200 dark:border-[#27354F] hover:border-blue-400 text-slate-500 shadow-2xs'
        } ${error ? 'border-rose-400 ring-1 ring-rose-400' : ''}`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {icon && <span className="shrink-0 text-slate-500 dark:text-slate-400">{icon}</span>}
          {selectedOption ? (
            <div className="flex items-center gap-1.5 truncate">
              <span className="truncate">{selectedOption.label}</span>
              {selectedOption.labelEn && (
                <span className="text-[11px] text-slate-400 font-normal hidden sm:inline truncate">
                  ({selectedOption.labelEn})
                </span>
              )}
              {selectedOption.badge && (
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-blue-100 text-blue-700 shrink-0">
                  {selectedOption.badge}
                </span>
              )}
            </div>
          ) : (
            <span className="text-slate-400 dark:text-slate-500 font-normal truncate">
              {placeholder}
            </span>
          )}
        </div>

        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200" />
      </button>

      {error && <p className="text-[11px] text-rose-500 font-medium">{error}</p>}

      <PremiumSelectionSheet<T>
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={title}
        subtitle={subtitle}
        options={options}
        selectedValue={value}
        onSelect={(val, opt) => onChange(val, opt)}
        searchable={searchable}
        headerIcon={headerIcon || icon}
      />
    </div>
  );
}
