import React from 'react';
import { Settings, Edit2, Shield } from 'lucide-react';
import { useAdminEdit } from '../../../context/AdminEditContext';

interface FormatAdminManageButtonProps {
  formatKeyOrId?: string;
  formatId?: string;
  formatTitle?: string;
  className?: string;
  size?: 'xs' | 'sm' | 'md';
  variant?: 'floating' | 'inline' | 'icon';
  onManageClick?: (formatKeyOrId: string) => void;
}

export const FormatAdminManageButton: React.FC<FormatAdminManageButtonProps> = ({
  formatKeyOrId,
  formatId,
  formatTitle,
  className = '',
  size = 'xs',
  variant = 'icon',
  onManageClick,
}) => {
  const { isAdmin, isEditModeActive } = useAdminEdit();
  const targetId = formatId || formatKeyOrId || '';

  // Strictly hide if user is NOT an admin
  if (!isAdmin) return null;

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (onManageClick) {
      onManageClick(targetId);
    } else {
      // Dispatch global window event for Universal Format Editor modal
      window.dispatchEvent(
        new CustomEvent('open-universal-format-editor', {
          detail: { formatId: targetId, formatTitle },
        })
      );
    }
  };

  if (variant === 'inline') {
    return (
      <button
        type="button"
        onClick={handleClick}
        className={`px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 text-[10px] font-bold shadow-2xs flex items-center gap-1 cursor-pointer transition-all active:scale-95 ${className}`}
        title={`"${formatTitle || formatKeyOrId}" ফরম্যাট পরিচালনা ও সম্পাদনা`}
      >
        <Edit2 className="w-3 h-3 text-indigo-600" />
        <span>ম্যানেজ</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`p-1.5 rounded-xl bg-white/90 dark:bg-slate-800/90 hover:bg-indigo-600 hover:text-white text-indigo-600 dark:text-indigo-400 border border-indigo-200/80 dark:border-indigo-700/80 shadow-xs cursor-pointer transition-all active:scale-90 group ${className}`}
      title={`অ্যাডমিন: "${formatTitle || formatKeyOrId}" ফরম্যাট পরিচালনা ও সম্পাদনা করুন`}
      aria-label="Format Editor"
    >
      <Settings className="w-3.5 h-3.5 group-hover:rotate-45 transition-transform" />
    </button>
  );
};
