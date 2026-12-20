import React, { useEffect, useId, useRef, useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { useAdminEdit } from '../../context/AdminEditContext';
import {
  ActiveModalLocation,
  buildAdminLocationUrl,
  copyTextReliably,
  getActiveModalLocation,
  getCurrentAdminPageLocation,
  registerActiveModalLocation,
} from '../../utils/adminLocationLink';

export interface AdminCopyLocationButtonProps {
  /** Optional modal/section override merged with the current page location. */
  modalLocation?: ActiveModalLocation;
  /** Visual style preset to match light, dark, or gradient modal headers. */
  variant?: 'light' | 'dark' | 'gradient';
  /** Optional compact label beside the copy icon (never shows raw URL text). */
  showLabel?: boolean;
  className?: string;
}

/**
 * Registers an open modal/sheet in the global admin location stack so both
 * the floating copy-only button and any inline button copy the exact active location.
 */
export function useRegisterModalLocation(
  isOpen: boolean,
  modalLocation?: ActiveModalLocation
): void {
  const id = useId();
  const modalKey = modalLocation?.modalKey;
  const modalTitleBn = modalLocation?.modalTitleBn;
  const formatId = modalLocation?.formatId;
  const componentPath = modalLocation?.componentPath;
  const tab = modalLocation?.tab;

  useEffect(() => {
    if (!isOpen || !modalKey) return;
    return registerActiveModalLocation(id, {
      modalKey,
      modalTitleBn,
      formatId,
      componentPath,
      tab,
    });
  }, [isOpen, id, modalKey, modalTitleBn, formatId, componentPath, tab]);
}

/**
 * Strictly Admin-only, copy-only location button.
 * NEVER renders or exposes raw URL text — only a compact Copy / Check action.
 */
export const AdminCopyLocationButton: React.FC<AdminCopyLocationButtonProps> = ({
  modalLocation,
  variant = 'light',
  showLabel = false,
  className = '',
}) => {
  const { isRealAdmin } = useAdminEdit();
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  if (!isRealAdmin) {
    return null;
  }

  const handleCopy = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const basePage = getCurrentAdminPageLocation();
    const activeModal = modalLocation || getActiveModalLocation();
    const url = buildAdminLocationUrl({
      ...basePage,
      modalKey: activeModal?.modalKey,
      modalTitleBn: activeModal?.modalTitleBn,
      formatId: activeModal?.formatId,
      modalComponentPath: activeModal?.componentPath,
    });
    const ok = await copyTextReliably(url);
    if (ok) {
      setCopied(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const variantClasses = copied
    ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm shadow-emerald-600/25'
    : variant === 'gradient'
    ? 'bg-white/15 hover:bg-white/25 border-white/25 text-white'
    : variant === 'dark'
    ? 'bg-white/10 hover:bg-white/20 border-white/20 text-slate-200 hover:text-white'
    : 'bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border-emerald-200/90 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-300';

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center justify-center gap-1 rounded-xl border transition-all active:scale-90 cursor-pointer shrink-0 ${
        showLabel ? 'h-8 sm:h-9 px-2.5 text-[11px] font-bold' : 'w-8 h-8 sm:w-9 sm:h-9'
      } ${variantClasses} ${className}`}
      title={copied ? 'কপি হয়েছে' : 'লোকেশন লিংক কপি করুন'}
      aria-label={copied ? 'লোকেশন লিংক কপি হয়েছে' : 'লোকেশন লিংক কপি করুন'}
    >
      {copied ? (
        <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5] shrink-0" />
      ) : (
        <Copy className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
      )}
      {showLabel && <span>{copied ? 'কপি হয়েছে' : 'কপি'}</span>}
    </button>
  );
};
