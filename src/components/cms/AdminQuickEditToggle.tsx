import React from 'react';
import { Edit3, Check } from 'lucide-react';
import { useAdminEdit } from '../../context/AdminEditContext';

interface AdminQuickEditToggleProps {
  tone?: 'emerald' | 'dark' | 'light';
  compact?: boolean;
  className?: string;
}

export const AdminQuickEditToggle: React.FC<AdminQuickEditToggleProps> = ({
  tone = 'emerald',
  compact = false,
  className = '',
}) => {
  const { isAdmin, isEditModeActive, toggleEditMode } = useAdminEdit();

  if (!isAdmin) return null;

  const toneClasses =
    tone === 'dark'
      ? isEditModeActive
        ? 'bg-emerald-500 text-white border-emerald-300 shadow-sm'
        : 'bg-white/15 hover:bg-white/25 text-white border-white/25'
      : tone === 'light'
      ? isEditModeActive
        ? 'bg-blue-600 text-white border-blue-700 shadow-sm'
        : 'bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800/70'
      : isEditModeActive
      ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
      : 'bg-white/90 dark:bg-emerald-950/75 hover:bg-white text-emerald-800 dark:text-emerald-200 border-emerald-200/90 dark:border-emerald-700/70';

  return (
    <button
      type="button"
      onClick={toggleEditMode}
      className={`inline-flex items-center justify-center gap-1 rounded-xl border font-bold cursor-pointer transition-all active:scale-95 shrink-0 whitespace-nowrap ${
        compact ? 'px-2 py-1 text-[10.5px]' : 'px-2.5 py-1.5 text-[11px]'
      } ${toneClasses} ${className}`}
      title={isEditModeActive ? 'অ্যাডমিন এডিট মোড বন্ধ করুন' : 'এই পেজ এডিট করুন'}
      aria-label={isEditModeActive ? 'এডিট মোড বন্ধ করুন' : 'এডিট মোড চালু করুন'}
    >
      {isEditModeActive ? (
        <Check className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
      ) : (
        <Edit3 className="w-3.5 h-3.5 shrink-0" />
      )}
      <span className={compact ? 'hidden sm:inline' : ''}>
        {isEditModeActive ? 'এডিট চালু' : 'এডিট'}
      </span>
    </button>
  );
};
