import React from 'react';
import { Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (val: string) => void;
  placeholderBn?: string;
  onClear?: () => void;
  autoFocus?: boolean;
  className?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  placeholderBn = 'বিষয়, অধ্যায় বা টপিক খুঁজুন...',
  onClear,
  autoFocus = false,
  className = '',
}) => {
  return (
    <div className={`relative flex items-center w-full ${className}`}>
      <Search className="absolute left-3.5 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholderBn}
        autoFocus={autoFocus}
        className="w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-[#0D1426] hover:bg-slate-100/80 dark:hover:bg-[#141F36] focus:bg-white dark:focus:bg-[#131C31] text-slate-900 dark:text-slate-100 placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30 text-sm font-medium rounded-xl border border-slate-200 dark:border-[#27354F] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            onChange('');
            if (onClear) onClear();
          }}
          className="absolute right-3 p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-200/60 transition-colors"
          title="মুছে ফেলুন"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
